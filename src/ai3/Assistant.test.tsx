import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { Profile } from "../state";
import Assistant, { sessionReportTemplate } from "./Assistant";

const profile = { display_name: "", companion: "fox", buddy_name: "", total_xp: 0, level: 1 } as unknown as Profile;

beforeEach(() => {
  localStorage.clear();
  document.documentElement.lang = "vi";
});
afterEach(cleanup);

describe("Chatbot before and after the 20 minutes", () => {
  it("fills in the session report for the student to complete", () => {
    render(<Assistant configured={false} profile={profile} />);
    fireEvent.click(screen.getByRole("button", { name: "Báo cáo kết quả sau 20 phút" }));
    const box = screen.getByRole("textbox", { name: "Tin nhắn cho bạn đồng hành" }) as HTMLTextAreaElement;
    expect(box.value).toBe(sessionReportTemplate("vi"));
    for (const field of ["Nhiệm vụ:", "Thời gian làm:", "Kết quả", "Hoàn thành nhiệm vụ:", "Xao nhãng"])
      expect(box.value).toContain(field);
    // The whole template is visible, not two lines of it.
    expect(box.rows).toBe(6);
  });

  it("gives the disconnect-first routine when a task is requested without the AI", async () => {
    render(<Assistant configured={false} profile={profile} />);
    fireEvent.click(screen.getByRole("button", { name: "Giao cho mình một nhiệm vụ 20 phút" }));
    expect(await screen.findByText("Trợ lý học tập ngoại tuyến", {}, { timeout: 4000 })).toBeTruthy();
    expect(await screen.findByText(/đặt điện thoại ngoài tầm nhìn/, {}, { timeout: 4000 })).toBeTruthy();
  });
});
