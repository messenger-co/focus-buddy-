import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const TOKEN = "sb-test-auth-token";
type User = { id: string; email: string; is_anonymous: boolean; user_metadata: Record<string, unknown> };
/** A stand-in for the sign-in library: it keeps the session where the real one does, and tells who listens. */
const cloud = vi.hoisted(() => ({
  tell: null as null | ((event: string, session: unknown) => void),
  offline: false,
  anew: vi.fn(),
}));
vi.mock("../cloudConfig", () => ({
  cloudConfigured: true,
  apiConfigured: true,
  apiBaseUrl: "https://test.invalid/functions/v1",
  cloudAddress: { url: "https://test.invalid", publishableKey: "sb_publishable_test" },
  SESSION_KEY: "sb-test-auth-token",
  authRedirectUrl: () => "https://example.test/focus-buddy-/",
  friendlyError: (error: unknown, fallback: string) => (error instanceof Error ? error : new Error(fallback)),
}));
vi.mock("../cloud", () => {
  const saved = () => JSON.parse(localStorage.getItem("sb-test-auth-token") ?? "null");
  return {
    supabase: {
      auth: {
        getSession: async () => (cloud.offline ? { data: { session: null }, error: { name: "AuthRetryableFetchError" } } : { data: { session: saved() }, error: null }),
        getUser: async () => ({ data: { user: saved()?.user ?? null }, error: null }),
        refreshSession: async () => ({ data: { session: saved() }, error: null }),
        // Like the real one: whoever listens hears of the new account before the call returns.
        signUp: async ({ email, options }: { email: string; options: { data: Record<string, unknown> } }) => {
          const session = { access_token: "x", user: { id: "id-moi", email, is_anonymous: false, identities: [{}], user_metadata: options.data } };
          localStorage.setItem("sb-test-auth-token", JSON.stringify(session));
          cloud.tell?.("SIGNED_IN", session);
          return { data: { user: session.user, session }, error: null };
        },
        onAuthStateChange: (listen: (event: string, session: unknown) => void) => {
          cloud.tell = listen;
          return { data: { subscription: { unsubscribe: () => (cloud.tell = null) } } };
        },
        signOut: async () => {
          if (cloud.offline) return { error: { name: "AuthRetryableFetchError" } };
          localStorage.removeItem("sb-test-auth-token");
          cloud.tell?.("SIGNED_OUT", null);
          return { error: null };
        },
      },
    },
  };
});
vi.mock("./session", async (original) => ({ ...(await original<typeof import("./session")>()), startAnew: cloud.anew }));

import App from "../App";
import { updateAppearance } from "../foundation/appearance";
import { FAMILY_GOLDEN_PATH } from "../golden/prefix";
import { FamilyGoldenPage, fetchPage, SettingsPanel } from "../pages";
import { CLASS_SCAN_PATH } from "../research/paths";
import { TEACHER_PATH } from "../teacher/teacher";
import { noteStudents } from "../teacher/trusted";
import { betaAllowed } from "../foundation/beta";
import { GUEST, readOwner } from "./shelf";
import { studentAddress } from "./student";

const student = (username: string, name: string): User => ({ id: `id-${username}`, email: studentAddress(username), is_anonymous: false, user_metadata: { student: { name } } });
const an = student("minhanh8a", "Minh Anh");
const binh = student("binh8b", "Bình");
const hoa: User = { id: "t-1", email: "hoa@truong.edu.vn", is_anonymous: false, user_metadata: { teacher: { name: "Nguyễn Thị Hoa" } } };
const keep = (user: User) => localStorage.setItem(TOKEN, JSON.stringify({ access_token: "x", user }));
const mount = async (path = "/hanh-trinh") => {
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  await waitFor(() => expect(cloud.tell).toBeTruthy());
  return view;
};
const arrive = (user: User) => {
  keep(user);
  act(() => cloud.tell!("SIGNED_IN", { access_token: "x", user }));
};
const startScreen = () => screen.queryByRole("form", { name: /^(Tạo tài khoản|Đăng nhập)$/ });
const site = () => screen.queryByRole("navigation", { name: "Điều hướng chính" });

beforeAll(async () => {
  await Promise.all([fetchPage("/"), fetchPage("/hanh-trinh"), fetchPage(TEACHER_PATH), fetchPage(CLASS_SCAN_PATH), FamilyGoldenPage.fetch(), SettingsPanel.fetch()]);
});
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  cloud.offline = false;
  updateAppearance({ motion: "minimal" });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      String(url).endsWith("/settings") ? new Response(JSON.stringify({ external: { email: true }, disable_signup: false })) : new Response("{}"),
    ),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("who may come in", () => {
  it("shows the start screen at every address to somebody without an account", async () => {
    for (const path of ["/", "/hanh-trinh", TEACHER_PATH, "/chua-co-trang-nay"]) {
      const view = await mount(path);
      expect(startScreen(), path).toBeTruthy();
      expect(site(), path).toBeNull();
      view.unmount();
    }
  });

  it("does not count a guest of the discussion room as signed in", async () => {
    keep({ id: "g-1", email: "", is_anonymous: true, user_metadata: {} });
    await mount();
    expect(startScreen()).toBeTruthy();
  });

  it("opens the site at once to somebody who is signed in, also without a network", async () => {
    keep(an);
    cloud.offline = true;
    await mount();
    expect(startScreen()).toBeNull();
    expect(site()).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tài khoản của em: Minh Anh" })).toBeTruthy();
  });

  it("opens the site where somebody signs in, and closes it where they sign out", async () => {
    await mount();
    arrive(an);
    expect(startScreen()).toBeNull();
    expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy();
    expect(readOwner()).toEqual({ id: an.id, role: "student" });
    fireEvent.click(screen.getByRole("button", { name: "Tài khoản của em: Minh Anh" }));
    const card = await screen.findByRole("region", { name: "Tài khoản" });
    expect(card.textContent).toContain("Tên đăng nhập: minhanh8a");
    expect(document.body.textContent).not.toContain("focus-buddy.invalid");
    await act(async () => void fireEvent.click(within(card).getByRole("button", { name: "Đăng xuất" })));
    expect(site()).toBeNull();
    expect(startScreen()?.getAttribute("aria-label")).toBe("Đăng nhập");
  });

  it("signs out on this device even when the server cannot be told", async () => {
    keep(an);
    await mount();
    cloud.offline = true;
    fireEvent.click(screen.getByRole("button", { name: "Tài khoản của em: Minh Anh" }));
    const card = await screen.findByRole("region", { name: "Tài khoản" });
    await act(async () => void fireEvent.click(within(card).getByRole("button", { name: "Đăng xuất" })));
    expect(startScreen()).toBeTruthy();
    expect(localStorage.getItem(TOKEN)).toBeNull();
  });

  it("closes the site when another tab signs out", async () => {
    keep(an);
    await mount();
    localStorage.removeItem(TOKEN);
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: TOKEN, newValue: null })));
    expect(startScreen()).toBeTruthy();
  });

  it("asks somebody who has been here before to sign in, a newcomer to make an account", async () => {
    const view = await mount();
    expect(startScreen()?.getAttribute("aria-label")).toBe("Tạo tài khoản");
    arrive(hoa);
    localStorage.removeItem(TOKEN);
    view.unmount();
    await mount();
    expect(startScreen()?.getAttribute("aria-label")).toBe("Đăng nhập");
    expect(screen.getByLabelText("Email")).toBeTruthy();
  });
});

describe("the next student at the same computer", () => {
  it("starts from a page that has read nothing of the one before", async () => {
    localStorage.setItem("focus-buddy-research-v1", "của An");
    await mount();
    arrive(an);
    expect(cloud.anew).not.toHaveBeenCalled();
    arrive(binh);
    expect(cloud.anew).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("focus-buddy-research-v1")).toBeNull();
    // The page of the first one is still open until the browser has read it anew: nothing of the second shows on it.
    expect(screen.queryByText("Bình")).toBeNull();
  });

  it("sees nothing of the one before even when the browser was closed in between", async () => {
    localStorage.setItem("focus-buddy-account-v1", JSON.stringify({ id: an.id, role: "student" }));
    localStorage.setItem("focus-buddy-research-v1", "của An");
    keep(binh);
    await mount();
    expect(site()).toBeNull();
    await waitFor(() => expect(cloud.anew).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem("focus-buddy-research-v1")).toBeNull();
  });

  it("is noticed also by a tab that was open before", async () => {
    keep(an);
    await mount();
    act(() => cloud.tell!("SIGNED_IN", { access_token: "x", user: an }));
    localStorage.setItem("focus-buddy-account-v1", JSON.stringify({ id: binh.id, role: "student" }));
    keep(binh);
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: TOKEN, newValue: "{}" })));
    expect(cloud.anew).toHaveBeenCalledTimes(1);
  });
});

describe("without an account", () => {
  it("parents get their page and nothing else", async () => {
    await mount(FAMILY_GOLDEN_PATH);
    expect(startScreen()).toBeNull();
    expect(site()).toBeNull();
    expect(await screen.findByLabelText(/Mã/)).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Đăng nhập" }));
    expect(startScreen()).toBeTruthy();
  });

  it("the site still opens while the server does not answer, and signing in stays in reach", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    await mount();
    fireEvent.click(await screen.findByRole("button", { name: "Vào với tư cách khách" }));
    expect(startScreen()).toBeNull();
    fireEvent.click(within(document.querySelector("header")!).getByRole("button", { name: "Đăng nhập" }));
    expect(startScreen()).toBeTruthy();
  });
});

describe("a guest", () => {
  const RECORD = "focus-buddy-research-v1";
  const PASS = "focus-buddy-without-account";
  const enter = async (path?: string) => {
    const view = await mount(path);
    fireEvent.click(await screen.findByRole("button", { name: /^Vào với tư cách khách/ }));
    return view;
  };

  it("gets the pages of a student, and reads that a class takes an account", async () => {
    await enter("/");
    expect(site()).toBeTruthy();
    expect(readOwner()).toEqual(GUEST);
    const ask = await screen.findByRole("region", { name: "Có mã lớp của thầy cô?" });
    expect(ask.textContent).toContain("Em đang là khách nên chưa vào lớp được");
    expect(screen.queryByLabelText("Mã lớp")).toBeNull();
    // Nothing of a teacher's, in the menus or on the page.
    expect(screen.queryByRole("link", { name: /Góc thầy cô|Nhận kết quả của lớp|Dành cho thầy cô/ })).toBeNull();
    fireEvent.click(within(ask).getByRole("button", { name: "Đăng nhập" }));
    expect(startScreen()?.getAttribute("aria-label")).toBe("Tạo tài khoản");
    expect(screen.getByLabelText(/^Tên đăng nhập/)).toBeTruthy();
  });

  it("does not get into the pages of a teacher", async () => {
    const view = await enter(CLASS_SCAN_PATH);
    expect(await screen.findByRole("heading", { level: 1, name: "Trang này của thầy cô" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Thầy cô đăng nhập" }));
    expect(screen.getByLabelText("Email")).toBeTruthy();
    view.unmount();
    sessionStorage.clear();
    localStorage.clear();
    await enter(TEACHER_PATH);
    expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy();
    expect(screen.queryByText("Tài khoản")).toBeNull();
    expect(document.querySelector(".tc-shelf")).toBeNull();
  });

  it("nor does a student with an account, who is shown the way to the code that is scanned there", async () => {
    keep(an);
    const view = await mount(CLASS_SCAN_PATH);
    expect(await screen.findByRole("heading", { level: 1, name: "Trang này của thầy cô" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Thầy cô đăng nhập" })).toBeNull();
    expect(screen.getByRole("link", { name: "Mã QR cho thầy cô quét" }).getAttribute("href")).toBe("/nghien-cuu#nop-ma-qr");
    view.unmount();
    localStorage.clear();
    sessionStorage.clear();
    keep(hoa);
    await mount(CLASS_SCAN_PATH);
    expect(await screen.findByRole("heading", { level: 1, name: "Nhận kết quả của lớp" })).toBeTruthy();
  });

  it("a teacher without a single student has none of a teacher's short cuts: anybody can sign up as one", async () => {
    keep(hoa);
    await mount(TEACHER_PATH);
    expect(betaAllowed()).toBe(false);
    act(() => noteStudents("t-1", 47));
    expect(betaAllowed()).toBe(true);
    act(() => noteStudents("t-1", 0));
    expect(betaAllowed()).toBe(false);
  });

  it("is asked again in a new tab, but not after a reload", async () => {
    const view = await enter();
    view.unmount();
    const again = await mount();
    expect(site()).toBeTruthy();
    again.unmount();
    sessionStorage.clear();
    await mount();
    expect(startScreen()).toBeTruthy();
  });

  it("sees nothing of a student who has signed out here", async () => {
    keep(an);
    localStorage.setItem(RECORD, "của An");
    const view = await mount();
    localStorage.removeItem(TOKEN);
    view.unmount();
    await enter();
    // The page is read anew, with An's things put away.
    expect(cloud.anew).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(RECORD)).toBeNull();
    expect(site()).toBeNull();
  });

  it("is not let back in by an old tab once a student has been here", async () => {
    sessionStorage.setItem(PASS, "1");
    localStorage.setItem("focus-buddy-account-v1", JSON.stringify({ id: an.id, role: "student" }));
    await mount();
    expect(site()).toBeNull();
    expect(startScreen()).toBeTruthy();
  });

  it("keeps what they did when they make an account, without the page starting over", async () => {
    await enter("/");
    localStorage.setItem(RECORD, "của khách");
    fireEvent.click(within(await screen.findByRole("region", { name: "Có mã lớp của thầy cô?" })).getByRole("button", { name: "Đăng nhập" }));
    expect((screen.getByRole("checkbox", { name: /Mang theo kết quả/ }) as HTMLInputElement).checked).toBe(true);
    for (const [label, value] of [[/^Tên đăng nhập/, "khachmoi"], [/^Tên của em/, "Khách Mới"], [/^Mật khẩu/, "mèo con 88"]] as const)
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    await act(async () => void fireEvent.submit(startScreen()!));
    await waitFor(() => expect(site()).toBeTruthy());
    expect(readOwner()).toEqual({ id: "id-moi", role: "student" });
    expect(localStorage.getItem(RECORD)).toBe("của khách");
    expect(cloud.anew).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "Có mã lớp của thầy cô?" })).toBeNull();
  });

  it("leaves it to the guests when they say it was not theirs, or sign in to an account they have", async () => {
    await enter("/");
    localStorage.setItem(RECORD, "của khách");
    arrive(binh);
    expect(cloud.anew).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(RECORD)).toBeNull();
    expect(localStorage.getItem(`focus-buddy-shelf-v1/${GUEST.id}/${RECORD}`)).toBe("của khách");
  });
});
