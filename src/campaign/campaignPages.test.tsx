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
  const open = (tab: "day" | "read" = "day") =>
    render(
      <MemoryRouter initialEntries={[tab === "read" ? "/popcorn-detox#doc-sau" : "/popcorn-detox"]}>
        <DetoxPage />
      </MemoryRouter>,
    );

  it("asks the student to join before anything is saved, on both activities", () => {
    open();
    expect(screen.getByRole("heading", { level: 1, name: "Popcorn Brain Detox" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Tham gia nghiên cứu" }).getAttribute("href")).toBe("/nghien-cuu");
    expect(screen.queryByRole("button", { name: /Đăng ký 24 giờ/ })).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "Đọc sâu" }));
    expect(screen.getByRole("heading", { level: 2, name: "Nhật ký đọc sâu" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Tham gia nghiên cứu" })).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(readResearch().consent.granted).toBe(false);
  });

  it("runs a 24-hour challenge with journal lines and an early stop", () => {
    join();
    open();
    fireEvent.click(screen.getByRole("button", { name: /Đăng ký 24 giờ/ }));
    expect(readResearch().detox).toHaveLength(1);
    // Starting now shows the countdown at once, not "upcoming" until the next clock tick.
    const progress = screen.getByRole("progressbar", { name: "Tiến độ 24 giờ" });
    expect(progress.getAttribute("aria-valuetext")).toBe("Còn 24 giờ 0 phút");
    expect(screen.queryByRole("button", { name: "Hủy đăng ký" })).toBeNull();
    const note = screen.getByRole("textbox", { name: /đang làm gì thay cho lướt/ });
    fireEvent.change(note, { target: { value: "Đọc sách cùng bố" } });
    fireEvent.click(screen.getByRole("button", { name: "Phụ bố mẹ" }));
    fireEvent.click(screen.getByRole("button", { name: "Ghi" }));
    expect(readResearch().detox[0].notes.map((n) => n.text)).toEqual(["Đọc sách cùng bố, phụ bố mẹ"]);
    expect(within(screen.getByRole("list", { name: "Nhật ký của em" })).getByText("Đọc sách cùng bố, phụ bố mẹ")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Em dừng thử thách sớm" }));
    // Stopping early can only be recorded as not completed.
    expect(screen.queryByRole("radio")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Quên tắt thông báo ứng dụng" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu kết quả" }));
    expect(readResearch().detox[0].outcome).toMatchObject({ result: "not", reasons: ["notifications"] });
    expect(screen.getByText(/^Đã lưu kết quả\. Lần sau, tắt thông báo trước khi bắt đầu/)).toBeTruthy();
    expect(screen.getByText("Em đã tham gia 1 lần, 0 lần làm trọn 24 giờ.")).toBeTruthy();
    expect(screen.getByText("Dừng sau 0 giờ")).toBeTruthy();
    // A new challenge can be registered once the result is saved.
    expect(screen.getByRole("button", { name: /Đăng ký 24 giờ/ })).toBeTruthy();
  });

  it("can be put off to a later time and cancelled", () => {
    join();
    open();
    fireEvent.click(screen.getByRole("button", { name: "Sáng mai, 6:00" }));
    fireEvent.click(screen.getByRole("button", { name: /Đăng ký 24 giờ/ }));
    const start = new Date(readResearch().detox[0].startAt);
    expect([start.getHours(), start.getMinutes()]).toEqual([6, 0]);
    expect(start.getTime()).toBeGreaterThan(Date.now());
    fireEvent.click(screen.getByRole("button", { name: "Hủy đăng ký" }));
    expect(readResearch().detox).toHaveLength(0);
  });

  it("records a full completion after the 24 hours, only once an answer is chosen", () => {
    const start = Date.now() - 25 * HOUR;
    writeResearch(registerDetox(grantConsent(emptyResearch(), start - HOUR), start, start));
    open();
    expect(screen.getByRole("heading", { name: "Đã đủ 24 giờ" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Lưu kết quả" }));
    expect(screen.getByRole("alert").textContent).toMatch(/chọn một kết quả/);
    expect(readResearch().detox[0].outcome).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Em đã làm trọn 24 giờ" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu kết quả" }));
    expect(readResearch().detox[0].outcome?.result).toBe("done");
    expect(screen.getByText("Em đã tham gia 1 lần, 1 lần làm trọn 24 giờ.")).toBeTruthy();
  });

  it("saves a deep-reading session, flags lengths outside 20–30 minutes and asks before deleting", () => {
    join();
    open("read");
    fireEvent.click(screen.getByRole("button", { name: "Cất vào kệ sách" }));
    expect(screen.getByRole("alert").textContent).toMatch(/tên cuốn sách/);
    fireEvent.change(screen.getByRole("textbox", { name: "Tên sách" }), { target: { value: "Hoàng tử bé" } });
    fireEvent.change(screen.getByLabelText("Bắt đầu lúc"), { target: { value: "15:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Khác" }));
    fireEvent.change(screen.getByLabelText("Đọc xong lúc"), { target: { value: "15:45" } });
    expect(screen.getByText(/Phiên này dài 45 phút/)).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "Em đã kể cuốn này cho bạn bè" }));
    fireEvent.click(screen.getByRole("button", { name: "Cất vào kệ sách" }));
    expect(readResearch().reading[0]).toMatchObject({ book: "Hoàng tử bé", minutes: 45, shared: true });
    expect(screen.getByText(/0 phiên đạt 20–30 phút, 1 phiên em đã kể cho bạn bè/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Phiên đọc “Hoàng tử bé”, 45 phút" }));
    fireEvent.click(screen.getByRole("button", { name: "Xóa phiên đọc “Hoàng tử bé”" }));
    expect(readResearch().reading).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Xóa hẳn" }));
    expect(readResearch().reading).toHaveLength(0);
  });
});

describe("Ba nhà đồng hành page", () => {
  const open = (tab = "", openChat?: () => void) =>
    render(
      <MemoryRouter initialEntries={[`/ba-nha-dong-hanh${tab}`]}>
        <FamilyPage openChat={openChat} />
      </MemoryRouter>,
    );

  it("lights each house as it is pressed and says what its people do", () => {
    open();
    const houses = within(screen.getByRole("group", { name: /^Ba nhà/ }));
    const house = (name: string) => houses.getByRole("button", { name });
    expect(house("Gia đình").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("link", { name: "Nhập mã của con" }).getAttribute("href")).toBe(
      "/ba-nha-dong-hanh/gio-vang-cung-con",
    );
    fireEvent.click(house("Nhà trường"));
    expect(screen.getByText(/Định hướng, hướng dẫn và theo dõi học sinh/)).toBeTruthy();
    expect(screen.getByText("Bấm vào từng nhà để thắp đèn và xem ai làm gì.")).toBeTruthy();
    fireEvent.click(house("Học sinh"));
    expect(screen.getByText(/Tự lập kế hoạch, thực hiện đúng cam kết và tự đánh giá/)).toBeTruthy();
    expect(screen.getByText(/Cả ba nhà đã sáng đèn/)).toBeTruthy();
  });

  it("shows how the shared session works and where to ask", () => {
    const openChat = vi.fn();
    open("", openChat);
    const step = screen.getByRole("button", { name: /Bố mẹ nhập mã/ });
    fireEvent.click(step);
    expect(step.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: /Lập kế hoạch với Chatbot/ }));
    expect(openChat).toHaveBeenCalledOnce();
  });

  it("shows the family rules word for word, never stores the ticks, and records the signed form", () => {
    join();
    open("#quy-tac");
    expect(document.getElementById("quy-tac")).toBeTruthy();
    expect(screen.getByText("Có sự đồng hành, làm gương và nhắc nhở của cha mẹ.")).toBeTruthy();
    expect(screen.getByText(/bớt lướt, tăng tập trung, sống trọn từng khoảnh khắc!/)).toBeTruthy();
    const before = localStorage.length;
    fireEvent.click(screen.getByRole("checkbox", { name: "Không vừa ăn vừa xem điện thoại." }));
    expect(screen.getByRole("status").textContent).toBe("1/10 ô cửa sáng đèn");
    expect(localStorage.length).toBe(before);

    fireEvent.click(screen.getByRole("checkbox", { name: /Gia đình em đã ký bản giấy Quy tắc gia đình số/ }));
    expect(readResearch().family.rulesSignedAt).not.toBeNull();
  });

  it("records the pledge only with a period, and can take it back", () => {
    join();
    open("#cam-ket");
    expect(screen.getByText("Không sử dụng điện thoại, mạng xã hội khi học.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Em đã ký bản cam kết giấy/ }));
    expect(screen.getByRole("alert").textContent).toMatch(/thời gian/);
    fireEvent.click(screen.getByRole("radio", { name: "Trong học kì I" }));
    fireEvent.click(screen.getByRole("button", { name: /Em đã ký bản cam kết giấy/ }));
    expect(readResearch().family).toMatchObject({ pledgePeriod: "semester1" });
    fireEvent.click(screen.getByRole("radio", { name: "Trong cả năm học 2026 – 2027" }));
    expect(readResearch().family.pledgePeriod).toBe("schoolYear");
    fireEvent.click(screen.getByRole("button", { name: "Bỏ ghi nhận" }));
    expect(readResearch().family.pledgeSignedAt).toBeNull();
  });

  it("records which screen-time tools the family uses", () => {
    join();
    open("#cong-cu");
    const tools = screen.getAllByRole("checkbox", { name: "Gia đình em đang dùng" });
    expect(tools).toHaveLength(4);
    fireEvent.click(tools[1]);
    expect(readResearch().family.tools).toEqual(["screenTime"]);
    expect(screen.getByText("Đang dùng")).toBeTruthy();
  });

  it("keeps the texts readable without joining and records nothing", () => {
    open("#cam-ket");
    expect(screen.getByRole("heading", { level: 2, name: "Cam kết học tập tập trung" })).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("button", { name: /Em đã ký/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Tham gia nghiên cứu" })).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Quy tắc" }));
    expect(screen.queryByRole("checkbox", { name: /đã ký bản giấy/ })).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "Công cụ" }));
    expect(screen.getByText("Google Family Link")).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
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
