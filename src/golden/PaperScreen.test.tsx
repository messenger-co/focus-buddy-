import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { APP_TIME_KEY } from "../foundation/appTime";
import type { FocusSession } from "../state";
import PaperScreen, { lastSevenDays, paperMsByDay } from "./PaperScreen";

const MIN = 60_000;
const NOW = Date.parse("2026-12-02T08:00:00Z");
const session = (startOffsetMin: number, minutes: number, extra: Partial<FocusSession> = {}): FocusSession => ({
  id: `s${startOffsetMin}`,
  started_at: new Date(NOW + startOffsetMin * MIN).toISOString(),
  ends_at: new Date(NOW + (startOffsetMin + 20) * MIN).toISOString(),
  completed_at: new Date(NOW + (startOffsetMin + minutes) * MIN).toISOString(),
  status: "completed",
  mode: "classic",
  minutes: 20,
  task_id: "golden:t1",
  ...extra,
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("paper and screen minutes", () => {
  it("adds Golden sessions as paper time, capping a forgotten self-timed one", () => {
    const rows = [
      session(-60, 20),
      session(-200, 20, { task_id: "free-timer" }),
      session(-24 * 60 * 3, 300, { mode: "stopwatch", minutes: 0 }),
    ];
    expect(paperMsByDay(rows, NOW)).toEqual({ "2026-12-02": 20 * MIN, "2026-11-29": 40 * MIN });
    expect(lastSevenDays("2026-12-02")).toEqual([
      "2026-12-02", "2026-12-01", "2026-11-30", "2026-11-29", "2026-11-28", "2026-11-27", "2026-11-26",
    ]);
  });

  it("counts a countdown session with a paper mission as paper time", () => {
    const rows = [session(-60, 20, { task_id: "mission:doc-tom-tat" }), session(-200, 20, { task_id: "free-timer" })];
    expect(paperMsByDay(rows, NOW)).toEqual({ "2026-12-02": 20 * MIN });
  });

  it("shows today's two numbers and the last seven days", () => {
    localStorage.setItem(APP_TIME_KEY, JSON.stringify({ "2026-12-02": 12 * MIN, "2026-11-30": 30 * MIN, "2026-11-01": 99 * MIN }));
    render(<PaperScreen sessions={[session(-60, 20), session(-24 * 60 * 2, 18)]} now={NOW} />);
    const [paper, screenMin] = screen.getAllByRole("definition").map((d) => d.textContent);
    expect([paper, screenMin]).toEqual(["20 phút", "12 phút"]);
    expect(screen.getByText("7 ngày qua: 38 phút trên giấy, 42 phút trên màn hình.")).toBeTruthy();
  });
});
