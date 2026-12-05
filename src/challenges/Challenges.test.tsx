import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import Challenges from "./Challenges";

const MIN = 60_000;

describe("Twenty-minute challenge run", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-05T08:00:00Z"));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("follows the document's time plan, labels skills and offers the follow-up after review", () => {
    const openChat = vi.fn();
    render(<Challenges openChat={openChat} />);
    expect(screen.getByText(/11 thử thách liên môn/)).toBeTruthy();

    const cards = screen.getAllByRole("button", { name: "Bắt đầu thử thách" });
    fireEvent.click(cards[cards.length - 1]);

    expect(screen.getByRole("heading", { level: 1, name: "Não bỏng ngô – Lấy lại sự tập trung" })).toBeTruthy();
    expect(screen.getByText("20 PHÚT THỬ THÁCH · SỐ 11")).toBeTruthy();
    expect(screen.getByText("Câu 4 · Kĩ năng tự điều chỉnh")).toBeTruthy();
    const plan = screen.getByRole("list", { name: "Phân bổ thời gian 20 phút" });
    expect(plan.querySelector("[aria-current=step]")?.textContent).toContain("Đọc tình huống");

    // 3 minutes reading + 5 minutes for questions 1–2: at minute 9 the clock is in the part for question 3.
    act(() => {
      vi.advanceTimersByTime(9 * MIN);
    });
    expect(plan.querySelector("[aria-current=step]")?.textContent).toContain("Câu 3");

    fireEvent.click(screen.getByRole("button", { name: /Nộp bài sớm/ }));
    expect(screen.queryByRole("list", { name: "Phân bổ thời gian 20 phút" })).toBeNull();
    expect(screen.getByText(/Giảm lướt vô thức – Tăng trải nghiệm thực/)).toBeTruthy();
    expect(screen.getByText(/Em đang đọc sách được 5 phút/)).toBeTruthy();
    expect(screen.getByText(/trong 09:00 phút/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Có, đôi lúc" }));
    expect(screen.getByRole("button", { name: "Có, đôi lúc" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Nhờ Trợ lý AI nhận xét" })).toBeTruthy();
  });

  it("shows the safety note for sensitive topics", () => {
    render(<Challenges />);
    const cards = screen.getAllByRole("button", { name: "Bắt đầu thử thách" });
    fireEvent.click(cards[6]);
    expect(screen.getByRole("heading", { level: 1, name: "Ranh giới an toàn – Bảo vệ chính mình" })).toBeTruthy();
    expect(screen.getByText(/gọi 111/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Nhờ Trợ lý AI nhận xét" })).toBeNull();
  });
});
