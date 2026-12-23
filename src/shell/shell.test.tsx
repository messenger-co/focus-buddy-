import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BETA_IDS } from "../foundation/beta";
import { CLASS_SCAN_PATH } from "../research/paths";
import { TEACHER_PATH } from "../teacher/teacher";
import { menuSections, navEntriesFor, pageTitle } from "./nav";
import SiteMenu from "./SiteMenu";
import TabBar from "./TabBar";

const OFF = Object.fromEntries(BETA_IDS.map((id) => [id, false])) as never;

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("site menu", () => {
  const renderMenu = () => {
    const calls = { onClose: vi.fn(), onPick: vi.fn(), onChat: vi.fn(), onTheme: vi.fn(), onSettings: vi.fn() };
    render(
      <MemoryRouter>
        <SiteMenu state="open" sections={menuSections(OFF)} dark={false} {...calls} />
      </MemoryRouter>,
    );
    return calls;
  };

  it("lists every page of the top bar and the teachers' pages once, each with a line that says what it is for", () => {
    renderMenu();
    const links = within(screen.getByRole("navigation", { name: "Tất cả các trang" })).getAllByRole("link");
    const bar = navEntriesFor(OFF).flatMap((e) => ("items" in e ? e.items : [e])).map((e) => e.to);
    expect(links.map((a) => a.getAttribute("href")).sort()).toEqual([...bar, TEACHER_PATH, CLASS_SCAN_PATH].sort());
    for (const link of links) expect(link.querySelector("small")?.textContent).toBeTruthy();
  });

  it("names a page by its own title before that of the page it lies under", () => {
    expect(pageTitle(CLASS_SCAN_PATH)).toBe("Nhận kết quả của lớp");
    expect(pageTitle("/nghien-cuu")).toBe("Hồ sơ nghiên cứu");
    expect(pageTitle("/tap-trung-vang/nhiem-vu")).toBe("20 phút tập trung vàng");
  });

  it("takes focus, keeps Tab inside, and closes on Escape", () => {
    const calls = renderMenu();
    const dialog = screen.getByRole("dialog", { name: "Trình đơn" });
    const close = within(dialog).getByRole("button", { name: "Đóng trình đơn" });
    const settings = within(dialog).getByRole("button", { name: "Cài đặt" });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(settings);
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(calls.onClose).toHaveBeenCalledTimes(1);
  });
});

describe("phone tab bar", () => {
  const renderTabs = (path: string, done: number | null = null) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <TabBar done={done} />
      </MemoryRouter>,
    );

  it("marks the tab of the page that is open, sub-pages included", () => {
    renderTabs("/tap-trung-vang/nhiem-vu");
    const tabs = screen.getAllByRole("link");
    expect(tabs).toHaveLength(5);
    expect(tabs.filter((t) => t.getAttribute("aria-current") === "page").map((t) => t.getAttribute("aria-label"))).toEqual([
      "20 phút tập trung vàng",
    ]);
  });

  it("shows how much of a running session has passed, without a number", () => {
    renderTabs("/", 0.4);
    const ring = document.querySelector<HTMLElement>("[data-live]")!;
    expect(ring.style.getPropertyValue("--done")).toBe("0.4");
    expect(screen.getByRole("navigation").textContent).not.toMatch(/\d\d:\d\d/);
  });
});
