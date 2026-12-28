import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  addGolden,
  emptyResearch,
  grantConsent,
  RESEARCH_KEY,
  type GoldenRecord,
  type NewGolden,
} from "../research/store";
import type { FocusSession } from "../state";
import { keepOpenLine, readOpenLine } from "./openLine";
import GoldenHub from "./GoldenHub";

const MIN = 60_000;
const NOW = Date.parse("2026-12-17T09:00:00.000Z");
const golden = (over: Partial<GoldenRecord>): NewGolden => ({
  date: "2026-12-01",
  startedAt: "2026-12-01T08:00:00.000Z",
  taskId: "doc-tom-tat",
  taskType: "doc-hieu",
  selectedBy: "recommended",
  aiPersonalized: false,
  plannedMinutes: 20,
  focusedMinutes: 20,
  pausedMinutes: 0,
  endedEarly: false,
  completion: "done",
  distractions: 0,
  focusRating: 4,
  feedbackSource: "rules",
  ...over,
});
const session = (taskId: string, startedMinAgo: number, minutes: number): FocusSession => ({
  id: `${taskId}-${startedMinAgo}`,
  started_at: new Date(NOW - startedMinAgo * MIN).toISOString(),
  ends_at: new Date(NOW - (startedMinAgo - 20) * MIN).toISOString(),
  completed_at: new Date(NOW - (startedMinAgo - minutes) * MIN).toISOString(),
  status: "completed",
  mode: "classic",
  minutes: 20,
  task_id: taskId,
});

const renderHub = (sessions: FocusSession[] = []) =>
  render(
    <MemoryRouter>
      <GoldenHub sessions={sessions} now={NOW} />
    </MemoryRouter>,
  );
/** Each idea is one card: a scene to try, what it does, where the student stands. */
const card = (title: string) => screen.getByRole("article", { name: title });
const part = (title: string) => card(title).textContent;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("the 5-step session on the countdown page", () => {
  it("shows all seven parts and how to start, before any session", () => {
    renderHub();
    expect(screen.getByRole("link", { name: "Bắt đầu phiên 5 bước" }).getAttribute("href")).toBe("/tap-trung-vang/nhiem-vu");
    expect(screen.getAllByRole("article")).toHaveLength(7);
    expect(part("Dừng giữa câu")).toContain("Chưa có câu nào đang chờ.");
    expect(part("Đếm cơn thèm")).toContain("Chưa có phiên nào nhập số vạch.");
    expect(part("Buddy rút lui")).toContain("Lịch tính từ ngày em làm phiên đầu tiên.");
    expect(part("Giấu đồng hồ")).toContain("Chưa có lần đoán nào.");
    expect(part("Con canh giờ cho bố mẹ")).toContain("mã 4 số");
    expect(part("Giấy và màn hình")).toContain("Hôm nay: 0 phút trên giấy, 0 phút trên màn hình.");
    expect(part("Nộp bằng mã QR")).toContain("Phiếu IVd");
    expect(screen.getByRole("link", { name: "Mở mã QR của em" }).getAttribute("href")).toBe("/nghien-cuu#nop-ma-qr");
    // The page that scans it is for teachers.
    expect(screen.queryByRole("link", { name: "Trang quét của thầy cô" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Xem biểu đồ theo tuần của em" })).toBeNull();
  });

  it("fills each part from the student's own sessions", () => {
    let data = grantConsent(emptyResearch(), NOW - 20 * 86_400_000, { guardianForm: true });
    data = addGolden(data, golden({ date: "2026-12-01", distractions: 3, phoneUrges: 2 }));
    data = addGolden(data, golden({ date: "2026-12-02", startedAt: "2026-12-02T08:00:00.000Z", distractions: 1, phoneUrges: 1 }));
    data = addGolden(data, golden({ date: "2026-12-09", startedAt: "2026-12-09T08:00:00.000Z", phoneUrges: 0, feltMinutes: 15 }));
    localStorage.setItem(RESEARCH_KEY, JSON.stringify(data));
    keepOpenLine("Em nghĩ ông Hai đau vì", session("mission:doc-tom-tat", 60, 20), "Tóm tắt trong 5 câu", NOW);
    // A countdown session with a paper mission is paper time; a free timer is not.
    renderHub([session("mission:doc-tom-tat", 60, 20), session("free-timer", 200, 20)]);

    expect(part("Dừng giữa câu")).toContain("Câu đang chờ em: “Em nghĩ ông Hai đau vì…”");
    expect(part("Đếm cơn thèm")).toContain(
      "Tuần đầu: trung bình 1,5 lần muốn cầm điện thoại mỗi phiên. Tuần thứ 2: 0 lần.",
    );
    expect(screen.getByRole("link", { name: "Xem biểu đồ theo tuần của em" }).getAttribute("href")).toBe("/hanh-trinh#duong-cong-con-them");
    // Week 3 since 1 December: the preparation reminder is off, the clock goes from week 5.
    expect(part("Buddy rút lui")).toContain(
      "Em đang ở tuần thứ 3. App còn giúp: App canh giờ, App gợi ý bài. Từ tuần thứ 5, “App canh giờ” sẽ tắt.",
    );
    expect(part("Giấu đồng hồ")).toContain("Lần gần nhất: em đoán 15 phút, đồng hồ đo 20 phút.");
    expect(part("Giấy và màn hình")).toContain("Hôm nay: 20 phút trên giấy, 0 phút trên màn hình.");
    expect(part("Nộp bằng mã QR")).toContain("Mã QR của em đã sẵn sàng.");
  });

  it("lets the student try every idea, and saves nothing", () => {
    renderHub();
    const tryIt = (title: string) => fireEvent.click(within(card(title)).getByRole("button"));

    for (const words of ["Hết giờ: dừng bút giữa câu", "Hôm sau: mở ra đúng câu đó", "Viết tiếp luôn", "Bấm xem cách làm"]) {
      tryIt("Dừng giữa câu");
      expect(part("Dừng giữa câu")).toContain(words);
    }

    tryIt("Đếm cơn thèm");
    tryIt("Đếm cơn thèm");
    expect(part("Đếm cơn thèm")).toContain("2 vạch ở lề phiếu");
    expect(card("Đếm cơn thèm").querySelectorAll(".idea-stroke")).toHaveLength(2);

    tryIt("Buddy rút lui");
    expect(part("Buddy rút lui")).toContain("Tuần 3: thôi nhắc chuẩn bị");
    expect(card("Buddy rút lui").querySelectorAll(".idea-help[data-off]")).toHaveLength(1);

    tryIt("Giấu đồng hồ");
    expect(part("Giấu đồng hồ")).toContain("Đủ 20 phút rồi");

    for (const words of ["Máy con hiện mã 4 số", "Bố mẹ nhập đúng mã", "Cả nhà cùng cất máy", "Bấm thử tạo mã"]) {
      tryIt("Con canh giờ cho bố mẹ");
      expect(part("Con canh giờ cho bố mẹ")).toContain(words);
    }

    tryIt("Giấy và màn hình");
    expect(part("Giấy và màn hình")).toContain("7 ngày qua: 0 phút trên giấy, 0 phút trên màn hình.");

    tryIt("Nộp bằng mã QR");
    expect(part("Nộp bằng mã QR")).toContain("Kết quả hiện bằng lời");
    expect(localStorage.getItem(RESEARCH_KEY)).toBeNull();
    expect(readOpenLine()).toBeNull();
  });
});
