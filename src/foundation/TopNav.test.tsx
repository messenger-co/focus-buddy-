import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { Clock3, Home, Sparkles, Target } from "lucide-react";
import TopNav, { flattenNav, matchesPath, type NavEntry } from "./TopNav";

afterEach(cleanup);

const entries: NavEntry[] = [
  { to: "/", icon: Home, label: "Trang chủ" },
  { to: "/vang", icon: Sparkles, label: "Vàng", featured: true },
  {
    id: "focus",
    icon: Target,
    label: "Tập trung",
    items: [
      { to: "/tap-trung", icon: Clock3, label: "Giờ tập trung", hint: "Đồng hồ" },
      { to: "/tro-choi", icon: Clock3, label: "Trò chơi" },
    ],
  },
];

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

const show = (path = "/", live = false) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <TopNav items={entries} live={live} label="Điều hướng chính" />
      <button type="button">Ngoài</button>
      <Routes>
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );

const nav = () => within(screen.getByRole("navigation", { name: "Điều hướng chính" }));

describe("top navigation groups", () => {
  it("hides grouped pages until their menu is opened", () => {
    show();
    const toggle = nav().getByRole("button", { name: "Tập trung" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(nav().queryByRole("link", { name: "Giờ tập trung" })).toBeNull();
    expect(nav().getAllByRole("link").map((l) => l.textContent)).toEqual(["Trang chủ", "Vàng"]);

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const link = nav().getByRole("link", { name: "Giờ tập trung" });
    // The hint is shown but the link's name stays the page name.
    expect(link.textContent).toContain("Đồng hồ");
    fireEvent.click(link);
    expect(screen.getByTestId("where").textContent).toBe("/tap-trung");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.className).toContain("active");
  });

  it("supports the keyboard: arrows move, Escape closes and returns focus", () => {
    show();
    const toggle = nav().getByRole("button", { name: "Tập trung" });
    toggle.focus();
    fireEvent.keyDown(toggle, { key: "ArrowDown" });
    expect(document.activeElement).toBe(nav().getByRole("link", { name: "Giờ tập trung" }));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(nav().getByRole("link", { name: "Trò chơi" }));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(nav().getByRole("link", { name: "Giờ tập trung" }));
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(document.activeElement).toBe(nav().getByRole("link", { name: "Trò chơi" }));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
  });

  it("closes when focus or a click goes elsewhere", () => {
    show();
    const toggle = nav().getByRole("button", { name: "Tập trung" });
    fireEvent.click(toggle);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Ngoài" }));
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(toggle);
    const outside = screen.getByRole("button", { name: "Ngoài" });
    fireEvent.blur(nav().getByRole("link", { name: "Trò chơi" }), { relatedTarget: outside });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });

  it("marks the group of the current page and shows the live dot on it", () => {
    const { container } = show("/tro-choi", true);
    const toggle = nav().getByRole("button", { name: "Tập trung" });
    expect(toggle.className).toContain("active");
    expect(toggle.querySelector(".live-dot")).toBeTruthy();
    expect(container.querySelector(".topnav-link.featured")?.textContent).toBe("Vàng");
  });
});

describe("navigation helpers", () => {
  it("matches pages the way NavLink does", () => {
    expect(matchesPath("/", "/")).toBe(true);
    expect(matchesPath("/", "/tap-trung")).toBe(false);
    expect(matchesPath("/tap-trung", "/tap-trung")).toBe(true);
    expect(matchesPath("/tap-trung", "/tap-trung-vang")).toBe(false);
    expect(matchesPath("/the-gioi-3d", "/the-gioi-3d/phong")).toBe(true);
    expect(flattenNav(entries).map((e) => e.to)).toEqual(["/", "/vang", "/tap-trung", "/tro-choi"]);
  });
});
