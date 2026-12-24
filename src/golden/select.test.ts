import { describe, expect, it } from "vitest";
import { aiChoices, rankTasks, subjectIn, summarizeJournal, targetLevel, weakest, WEIGHTS, type PastSession } from "./select";
import { TASK_BANK, findTask, textOf, type FocusTask } from "./taskBank";
import { PICTURED } from "./TaskArt";
import type { UsageEntry } from "../research/store";

const scores = { attention: 4, distraction: 2, reading: 1, persistence: 4, device: 3 };
const past = (taskId: string, extra: Partial<PastSession> = {}): PastSession => ({
  taskId,
  taskType: findTask(taskId)!.type,
  completion: "done",
  focusRating: 4,
  endedEarly: false,
  ...extra,
});

describe("task bank", () => {
  it("has unique ids, offline steps, and marks unreviewed tasks", () => {
    const ids = TASK_BANK.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const task of TASK_BANK) {
      expect(task.steps.length).toBeGreaterThan(1);
      expect(task.trains.length).toBeGreaterThan(0);
      expect(task.reviewed).toBe(task.source === "research-team");
    }
    // Reading comprehension, observation, memory and reasoning are all covered.
    for (const type of ["doc-hieu", "quan-sat", "tri-nho", "tu-duy", "hoc-thuat"])
      expect(TASK_BANK.some((t) => t.type === type)).toBe(true);
  });
});

describe("the 100 missions", () => {
  it("are 100, each with a title of its own, a picture of its own and a check at the end", () => {
    expect(TASK_BANK).toHaveLength(100);
    expect(new Set(TASK_BANK.map((t) => textOf(t.title))).size).toBe(100);
    for (const task of TASK_BANK.filter((t) => t.source === "focus-buddy")) {
      expect(PICTURED.has(task.id), task.id).toBe(true);
      expect(task.steps.length, task.id).toBeLessThanOrEqual(4);
      expect(textOf(task.check), task.id).toMatch(/[.?]$/);
      // The line is finished with a full stop where it is shown.
      expect(textOf(task.materials), task.id).not.toMatch(/[.;]$/);
      expect(new Set(task.trains).size, task.id).toBe(task.trains.length);
    }
  });

  it("name a subject on every study task and on no other", () => {
    for (const task of TASK_BANK) expect(Boolean(task.subject), task.id).toBe(task.type === "hoc-thuat");
  });

  it("ask for nothing that needs a screen", () => {
    const words = /\b(mở app|tra mạng|google|youtube|video|quay phim|chụp ảnh|máy tính bảng|lên mạng tìm)\b/i;
    for (const task of TASK_BANK.filter((t) => t.source === "focus-buddy"))
      expect([task.materials, ...task.steps].map(textOf).join(" "), task.id).not.toMatch(words);
  });
});

describe("explainable task selection", () => {
  it("finds the two lowest self-ratings and ignores flat or missing scores", () => {
    expect(weakest(scores)).toEqual(["reading", "distraction"]);
    expect(weakest({ attention: 3, distraction: 3, reading: 3, persistence: 3, device: 3 })).toEqual([]);
    expect(weakest(null)).toEqual([]);
    expect(weakest({ device: 2, attention: 4 })).toEqual(["device"]);
  });

  it("sets difficulty from energy and adjusts it from recent sessions", () => {
    expect(targetLevel("medium", []).level).toBe(2);
    expect(targetLevel("medium", [past("doc-tom-tat", { endedEarly: true })]).level).toBe(1);
    expect(targetLevel("medium", [past("doc-tom-tat"), past("nho-the-giay")]).level).toBe(3);
    expect(targetLevel("low", [past("doc-tom-tat", { completion: "not" })]).level).toBe(1);
  });

  it("scores every task as the visible sum of its reasons", () => {
    const ranked = rankTasks({ grade: 7, energy: "medium", scores, history: [] });
    for (const r of ranked) expect(r.score).toBe(r.reasons.reduce((s, x) => s + x.points, 0));
    const sorted = [...ranked].sort((a, b) => b.score - a.score);
    expect(ranked.map((r) => r.score)).toEqual(sorted.map((r) => r.score));
    // Top task practises the weakest criterion at today's level.
    const top = ranked[0];
    expect(top.task.trains).toContain("reading");
    expect(top.task.difficulty).toBe(2);
    expect(top.reasons.map((r) => r.code)).toEqual(expect.arrayContaining(["weakest", "level-match"]));
    expect(top.score).toBeGreaterThanOrEqual(WEIGHTS.weakest + WEIGHTS.levelMatch);
  });

  it("only offers tasks for the chosen grade", () => {
    const ranked = rankTasks({ grade: 6, energy: "high", scores: null, history: [] });
    expect(ranked.every((r) => r.task.grades.includes(6))).toBe(true);
    expect(ranked.some((r) => r.task.id === "doc-so-do")).toBe(false);
    expect(rankTasks({ grade: null, energy: "high", scores: null, history: [] })).toHaveLength(TASK_BANK.length);
  });

  it("avoids repeating the last task and type", () => {
    const first = rankTasks({ grade: 8, energy: "medium", scores, history: [] })[0].task;
    const next = rankTasks({ grade: 8, energy: "medium", scores, history: [past(first.id)] });
    expect(next[0].task.id).not.toBe(first.id);
    const again = next.find((r) => r.task.id === first.id)!;
    expect(again.reasons.some((r) => r.code === "repeat-task" && r.points === WEIGHTS.repeatTask)).toBe(true);
  });

  it("puts the task done less often first when the scores are equal, so all of the bank comes up", () => {
    const history: PastSession[] = [];
    for (let i = 0; i < 40; i++) history.push(past(rankTasks({ grade: 8, energy: "medium", scores: null, history })[0].task.id, { focusRating: 3 }));
    const ids = (source: FocusTask["source"]) => history.map((h) => findTask(h.taskId)!).filter((t) => t.source === source).map((t) => t.id);
    // The team's own tasks keep their half point, so they come round again; none does before all have been done.
    const team = ids("research-team");
    expect(new Set(team.slice(0, 11)).size).toBe(11);
    const app = ids("focus-buddy");
    expect(app.length).toBeGreaterThan(15);
    expect(new Set(app).size).toBe(app.length);
  });

  it("offers the AI the tasks of the subject a student names, then the best of the rest", () => {
    expect(["Toán", "Ngữ văn, bài Sang thu", "văn", "Tiếng Anh", "KHTN", "Vật lí", "Địa lí", "Anh văn"].map(subjectIn)).toEqual([
      "toan", "van", "van", "anh", "khtn", "khtn", "su-dia", "anh",
    ]);
    expect(subjectIn("")).toBeNull();
    expect(subjectIn("Mĩ thuật")).toBeNull();
    const ranked = rankTasks({ grade: 8, energy: "medium", scores, history: [] });
    expect(aiChoices(ranked, "")).toEqual(ranked.slice(0, 6));
    const maths = aiChoices(ranked, "Toán");
    expect(maths).toHaveLength(6);
    expect(maths.slice(0, 4).every((r) => r.task.subject === "toan")).toBe(true);
    expect(new Set(maths.map((r) => r.task.id)).size).toBe(6);
  });

  it("connects approved 7-day Digital Footprint journal signals with explainable points", () => {
    expect(summarizeJournal([], {})).toBeNull();
    const usage: UsageEntry[] = [
      {
        id: "u1",
        date: "2026-12-01",
        device: "phone",
        start: "19:00",
        end: "21:10",
        minutes: 130,
        purpose: "entertainment",
        tasks: "",
        distractions: "",
        coping: "",
        completion: "done",
        version: "dau-chan-so-7d-1.0",
      },
      {
        id: "u2",
        date: "2026-12-01",
        device: "laptop",
        start: "21:15",
        end: "21:45",
        minutes: 30,
        purpose: "study",
        tasks: "Làm bài tập Toán",
        distractions: "Tin nhắn nhóm",
        coping: "Tắt thông báo",
        completion: "partial",
        version: "dau-chan-so-7d-1.0",
      },
    ];
    const summary = summarizeJournal(usage, { "2026-12-01": 2 });
    expect(summary).toMatchObject({
      entries: 2,
      totalMinutes: 160,
      entertainmentMinutes: 130,
      entertainmentShare: 81,
      distractedStudyLogs: 1,
      avgDayRating: 2,
    });
    expect(summary!.signals).toEqual(["device", "distraction", "persistence"]);

    const ranked = rankTasks({ grade: 8, energy: "medium", scores: null, history: [], journal: summary });
    const withJournal = ranked.filter((r) => r.reasons.some((x) => x.code.startsWith("journal-")));
    expect(withJournal.length).toBeGreaterThan(0);
    for (const r of ranked) expect(r.score).toBe(r.reasons.reduce((s, x) => s + x.points, 0));
    expect(withJournal[0].reasons.some((x) => x.points === WEIGHTS.journalSignal)).toBe(true);
  });

  it("is deterministic and keeps bank order on ties", () => {
    const bank: FocusTask[] = TASK_BANK.slice(0, 3).map((t) => ({ ...t, difficulty: 2, trains: ["device"], reviewed: false }));
    const input = { grade: null, energy: "medium" as const, scores: null, history: [] };
    expect(rankTasks(input, bank).map((r) => r.task.id)).toEqual(bank.map((t) => t.id));
    expect(rankTasks(input)).toEqual(rankTasks(input));
  });
});
