import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** A stand-in for the sign-in server: one account, and the answers it gives. */
const server = vi.hoisted(() => ({
  user: null as null | { id: string; email: string; is_anonymous: boolean; user_metadata: Record<string, unknown> },
  heard: (_user: unknown) => {},
  signInWithPassword: vi.fn(),
  updateUser: vi.fn(),
  /** What the database holds beside the list of classes, by the key of the class. */
  held: {} as Record<string, { students?: unknown[]; works?: number; fresh?: number }>,
}));
vi.mock("../cloudConfig", () => ({
  cloudConfigured: true,
  cloudAddress: { url: "https://abcdefghijklmnopqrst.supabase.co", publishableKey: "sb_publishable_test" },
  authRedirectUrl: () => "https://example.test/focus-buddy-/",
}));
vi.mock("../cloud", () => ({
  supabase: {
    auth: {
      signInWithPassword: server.signInWithPassword,
      updateUser: server.updateUser,
      getUser: async () => ({ data: { user: server.user }, error: null }),
      refreshSession: async () => ({ data: {}, error: null }),
    },
    // Students, photos and letters have tests of their own: ClassRegister.test.tsx.
    rpc: async (name: string) => {
      const saved = server.user?.user_metadata.teacher as { classes?: { id: string; name: string }[] } | undefined;
      const classes = (saved?.classes ?? []).map((one, i) => ({ id: `c-${one.id}`, key: one.id, name: one.name, code: `K7M2Q${i + 2}`, students: [], works: 0, fresh: 0, ...server.held[one.id] }));
      return { data: name === "fb_my_classes" ? classes : name === "fb_class_works" ? { total: 0, rows: [] } : [], error: null };
    },
  },
}));

import { saveClass, summarize } from "../research/classSummary";
import ClassScanPage from "../research/ClassScanPage";
import { CLASS_SCAN_PATH } from "../research/paths";
import { emptyResearch, grantConsent } from "../research/store";
import { claimClass } from "./owners";
import { studentAddress, studentOf } from "../account/student";
import TeacherPage from "./TeacherPage";
import { TEACHER_PATH, teacherOf } from "./teacher";

const account = (classes: { id: string; name: string }[] = []) => ({
  id: "t-1",
  email: "hoa@truong.edu.vn",
  is_anonymous: false,
  user_metadata: { teacher: { name: "Nguyễn Thị Hoa", school: "THCS Đồng Giao", classes } },
});
const signIn = vi.fn();
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 0))));

function Site({ known = true }: { known?: boolean }) {
  const [user, setUser] = useState(server.user);
  server.heard = (next) => setUser(next as never);
  const teacher = teacherOf(user as never);
  return (
    <Routes>
      <Route path={TEACHER_PATH} element={<TeacherPage teacher={teacher} student={studentOf(user as never)} known={known} onSignIn={signIn} onSignOut={async () => setUser(null)} />} />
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

beforeEach(() => {
  localStorage.clear();
  server.user = null;
  server.held = {};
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

describe("the teachers' page without a teacher", () => {
  it("leads to the start screen, and to the results of one class, which need no account", async () => {
    await open();
    expect(screen.queryByRole("form")).toBeNull();
    expect(screen.getByRole("link", { name: /^Nhận kết quả của một lớp/ }).getAttribute("href")).toBe(CLASS_SCAN_PATH);
    await press("Đăng nhập");
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it("tells a student whose page it is, and shows the way to their own", async () => {
    server.user = { id: "s-1", email: studentAddress("minhanh8a"), is_anonymous: false, user_metadata: { student: { name: "Minh Anh" } } };
    await open();
    expect(screen.getByRole("heading", { name: "Trang này dành cho thầy cô" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Xem tiến trình của em/ }).getAttribute("href")).toBe("/hanh-trinh");
    expect(screen.queryByRole("button", { name: "Đăng nhập" })).toBeNull();
  });

  it("waits until it is clear who is there", async () => {
    server.user = account();
    await open(TEACHER_PATH, false);
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });

  it("opens the line for the name to a teacher who has given none yet", async () => {
    server.user = { ...account(), user_metadata: { teacher: { name: "", school: "", classes: [] } } };
    await open();
    expect(screen.getByRole("heading", { level: 1, name: "Xin chào, thầy cô" })).toBeTruthy();
    expect(screen.getByLabelText("Họ và tên").closest("details")?.open).toBe(true);
    type("Họ và tên", " Nguyễn Thị  Hoa ");
    fireEvent.submit(screen.getByLabelText("Họ và tên").closest("form")!);
    await settle();
    expect(screen.getByRole("heading", { level: 1, name: "Xin chào, Nguyễn Thị Hoa" })).toBeTruthy();
  });
});

describe("the classes of a teacher", () => {
  const result = () => {
    const record = grantConsent(emptyResearch(), Date.parse("2026-11-20T08:00:00.000Z"), { guardianForm: true });
    return { scannedAt: "2026-12-20T08:00:00.000Z", summary: summarize(record)! };
  };
  const classNames = () => [...document.querySelectorAll(".tc-shelf .tc-book strong")].map((name) => name.textContent);
  const book = (name: string) => screen.getByRole("button", { name: new RegExp(`^Lớp\\s*${name}`) });

  it("are added once each, and the new one lies open with its code", async () => {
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
    expect(screen.getByRole("heading", { level: 2, name: "Lớp 8B" })).toBeTruthy();
    expect(screen.getByLabelText("K 7 M 2 Q 3")).toBeTruthy();
    fireEvent.click(book("8A"));
    await settle();
    expect(screen.getByRole("heading", { level: 2, name: "Lớp 8A" })).toBeTruthy();
    expect(book("8A").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("where").textContent).toContain("xem=hoc-sinh");
  });

  it("say on their covers how many students they have and what is new, and lead there in one press", async () => {
    server.user = account([
      { id: "aaaaaaaa", name: "8A" },
      { id: "bbbbbbbb", name: "9B" },
    ]);
    server.held.bbbbbbbb = { students: [{ id: "s-1", name: "Minh An", username: "an9b", works: 3 }], works: 3, fresh: 2 };
    await open();
    expect(book("8A").textContent).toContain("Chưa có em nào");
    expect(book("9B").textContent).toMatch(/1 em.*2 bài mới/);
    await press("Xem 2 bài làm mới");
    expect(screen.getByTestId("where").textContent).toBe(`${TEACHER_PATH}?lop=bbbbbbbb&xem=bai-lam`);
    expect(screen.getByRole("tab", { name: /Bài làm/ }).getAttribute("aria-selected")).toBe("true");
  });

  it("open at the page the address names, also at the one letters used to have", async () => {
    server.user = account([
      { id: "aaaaaaaa", name: "8A" },
      { id: "bbbbbbbb", name: "9B" },
    ]);
    await open(`${TEACHER_PATH}?lop=bbbbbbbb&xem=thu`);
    expect(screen.getByRole("heading", { level: 2, name: "Lớp 9B" })).toBeTruthy();
    expect(screen.getByLabelText("Lời thư")).toBeTruthy();
    cleanup();
    await open(`${TEACHER_PATH}#gui-thu`);
    // The class that was open last is open again.
    expect(screen.getByRole("heading", { level: 2, name: "Lớp 9B" })).toBeTruthy();
    expect(screen.getByLabelText("Lời thư")).toBeTruthy();
  });

  it("are changed from the open register as well, which stays at the same page", async () => {
    server.user = account([
      { id: "aaaaaaaa", name: "8A" },
      { id: "bbbbbbbb", name: "9B" },
    ]);
    await open(`${TEACHER_PATH}?lop=aaaaaaaa&xem=thu`);
    fireEvent.change(screen.getByLabelText("Đổi sang lớp khác"), { target: { value: "bbbbbbbb" } });
    await settle();
    expect(screen.getByRole("heading", { level: 2, name: "Lớp 9B" })).toBeTruthy();
    expect(screen.getByTestId("where").textContent).toBe(`${TEACHER_PATH}?lop=bbbbbbbb&xem=thu`);
    expect(book("9B").getAttribute("aria-pressed")).toBe("true");
  });

  it("take another name from their own cover", async () => {
    server.user = account([{ id: "aaaaaaaa", name: "8A" }]);
    await open();
    await press("Sửa lớp");
    type("Tên lớp", "8A1");
    await press("Lưu tên");
    expect(classNames()).toEqual(["8A1"]);
    expect(screen.queryByRole("button", { name: "Lưu tên" })).toBeNull();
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
    await open(`${TEACHER_PATH}?xem=ket-qua`);
    expect(screen.getByRole("heading", { name: "Đã nhận kết quả của 1 em" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Xem kết quả và quét tiếp" }).getAttribute("href")).toBe(`${CLASS_SCAN_PATH}?lop=aaaaaaaa`);
    await press("Sửa lớp");
    await press("Bỏ lớp 8A");
    // One press only asks.
    expect(classNames()).toEqual(["8A"]);
    await press("Bấm lần nữa để bỏ lớp");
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
