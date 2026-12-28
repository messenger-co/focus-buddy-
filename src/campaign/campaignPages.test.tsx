import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DetoxPage from "./DetoxPage";
import FamilyPage from "../family/FamilyPage";
import ResearchPage from "../research/ResearchPage";
import {
  emptyResearch,
  grantConsent,
  readResearch,
  registerDetox,
  writeResearch,
} from "../research/store";

const HOUR = 3_600_000;
const join = () => writeResearch(grantConsent(emptyResearch(), Date.now(), { guardianForm: true }));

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
    expect(screen.getByRole("link", { name: "Tham gia nghiên cứu" }).getAttribute("href")).toBe("/nghien-cuu#tham-gia");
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
  it("keeps a score typed the moment its question appears", async () => {
    join();
    render(
      <MemoryRouter initialEntries={["/nghien-cuu#khao-sat"]}>
        <ResearchPage />
      </MemoryRouter>,
    );
    // The page moves the focus to a new question just after showing it. Typing in
    // that same instant must not be undone when React settles the field again.
    const typed = new Promise<void>((done) => {
      const watch = new MutationObserver(() => {
        const score = screen.queryByRole("textbox", { name: /Điểm/ });
        if (!score) return;
        watch.disconnect();
        fireEvent.change(score, { target: { value: "7,5" } });
        done();
      });
      watch.observe(document.body, { childList: true, subtree: true });
    });
    for (const [answer, next] of [
      ["Đã nghe nhưng chưa hiểu rõ", /Thời gian em sử dụng/],
      ["Dưới 1 giờ", /khả năng tập trung/],
      ["Tốt", /chủ động thực hiện/],
      ["Đã thực hiện thường xuyên", /bài kiểm tra/],
    ] as const) {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(`${answer}$`) }));
      await screen.findByRole("heading", { name: next });
    }
    await typed;
    expect((screen.getByRole("textbox", { name: /Điểm/ }) as HTMLInputElement).value).toBe("7,5");
  });

  it("asks one question at a time, saves both rounds and compares them", async () => {
    join();
    render(
      <MemoryRouter initialEntries={["/nghien-cuu#khao-sat"]}>
        <ResearchPage />
      </MemoryRouter>,
    );
    /** Pick an answer, then wait for the next question to slide in. */
    const choose = async (answer: string, next: RegExp) => {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(`${answer}$`) }));
      expect(await screen.findByRole("heading", { name: next })).toBeTruthy();
    };
    expect(screen.getByRole("heading", { name: /Mức độ nhận biết/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Lưu phiếu khảo sát" })).toBeNull();
    await choose("Đã nghe nhưng chưa hiểu rõ", /Thời gian em sử dụng thiết bị số/);
    // Nothing is stored until the sheet is saved, and an answer can be changed.
    expect(readResearch().surveys).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Câu trước" }));
    expect(screen.getByRole("button", { name: /Đã nghe nhưng chưa hiểu rõ/ }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Câu tiếp" }));
    await choose("Từ 2 đến dưới 3 giờ", /khả năng tập trung/);
    await choose("Bình thường", /chủ động thực hiện các biện pháp/);
    await choose("Chưa thực hiện biện pháp nào", /bài kiểm tra/);
    const score = screen.getByRole("textbox", { name: /Điểm/ });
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
    expect(screen.getByRole("heading", { name: "Đã lưu khảo sát lần 1" })).toBeTruthy();

    // The same questions on the same day say nothing about seven weeks, so it asks first.
    fireEvent.click(screen.getByRole("button", { name: "Lần 2" }));
    expect(screen.getByRole("group", { name: "Khảo sát lần 2 để dành cho cuối đợt" }).textContent).toContain("Em vừa làm lần 1 hôm nay");
    expect(screen.queryByRole("button", { name: /Đã tìm hiểu và hiểu khá rõ$/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Thầy cô bảo em làm bây giờ" }));
    await choose("Đã tìm hiểu và hiểu khá rõ", /Thời gian em sử dụng thiết bị số/);
    await choose("Dưới 1 giờ", /khả năng tập trung/);
    await choose("Tốt", /chủ động thực hiện các biện pháp/);
    await choose("Đã thực hiện thường xuyên", /Chatbot AI/);
    await choose("Có, Chatbot giúp em chia nhỏ nhiệm vụ", /bài kiểm tra/);
    fireEvent.click(screen.getByRole("button", { name: "Lưu phiếu khảo sát" }));
    expect(readResearch().surveys[1]).toMatchObject({ round: "post", chatbotHelpful: "yes", quizScore: null });
    // Both answers stand side by side.
    const time = screen.getByText(/Thời gian em sử dụng thiết bị số/).closest("div")!;
    expect(time.textContent).toMatch(/Lần 1Từ 2 đến dưới 3 giờ.*Lần 2Dưới 1 giờ/);
    // Nine answers, each shown for 0.42 s before the page turns: about 4 s before any work is done.
  }, 20_000);
});
