import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BETA_IDS } from "../foundation/beta";
import { CARE_PATH } from "../care/care";
import { CASE_PATH } from "../case/path";
import { DOORS_PATH } from "../doors/doors";
import { CLASS_SCAN_PATH } from "../research/paths";
import type { Student } from "../account/student";
import { TEACHER_PATH, type Teacher } from "../teacher/teacher";
import { ReaderContext } from "../foundation/reader";
import { BOARD_PATH } from "../streak/paths";
import { menuSections, navEntriesFor, pageTitle, STUDENT_ONLY } from "./nav";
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
  const renderMenu = (who: { student?: Student; teacher?: Teacher; onSignIn?: () => void } = {}) => {
    const calls = { onClose: vi.fn(), onPick: vi.fn(), onChat: vi.fn(), onTheme: vi.fn(), onSettings: vi.fn() };
    render(
      <MemoryRouter>
        <SiteMenu
          state="open"
          sections={menuSections(OFF, who.student ? "student" : who.teacher ? "teacher" : "visitor")}
          student={who.student ?? null}
          teacher={who.teacher ?? null}
          onSignIn={who.onSignIn ?? null}
          dark={false}
          {...calls}
        />
      </MemoryRouter>,
    );
    return calls;
  };

  it("lists every page of the top bar and the teachers' pages once, each with a line that says what it is for", () => {
    renderMenu();
    const links = within(screen.getByRole("navigation", { name: "Tất cả các trang" })).getAllByRole("link");
    const bar = navEntriesFor(OFF).flatMap((e) => ("items" in e ? e.items : [e])).map((e) => e.to);
    expect(links.map((a) => a.getAttribute("href")).sort()).toEqual([...bar, CARE_PATH, CASE_PATH, DOORS_PATH, TEACHER_PATH, CLASS_SCAN_PATH].sort());
    for (const link of links) {
      expect(link.querySelector("small")?.textContent).toBeTruthy();
      // A page without a picture of its own would stand out of line.
      expect(link.querySelector(".pa")).toBeTruthy();
    }
  });

  it("shows a student their account, and no pages for teachers", () => {
    const calls = renderMenu({ student: { id: "s-1", username: "minhanh8a", name: "Minh Anh" } });
    const links = within(screen.getByRole("navigation", { name: "Tất cả các trang" })).getAllByRole("link");
    for (const path of [TEACHER_PATH, CLASS_SCAN_PATH]) expect(links.map((a) => a.getAttribute("href"))).not.toContain(path);
    fireEvent.click(screen.getByRole("button", { name: /Minh Anh/ }));
    expect(calls.onSettings).toHaveBeenCalledTimes(1);
  });

  it("leads a teacher to the classes, and a visitor without an account to signing in", () => {
    renderMenu({ teacher: { id: "t-1", email: "hoa@truong.edu.vn", name: "Nguyễn Thị Hoa", school: "", classes: [] } });
    expect(screen.getByRole("link", { name: /Nguyễn Thị Hoa/ }).getAttribute("href")).toBe(TEACHER_PATH);
    cleanup();
    const signIn = vi.fn();
    renderMenu({ onSignIn: signIn });
    fireEvent.click(screen.getByRole("button", { name: /^Đăng nhập/ }));
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it("gives a teacher no page of a student's own record, and never says \"em\" to them", () => {
    render(
      <MemoryRouter>
        <ReaderContext value="teacher">
          <SiteMenu
            state="open"
            sections={menuSections(OFF, "teacher")}
            student={null}
            teacher={{ id: "t-1", email: "hoa@truong.edu.vn", name: "Cô Hoa", school: "", classes: [] }}
            onSignIn={null}
            dark={false}
            onClose={vi.fn()}
            onPick={vi.fn()}
            onChat={vi.fn()}
            onTheme={vi.fn()}
            onSettings={vi.fn()}
          />
          <TabBar done={null} teacher />
        </ReaderContext>
      </MemoryRouter>,
    );
    const links = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    const bar = navEntriesFor(OFF, "teacher").flatMap((e) => ("items" in e ? e.items : [e])).map((e) => e.to);
    for (const own of [...STUDENT_ONLY, "/"]) for (const list of [links, bar]) expect(list).not.toContain(own);
    for (const theirs of [TEACHER_PATH, CLASS_SCAN_PATH, BOARD_PATH]) for (const list of [links, bar]) expect(list).toContain(theirs);
    expect(document.body.textContent?.replace(/(?:các|từng|mỗi) em/giu, "")).not.toMatch(/(^|[^\p{L}])em(?!\p{L})/iu);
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
