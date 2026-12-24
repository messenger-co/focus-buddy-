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
import { TEACHER_PATH } from "../teacher/teacher";
import { readOwner } from "./shelf";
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
  await Promise.all([fetchPage("/hanh-trinh"), FamilyGoldenPage.fetch(), SettingsPanel.fetch()]);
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
    fireEvent.click(await screen.findByRole("button", { name: "Vào không cần tài khoản" }));
    expect(startScreen()).toBeNull();
    fireEvent.click(within(document.querySelector("header")!).getByRole("button", { name: "Đăng nhập" }));
    expect(startScreen()).toBeTruthy();
  });
});
