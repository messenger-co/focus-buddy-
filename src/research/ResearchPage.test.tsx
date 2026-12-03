import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ResearchPage from "./ResearchPage";
import { readResearch } from "./store";

const renderPage = () =>
  render(
    <MemoryRouter>
      <ResearchPage />
    </MemoryRouter>,
  );

beforeEach(() => localStorage.clear());
afterEach(cleanup);

/** Both consent boxes: the student's own agreement and the signed parent form. */
const agree = () => {
  fireEvent.click(screen.getByRole("checkbox", { name: /tự nguyện tham gia/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Phiếu IVd/ }));
};

describe("research record page", () => {
  it("only stores data after explicit consent and shows no diagnostic bands", () => {
    renderPage();
    const join = screen.getByRole("button", { name: "Tham gia hồ sơ nghiên cứu" });
    expect((join as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByText(/Tuyệt vời|Khá tốt/)).toBeNull();
    // Scoring works as a draft without consent, but nothing is recorded.
    fireEvent.click(screen.getByRole("button", { name: "3 sao cho Duy trì chú ý" }));
    expect(readResearch().assessments).toHaveLength(0);
    // The student's agreement alone is not enough: the parent form is required too.
    fireEvent.click(screen.getByRole("checkbox", { name: /tự nguyện tham gia/ }));
    expect((join as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox", { name: /Phiếu IVd/ }));
    fireEvent.click(join);
    expect(readResearch().participant).toMatch(/^FB-/);
    expect(readResearch().consent.guardianFormAt).toBe(readResearch().consent.at);
    expect(screen.getByText(readResearch().participant!)).toBeTruthy();
  });

  it("saves a dated assessment with the average and logs journal entries", () => {
    renderPage();
    agree();
    fireEvent.click(screen.getByRole("button", { name: "Tham gia hồ sơ nghiên cứu" }));
    const names = [
      "Duy trì chú ý",
      "Kiểm soát sao nhãng",
      "Đọc sâu và ghi nhớ",
      "Kiên trì hoàn thành nhiệm vụ",
      "Tự kiểm soát việc sử dụng thiết bị số",
    ];
    names.forEach((name, i) =>
      fireEvent.click(screen.getByRole("button", { name: `${(i % 3) + 2} sao cho ${name}` })),
    );
    expect(screen.getByText(/Chỉ số trung bình: 2,80/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Lưu lần đánh giá/ }));
    expect(readResearch().assessments).toHaveLength(1);
    expect(screen.getByText("Ban đầu")).toBeTruthy();

    fireEvent.change(screen.getByRole("textbox", { name: "Thiết bị / ứng dụng" }), {
      target: { value: "Máy tính bảng · Sách điện tử" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Lưu vào nhật ký/ }));
    expect(readResearch().usage[0]).toMatchObject({ minutes: 30, purpose: "study" });
    const rating = screen.getByRole("group", { name: "Tự đánh giá ngày từ 1 đến 5" });
    fireEvent.click(within(rating).getByRole("button", { name: "4/5" }));
    expect(Object.values(readResearch().dayRatings)).toEqual([4]);
  });

  it("deletes every record after confirmation", () => {
    renderPage();
    agree();
    fireEvent.click(screen.getByRole("button", { name: "Tham gia hồ sơ nghiên cứu" }));
    fireEvent.click(screen.getByRole("button", { name: /Rút khỏi nghiên cứu/ }));
    fireEvent.click(screen.getByRole("button", { name: "Xóa vĩnh viễn" }));
    expect(localStorage.getItem("focus-buddy-research-v1")).toBeNull();
    expect(screen.getByText("Đã xóa dữ liệu nghiên cứu.")).toBeTruthy();
  });
});
