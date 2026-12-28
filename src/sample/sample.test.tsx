import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { runRuleModeration } from "../discussion/moderation";
import { findTask } from "../golden/taskBank";
import { DOORS_KEY } from "../doors/doors";
import { addScan, classTotals, encodeSummary, readClass, summarize } from "../research/classSummary";
import { newParticipantCode, PARTICIPANT_CODE, readResearch, validScores } from "../research/store";
import { isFullSession } from "../research/analysis";
import { readDemoProgress } from "../state";
import { openWork, readBoard, readClasses, readDay, readLetters, readSent, readWorks, sendLetter, openedLetter } from "../streak/server";
import { studentOf } from "../account/student";
import { teacherOf } from "../teacher/teacher";
import { wholeSessions } from "../doors/doors";
import { handedIn, MEMBERS, ownWeeks, PAGES, titleOf } from "./classroom";
import { dice } from "./dice";
import { fillSample } from "./fill";
import { roomTalk } from "./room";
import { CLASSES, keepRole, SAMPLE_CODE, SAMPLE_IDS, sampleRole, sampleUser } from "./role";
import { keepStanding, readStanding, stopAt, STOPS } from "./stops";
import { emptySample, sampleStore, standIn } from "./store";
import SampleBar from "./SampleBar";
import { TASKS } from "./weeks";

const NOW = Date.parse("2026-12-28T20:21:00+07:00");
const real = Object.getOwnPropertyDescriptor(window, "localStorage");
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (real) Object.defineProperty(window, "localStorage", real);
  else delete (window as { localStorage?: Storage }).localStorage;
  sessionStorage.clear();
});

describe("the store of a look round", () => {
  it("lies in the tab, apart for each of the two, and leaves what is saved here alone", () => {
    localStorage.setItem("focus-buddy-letters-v1", "a real letter");
    const before = JSON.stringify(Object.entries(localStorage));
    standIn("student");
    expect(localStorage.getItem("focus-buddy-letters-v1")).toBeNull();
    localStorage.setItem("focus-buddy-letters-v1", "made up");
    localStorage.setItem("other", "1");
    expect(localStorage.length).toBe(2);
    expect([localStorage.key(0), localStorage.key(1), localStorage.key(2)]).toEqual(["focus-buddy-letters-v1", "other", null]);
    expect(sampleStore("teacher").getItem("focus-buddy-letters-v1")).toBeNull();
    localStorage.removeItem("other");
    expect(localStorage.length).toBe(1);
    if (real) Object.defineProperty(window, "localStorage", real);
    else delete (window as { localStorage?: Storage }).localStorage;
    expect(JSON.stringify(Object.entries(localStorage))).toBe(before);
    emptySample();
    expect(Object.keys(sessionStorage)).toEqual([]);
  });

  it("ends with the tab: without the mark there is no look round", () => {
    expect(sampleRole()).toBeNull();
    keepRole("teacher");
    expect(sampleRole()).toBe("teacher");
    keepRole(null);
    expect(sampleRole()).toBeNull();
  });
});

describe("what it shows", () => {
  it("comes out the same every time", () => {
    const [a, b] = [dice(7), dice(7)];
    expect(Array.from({ length: 20 }, () => a.int(1, 6))).toEqual(Array.from({ length: 20 }, () => b.int(1, 6)));
    const strip = (data: ReturnType<typeof ownWeeks>) => JSON.stringify(data, (key, value) => (key === "id" ? undefined : value));
    expect(strip(ownWeeks(NOW))).toBe(strip(ownWeeks(NOW)));
  });

  it("is a record that the site reads as it would a real one", () => {
    fillSample("student", NOW);
    standIn("student");
    const data = readResearch();
    expect(data.consent.granted && data.consent.guardianFormAt).toBeTruthy();
    expect(data.participant).toMatch(PARTICIPANT_CODE);
    expect(data.participant!.startsWith(SAMPLE_CODE)).toBe(true);
    expect(data.golden.length).toBeGreaterThan(25);
    expect(data.golden.some(isFullSession)).toBe(true);
    expect(data.golden.every((g) => findTask(g.taskId) && Date.parse(g.startedAt) < NOW)).toBe(true);
    expect(data.surveys.map((s) => s.round)).toEqual(["pre", "post"]);
    expect(data.assessments).toHaveLength(3);
    expect(data.assessments.every((a) => validScores(a.scores))).toBe(true);
    // Nothing is left over from a session, so the visitor can begin one.
    const { focus_sessions: rows } = readDemoProgress();
    expect(rows.length).toBeGreaterThan(data.golden.length);
    expect(rows.some((s) => s.status === "active")).toBe(false);
    expect(rows.map((s) => s.started_at)).toEqual([...rows.map((s) => s.started_at)].sort().reverse());
    // There are keys left for every door that is still shut.
    const open = Object.keys((JSON.parse(localStorage.getItem(DOORS_KEY)!) as { open: object }).open).length;
    expect(1 + wholeSessions(rows) - open).toBeGreaterThanOrEqual(7 - open);
  });

  it("has a class whose results add up, and accounts that the pages know", () => {
    fillSample("teacher", NOW);
    standIn("teacher");
    const list = readClass(localStorage, CLASSES[0].id);
    expect(list).toHaveLength(14);
    expect(new Set(list.map((s) => s.summary.participant)).size).toBe(14);
    expect(JSON.stringify(classTotals(list))).not.toContain("NaN");
    expect(list.every((s) => [1, 2, 3, 4, 5].includes(new Date(Date.parse(s.scannedAt) + 7 * 3_600_000).getUTCDay()))).toBe(true);
    expect(studentOf(sampleUser("student"))?.username).toBe("minhanh8a");
    expect(teacherOf(sampleUser("teacher"))?.classes).toEqual(CLASSES);
    expect(TASKS.every((id) => findTask(id))).toBe(true);
    expect(PAGES.every((page) => titleOf(page.task) && MEMBERS.some((one) => one.id === page.student))).toBe(true);
  });

  it("keeps the rules of the discussion room", () => {
    const lines = Object.values(roomTalk(NOW)).flat().filter((one) => one.id.startsWith("mau-"));
    expect(lines.length).toBeGreaterThan(10);
    expect(lines.filter((one) => runRuleModeration(one.body).decision !== "allow")).toEqual([]);
    expect(lines.filter((one) => one.replyTo).length).toBeGreaterThan(1);
  });
});

describe("made-up codes", () => {
  const code = encodeSummary(summarize(ownWeeks(NOW))!);
  it("never count in a real class", () => {
    expect(addScan([], code)).toEqual({ outcome: "sample" });
    keepRole("teacher");
    expect(addScan([], code).outcome).toBe("added");
  });
  it("are never given to a real student", () => {
    // M, A, U, then three more: the first throw of the dice would be a made-up code.
    const throws = [new Uint8Array([11, 0, 18, 1, 2, 3]), new Uint8Array([1, 1, 1, 1, 1, 1])];
    expect(newParticipantCode(() => throws.shift()!)).toBe("FB-BBBBBB");
  });
  it("is drawn from names that nobody hands in twice", () => {
    expect(new Set(handedIn(NOW).map((one) => encodeSummary(one.summary))).size).toBe(14);
  });
});

describe("the server of a look round", () => {
  it("lets the teacher's letter reach the student, and says who has opened it", async () => {
    keepRole("teacher");
    const [first] = await readClasses();
    expect(first).toMatchObject({ name: "8A", works: PAGES.length, fresh: PAGES.filter((page) => !page.seen).length });
    expect(first.students).toHaveLength(MEMBERS.length);
    const id = await sendLetter(first.id, SAMPLE_IDS.student, "Bài của em rất gọn.");
    expect((await readSent())[0]).toMatchObject({ id, class: "8A", to: "Nguyễn Minh Anh", opened: 0, readers: 1 });
    expect((await readLetters()).map((one) => one.body)).toContain("Bài của em rất gọn.");
    await openedLetter(id);
    expect((await readDay()).letters.map((one) => one.id)).not.toContain(id);
    expect((await readSent())[0].opened).toBe(1);
  });

  it("shows photos of work, counts what has been seen, and ranks the days", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, blob: async () => new Blob(["picture"], { type: "image/jpeg" }) })));
    keepRole("teacher");
    const { total, rows } = await readWorks(CLASSES[0].id, null, null);
    expect([total, rows.length, rows[0].seen]).toEqual([PAGES.length, PAGES.length, false]);
    expect(await openWork(rows[0].id)).toBe(btoa("picture"));
    expect((await readWorks(CLASSES[0].id, null, null)).rows[0].seen).toBe(true);
    expect((await readWorks(CLASSES[1].id, null, null)).total).toBe(0);
    const board = await readBoard(null);
    expect(board.rows.map((row) => row.days)).toEqual([...board.rows.map((row) => row.days)].sort((a, b) => b - a));
    expect(board.rows.find((row) => row.me)).toMatchObject({ name: "Nguyễn Minh Anh", days: board.mine!.days, place: board.mine!.place });
  });
});

describe("the guide", () => {
  const show = (path: string, role: "student" | "teacher" = "student") =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <SampleBar role={role} busy={false} />
      </MemoryRouter>,
    );
  it("says that the data is made up, and on the introduction that it is not", async () => {
    show("/");
    expect(screen.getByText("Dữ liệu mẫu")).toBeTruthy();
    expect(screen.getByText("Máy của Nguyễn Minh Anh, lớp 8A")).toBeTruthy();
    cleanup();
    show("/gioi-thieu-du-an");
    expect(screen.getByText("Số liệu thật")).toBeTruthy();
    await act(() => vi.dynamicImportSettled());
  });

  it("goes from stop to stop, and follows somebody who walks alone", async () => {
    show("/");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toContain(STOPS[0].title);
    fireEvent.click(screen.getByRole("button", { name: /^Tiếp/ }));
    expect(screen.getByRole("heading", { level: 2 }).textContent).toContain(STOPS[1].title);
    expect(readStanding()).toEqual({ at: 1, open: true });
    cleanup();
    show("/hanh-trinh?x=1");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toContain("Tiến trình");
    cleanup();
    // On a page of its own there is a way back to the stop.
    show("/thu-thach");
    expect(screen.getByRole("button", { name: "Quay lại bước này" })).toBeTruthy();
    await act(() => vi.dynamicImportSettled());
  });

  it("can be put away and taken out again", async () => {
    keepStanding({ at: 2, open: true });
    show("/cua-bi-mat");
    fireEvent.click(screen.getByRole("button", { name: "Cất hướng dẫn" }));
    expect(screen.queryByRole("complementary")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Đi theo hướng dẫn" }));
    expect(screen.getByRole("complementary")).toBeTruthy();
    await act(() => vi.dynamicImportSettled());
  });

  it("knows the stops of each of the two", () => {
    expect(stopAt("/thay-co?xem=thu", "student")).toBe(-1);
    expect(STOPS[stopAt("/thay-co", "teacher")].title).toBe("Bài làm của cả lớp");
    expect(STOPS[stopAt("/thay-co?lop=x&xem=cung-ngoi", "teacher")].title).toBe("Cả lớp cùng ngồi");
    expect(stopAt("/gioi-thieu-du-an", "student")).toBe(STOPS.length - 1);
    expect(stopAt("/gioi-thieu-du-an", "teacher")).toBe(STOPS.length - 1);
  });
});
