import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DetoxPage from "./DetoxPage";
import FamilyPage from "../family/FamilyPage";
import Survey from "../research/Survey";
import {
  emptyResearch,
  grantConsent,
  readResearch,
  registerDetox,
  writeResearch,
} from "../research/store";

const HOUR = 3_600_000;
const join = () => writeResearch(grantConsent(emptyResearch(), Date.now(), { guardianForm: true }));
const inRouter = (node: React.ReactNode) => render(<MemoryRouter>{node}</MemoryRouter>);

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Popcorn Brain Detox page", () => {
  it("asks the student to join before anything is saved", () => {
    inRouter(<DetoxPage />);
    expect(screen.getByRole("heading", { name: "Chiến dịch POPCORN BRAIN DETOX" })).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "Đến trang tham gia nghiên cứu" })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /Đăng ký 24 giờ/ })).toBeNull();
  });

  it("runs a 24-hour challenge with journal lines and an early stop", () => {
    join();
    inRouter(<DetoxPage />);
    fireEvent.click(screen.getByRole("button", { name: /Đăng ký 24 giờ/ }));
    expect(readResearch().detox).toHaveLength(1);
    // Starting now shows the countdown at once, not "upcoming" until the next clock tick.
    expect(screen.getByRole("progressbar", { name: "Tiến độ 24 giờ" })).toBeTruthy();
    expect(screen.getByText("24 giờ 0 phút")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Hủy đăng ký" })).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: /Nhật ký trải nghiệm/ }), {
      target: { value: "Đọc sách cùng bố" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ghi" }));
    expect(readResearch().detox[0].notes.map((n) => n.text)).toEqual(["Đọc sách cùng bố"]);
    fireEvent.click(screen.getByRole("button", { name: "Em dừng thử thách sớm" }));
    // Stopping early can only be recorded as not completed.
    expect(screen.queryByRole("radio", { name: /hoàn thành trọn vẹn/ })).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Quên tắt thông báo ứng dụng" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu kết quả" }));
    expect(readResearch().detox[0].outcome).toMatchObject({ result: "not", reasons: ["notifications"] });
    expect(screen.getByRole("table", { name: /hoàn thành trọn vẹn: 0/ })).toBeTruthy();
    // A new challenge can be registered once the result is saved.
    expect(screen.getByRole("button", { name: /Đăng ký 24 giờ/ })).toBeTruthy();
  });

  it("records a full completion after the 24 hours", () => {
    const start = Date.now() - 25 * HOUR;
    writeResearch(registerDetox(grantConsent(emptyResearch(), start - HOUR), start, start));
    inRouter(<DetoxPage />);
    expect(screen.getByText(/Đã đủ 24 giờ/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Lưu kết quả" }));
    expect(readResearch().detox[0].outcome?.result).toBe("done");
  });

  it("saves a deep-reading session and flags lengths outside 20–30 minutes", () => {
    join();
    inRouter(<DetoxPage />);
    const reading = screen.getByRole("heading", { name: /Deep Reading Journal/ }).closest("section")!;
    const form = within(reading);
    fireEvent.change(form.getByRole("textbox", { name: "Tên sách" }), { target: { value: "Hoàng tử bé" } });
    fireEvent.change(form.getByLabelText("Kết thúc"), { target: { value: "15:45" } });
    expect(form.getByText(/phiên này dài 45 phút/)).toBeTruthy();
    fireEvent.click(form.getByRole("checkbox", { name: /kể lại cảm nhận/ }));
    fireEvent.click(form.getByRole("button", { name: /Lưu vào Deep Reading Journal/ }));
    expect(readResearch().reading[0]).toMatchObject({ book: "Hoàng tử bé", minutes: 45, shared: true });
    expect(form.getByText("Đạt 20–30 phút")).toBeTruthy();
    fireEvent.click(form.getByRole("button", { name: "Xóa phiên đọc “Hoàng tử bé”" }));
    expect(readResearch().reading).toHaveLength(0);
  });
});

describe("Ba nhà đồng hành page", () => {
  it("shows the family rules word for word and records the paper forms", () => {
    join();
    const openChat = vi.fn();
    inRouter(<FamilyPage openChat={openChat} />);
    expect(screen.getByText("Không vừa ăn vừa xem điện thoại.")).toBeTruthy();
    expect(screen.getByText("Có sự đồng hành, làm gương và nhắc nhở của cha mẹ.")).toBeTruthy();
    expect(screen.getByText(/BỚT LƯỚT – TĂNG TẬP TRUNG – SỐNG TRỌN TỪNG KHOẢNH KHẮC!/)).toBeTruthy();

    fireEvent.click(screen.getByRole("checkbox", { name: "Gia đình em đã ký bản giấy Quy tắc gia đình số" }));
    expect(readResearch().family.rulesSignedAt).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Em đã ký bản cam kết giấy/ }));
    expect(screen.getByRole("alert").textContent).toMatch(/thời gian/);
    fireEvent.click(screen.getByRole("radio", { name: "Trong học kì I" }));
    fireEvent.click(screen.getByRole("button", { name: /Em đã ký bản cam kết giấy/ }));
    expect(readResearch().family).toMatchObject({ pledgePeriod: "semester1" });
    fireEvent.click(screen.getByRole("radio", { name: "Trong cả năm học 2026 – 2027" }));
    expect(readResearch().family.pledgePeriod).toBe("schoolYear");

    const tools = screen.getAllByRole("checkbox", { name: "Gia đình em đang dùng" });
    expect(tools).toHaveLength(4);
    fireEvent.click(tools[1]);
    expect(readResearch().family.tools).toEqual(["screenTime"]);

    fireEvent.click(screen.getByRole("button", { name: "Lập kế hoạch với Chatbot" }));
    expect(openChat).toHaveBeenCalledOnce();
  });

  it("keeps the texts readable without joining and records nothing", () => {
    inRouter(<FamilyPage />);
    expect(screen.getByRole("heading", { level: 2, name: "Cam kết học tập tập trung" })).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Lập kế hoạch với Chatbot" })).toBeNull();
    expect(readResearch().consent.granted).toBe(false);
  });
});

describe("survey form", () => {
  it("saves both rounds and compares them", () => {
    join();
    inRouter(<Survey />);
    const choose = (pattern: RegExp) => fireEvent.click(screen.getByRole("radio", { name: pattern }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu phiếu khảo sát" }));
    expect(screen.getByRole("alert").textContent).toMatch(/4 câu/);
    choose(/Đã nghe nhưng chưa hiểu rõ/);
    choose(/Từ 2 đến dưới 3 giờ/);
    choose(/^C\. Bình thường/);
    choose(/Chưa thực hiện biện pháp nào/);
    const score = screen.getByRole("textbox", { name: /Điểm bài kiểm tra/ });
    fireEvent.change(score, { target: { value: "abc" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu phiếu khảo sát" }));
    expect(screen.getByRole("alert").textContent).toMatch(/cần là một số/);
    // A decimal comma, as written in Vietnamese, is kept.
    fireEvent.change(score, { target: { value: "4,5" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu phiếu khảo sát" }));
    expect(readResearch().surveys[0]).toMatchObject({
      round: "pre",
      answers: { awareness: "B", entertainment: "C", focus: "C", measures: "D" },
      quizScore: 4.5,
    });
    fireEvent.click(screen.getByRole("tab", { name: /Lần 2/ }));
    choose(/Đã tìm hiểu và hiểu khá rõ/);
    choose(/Dưới 1 giờ/);
    choose(/^B\. Tốt/);
    choose(/Đã thực hiện thường xuyên/);
    choose(/Chatbot giúp em chia nhỏ nhiệm vụ/);
    fireEvent.click(screen.getByRole("button", { name: "Lưu phiếu khảo sát" }));
    expect(readResearch().surveys[1]).toMatchObject({ round: "post", chatbotHelpful: "yes", quizScore: null });
    const table = screen.getByRole("table", { name: "So sánh hai lần khảo sát" });
    expect(within(table).getByText("A. Dưới 1 giờ")).toBeTruthy();
  });
});
