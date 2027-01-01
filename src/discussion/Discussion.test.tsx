import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import Discussion from "./Discussion";
import { HOUSE_RULES, MAIN_ROOM, type DiscordMessage } from "./discordTypes";

vi.mock("../cloud", () => ({
  apiBaseUrl: "",
  apiConfigured: false,
  cloudConfigured: false,
  supabase: null,
}));

// A message is checked before it is sent, which takes a moment on a busy computer.
configure({ asyncUtilTimeout: 5000 });

let address = "";
function Address() {
  const { search } = useLocation();
  address = search;
  return null;
}
const openRoom = (path = "/thao-luan") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Discussion openAccount={vi.fn()} />
      <Address />
    </MemoryRouter>,
  );
const log = () => within(screen.getByRole("log"));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const field = () => screen.getByRole("textbox", { name: /^Nhắn vào phòng/ }) as HTMLTextAreaElement;

function named(alias = "Minh 8A") {
  localStorage.setItem(
    "focus-buddy-discord-profile-v1",
    JSON.stringify({ alias, className: "8A", buddy: "fox", status: "focusing", configured: true }),
  );
}
function heard(...messages: Partial<DiscordMessage>[]) {
  const list = messages.map((m, i) => ({
    id: `tin-${i}`,
    channelId: MAIN_ROOM,
    authorId: "client-vy",
    alias: "Khánh Vy",
    className: "8B",
    buddy: "cat",
    body: "",
    createdAt: new Date(Date.now() - (30 - i) * 60_000).toISOString(),
    pinned: false,
    replyTo: null,
    reactions: {},
    moderation: { engine: "rules", category: "safe", label: "" },
    ...m,
  }));
  localStorage.setItem("focus-buddy-discord-messages-v1", JSON.stringify({ [MAIN_ROOM]: list }));
}
async function send(text: string) {
  fireEvent.change(field(), { target: { value: text } });
  fireEvent.click(button(/^Gửi/));
  // Not the bubble that says it is still being checked.
  await waitFor(() => expect(log().getByText(text).closest("[id^=tin-]")).toBeTruthy());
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

describe("the discussion room", () => {
  it("lets a new student read before asking for a name, and invents nobody", async () => {
    openRoom();
    expect(screen.getByRole("heading", { level: 1, name: "Phòng thảo luận" })).toBeTruthy();
    expect(within(screen.getByRole("navigation", { name: "Các phòng thảo luận" })).getAllByRole("link")).toHaveLength(11);
    expect(log().getByText(/Phòng chưa có tin nào/)).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "Ngoại tuyến" }));
    const people = within(screen.getByRole("region", { name: "Ai đang ở đây" }));
    expect(people.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.queryByText(/bot|automod/i)).toBeNull();
  });

  it("asks for a name of the student's own before the first message", async () => {
    openRoom();
    fireEvent.click(button(/Đặt tên để nhắn/));
    const name = screen.getByRole("textbox", { name: "Tên gọi" });
    fireEvent.change(name, { target: { value: "Học sinh" } });
    fireEvent.click(button("Vào phòng"));
    expect(screen.getByRole("alert").textContent).toMatch(/đặt tên riêng/i);
    fireEvent.change(name, { target: { value: "Khánh Vy 8A" } });
    fireEvent.click(screen.getByRole("radio", { name: "Mèo" }));
    fireEvent.click(button("Vào phòng"));
    await waitFor(() => expect(field()).toBeTruthy());
    expect(JSON.parse(localStorage.getItem("focus-buddy-discord-profile-v1")!)).toMatchObject({
      alias: "Khánh Vy 8A",
      buddy: "cat",
      configured: true,
    });
  });

  it("suggests a name that is ready to use", () => {
    openRoom();
    fireEvent.click(button(/Đặt tên để nhắn/));
    fireEvent.click(button("Gợi ý tên"));
    expect((screen.getByRole("textbox", { name: "Tên gọi" }) as HTMLInputElement).value).toMatch(/\S+ 8A$/);
  });

  it("moves between rooms and posts a clean message", async () => {
    named();
    openRoom();
    fireEvent.click(screen.getByRole("link", { name: /^Toán học/ }));
    expect(address).toBe("?phong=toan");
    expect(screen.getByRole("heading", { level: 2, name: "Toán học" })).toBeTruthy();
    await send("Các bạn ơi bài phương trình bậc nhất này giải bước 1 thế nào?");
    expect(field().value).toBe("");
    fireEvent.click(button("Về danh sách phòng"));
    expect(address).toBe("");
  });

  it("opens the room named in the address", () => {
    openRoom("/thao-luan?phong=noi-quy");
    expect(screen.getByRole("heading", { level: 2, name: "Nội quy" })).toBeTruthy();
    // The rules are a list, not a message repeating them.
    expect(log().getAllByRole("listitem").map((li) => li.textContent)).toEqual([...HOUSE_RULES]);
    expect(log().queryByText(HOUSE_RULES.join(" "))).toBeNull();
  });

  it("starts a message from one of the room's own beginnings", async () => {
    named();
    openRoom("/thao-luan?phong=go-bai");
    fireEvent.click(log().getAllByRole("button")[0]);
    expect(field().value).toBe("Đề bài cho biết ");
  });

  it("blocks insults, drugs, phone numbers and links, and gives the words back", async () => {
    named("Gia Bảo 7B");
    openRoom();
    for (const unsafe of [
      "Liên hệ số 0912345678 hoặc vào https://spam.xyz",
      "Ai bán weed hay cần sa không?",
      "Đồ óc chó mất dạy cút đi",
    ]) {
      fireEvent.change(field(), { target: { value: unsafe } });
      fireEvent.click(button(/^Gửi/));
      await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/chưa được gửi/));
      expect(log().queryByText(unsafe)).toBeNull();
      expect(field().value).toBe(unsafe);
    }
    fireEvent.click(button(/kiểm tra trước khi gửi/));
    const checks = within(screen.getByRole("region", { name: "Cách kiểm tra tin nhắn" }));
    expect(checks.getAllByText("Không cho gửi")).toHaveLength(3);
    expect(checks.queryByText(/API_KEY/)).toBeNull();
  });

  it("changes the name and the picture later", async () => {
    named("Hoàng Nam 8A");
    openRoom();
    fireEvent.click(button(/^Đổi/));
    fireEvent.change(screen.getByRole("textbox", { name: "Tên gọi" }), { target: { value: "Tuấn 8A" } });
    fireEvent.click(button("Nghỉ"));
    fireEvent.click(button("Lưu"));
    await waitFor(() => expect(screen.getByText("Tuấn 8A")).toBeTruthy());
    expect(JSON.parse(localStorage.getItem("focus-buddy-discord-profile-v1")!)).toMatchObject({ alias: "Tuấn 8A", status: "break" });
  });

  it("still knows a student's own words after a refresh, and deletes them only on a second press", async () => {
    named();
    openRoom();
    await send("Tối nay mình học Ngữ văn 20 phút.");
    cleanup();
    openRoom();
    const text = log().getByText("Tối nay mình học Ngữ văn 20 phút.");
    expect(text.closest("[data-own]")).toBeTruthy();
    fireEvent.click(log().getByRole("button", { name: /tin của em/ }));
    expect(log().queryByRole("button", { name: /Báo và ẩn/ })).toBeNull();
    fireEvent.click(log().getByRole("button", { name: "Xóa" }));
    expect(log().getByText("Tối nay mình học Ngữ văn 20 phút.")).toBeTruthy();
    fireEvent.click(log().getByRole("button", { name: "Xóa thật nhé?" }));
    await waitFor(() => expect(log().queryByText("Tối nay mình học Ngữ văn 20 phút.")).toBeNull());
  });

  it("answers, thanks and pins from a message", async () => {
    named();
    heard({ body: "Bạn nào có mẹo nhớ hằng đẳng thức không?" });
    openRoom();
    const more = () => log().getByRole("button", { name: "Trả lời hoặc bày tỏ với tin của Khánh Vy" });

    fireEvent.click(more());
    fireEvent.click(log().getByRole("button", { name: "Cảm ơn" }));
    expect(log().getByRole("button", { name: "Cảm ơn: 1 bạn" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(more());
    fireEvent.click(log().getByRole("button", { name: "Ghim" }));
    fireEvent.click(button(/^Tin đã ghim/));
    expect(within(screen.getByRole("region", { name: "Tin đã ghim" })).getByText("Khánh Vy")).toBeTruthy();

    fireEvent.click(more());
    fireEvent.click(log().getByRole("button", { name: "Trả lời" }));
    await send("Mình viết ra giấy nhớ.");
    expect(log().getByRole("button", { name: "Xem tin của Khánh Vy đang được trả lời" })).toBeTruthy();
  });

  it("hides a student who worries you, and brings them back", () => {
    heard({ body: "Tin thứ nhất" }, { body: "Tin thứ hai" });
    openRoom();
    fireEvent.click(log().getAllByRole("button", { name: /tin của Khánh Vy/ })[0]);
    // Reporting needs no name.
    fireEvent.click(log().getByRole("button", { name: "Báo và ẩn bạn này" }));
    expect(log().queryByText("Tin thứ hai")).toBeNull();
    fireEvent.click(button("Hoàn tác"));
    expect(log().getByText("Tin thứ hai")).toBeTruthy();
  });

  it("finds a word in the room", () => {
    heard({ body: "Mẹo học từ vựng" }, { body: "Tối nay ôn Toán" });
    openRoom();
    fireEvent.click(button("Tìm trong phòng"));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "toán" } });
    expect(screen.getByText("Có 1 tin.")).toBeTruthy();
    expect(log().queryByText("Mẹo học từ vựng")).toBeNull();
    fireEvent.click(button("Đóng"));
    expect(log().getByText("Mẹo học từ vựng")).toBeTruthy();
  });
});
