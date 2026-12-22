import { act, cleanup, render, renderHook } from "@testing-library/react";
import { createRef, useRef } from "react";
import { MemoryRouter, useLocation, useNavigate, type Location, type NavigateFunction } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flipPalette, usePageTurn, useStage } from "./stage";

type Seen = (entries: Partial<IntersectionObserverEntry>[]) => void;
let seen: Seen;
const turns: { change: () => unknown; finish: () => void }[] = [];

beforeEach(() => {
  turns.length = 0;
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: Seen) {
        seen = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  document.startViewTransition = ((change: () => unknown) => {
    let finish = () => {};
    const finished = new Promise<void>((resolve) => (finish = resolve));
    turns.push({ change, finish });
    return { ready: Promise.resolve(), finished, updateCallbackDone: Promise.resolve(), skipTransition() {} };
  }) as unknown as typeof document.startViewTransition;
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete (document as { startViewTransition?: unknown }).startViewTransition;
  delete document.documentElement.dataset.turn;
});

function Stage() {
  const root = useRef<HTMLDivElement>(null);
  useStage(root, "/");
  return (
    <div ref={root}>
      <div className="ui-page">
        <h1 className="ui-h1">Tiêu đề</h1>
        <div data-still="">
          <h2 className="ui-h2">Cảnh tự chạy</h2>
        </div>
      </div>
    </div>
  );
}

describe("useStage", () => {
  it("hides a piece until it is seen, plays it once and leaves nothing behind", () => {
    const { getByText } = render(<Stage />);
    const title = getByText("Tiêu đề");
    expect(title.classList.contains("sg-wait")).toBe(true);
    expect(getByText("Cảnh tự chạy").classList.contains("sg-wait")).toBe(false);
    act(() => seen([{ isIntersecting: true, target: title, boundingClientRect: title.getBoundingClientRect() }]));
    expect(title.classList.contains("sg-in")).toBe(true);
    title.dispatchEvent(Object.assign(new Event("animationend", { bubbles: true }), { animationName: "sg-head" }));
    expect(title.classList.contains("sg-in")).toBe(false);
    expect(title.classList.contains("sg-wait")).toBe(false);
  });

  it("shows everything at once when the student asked for less motion", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }));
    expect(render(<Stage />).getByText("Tiêu đề").classList.contains("sg-wait")).toBe(false);
  });
});

describe("usePageTurn", () => {
  let go: NavigateFunction;
  let shown: Location;
  function Page() {
    go = useNavigate();
    shown = usePageTurn(useLocation(), createRef());
    return null;
  }

  it("keeps the old page until the browser has its picture, then shows the new one", async () => {
    render(<Page />, { wrapper: ({ children }) => <MemoryRouter initialEntries={["/a"]}>{children}</MemoryRouter> });
    act(() => go("/b"));
    expect(shown.pathname).toBe("/a");
    expect("turn" in document.documentElement.dataset).toBe(true);
    await act(async () => {
      await turns[0].change();
      turns[0].finish();
    });
    expect(shown.pathname).toBe("/b");
    expect("turn" in document.documentElement.dataset).toBe(false);
  });

  it("follows a new hash or query on the same page at once", () => {
    render(<Page />, { wrapper: ({ children }) => <MemoryRouter initialEntries={["/a"]}>{children}</MemoryRouter> });
    act(() => go("/a?tuan=2#so-lieu"));
    expect(shown.search + shown.hash).toBe("?tuan=2#so-lieu");
    expect(turns).toHaveLength(0);
  });

  it("changes page at once in a browser without view transitions", () => {
    delete (document as { startViewTransition?: unknown }).startViewTransition;
    render(<Page />, { wrapper: ({ children }) => <MemoryRouter initialEntries={["/a"]}>{children}</MemoryRouter> });
    act(() => go("/b"));
    expect(shown.pathname).toBe("/b");
  });
});

describe("flipPalette", () => {
  it("still changes the palette when there is no button to open the circle from", () => {
    const change = vi.fn();
    renderHook(() => flipPalette(change));
    expect(change).toHaveBeenCalledOnce();
    expect(turns).toHaveLength(0);
  });
});
