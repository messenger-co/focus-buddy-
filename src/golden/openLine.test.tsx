import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FocusSession } from "../state";
import { LeaveLine, PickUpLine } from "./OpenLine";
import {
  bankTask,
  dropOpenLine,
  keepOpenLine,
  leftWhen,
  OPEN_LINE_KEY,
  OPEN_LINE_MAX,
  readOpenLine,
  sameWork,
  useResumedLine,
  waitingLine,
} from "./openLine";

const NOW = Date.parse("2026-12-22T03:00:00.000Z");
const session = (over: Partial<FocusSession> = {}): FocusSession => ({
  id: "s-1",
  started_at: new Date(NOW - 20 * 60_000).toISOString(),
  ends_at: new Date(NOW).toISOString(),
  status: "completed",
  mode: "classic",
  minutes: 20,
  task_id: "mission:doc-tom-tat",
  ...over,
});

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the sentence left open", () => {
  it("keeps the first words with the work they belong to, and one sentence at a time", () => {
    expect(readOpenLine()).toBeNull();
    expect(keepOpenLine("  Em nghĩ   ông Hai đau vì ", session(), "Tóm tắt trong 5 câu", NOW)).toBe(true);
    expect(readOpenLine()).toEqual({
      words: "Em nghĩ ông Hai đau vì",
      title: "Tóm tắt trong 5 câu",
      task: "doc-tom-tat",
      session: "s-1",
      at: new Date(NOW).toISOString(),
    });
    keepOpenLine("x".repeat(400), session({ id: "s-2" }), "Bài khác", NOW);
    expect(readOpenLine()?.words).toHaveLength(OPEN_LINE_MAX);
    expect(readOpenLine()?.session).toBe("s-2");
    expect(keepOpenLine("   ", session(), "Trống", NOW)).toBe(false);
    expect(readOpenLine()?.session).toBe("s-2");
    dropOpenLine();
    expect(localStorage.getItem(OPEN_LINE_KEY)).toBeNull();
  });

  it("reads nothing out of a broken or foreign record", () => {
    for (const raw of ["{", "null", "[]", '{"words":""}', '{"words":"a","session":"s","at":"hôm qua"}', '{"words":5}']) {
      localStorage.setItem(OPEN_LINE_KEY, raw);
      expect(readOpenLine()).toBeNull();
    }
  });

  it("says when the browser lets it keep nothing", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<LeaveLine session={session()} title="Bài" onAllDone={() => {}} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Vì tam giác ABC" } });
    fireEvent.click(screen.getByRole("button", { name: "Để dành câu này" }));
    expect(screen.getByRole("alert").textContent).toContain("Trình duyệt không cho lưu");
  });

  it("matches the clock page, the guided session and the student's own tasks", () => {
    expect(bankTask({ task_id: "golden:toan-1" })).toBe("toan-1");
    expect(bankTask({ task_id: "mission:toan-1" })).toBe("toan-1");
    expect(bankTask({ task_id: "own" })).toBeNull();
    keepOpenLine("Em nghĩ", session(), "Tóm tắt", NOW);
    expect(sameWork(readOpenLine()!, session({ id: "s-3", task_id: "golden:doc-tom-tat" }))).toBe(true);
    expect(sameWork(readOpenLine()!, session({ id: "s-3", task_id: "golden:toan-1" }))).toBe(false);
    keepOpenLine("Em nghĩ", session({ task_id: undefined }), "Bài văn của em", NOW);
    expect(sameWork(readOpenLine()!, session({ task_id: undefined, goal: "Bài văn của em" }))).toBe(true);
    expect(sameWork(readOpenLine()!, session({ task_id: undefined, goal: "Bài khác" }))).toBe(false);
  });

  it("waits until a session has gone on from it, and again when that session was called off", () => {
    keepOpenLine("Em nghĩ", session(), "Tóm tắt", NOW);
    const next = (over: Partial<FocusSession>) => session({ id: "s-2", status: "active", ...over });
    const Running = ({ of }: { of: FocusSession }) => <p>{useResumedLine(of, [of, session()])?.words ?? "không có"}</p>;

    // The session it was left in, and one with another task, leave it alone.
    const { rerender } = render(<Running of={session({ status: "active" })} />);
    expect(screen.getByText("không có")).toBeTruthy();
    rerender(<Running of={next({ task_id: "golden:toan-1" })} />);
    expect(readOpenLine()?.resumed).toBeUndefined();
    rerender(<Running of={next({})} />);
    expect(screen.getByText("Em nghĩ")).toBeTruthy();
    expect(readOpenLine()?.resumed).toBe("s-2");

    const line = readOpenLine();
    expect(waitingLine(line, [next({})])).toBeNull();
    expect(waitingLine(line, [next({ status: "completed" })])).toBeNull();
    expect(waitingLine(line, [next({ status: "cancelled" })])).toBe(line);
    expect(waitingLine(null, [])).toBeNull();
  });

  it("names the day it was left, in Vietnamese time", () => {
    const left = (at: string) => leftWhen({ words: "a", title: "", task: null, session: "s", at }, NOW);
    expect(left("2026-12-21T17:30:00.000Z")).toBe("Hôm nay");
    expect(left("2026-12-21T16:30:00.000Z")).toBe("Hôm qua");
    expect(left("2026-12-09T03:00:00.000Z")).toBe("Ngày 9/12");
  });
});

describe("leaving it and picking it up", () => {
  it("asks for the words, writes them on the page, and lets the student change them", () => {
    const allDone = vi.fn();
    render(<LeaveLine session={session()} title="Tóm tắt" onAllDone={allDone} />);
    const keep = () => fireEvent.click(screen.getByRole("button", { name: "Để dành câu này" }));
    // Nothing typed: nothing kept, and the page is ready for the words.
    keep();
    expect(readOpenLine()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("textbox"));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Em nghĩ ông Hai\nđau vì" } });
    keep();
    expect(screen.getByRole("heading", { name: "Để dành rồi" })).toBeTruthy();
    expect(readOpenLine()?.words).toBe("Em nghĩ ông Hai đau vì");
    fireEvent.click(screen.getByRole("button", { name: "Sửa lại" }));
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("Em nghĩ ông Hai đau vì");
    fireEvent.click(screen.getByRole("button", { name: "Em viết xong rồi" }));
    expect(allDone).toHaveBeenCalled();
  });

  it("opens the next session with the sentence", () => {
    keepOpenLine("Em nghĩ ông Hai đau vì", session(), "Tóm tắt trong 5 câu", NOW - 86_400_000);
    const goOn = vi.fn();
    render(<PickUpLine line={readOpenLine()!} now={NOW} action="Viết tiếp 20 phút" onGoOn={goOn} />);
    expect(screen.getByRole("heading", { name: "Hôm qua em dừng bút ở đây" })).toBeTruthy();
    expect(document.querySelector(".ol-page")?.textContent).toContain("Em nghĩ ông Hai đau vì");
    fireEvent.click(screen.getByRole("button", { name: "Viết tiếp 20 phút" }));
    expect(goOn).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Câu này xong rồi" }));
    expect(readOpenLine()).toBeNull();
  });
});
