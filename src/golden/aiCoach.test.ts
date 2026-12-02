import { describe, expect, it, vi } from "vitest";
import { askAi, cleanText, feedbackPrompt, parsePick, recommendationPrompt } from "./aiCoach";
import { ruleFeedback } from "./feedback";
import { rankTasks } from "./select";
import { findTask } from "./taskBank";

const candidates = rankTasks({
  grade: 7,
  energy: "low",
  scores: { attention: 4, distraction: 2, reading: 1, persistence: 4, device: 3 },
  history: [],
}).slice(0, 6);
const ids = candidates.map((c) => c.task.id);

describe("AI task personalization", () => {
  it("sends only anonymous context and the rule-ranked candidates", () => {
    const prompt = recommendationPrompt(
      {
        grade: 7,
        energy: "low",
        weakest: ["reading", "distraction"],
        subject: "Ngữ văn, gọi 0912 345 678 hoặc em@truong.edu.vn",
        recentTypes: ["doc-hieu"],
        candidates,
      },
      false,
    );
    expect(prompt).toContain("lớp 7");
    expect(prompt).toContain("Đọc sâu và ghi nhớ");
    for (const id of ids) expect(prompt).toContain(id);
    expect(prompt).not.toMatch(/0912|em@truong/);
    expect(prompt).not.toMatch(/FB-[A-Z0-9]/);
    expect(prompt).toContain('{"taskId"');
  });

  it("accepts only a valid JSON pick from the candidate list", () => {
    const good = `Đây là gợi ý:\n\`\`\`json\n{"taskId":"${ids[1]}","reason":"Hợp với em.","tip":"Bắt đầu từ bước 1."}\n\`\`\``;
    expect(parsePick(good, ids)).toEqual({ taskId: ids[1], reason: "Hợp với em.", tip: "Bắt đầu từ bước 1." });
    expect(parsePick('{"taskId":"khong-co","reason":"x"}', ids)).toBeNull();
    expect(parsePick(`{"taskId":"${ids[0]}"}`, ids)).toBeNull();
    expect(parsePick("Không phải JSON", ids)).toBeNull();
    expect(parsePick(`{"taskId":"${ids[0]}","reason":"${"a".repeat(500)}"}`, ids)!.reason).toHaveLength(300);
  });

  it("collects the streamed reply and aborts on timeout", async () => {
    const stream = vi.fn(async (_m: unknown, onDelta: (t: string) => void, _s?: AbortSignal, _o?: unknown) => {
      onDelta('{"taskId":');
      onDelta(`"${ids[0]}","reason":"Vì vậy."}`);
    });
    const reply = await askAi("x", { mode: "planner", language: "vi" }, { stream: stream as never });
    expect(parsePick(reply, ids)?.taskId).toBe(ids[0]);
    expect(stream.mock.calls[0][3]).toEqual({ mode: "planner", language: "vi" });

    const slow = vi.fn(
      (_m: unknown, _d: unknown, signal: AbortSignal) =>
        new Promise<void>((_, reject) => signal.addEventListener("abort", () => reject(new Error("aborted")))),
    );
    await expect(askAi("x", { mode: "planner", language: "vi" }, { stream: slow as never, timeoutMs: 10 })).rejects.toThrow("aborted");
  });

  it("cleans free text to one short line without contacts", () => {
    expect(cleanText("  a\n\nb  0987654321 ", 50)).toBe("a b [đã ẩn]");
    expect(cleanText("x".repeat(100), 10)).toHaveLength(10);
  });
});

describe("session feedback", () => {
  const task = findTask("doc-tom-tat")!;
  it("labels measured and self-reported lines and always adds the task's self-check", () => {
    const fb = ruleFeedback(
      task,
      { completion: "done", distractions: 0, focusRating: 5 },
      { plannedMinutes: 20, focusedMinutes: 20, pausedMinutes: 0, endedEarly: false },
    );
    expect(fb.went.map((l) => l.basis)).toEqual(["measured", "self-report", "self-report", "self-report"]);
    expect(fb.next).toHaveLength(1);
    expect(fb.next[0].basis).toBe("task");
  });

  it("suggests next steps for an early stop with many distractions", () => {
    const fb = ruleFeedback(
      task,
      { completion: "not", distractions: 5, focusRating: 2 },
      { plannedMinutes: 20, focusedMinutes: 8.5, pausedMinutes: 3, endedEarly: true },
    );
    expect(fb.went).toHaveLength(0);
    expect(fb.next.map((l) => l.basis)).toEqual(["measured", "measured", "self-report", "self-report", "self-report", "task"]);
    expect(fb.next[0].vi).toContain("8.5/20");
  });

  it("builds an AI feedback prompt with session numbers and no identity", () => {
    const prompt = feedbackPrompt(
      {
        task,
        plannedMinutes: 20,
        focusedMinutes: 18.5,
        pausedMinutes: 1,
        endedEarly: false,
        completion: "partial",
        distractions: 3,
        focusRating: 3,
        reflection: "Em quên ý 4, email em@a.vn",
      },
      false,
    );
    expect(prompt).toContain("18.5/20");
    expect(prompt).toContain("xao nhãng 3 lần");
    expect(prompt).not.toContain("em@a.vn");
    expect(feedbackPrompt({ task, plannedMinutes: 20, focusedMinutes: 20, pausedMinutes: 0, endedEarly: false, completion: "done", distractions: 0, focusRating: 5, reflection: "" }, true)).toContain("No note");
  });
});
