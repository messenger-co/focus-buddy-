import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import Discussion from "./Discussion";

vi.mock("../cloud", () => ({
  apiBaseUrl: "",
  apiConfigured: false,
  cloudConfigured: false,
  supabase: null,
}));

function completeEntryGate(alias = "Minh Anh 8A", buddy = "owl") {
  const aliasInput = screen.getByLabelText("Tên hiển thị") as HTMLInputElement;
  fireEvent.change(aliasInput, { target: { value: alias } });
  const avatarBtn = screen.getByRole("button", {
    name: new RegExp(`Chọn ảnh đại diện ${buddy}`),
  });
  fireEvent.click(avatarBtn);
  fireEvent.click(screen.getByRole("button", { name: "Vào phòng thảo luận" }));
}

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

describe("Discord-style discussion hub with entry profile gate & Groq moderation", () => {
  it("asks new users to set a custom display name and avatar before entering the channels", async () => {
    render(<Discussion openAccount={vi.fn()} />);

    expect(
      screen.getByRole("heading", {
        name: "Chọn tên & ảnh đại diện trước khi vào phòng",
      }),
    ).toBeTruthy();

    // Generic default name is rejected
    fireEvent.change(screen.getByLabelText("Tên hiển thị"), {
      target: { value: "Học sinh" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Vào phòng thảo luận" }));
    expect(screen.getByRole("alert").textContent).toMatch(/đặt tên riêng/i);

    // Valid name + chosen avatar unlocks the Discord workspace
    completeEntryGate("Khánh Vy 8A", "cat");

    await waitFor(() =>
      expect(
        screen.queryByRole("heading", {
          name: "Chọn tên & ảnh đại diện trước khi vào phòng",
        }),
      ).toBeNull(),
    );
    expect(screen.getByRole("heading", { name: "THCS Đồng Giao" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "bàn-tự-học" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /toán-học/ })).toBeTruthy();
    // No bots or fake seeded student accounts appear in the room
    fireEvent.click(screen.getByRole("button", { name: "Bật tắt danh sách thành viên" }));
    expect(screen.queryByText("Groq AutoMod")).toBeNull();
    expect(screen.queryByText(/KIỂM DUYỆT TỰ ĐỘNG/)).toBeNull();
    expect(screen.queryByText("Minh 8A")).toBeNull();
    expect(screen.getByText(/Học sinh trực tuyến \(1\)/)).toBeTruthy();
  });

  it("switches channels and allows sending clean study messages", async () => {
    render(<Discussion openAccount={vi.fn()} />);
    completeEntryGate("Minh Anh 8A", "owl");

    fireEvent.click(screen.getByRole("button", { name: /toán-học/ }));
    expect(screen.getByRole("heading", { name: "toán-học" })).toBeTruthy();

    const input = screen.getByLabelText("Nhắn tin vào kênh Toán học") as HTMLTextAreaElement;
    fireEvent.change(input, {
      target: { value: "Các bạn ơi bài phương trình bậc nhất lớn này giải bước 1 thế nào?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Gửi" }));

    await waitFor(() =>
      expect(
        screen.getByText(
          "Các bạn ơi bài phương trình bậc nhất lớn này giải bước 1 thế nào?",
        ),
      ).toBeTruthy(),
    );
  });

  it("blocks Vietnamese slurs, hateful slurs, weed/drugs, phone numbers and links before posting", async () => {
    render(<Discussion openAccount={vi.fn()} />);
    completeEntryGate("Gia Bảo 7B", "rabbit");

    const input = screen.getByLabelText("Nhắn tin vào kênh Bàn tự học") as HTMLTextAreaElement;

    for (const unsafeText of [
      "Liên hệ số 0912345678 hoặc vào https://spam.xyz",
      "Ai bán weed hay cần sa không?",
      "Đồ óc chó mất dạy cút đi",
    ]) {
      fireEvent.change(input, { target: { value: unsafeText } });
      fireEvent.click(screen.getByRole("button", { name: "Gửi" }));

      await waitFor(() =>
        expect(screen.getByRole("alert").textContent).toMatch(/đã chặn tin nhắn/i),
      );
      expect(within(screen.getByRole("log")).queryByText(unsafeText)).toBeNull();
    }

    // Open Groq AutoMod panel and verify blocked logs recorded
    fireEvent.click(screen.getByRole("button", { name: "Mở bảng kiểm duyệt Groq AI" }));
    expect(screen.getAllByText(/GROQ_MODERATION_API_KEY/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Đã chặn").length).toBeGreaterThan(0);
  });

  it("supports editing the student profile in the bottom dock after entering", async () => {
    render(<Discussion openAccount={vi.fn()} />);
    completeEntryGate("Hoàng Nam 8A", "panda");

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
