import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** A stand-in for the sign-in server: one account, and the answers it gives. */
const server = vi.hoisted(() => ({
  user: null as null | { id: string; email: string; is_anonymous: boolean; user_metadata: Record<string, unknown> },
  heard: (_user: unknown) => {},
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  updateUser: vi.fn(),
}));
vi.mock("../cloudConfig", () => ({
  cloudConfigured: true,
  cloudAddress: { url: "https://abcdefghijklmnopqrst.supabase.co", publishableKey: "sb_publishable_test" },
  authRedirectUrl: () => "https://example.test/focus-buddy-/",
}));
vi.mock("../cloud", () => ({
  supabase: {
    auth: {
      signUp: server.signUp,
      signInWithPassword: server.signInWithPassword,
      updateUser: server.updateUser,
      getUser: async () => ({ data: { user: server.user }, error: null }),
      refreshSession: async () => ({ data: {}, error: null }),
    },
  },
}));

import { saveClass, summarize } from "../research/classSummary";
import ClassScanPage from "../research/ClassScanPage";
import { CLASS_SCAN_PATH } from "../research/paths";
import { emptyResearch, grantConsent } from "../research/store";
import { claimClass } from "./owners";
import TeacherPage from "./TeacherPage";
import { TEACHER_PATH, teacherOf } from "./teacher";

const account = (classes: { id: string; name: string }[] = []) => ({
  id: "t-1",
  email: "hoa@truong.edu.vn",
  is_anonymous: false,
  user_metadata: { teacher: { name: "Nguyễn Thị Hoa", school: "THCS Đồng Giao", classes } },
});
const gate = (email: boolean) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ external: { email }, disable_signup: false }))),
  );
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 0))));

function Site({ known = true }: { known?: boolean }) {
  const [user, setUser] = useState(server.user);
  server.heard = (next) => setUser(next as never);
  const teacher = teacherOf(user as never);
  return (
    <Routes>
      <Route path={TEACHER_PATH} element={<TeacherPage teacher={teacher} known={known} onSignOut={async () => setUser(null)} />} />
      <Route path={CLASS_SCAN_PATH} element={<ClassScanPage teacher={teacher} known={known} />} />
    </Routes>
  );
}
const Where = () => <span data-testid="where">{useLocation().pathname + useLocation().search}</span>;
const open = async (path = TEACHER_PATH, known = true) => {
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <Site known={known} />
      <Where />
    </MemoryRouter>,
  );
  await settle();
  return view;
};
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = async (name: string | RegExp) => {
  fireEvent.click(screen.getByRole("button", { name }));
  await settle();
};
const fillIn = () => {
  type("Email", "Hoa@Truong.edu.vn ");
  type("Mật khẩu", "bảng đen phấn trắng");
};
const sheet = () => screen.getByRole("form");
const send = async () => {
  fireEvent.submit(sheet());
  await settle();
};

beforeEach(() => {
  localStorage.clear();
  server.user = null;
  gate(true);
  server.updateUser.mockImplementation(async ({ data }: { data?: Record<string, unknown> }) => {
    server.user = { ...server.user!, user_metadata: { ...server.user!.user_metadata, ...data } };
    server.heard(server.user);
    return { data: { user: server.user }, error: null };
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("making an account", () => {
  it("sends the name, school, address and password, and lays out the desk", async () => {
    server.signUp.mockImplementation(async () => {
      server.user = account();
      server.heard(server.user);
      return { data: { user: { identities: [{}] }, session: {} }, error: null };
    });
    await open();
    type("Họ và tên", "  Nguyễn Thị   Hoa ");
    type(/^Trường/, "THCS Đồng Giao");
    fillIn();
    await send();
    expect(server.signUp).toHaveBeenCalledWith({
      email: "hoa@truong.edu.vn",
      password: "bảng đen phấn trắng",
      options: {
        data: { teacher: { name: "Nguyễn Thị Hoa", school: "THCS Đồng Giao", classes: [] } },
        emailRedirectTo: "https://example.test/focus-buddy-/",
      },
    });
    const heading = screen.getByRole("heading", { level: 1, name: "Xin chào, Nguyễn Thị Hoa" });
    expect(document.activeElement).toBe(heading);
    expect(screen.getByRole("button", { name: "Thêm lớp đầu tiên" })).toBeTruthy();
  });

  it("says what is missing before anything is sent, and goes to that field", async () => {
    await open();
    await send();
    expect(document.activeElement).toBe(screen.getByLabelText("Họ và tên"));
    expect(screen.getByLabelText("Họ và tên").getAttribute("aria-invalid")).toBe("true");
    type("Họ và tên", "Hoa");
    type("Email", "hoa@truong");
    await send();
    expect(document.activeElement).toBe(screen.getByLabelText("Email"));
    type("Email", "hoa@truong.edu.vn");
    type("Mật khẩu", "12345678");
    await send();
    expect(screen.getByRole("alert").textContent).toMatch(/dễ đoán/);
    expect(server.signUp).not.toHaveBeenCalled();
  });

  it("leads to signing in when the address has an account, whichever way the server says so", async () => {
    for (const answer of [
      { data: { user: null, session: null }, error: { code: "user_already_exists" } },
      { data: { user: { identities: [] }, session: null }, error: null },
    ]) {
      server.signUp.mockResolvedValueOnce(answer);
      const view = await open();
      type("Họ và tên", "Hoa");
      fillIn();
      await send();
      expect(screen.getByRole("alert").textContent).toMatch(/đã có tài khoản/);
      await press("Đăng nhập bằng email này");
      expect(screen.queryByLabelText("Họ và tên")).toBeNull();
      expect((screen.getByLabelText("Email") as HTMLInputElement).value.trim()).toBe("Hoa@Truong.edu.vn");
      view.unmount();
    }
  });

  it("tells the teacher to open the mailbox where the server wants the address confirmed", async () => {
    server.signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: null }, error: null });
    await open();
    type("Họ và tên", "Hoa");
    fillIn();
    await send();
    expect(screen.getByRole("status").textContent).toMatch(/Mở hộp thư để xác nhận/);
  });
});

describe("while the server takes no accounts", () => {
  it("shows no form that cannot work, but the way that does", async () => {
    gate(false);
    await open();
    expect(screen.queryByRole("form")).toBeNull();
    expect(screen.getByRole("heading", { name: "Tài khoản thầy cô chưa mở" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /^Nhận kết quả của lớp/ }).getAttribute("href")).toBe(CLASS_SCAN_PATH);
    expect(screen.getByRole("link", { name: /Mở đúng mục đó trong Supabase/, hidden: true }).getAttribute("href")).toBe(
      "https://supabase.com/dashboard/project/abcdefghijklmnopqrst/auth/providers",
    );
  });

  it("notices it also when the answer comes only on sending", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    server.signUp.mockResolvedValue({ data: { user: null, session: null }, error: { code: "email_provider_disabled" } });
    await open();
    type("Họ và tên", "Hoa");
    fillIn();
    await send();
    expect(screen.getByRole("heading", { name: "Tài khoản thầy cô chưa mở" })).toBeTruthy();
  });
});

describe("signing in", () => {
  it("does not say which of the two was wrong", async () => {
    server.signInWithPassword.mockResolvedValue({ data: {}, error: { code: "invalid_credentials" } });
    await open();
    fireEvent.click(screen.getByText("Đăng nhập"));
    fillIn();
    await send();
    expect(server.signInWithPassword).toHaveBeenCalledWith({ email: "hoa@truong.edu.vn", password: "bảng đen phấn trắng" });
    expect(screen.getByRole("alert").textContent).toBe("Email hoặc mật khẩu chưa đúng.");
  });

  it("shows the password only while asked to", async () => {
    await open();
    const field = screen.getByLabelText("Mật khẩu");
    expect(field.getAttribute("type")).toBe("password");
    await press("Hiện mật khẩu");
    expect(field.getAttribute("type")).toBe("text");
    await press("Ẩn mật khẩu");
    expect(field.getAttribute("type")).toBe("password");
  });

  it("waits until it is clear who is there", async () => {
    server.user = account();
    await open(TEACHER_PATH, false);
    expect(screen.queryByRole("form")).toBeNull();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });
});

describe("the classes of a teacher", () => {
  const result = () => {
    const record = grantConsent(emptyResearch(), Date.parse("2026-11-20T08:00:00.000Z"), { guardianForm: true });
    return { scannedAt: "2026-12-20T08:00:00.000Z", summary: summarize(record)! };
  };
  const classNames = () => screen.queryAllByRole("link", { name: /^Lớp/ }).map((link) => link.querySelector("strong")?.textContent);

  it("are added once each, and every one opens its own results", async () => {
    server.user = account();
    await open();
    type("Tên lớp", "Lớp 8A");
    await press("Thêm lớp đầu tiên");
    type("Thêm lớp", "8a");
    await press("Thêm");
    expect(screen.getByRole("alert").textContent).toMatch(/Đã có lớp 8a/);
    type("Thêm lớp", "8B");
    await press("Thêm");
    expect(classNames()).toEqual(["8A", "8B"]);
    fireEvent.click(screen.getByRole("link", { name: /^Lớp8B/ }));
    await settle();
    expect(screen.getByRole("heading", { level: 1, name: "Kết quả lớp 8B" })).toBeTruthy();
  });

  it("keep what another computer has added in the meantime", async () => {
    server.user = account([{ id: "aaaaaaaa", name: "8A" }]);
    await open();
    server.user = account([
      { id: "aaaaaaaa", name: "8A" },
      { id: "bbbbbbbb", name: "9B" },
    ]);
    type("Thêm lớp", "7C");
    await press("Thêm");
    expect(classNames()).toEqual(["8A", "9B", "7C"]);
  });

  it("can be dropped without losing what the students handed in", async () => {
    server.user = account([{ id: "aaaaaaaa", name: "8A" }]);
    claimClass("aaaaaaaa", "t-1");
    saveClass([result()], localStorage, "aaaaaaaa");
    await open();
    expect(screen.getByRole("link", { name: /^Lớp8A/ }).textContent).toMatch(/Đã nhận 1 em/);
    fireEvent.click(screen.getByText("Sửa danh sách lớp"));
    fireEvent.click(screen.getByRole("button", { name: "Bỏ lớp 8A", hidden: true }));
    await settle();
    expect(classNames()).toEqual([]);
    expect(screen.getByRole("link", { name: /1 em\s*chưa xếp lớp/ })).toBeTruthy();
  });

  it("never carry a result of a student to the server", async () => {
    server.user = account([{ id: "aaaaaaaa", name: "8A" }]);
    saveClass([result()], localStorage, "aaaaaaaa");
    await open();
    type("Thêm lớp", "8B");
    await press("Thêm");
    const sent = server.updateUser.mock.calls.map(([body]) => body);
    expect(sent).toEqual([
      { data: { teacher: { name: "Nguyễn Thị Hoa", school: "THCS Đồng Giao", classes: [{ id: "aaaaaaaa", name: "8A" }, { id: expect.any(String), name: "8B" }] } } },
    ]);
  });

  it("are chosen on the results page, and results without a class are filed there", async () => {
    server.user = account([
      { id: "aaaaaaaa", name: "8A" },
      { id: "bbbbbbbb", name: "8B" },
    ]);
    saveClass([result()]);
    await open(`${CLASS_SCAN_PATH}?lop=chua-xep`);
    const note = screen.getByText("1 em này chưa thuộc lớp nào.").parentElement!;
    fireEvent.change(within(note).getByLabelText("Chuyển vào lớp"), { target: { value: "bbbbbbbb" } });
    await press("Chuyển vào lớp 8B");
    expect(screen.getByTestId("where").textContent).toBe(`${CLASS_SCAN_PATH}?lop=bbbbbbbb`);
    expect(screen.getByRole("heading", { name: "Lớp 8B đã có 1 em" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Đang nhận cho"), { target: { value: "aaaaaaaa" } });
    await settle();
    expect(screen.getByRole("heading", { level: 1, name: "Kết quả lớp 8A" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /đã có 1 em/ })).toBeNull();
  });

  it("are out of sight once the teacher has signed out", async () => {
    server.user = account([{ id: "aaaaaaaa", name: "8A" }]);
    await open();
    await press("Đăng xuất");
    expect(screen.getByRole("heading", { level: 1, name: "Góc thầy cô" })).toBeTruthy();
    expect(classNames()).toEqual([]);
  });
});

describe("changing the password", () => {
  it("asks for the one in use first", async () => {
    server.user = account();
    server.signInWithPassword.mockResolvedValueOnce({ data: {}, error: { code: "invalid_credentials" } }).mockResolvedValue({ data: {}, error: null });
    await open();
    fireEvent.click(screen.getByText("Đổi mật khẩu", { selector: "strong, span, h3, h4" }));
    type("Mật khẩu đang dùng", "không phải nó");
    type("Mật khẩu mới", "phấn trắng bảng đen");
    const form = screen.getByLabelText("Mật khẩu mới").closest("form")!;
    fireEvent.submit(form);
    await settle();
    expect(within(form).getByRole("alert", { hidden: true }).textContent).toBe("Mật khẩu đang dùng chưa đúng.");
    expect(server.updateUser).not.toHaveBeenCalled();
    fireEvent.submit(form);
    await settle();
    expect(server.updateUser).toHaveBeenCalledWith({ password: "phấn trắng bảng đen" });
    expect(within(form).getByRole("status", { hidden: true }).textContent).toBe("Đã đổi mật khẩu.");
  });
});
