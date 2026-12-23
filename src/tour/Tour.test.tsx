import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { isTour, TOUR_PATH } from "./path";
import Tour from "./Tour";

const scrollTo = vi.fn();
beforeEach(() => {
  scrollTo.mockClear();
  vi.stubGlobal("scrollTo", scrollTo);
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  // jsdom has no layout: give everything that is on the page a size.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(40, 120, 300, 80));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const pressed = vi.fn();
function Page() {
  return (
    <main>
      <a href="#x" data-tour="start">
        Bắt đầu 20 phút
      </a>
      <Link to={TOUR_PATH} state={{ here: true }}>
        Xem cách dùng
      </Link>
      <div data-tour="how">
        <button type="button" onClick={() => pressed("step")}>
          Bước 2
        </button>
      </div>
      <div data-tour="ways">
        <Link to="/thu-thach">Thử thách</Link>
      </div>
      <button type="button" className="sh-ask">
        Hỏi trợ lý
      </button>
    </main>
  );
}
function Shell() {
  const { pathname, search } = useLocation();
  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<Page />} />
        <Route path="/thu-thach" element={<h1>Trang thử thách</h1>} />
      </Routes>
      {isTour(pathname, search) && <Tour state="open" buddyName="Cáo Mây" kind="fox" color="mint" accessory="none" />}
      <output>{pathname + search}</output>
    </div>
  );
}
const where = () => document.querySelector("output")!.textContent;
const open = () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Shell />
    </MemoryRouter>,
  );
  const link = screen.getByRole("link", { name: "Xem cách dùng" });
  link.focus();
  fireEvent.click(link);
  return link;
};
const heading = () => screen.getByRole("dialog").querySelector("h2")!.textContent;
const next = () => fireEvent.click(screen.getByRole("button", { name: /^(Tiếp|Xong)$/ }));

describe("the look round the home page", () => {
  it("never opens by itself", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Shell />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("goes from place to place, skipping what this page does not have, and ends at the start button", () => {
    const link = open();
    expect(heading()).toBe("Bắt đầu ở nút vàng này");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Tiếp" }));
    expect(screen.queryByRole("button", { name: "Quay lại" })).toBeNull();
    next();
    expect(heading()).toBe("Một phiên có năm bước");
    next();
    expect(heading()).toBe("Bốn giải pháp của đề tài");
    next();
    // No quick ways and no bar on this page: on to the help button.
    expect(heading()).toBe("Cần giúp thì bấm vào đây");
    fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(heading()).toBe("Bốn giải pháp của đề tài");
    next();
    next();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(where()).toBe("/");
    expect(document.activeElement).toBe(link);
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
  });

  it("can be walked and left with the keyboard", () => {
    const link = open();
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(heading()).toBe("Một phiên có năm bước");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
    expect(heading()).toBe("Bắt đầu ở nút vàng này");
    expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(link);
  });

  it("lets the steps be tried on the spot, and goes along with a press on any other lit link", () => {
    open();
    next();
    fireEvent.click(screen.getByRole("button", { name: "Bước 2" }));
    expect(pressed).toHaveBeenCalledWith("step");
    expect(heading()).toBe("Một phiên có năm bước");
    next();
    act(() => {
      fireEvent.click(screen.getByRole("link", { name: "Thử thách" }));
    });
    expect(screen.getByRole("heading", { name: "Trang thử thách" })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
