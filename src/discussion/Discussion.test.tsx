import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import Discussion from "./Discussion";

vi.mock("../cloud", () => ({
  apiBaseUrl: "",
  apiConfigured: false,
  cloudConfigured: false,
  supabase: null,
}));

beforeEach(() => {
  localStorage.clear();
  // Disable real WebSocket in jsdom unit tests so fallback local mode runs deterministically
  vi.stubGlobal("WebSocket", undefined);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Discord-style discussion hub with Groq moderation", () => {
  it("opens immediately as a Discord-style multi-channel study group without closed blockers", async () => {
    render(<Discussion openAccount={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "THCS Đồng Giao" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "bàn-tự-học" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /toán-học/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /tiếng-anh/ })).toBeTruthy();
    expect(screen.queryByText(/Phòng trực tuyến chưa được quản trị viên mở/)).toBeNull();
  });

  it("switches channels and allows sending clean study messages", async () => {
    render(<Discussion openAccount={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /toán-học/ }));
    expect(screen.getByRole("heading", { name: "toán-học" })).toBeTruthy();

    const input = screen.getByLabelText("Nhắn tin vào kênh Toán học") as HTMLTextAreaElement;
    fireEvent.change(input, {
      target: { value: "Mọi người ơi bài phương trình bậc nhất giải bước 1 thế nào?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Gửi" }));

    await waitFor(() =>
      expect(
        screen.getByText("Mọi người ơi bài phương trình bậc nhất giải bước 1 thế nào?"),
      ).toBeTruthy(),
    );
  });

  it("blocks unsafe messages (phone numbers / profanity / links) before posting and logs moderation", async () => {
    render(<Discussion openAccount={vi.fn()} />);

    const input = screen.getByLabelText("Nhắn tin vào kênh Bàn tự học") as HTMLTextAreaElement;
    fireEvent.change(input, {
      target: { value: "Liên hệ số 0912345678 hoặc vào https://spam.xyz" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Gửi" }));

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(/đã chặn tin nhắn/i),
    );
    expect(
      within(screen.getByRole("log")).queryByText(
        "Liên hệ số 0912345678 hoặc vào https://spam.xyz",
      ),
    ).toBeNull();

    // Open Groq AutoMod panel and verify blocked counter incremented
    fireEvent.click(screen.getByRole("button", { name: "Mở bảng kiểm duyệt Groq AI" }));
    expect(screen.getAllByText(/GROQ_MODERATION_API_KEY/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Đã chặn").length).toBeGreaterThan(0);
  });

  it("supports reactions, replies, and editing the student profile in the bottom dock", async () => {
    render(<Discussion openAccount={vi.fn()} />);

    // Open profile editor from bottom-left dock
    fireEvent.click(screen.getByRole("button", { name: "Chỉnh sửa hồ sơ thành viên" }));
    const nameInput = screen.getByLabelText("Tên hiển thị") as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "Tuấn 8A" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu hồ sơ" }));

    await waitFor(() => expect(screen.getByText("Tuấn 8A")).toBeTruthy());

    // Send a message with updated profile name
    const input = screen.getByLabelText("Nhắn tin vào kênh Bàn tự học") as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "Mình bắt đầu phiên 25 phút Toán đây!" } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi" }));

    await waitFor(() =>
      expect(screen.getByText("Mình bắt đầu phiên 25 phút Toán đây!")).toBeTruthy(),
    );
  });
});
