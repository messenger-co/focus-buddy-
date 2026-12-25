import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ResearchPage from "./ResearchPage";
import {
  emptyResearch,
  grantConsent,
  readResearch,
  RESEARCH_KEY,
  SURVEY_VERSION,
  writeResearch,
  type ResearchData,
} from "./store";

const open = (hash = "") =>
  render(
    <MemoryRouter initialEntries={[`/nghien-cuu${hash}`]}>
      <ResearchPage />
    </MemoryRouter>,
  );
/** Already joined, with the parent form confirmed. */
const joined = (over: Partial<ResearchData> = {}) =>
  writeResearch({ ...grantConsent(emptyResearch(), Date.now(), { guardianForm: true }), ...over });

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("research record page", () => {
  it("only stores data after explicit consent and the signed parent form", () => {
    open();
    const join = screen.getByRole("button", { name: "Tham gia nghiên cứu" }) as HTMLButtonElement;
    expect(join.disabled).toBe(true);
    expect(screen.queryByText(/Tuyệt vời|Khá tốt/)).toBeNull();
    // The student's agreement alone is not enough: the parent form is required too.
    fireEvent.click(screen.getByRole("checkbox", { name: /tự nguyện tham gia/ }));
    expect(join.disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox", { name: /Phiếu IVd/ }));
    fireEvent.click(join);
    expect(readResearch().participant).toMatch(/^FB-/);
    expect(readResearch().consent.guardianFormAt).toBe(readResearch().consent.at);
    // The code appears in the welcome, and the walk through the seven weeks begins.
    expect(screen.getByRole("status").textContent).toContain(readResearch().participant!);
    expect(screen.getByRole("heading", { name: "Việc tiếp theo: làm phiếu khảo sát lần 1" })).toBeTruthy();
    expect(screen.getByText("Em đã làm 0 trong 9 việc")).toBeTruthy();
  });

  it("leads to every task and shows which ones are done", () => {
    joined({
      surveys: [
        {
          id: "survey-pre-0001",
          round: "pre",
          date: "2026-12-01",
          createdAt: "2026-12-01T02:00:00Z",
          version: SURVEY_VERSION,
          answers: { awareness: "B", entertainment: "C", focus: "B", measures: "A" },
          quizScore: null,
          chatbotHelpful: null,
        },
      ],
    });
    open();
    expect(screen.getByText("Em đã làm 1 trong 9 việc")).toBeTruthy();
    const link = (name: RegExp) => screen.getByRole("link", { name });
    expect(link(/^Khảo sát lần 1.*Đã làm/).getAttribute("href")).toBe("/nghien-cuu#khao-sat");
    expect(link(/^Nhật ký Dấu chân số 7 ngày/).getAttribute("href")).toBe("/nghien-cuu#nhat-ky");
    expect(link(/^20 phút tập trung vàng/).getAttribute("href")).toMatch(/^\/tap-trung-vang/);
    expect(link(/^24 giờ không Bỏng ngô/).getAttribute("href")).toMatch(/^\/popcorn-detox/);
    expect(link(/^Đọc sâu mỗi tuần/).getAttribute("href")).toBe("/popcorn-detox#doc-sau");
    expect(link(/^Quy tắc và cam kết/).getAttribute("href")).toMatch(/^\/ba-nha-dong-hanh/);
    expect(link(/^Nộp cho thầy cô/).getAttribute("href")).toBe("/nghien-cuu#nop-ma-qr");
    // The way for a student is the code to show, not the page that scans it.
    expect(screen.queryByRole("link", { name: /^Dành cho thầy cô/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Mã QR cho thầy cô quét" }).getAttribute("href")).toBe("/nghien-cuu#nop-ma-qr");
  });

  it("lets anyone try the five criteria, and records nothing without consent", () => {
    open("#bo-chi-so");
    fireEvent.click(screen.getByRole("radio", { name: "3 sao cho Duy trì chú ý" }));
    expect(screen.queryByRole("button", { name: /Lưu lần chấm/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Tham gia nghiên cứu" })).toBeTruthy();
    expect(readResearch().assessments).toHaveLength(0);
    expect(localStorage.getItem(RESEARCH_KEY)).toBeNull();
  });

  it("saves a dated assessment with the average of the five criteria", () => {
    joined();
    open("#bo-chi-so");
    [
      "Duy trì chú ý",
      "Kiểm soát sao nhãng",
      "Đọc sâu và ghi nhớ",
      "Kiên trì hoàn thành nhiệm vụ",
      "Tự kiểm soát việc sử dụng thiết bị số",
    ].forEach((name, i) => fireEvent.click(screen.getByRole("radio", { name: `${(i % 3) + 2} sao cho ${name}` })));
    fireEvent.click(screen.getByRole("button", { name: "Lưu lần chấm này" }));
    expect(readResearch().assessments).toHaveLength(1);
    expect(readResearch().assessments[0].scores).toEqual({
      attention: 2,
      distraction: 3,
      reading: 4,
      persistence: 2,
      device: 3,
    });
    expect(screen.getByRole("heading", { name: "Trung bình 2,80 sao" })).toBeTruthy();
    expect(screen.getByText(/không phải chẩn đoán y khoa/)).toBeTruthy();
  });

  it("logs a use of the device, asks what it was for, and rates the day", () => {
    joined();
    open("#nhat-ky");
    const start = screen.queryByRole("button", { name: /Bắt đầu/ });
    if (start) fireEvent.click(start);
    fireEvent.change(screen.getByRole("textbox", { name: "Thiết bị hoặc ứng dụng" }), {
      target: { value: "Máy tính bảng, sách điện tử" },
    });
    fireEvent.change(screen.getByLabelText("Bắt đầu lúc"), { target: { value: "00:10" } });
    fireEvent.change(screen.getByLabelText("Kết thúc lúc"), { target: { value: "00:40" } });
    // What it was for is never guessed.
    fireEvent.click(screen.getByRole("button", { name: "Lưu vào nhật ký" }));
    expect(screen.getByText("Hãy chọn em dùng máy để làm gì.")).toBeTruthy();
    expect(readResearch().usage).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Học tập" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu vào nhật ký" }));
    expect(readResearch().usage[0]).toMatchObject({ minutes: 30, purpose: "study", device: "Máy tính bảng, sách điện tử" });
    const rating = screen.getByRole("group", { name: "Tự đánh giá ngày từ 1 đến 5" });
    fireEvent.click(within(rating).getByRole("radio", { name: "4/5" }));
    expect(Object.values(readResearch().dayRatings)).toEqual([4]);
  });

  it("deletes every record after confirmation", () => {
    joined();
    open("#du-lieu");
    fireEvent.click(screen.getByRole("button", { name: /Rút khỏi nghiên cứu/ }));
    fireEvent.click(screen.getByRole("button", { name: "Xóa vĩnh viễn" }));
    expect(localStorage.getItem("focus-buddy-research-v1")).toBeNull();
    expect(screen.getByText("Đã xóa dữ liệu nghiên cứu.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tham gia nghiên cứu" })).toBeTruthy();
  });
});
