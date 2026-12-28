import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** A stand-in for the sign-in server. */
const server = vi.hoisted(() => ({ signUp: vi.fn(), signInWithPassword: vi.fn() }));
vi.mock("../cloudConfig", () => ({
  cloudConfigured: true,
  cloudAddress: { url: "https://abcdefghijklmnopqrst.supabase.co", publishableKey: "sb_publishable_test" },
  authRedirectUrl: () => "https://example.test/focus-buddy-/",
}));
vi.mock("../cloud", () => ({ supabase: { auth: server } }));

import { FAMILY_GOLDEN_PATH } from "../golden/prefix";
import Welcome from "./Welcome";

const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 0))));
/** What the server says about accounts: open or not, or nothing at all. */
const gate = (email: boolean | null) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      if (email === null) throw new TypeError("Failed to fetch");
      return new Response(JSON.stringify({ external: { email }, disable_signup: false }));
    }),
  );
const asGuest = vi.fn();
const visit = vi.fn(async () => {});
const open = async (
  first: { role: "student" | "teacher"; mode: "up" | "in"; keep?: boolean } = { role: "student", mode: "up" },
  notice: string | null = null,
) => {
  const view = render(
    <MemoryRouter initialEntries={["/chua-co-trang-nay"]}>
      <Welcome state="open" notice={notice} first={{ keep: null, ...first }} onGuest={asGuest} visit={visit} />
    </MemoryRouter>,
  );
  await settle();
  return view;
};
const field = (label: RegExp) => screen.getByLabelText(label) as HTMLInputElement;
const type = (label: RegExp, value: string) => fireEvent.change(field(label), { target: { value } });
const press = async (name: string | RegExp) => {
  fireEvent.click(screen.getByRole("button", { name }));
  await settle();
};
const send = async () => {
  fireEvent.submit(screen.getByRole("form"));
  await settle();
};
const labels = () => [...screen.getByRole("form").querySelectorAll("label")].map((label) => label.firstChild!.textContent);
const NAME = /^Tên đăng nhập/;
const PASSWORD = /^Mật khẩu/;

beforeEach(() => gate(true));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("a student", () => {
  it("picks a username, a name and a password, and is in", async () => {
    server.signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: {} }, error: null });
    await open();
    expect(labels()).toEqual(["Tên đăng nhập", "Tên của em", "Mật khẩu"]);
    type(NAME, "Minh Anh 8A");
    type(/^Tên của em/, " Minh  Anh ");
    type(PASSWORD, "mèo con 88");
    await send();
    expect(server.signUp).toHaveBeenCalledWith({
      email: "minhanh8a@hocsinh.focus-buddy.invalid",
      password: "mèo con 88",
      options: { data: { student: { name: "Minh Anh" } } },
    });
    const button = screen.getByRole("button", { name: "Đang mở trang…" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it("waits for a turn when a whole class signs up at once, without pressing again", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const crowd = { data: {}, error: { code: "over_request_rate_limit", status: 429 } };
    server.signUp.mockResolvedValueOnce(crowd).mockResolvedValueOnce(crowd).mockResolvedValue({ data: { user: { identities: [{}] }, session: {} }, error: null });
    await open();
    type(NAME, "minhanh8a");
    type(/^Tên của em/, "Minh Anh");
    type(PASSWORD, "mèo con 88");
    await send();
    expect(screen.getByRole("status").textContent).toContain("Em để yên trang này, trang tự thử lại.");
    expect((screen.getByRole("button", { name: "Đang chờ lượt…" }) as HTMLButtonElement).disabled).toBe(true);
    for (let i = 0; i < 2; i++) await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(server.signUp).toHaveBeenCalledTimes(3);
    expect(screen.getByRole("button", { name: "Đang mở trang…" })).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    vi.useRealTimers();
  });

  it("may leave the line for the guests' door, and is not signed up behind their back", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    server.signUp.mockResolvedValue({ data: {}, error: { status: 429 } });
    await open();
    type(NAME, "minhanh8a");
    type(/^Tên của em/, "Minh Anh");
    type(PASSWORD, "mèo con 88");
    await send();
    await press(/^Vào với tư cách khách/);
    expect(asGuest).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    expect(server.signUp).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).toBeNull();
    vi.useRealTimers();
  });

  it("sees the username the way it will be asked for next time", async () => {
    await open();
    type(NAME, "Minh Anh 8A");
    expect(screen.getByText("minhanh8a", { selector: "b" })).toBeTruthy();
    fireEvent.blur(field(NAME));
    expect(field(NAME).value).toBe("minhanh8a");
    expect(screen.queryByText("minhanh8a", { selector: "b" })).toBeNull();
  });

  it("is told what is missing before anything is sent, and taken to that line", async () => {
    await open();
    await send();
    expect(document.activeElement).toBe(field(NAME));
    type(NAME, "ab");
    await send();
    expect(screen.getByRole("alert").textContent).toMatch(/ít nhất 3/);
    type(NAME, "minhanh8a");
    await send();
    expect(document.activeElement).toBe(field(/^Tên của em/));
    type(/^Tên của em/, "Minh Anh");
    type(PASSWORD, "minhanh8a");
    await send();
    expect(document.activeElement).toBe(field(PASSWORD));
    expect(server.signUp).not.toHaveBeenCalled();
  });

  it("is led to signing in when the username is taken, with the username kept", async () => {
    server.signUp.mockResolvedValue({ data: { user: null, session: null }, error: { code: "user_already_exists" } });
    await open();
    type(NAME, "minhanh8a");
    type(/^Tên của em/, "Minh Anh");
    type(PASSWORD, "mèo con 88");
    await send();
    expect(screen.getByRole("alert").textContent).toMatch(/đã có người dùng/);
    await press(/Đây là tài khoản của em/);
    expect(labels()).toEqual(["Tên đăng nhập", "Mật khẩu"]);
    expect(field(NAME).value).toBe("minhanh8a");
  });

  it("signs in however the username is written, and is not told which of the two was wrong", async () => {
    server.signInWithPassword.mockResolvedValue({ data: {}, error: { code: "invalid_credentials" } });
    await open({ role: "student", mode: "in" });
    type(NAME, " Minh Anh 8A ");
    type(PASSWORD, "không phải nó");
    await send();
    expect(server.signInWithPassword).toHaveBeenCalledWith({ email: "minhanh8a@hocsinh.focus-buddy.invalid", password: "không phải nó" });
    expect(screen.getByRole("alert").textContent).toBe("Tên đăng nhập hoặc mật khẩu chưa đúng.");
  });

  it("is not left waiting where the server wants addresses confirmed, which a student has none of", async () => {
    server.signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: null }, error: null });
    await open();
    type(NAME, "minhanh8a");
    type(/^Tên của em/, "Minh Anh");
    type(PASSWORD, "mèo con 88");
    await send();
    expect(screen.getByRole("alert").textContent).toMatch(/báo thầy cô phụ trách trang/);
  });
});

describe("a teacher", () => {
  it("needs an e-mail address and a password, nothing else", async () => {
    server.signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: {} }, error: null });
    await open();
    await press("Thầy cô");
    expect(labels()).toEqual(["Email", "Mật khẩu"]);
    type(/^Email/, "Hoa@Truong.edu.vn ");
    type(PASSWORD, "bảng đen phấn trắng");
    await send();
    expect(server.signUp).toHaveBeenCalledWith({
      email: "hoa@truong.edu.vn",
      password: "bảng đen phấn trắng",
      options: { data: { teacher: { name: "", school: "", classes: [] } }, emailRedirectTo: "https://example.test/focus-buddy-/" },
    });
  });

  it("who types the address where a student types a username is shown the right place", async () => {
    await open({ role: "student", mode: "in" });
    type(NAME, "hoa@truong.edu.vn");
    fireEvent.blur(field(NAME));
    expect(field(NAME).value).toBe("hoa@truong.edu.vn");
    type(PASSWORD, "bảng đen phấn trắng");
    await send();
    expect(screen.getByRole("alert").textContent).toMatch(/chọn mục “Thầy cô”/);
    expect(server.signInWithPassword).not.toHaveBeenCalled();
  });

  it("may not take the kind of address that stands for a student", async () => {
    await open({ role: "teacher", mode: "up" });
    type(/^Email/, "minhanh8a@hocsinh.focus-buddy.invalid");
    type(PASSWORD, "bảng đen phấn trắng");
    await send();
    expect(screen.getByRole("alert").textContent).toMatch(/Email cần có dạng/);
    expect(server.signUp).not.toHaveBeenCalled();
  });

  it("is led to signing in when the address has an account, whichever way the server says so", async () => {
    for (const answer of [
      { data: { user: null, session: null }, error: { code: "user_already_exists" } },
      { data: { user: { identities: [] }, session: null }, error: null },
    ]) {
      server.signUp.mockResolvedValueOnce(answer);
      const view = await open({ role: "teacher", mode: "up" });
      type(/^Email/, "hoa@truong.edu.vn");
      type(PASSWORD, "bảng đen phấn trắng");
      await send();
      expect(screen.getByRole("alert").textContent).toMatch(/đã có tài khoản/);
      await press("Đăng nhập bằng email này");
      expect(screen.getByRole("form", { name: "Đăng nhập" })).toBeTruthy();
      expect(field(/^Email/).value).toBe("hoa@truong.edu.vn");
      view.unmount();
    }
  });

  it("is told to open the mailbox where the server wants the address confirmed", async () => {
    server.signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: null }, error: null });
    await open({ role: "teacher", mode: "up" });
    type(/^Email/, "hoa@truong.edu.vn");
    type(PASSWORD, "bảng đen phấn trắng");
    await send();
    expect(screen.getByRole("status").textContent).toMatch(/Mở hộp thư để xác nhận/);
  });
});

describe("the start screen", () => {
  it("shows the password only while asked to", async () => {
    await open();
    expect(field(PASSWORD).type).toBe("password");
    await press("Hiện mật khẩu");
    expect(field(PASSWORD).type).toBe("text");
    await press("Ẩn mật khẩu");
    expect(field(PASSWORD).type).toBe("password");
  });

  it("lets a student go on as a guest and says what that is not enough for, but offers it to no teacher", async () => {
    await open();
    const guest = screen.getByRole("button", { name: /^Vào với tư cách khách/ });
    expect(guest.textContent).toContain("Vào lớp thì cần đăng nhập");
    fireEvent.click(guest);
    expect(asGuest).toHaveBeenCalledTimes(1);
    await press("Đăng nhập");
    expect(screen.getByRole("button", { name: /^Vào với tư cách khách/ })).toBeTruthy();
    await press("Thầy cô");
    expect(screen.queryByRole("button", { name: /khách/ })).toBeNull();
  });

  it("asks a guest who makes an account whether to take their work along, and nobody else", async () => {
    const wish = () => screen.queryByRole("checkbox", { name: /Mang theo kết quả/ }) as HTMLInputElement | null;
    let view = await open();
    expect(wish()).toBeNull();
    view.unmount();
    // From inside the site: it was them. From the start: they have to say so.
    for (const keep of [true, false]) {
      view = await open({ role: "student", mode: "up", keep });
      expect(wish()!.checked).toBe(keep);
      fireEvent.click(wish()!);
      expect(wish()!.checked).toBe(!keep);
      // An account that is there already has things of its own.
      await press("Đăng nhập");
      expect(wish()).toBeNull();
      await press("Thầy cô");
      expect(wish()).toBeNull();
      view.unmount();
    }
  });

  it("shows parents the way to their page", async () => {
    await open();
    expect(screen.getByRole("link", { name: /Bố mẹ có mã 4 số/ }).getAttribute("href")).toBe(FAMILY_GOLDEN_PATH);
  });

  it("lets people in without an account while the server takes none, and tells the owner what to switch on", async () => {
    gate(false);
    await open();
    expect(screen.queryByRole("form")).toBeNull();
    expect(screen.getByRole("link", { name: /Mở đúng mục đó trong Supabase/, hidden: true }).getAttribute("href")).toBe(
      "https://supabase.com/dashboard/project/abcdefghijklmnopqrst/auth/providers",
    );
    await press(/Vào trang/);
    expect(asGuest).toHaveBeenCalledTimes(1);
  });

  it("notices it also when the answer comes only on sending", async () => {
    server.signUp.mockResolvedValue({ data: { user: null, session: null }, error: { code: "email_provider_disabled" } });
    await open();
    type(NAME, "minhanh8a");
    type(/^Tên của em/, "Minh Anh");
    type(PASSWORD, "mèo con 88");
    await send();
    expect(screen.getByRole("heading", { name: "Trang chưa mở tài khoản" })).toBeTruthy();
  });

  it("says when the server does not answer, keeps what is typed, and asks again", async () => {
    gate(null);
    await open();
    type(NAME, "minhanh8a");
    const told = screen.getByRole("alert");
    expect(told.textContent).toMatch(/Chưa kết nối được máy chủ/);
    // The way in stands beside the reason, once.
    expect(screen.getAllByRole("button", { name: /Vào với tư cách khách/ })).toHaveLength(1);
    fireEvent.click(within(told).getByRole("button", { name: "Vào với tư cách khách" }));
    expect(asGuest).toHaveBeenCalledTimes(1);
    await press("Thầy cô");
    expect(screen.queryByRole("button", { name: /khách/ })).toBeNull();
    await press("Học sinh");
    gate(true);
    await press("Thử lại");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(field(NAME).value).toBe("minhanh8a");
  });

  it("gives the button back when somebody was signed in but the site could not open", async () => {
    server.signInWithPassword.mockResolvedValue({ data: {}, error: null });
    await open({ role: "student", mode: "in" }, "Trình duyệt này đã hết chỗ lưu.");
    expect(screen.getByRole("alert").textContent).toMatch(/hết chỗ lưu/);
    type(NAME, "minhanh8a");
    type(PASSWORD, "mèo con 88");
    await send();
    await settle();
    expect((screen.getByRole("button", { name: "Đăng nhập" }) as HTMLButtonElement).disabled).toBe(false);
  });
});
