import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./qrScan", () => ({
  decodeImageFile: vi.fn(),
  decodePixels: vi.fn(),
  scanVideo: vi.fn(() => () => {}),
}));

import ClassScanPage from "./ClassScanPage";
import SummaryQR from "./SummaryQR";
import { CLASS_KEY, encodeSummary, summarize } from "./classSummary";
import { decodeImageFile } from "./qrScan";
import { addGolden, emptyResearch, grantConsent } from "./store";

const NOW = Date.parse("2026-12-17T09:00:00.000Z");
afterEach(cleanup);
const ready = () =>
  addGolden(grantConsent(emptyResearch(), NOW, { guardianForm: true }), {
    date: "2026-12-10",
    startedAt: "2026-12-10T08:00:00.000Z",
    taskId: "doc-tom-tat",
    taskType: "doc-hieu",
    selectedBy: "recommended",
    aiPersonalized: false,
    plannedMinutes: 20,
    focusedMinutes: 20,
    pausedMinutes: 0,
    endedEarly: false,
    completion: "done",
    distractions: 1,
    phoneUrges: 1,
    focusRating: 4,
    feedbackSource: "rules",
  });

describe("student's QR hand-in", () => {
  it("stays closed until the Phiếu IVd is confirmed", () => {
    render(
      <MemoryRouter>
        <SummaryQR data={grantConsent(emptyResearch(), NOW)} />
      </MemoryRouter>,
    );
    expect(screen.getByText(/mở khi em đã xác nhận Phiếu đồng ý của cha mẹ/)).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("shows the code, what the teacher will read and what is inside", () => {
    const data = ready();
    render(
      <MemoryRouter>
        <SummaryQR data={data} />
      </MemoryRouter>,
    );
    const code = screen.getByRole("img", { name: `Mã QR tóm tắt ẩn danh của ${data.participant}` });
    expect(code.querySelector("path")?.getAttribute("d")).toMatch(/^M\d+ \d+h\d+v1h-\d+z/);
    expect(screen.getByRole("heading", { name: `Kết quả của ${data.participant}` })).toBeTruthy();
    expect(screen.getByText(/Đã làm 1 phiên 20 phút tập trung/)).toBeTruthy();
    expect(screen.getByText("Mã này chứa gì?")).toBeTruthy();
    expect(screen.getByText(/1 phiên, 0 phiên trọn vẹn, 1 phiên tự báo hoàn thành/)).toBeTruthy();
    // Where a teacher scans it is told, but no way for a student.
    expect(screen.getByText(/trang Nhận kết quả của lớp, trên máy của thầy cô/)).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Nhận kết quả của lớp/ })).toBeNull();
    // Two tasks of the end of the study are still open, so it says so before the code.
    expect(screen.getByRole("link", { name: "Khảo sát lần 2" }).getAttribute("href")).toBe("/nghien-cuu#khao-sat");
  });
});

describe("teacher's class page", () => {
  const photo = () => new File(["x"], "ma.png", { type: "image/png" });
  const choose = () => fireEvent.change(screen.getByLabelText("Chụp hoặc chọn ảnh mã QR"), { target: { files: [photo()] } });

  beforeEach(() => {
    localStorage.clear();
    vi.mocked(decodeImageFile).mockReset();
  });

  it("adds a scanned summary once, refuses other codes and keeps the class on this device", async () => {
    const data = ready();
    const text = encodeSummary(summarize(data)!);
    render(
      <MemoryRouter>
        <ClassScanPage />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Chưa quét em nào/)).toBeTruthy();

    vi.mocked(decodeImageFile).mockResolvedValue(text);
    choose();
    expect(await screen.findByText(`Đã thêm ${data.participant}. Lớp có 1 em.`)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Lớp đã có 1 em" })).toBeTruthy();
    expect(screen.getByText("Phiên 20 phút tập trung vàng")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(CLASS_KEY)!)).toHaveLength(1);

    choose();
    expect(await screen.findByText(`${data.participant} đã có trong lớp, số liệu không đổi.`)).toBeTruthy();

    vi.mocked(decodeImageFile).mockResolvedValue("https://example.com");
    choose();
    expect(await screen.findByText(/không phải bản tóm tắt Focus Buddy/)).toBeTruthy();

    vi.mocked(decodeImageFile).mockResolvedValue(null);
    choose();
    expect(await screen.findByText(/Không thấy mã QR trong ảnh/)).toBeTruthy();

    // A student's own results open from the list, where the student can also be taken out.
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${data.participant}`) }));
    expect(screen.getAllByRole("heading", { name: `Kết quả của ${data.participant}` })).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: `Bỏ ${data.participant} khỏi lớp` }));
    expect(screen.getByText(/Chưa quét em nào/)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(CLASS_KEY)!)).toEqual([]);
  });

  it("opens from the QR link, adds the student and shows the results in plain words", () => {
    const data = ready();
    const text = encodeSummary(summarize(data)!);
    render(
      <MemoryRouter initialEntries={[`/nghien-cuu/gop-ma-qr?m=${text}`]}>
        <ClassScanPage />
      </MemoryRouter>,
    );
    expect(screen.getByText(`Đã thêm ${data.participant}. Lớp có 1 em.`)).toBeTruthy();
    expect(screen.getByRole("heading", { name: `Kết quả của ${data.participant}` })).toBeTruthy();
    expect(screen.getAllByText(/Đã làm 1 phiên 20 phút tập trung/).length).toBeGreaterThan(0);
    expect(JSON.parse(localStorage.getItem(CLASS_KEY)!)).toHaveLength(1);
  });

  it("says so when the device has no camera to open", () => {
    render(
      <MemoryRouter>
        <ClassScanPage />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Bật camera để quét" }));
    expect(screen.getByText(/Không mở được camera trên máy này/)).toBeTruthy();
  });
});
