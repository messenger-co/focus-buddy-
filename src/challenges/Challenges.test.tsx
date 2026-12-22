import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Challenges from "./Challenges";
import { CHALLENGES } from "./challenges";
import { loadRun, newRun, saveRun, saveScore } from "./run";

const card = (id: string) => CHALLENGES.find((c) => c.id === id)!;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const press = (name: string | RegExp) => fireEvent.click(button(name));
/** The deck moves only when motion is on; a card is then there at once. */
const withoutMotion = () =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  withoutMotion();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("20 phút thử thách", () => {
  it("draws a card at random and starts it", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    render(<Challenges />);
    press("Rút một thẻ");
    const first = CHALLENGES[0];
    expect(screen.getByRole("heading", { level: 2, name: first.title })).toBeTruthy();
    // Another draw never gives the same card again.
    press("Rút thẻ khác");
    expect(screen.getByRole("heading", { level: 2, name: CHALLENGES[1].title })).toBeTruthy();
    const table = screen.getByRole("region", { name: CHALLENGES[1].title });
    fireEvent.click(within(table).getByRole("button", { name: "Bắt đầu 20 phút" }));
    expect(screen.getByRole("heading", { level: 1, name: CHALLENGES[1].title })).toBeTruthy();
    expect(screen.getByRole("timer").textContent).toBe("20:00");
  });

  it("shuffles the pile before a card comes forward", () => {
    vi.unstubAllGlobals();
    vi.spyOn(Math, "random").mockReturnValue(0);
    render(<Challenges />);
    press("Rút một thẻ");
    expect((button("Rút một thẻ") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("heading", { level: 2, name: CHALLENGES[0].title })).toBeNull();
    vi.advanceTimersByTime(1200);
    vi.useRealTimers();
    return screen.findByRole("heading", { level: 2, name: CHALLENGES[0].title });
  });

  it("hangs all 11 cards on the wall, and opens one with its scenario", () => {
    saveScore("phong-chay", 6);
    render(<Challenges />);
    const wall = within(screen.getByRole("region", { name: "Tự chọn một thẻ" }));
    const own = card("phong-chay");
    for (const c of CHALLENGES) expect(wall.getByText(c.title)).toBeTruthy();
    expect(wall.getByText("Đã làm 1/11 thẻ")).toBeTruthy();
    expect(wall.getAllByText(/^Cao nhất/)).toHaveLength(1);

    fireEvent.click(wall.getByText(card("an-toan-mang").title));
    let open = screen.getByRole("dialog", { name: card("an-toan-mang").title });
    expect(within(open).getByText(card("an-toan-mang").scenario)).toBeTruthy();
    expect(within(open).getByRole("button", { name: "Bắt đầu 20 phút" })).toBe(document.activeElement);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(wall.getByText(own.title));
    open = screen.getByRole("dialog", { name: own.title });
    fireEvent.click(within(open).getByRole("button", { name: "Đóng thẻ" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(wall.getByText(own.title));
    fireEvent.click(screen.getByRole("button", { name: "Làm lại 20 phút" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: own.title })).toBeTruthy();
  });

  it("draws a card from the last place on the wall too", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    render(<Challenges />);
    fireEvent.click(screen.getByText("Để app rút giúp em"));
    expect(screen.getByRole("heading", { level: 2, name: CHALLENGES[0].title })).toBeTruthy();
  });

  it("has a picture for every card", () => {
    render(<Challenges />);
    const pictures = [...document.querySelectorAll(".ch-wall .cc svg")];
    expect(pictures).toHaveLength(CHALLENGES.length);
    for (const svg of pictures) expect(svg.children.length).toBeGreaterThan(1);
  });

  it("follows the time plan and hints at the next question", () => {
    const plan = card("hanh-tinh-xanh");
    const now = Date.now();
    saveRun({ ...newRun(plan.id, now), step: 1 });
    render(<Challenges />);
    const parts = within(screen.getByRole("list", { name: "Phân bổ thời gian 20 phút" })).getAllByRole("listitem");
    const at = () => parts.findIndex((li) => li.getAttribute("aria-current") === "step");
    expect(at()).toBe(0);
    cleanup();
    saveRun({ ...newRun(plan.id, now - 9 * 60_000), step: 1 });
    render(<Challenges />);
    expect(
      within(screen.getByRole("list", { name: "Phân bổ thời gian 20 phút" }))
        .getAllByRole("listitem")
        .findIndex((li) => li.getAttribute("aria-current") === "step"),
    ).toBe(2);
    press("Theo gợi ý thời gian, giờ nên sang Câu 3");
    expect(screen.getByRole("heading", { name: plan.questions[2].prompt })).toBeTruthy();
  });

  it("stops the clock while paused", () => {
    saveRun({ ...newRun("hanh-tinh-xanh", Date.now() - 60_000), step: 1 });
    render(<Challenges />);
    press("Tạm dừng");
    expect(screen.getByRole("heading", { name: "Đang tạm dừng" })).toBeTruthy();
    vi.setSystemTime(Date.now() + 5 * 60_000);
    press("Làm tiếp");
    expect(screen.getByRole("timer").textContent).toBe("19:00");
  });

  it("asks before a written answer is dropped", () => {
    saveRun({ ...newRun("hanh-tinh-xanh", Date.now()), step: 1 });
    render(<Challenges />);
    fireEvent.change(screen.getByRole("textbox", { name: "Câu trả lời của em" }), { target: { value: "Phân loại rác" } });
    press("Chọn thẻ khác");
    const ask = screen.getByRole("group", { name: "Bỏ bài đang làm?" });
    fireEvent.click(within(ask).getByRole("button", { name: "Làm tiếp" }));
    expect(loadRun()?.answers[0]).toBe("Phân loại rác");
    press("Chọn thẻ khác");
    press("Bỏ bài");
    expect(loadRun()).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "20 phút thử thách" })).toBeTruthy();
  });

  it("goes from the scenario through the questions to a score the student gives", () => {
    const openChat = vi.fn();
    const plan = card("hanh-trinh-an-toan");
    saveRun(newRun(plan.id, Date.now() - 6 * 60_000));
    render(<Challenges openChat={openChat} />);
    expect(screen.getByText(plan.scenario)).toBeTruthy();
    press("Đọc xong, sang Câu 1");
    fireEvent.change(screen.getByRole("textbox", { name: "Câu trả lời của em" }), {
      target: { value: "Đi hàng một, không dùng điện thoại" },
    });
    expect(screen.getByText(/Em đã viết 7 từ\./)).toBeTruthy();
    press("Sang Câu 2");
    expect(button("Câu 1, đã viết")).toBeTruthy();
    press("Nộp bài sớm");

    expect(screen.getByRole("heading", { level: 1, name: "Tự chấm bài của em" })).toBeTruthy();
    expect(screen.getByText("Đi hàng một, không dùng điện thoại")).toBeTruthy();
    expect(screen.getByText(plan.questions[0].rubric)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Xem kết quả" })).toBeNull();
    for (const [i, mark] of [2, 1, 0, 2, 1].entries()) {
      expect(screen.getByRole("heading", { level: 2, name: plan.questions[i].prompt })).toBeTruthy();
      press(`${mark} điểm`);
      expect(button(`${mark} điểm`).getAttribute("aria-pressed")).toBe("true");
      fireEvent.click(i < 4 ? button(`Câu ${i + 2}`) : button("Xem kết quả"));
    }

    expect(screen.getByText("Em tự chấm 6/10 điểm.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Em viết được 1/5 câu trong 6 phút" })).toBeTruthy();
    expect(screen.getByText(/không phải điểm do AI chấm/)).toBeTruthy();
    press("Có, đôi lúc");
    expect(screen.getByRole("status").textContent).toContain("tắt thông báo trước khi bắt đầu");
    fireEvent.click(within(screen.getByRole("group", { name: "Em tập trung ở mức nào?" })).getByRole("button", { name: "4" }));
    expect(loadRun()).toMatchObject({ distracted: true, focusRating: 4 });
    fireEvent.change(screen.getByRole("textbox", { name: "Em sẽ xử lí thế nào?", hidden: true }), {
      target: { value: "Khuyên bạn dừng xe" },
    });
    expect(loadRun()?.followUpAnswer).toBe("Khuyên bạn dừng xe");
    expect(button("Nhờ Trợ lý AI nhận xét")).toBeTruthy();

    press("Lưu điểm, chọn thẻ mới");
    expect(JSON.parse(localStorage.getItem("focus-buddy-golden-scores-v1")!)).toEqual({ [plan.id]: { best: 6, attempts: 1 } });
    expect(screen.getByText("Đã làm 1/11 thẻ")).toBeTruthy();
  });

  it("does not save a score when questions are left unmarked", () => {
    saveRun({ ...newRun("hanh-tinh-xanh", Date.now()), phase: "review", marks: [2, 0, 0, 0, 0], marked: [true, false, false, false, false] });
    render(<Challenges />);
    expect(screen.queryByRole("button", { name: "Nhờ Trợ lý AI nhận xét" })).toBeNull();
    press("Chọn thẻ khác");
    expect(localStorage.getItem("focus-buddy-golden-scores-v1")).toBeNull();
  });

  it("shows the principles, the motto and the safety note where a card has them", () => {
    const safe = card("ranh-gioi-an-toan");
    saveRun(newRun(safe.id, Date.now()));
    render(<Challenges />);
    expect(screen.getByText(safe.safety!).textContent).toContain("gọi 111");
    cleanup();
    saveRun({ ...newRun(safe.id, Date.now()), phase: "review", step: 5, marked: [true, true, true, true, true] });
    render(<Challenges />);
    expect(screen.getByText(safe.motto!)).toBeTruthy();
    for (const line of safe.followUp!.principles!) expect(screen.getByText(line)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Nhờ Trợ lý AI nhận xét" })).toBeNull();
  });

  it("opens a review saved before questions were marked one at a time", () => {
    localStorage.setItem(
      "focus-buddy-golden-challenge-v1",
      JSON.stringify({ id: "phong-chay", startedAt: Date.now(), phase: "review", answers: ["a", "", "", "", ""], marks: [2, 0, 1, 0, 0], focusRating: 3 }),
    );
    render(<Challenges />);
    expect(button("Câu 1, 2 điểm")).toBeTruthy();
    expect(button("Câu 2, chưa chấm")).toBeTruthy();
    expect(button("Câu 3, 1 điểm")).toBeTruthy();
  });
});
