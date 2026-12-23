import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProgressReflection from "./ProgressReflection";
import { addGolden, emptyResearch, grantConsent, writeResearch, type ResearchData } from "./store";
import type { FocusSession } from "../state";
import { lights } from "./lights";

const NOW = Date.parse("2026-12-22T09:00:00Z");
const show = (clock?: FocusSession[]) =>
  render(
    <MemoryRouter initialEntries={["/hanh-trinh"]}>
      <ProgressReflection now={NOW} clock={clock} />
    </MemoryRouter>,
  );
/** A countdown the clock has kept: 20 minutes that began at the given time. */
const timed = (id: string, started_at: string, more: Partial<FocusSession> = {}): FocusSession => {
  const ends_at = new Date(Date.parse(started_at) + 20 * 60_000).toISOString();
  return { id, started_at, ends_at, status: "completed", completed_at: ends_at, mode: "classic", minutes: 20, ...more };
};
const session = (data: ResearchData, date: string, distractions = 0) =>
  addGolden(data, {
    date,
    startedAt: `${date}T08:00:00.000Z`,
    taskId: "doc-tom-tat",
    taskType: "doc-hieu",
    selectedBy: "recommended",
    aiPersonalized: false,
    plannedMinutes: 20,
    focusedMinutes: 20,
    pausedMinutes: 0,
    endedEarly: false,
    completion: "done",
    distractions,
    focusRating: 4,
    feedbackSource: "rules",
  });
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Tiến trình", () => {
  it("tells a student who has not joined what will appear, and the one next step", () => {
    show();
    expect(screen.getByRole("heading", { level: 1, name: "Tiến trình của em" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Mỗi phiên 20 phút thắp sáng một chiếc đèn trên sông" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Tìm hiểu và tham gia" }).getAttribute("href")).toBe("/nghien-cuu");
    // Nothing to look back at, so the arrows stay off.
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Xem 7 ngày trước đó" }).disabled).toBe(true);
  });

  it("counts the last seven days, opens a day, and turns back a week", () => {
    let data = session(grantConsent(emptyResearch()), "2026-12-12", 4);
    data = session(data, "2026-12-20", 2);
    data = session(data, "2026-12-21");
    writeResearch(session(data, "2026-12-21", 1));
    show();
    expect(screen.getByRole("heading", { name: "7 ngày qua, em đã ngồi 3 phiên" })).toBeTruthy();
    expect(screen.getByText("Tổng 60 phút, 3 lần xao nhãng.")).toBeTruthy();
    // The latest day with something on it is open first.
    expect(screen.getByRole("heading", { name: "Thứ Hai, 21/12" })).toBeTruthy();
    expect(screen.getByText("2 phiên, ngồi 40 phút, 1 lần xao nhãng")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Thứ Ba 22/12, không có phiên" }));
    expect(screen.getByText("Hôm nay em chưa ghi gì.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Xem 7 ngày trước đó" }));
    expect(screen.getByRole("heading", { name: "Từ 09/12 đến 15/12, em đã ngồi 1 phiên" })).toBeTruthy();
    expect(screen.getByText("1 phiên, ngồi 20 phút, 4 lần xao nhãng")).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Xem 7 ngày trước đó" }).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Xem 7 ngày sau đó" }));
    expect(screen.getByRole("heading", { name: "7 ngày qua, em đã ngồi 3 phiên" })).toBeTruthy();
  });

  it("lights a lantern for a session that was only timed, before the student has joined", () => {
    show([timed("a", "2026-12-22T08:00:00.000Z")]);
    expect(screen.getByRole("heading", { name: "7 ngày qua, em đã ngồi 1 phiên" })).toBeTruthy();
    expect(screen.getByText("Tổng 20 phút.")).toBeTruthy();
    expect(screen.getByText("1 phiên tự bấm giờ, 20 phút")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Thứ Ba 22/12, 1 phiên" })).toBeTruthy();
  });

  it("counts a guided session once, though the clock keeps it too", () => {
    const data = session(grantConsent(emptyResearch()), "2026-12-21", 2);
    const guided = timed("b", "2026-12-21T08:00:00.000Z", { task_id: "golden:doc-tom-tat" });
    const own = timed("c", "2026-12-21T10:00:00.000Z");
    const gone = timed("d", "2026-12-21T11:00:00.000Z", { status: "cancelled", completed_at: null });
    const instant = timed("e", "2026-12-21T12:00:00.000Z", { completed_at: "2026-12-21T12:00:20.000Z" });
    expect(lights(data, [guided, own, gone, instant]).map((l) => [l.minutes, l.share, l.lost])).toEqual([
      [20, 1, 2],
      [20, 1, null],
    ]);
    writeResearch(data);
    show([guided, own, gone, instant]);
    expect(screen.getByRole("heading", { name: "7 ngày qua, em đã ngồi 2 phiên" })).toBeTruthy();
    expect(screen.getByText("Tổng 40 phút. Phiên có hướng dẫn: 2 lần xao nhãng.")).toBeTruthy();
  });

  it("keeps a notebook page a day in this browser", () => {
    localStorage.setItem("focus-buddy-journal-v3", JSON.stringify({ "2026-12-20": "Hàm số bậc nhất" }));
    show();
    const notes = within(screen.getByRole("region", { name: "Vở ghi của em" }));
    fireEvent.change(notes.getByRole("textbox"), { target: { value: "  Đọc chậm lại thì nhớ lâu hơn " } });
    fireEvent.click(notes.getByRole("button", { name: "Lưu trang này" }));
    expect(notes.getByRole("status").textContent).toBe("Đã lưu trang này.");
    expect(Object.values(JSON.parse(localStorage.getItem("focus-buddy-journal-v3")!))).toEqual(["Hàm số bậc nhất", "Đọc chậm lại thì nhớ lâu hơn"]);
    expect(notes.getByRole("heading", { name: "2 trang đã viết" })).toBeTruthy();
    fireEvent.click(notes.getByRole("button", { name: /20\/12\/2026/ }));
    expect(notes.getByRole<HTMLTextAreaElement>("textbox").value).toBe("Hàm số bậc nhất");
    fireEvent.click(notes.getByRole("button", { name: "Xóa trang" }));
    expect(notes.getByRole("heading", { name: "1 trang đã viết" })).toBeTruthy();
  });
});
