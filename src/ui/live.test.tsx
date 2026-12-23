import { useRef } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useLivePictures, useRestAway, useSkipFar } from "./live";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
  // Pictures are 100 px high; `data-at` says how far down the window each one stands.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const top = Number(this.getAttribute("data-at") ?? 0);
    return { top, bottom: top + 100, height: 100, left: 0, right: 100, width: 100, x: 0, y: top, toJSON() {} } as DOMRect;
  });
});
afterEach(() => {
  delete document.documentElement.dataset.motion;
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function Page({ on = true }: { on?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useLivePictures(root, "/trang", on);
  return (
    <div ref={root}>
      <span className="cc" data-testid="a" data-at="100" />
      <span className="cc" data-testid="b" data-at="300" />
      <span className="cc" data-testid="far" data-at="5000" />
      <div className="sg-wait">
        <span className="cc" data-testid="arriving" data-at="400" />
      </div>
      <div data-quiet="">
        <span className="cc" data-testid="quiet" data-at="500" />
      </div>
    </div>
  );
}
const playing = (host: HTMLElement) => Array.from(host.querySelectorAll("[data-live]"), (node) => node.getAttribute("data-testid"));
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("pictures that take turns", () => {
  it("plays one picture in sight at a time, then the one that has waited longest", async () => {
    const { container } = render(<Page />);
    expect(playing(container)).toEqual([]);
    const order: string[] = [];
    for (let i = 0; i < 40; i++) {
      await wait(400);
      const now = playing(container);
      expect(now.length).toBeLessThanOrEqual(1);
      if (now[0] && now[0] !== order.at(-1)) order.push(now[0]);
    }
    expect(order.length).toBeGreaterThan(3);
    // Never one that is out of sight, still arriving, or beside a session at work.
    expect(new Set(order)).toEqual(new Set(["a", "b"]));
    order.slice(1).forEach((name, i) => expect(name).not.toBe(order[i]));
  });

  it("rests while someone works on the page, and leaves nothing playing behind", async () => {
    const { container, rerender } = render(<Page />);
    await wait(1000);
    expect(playing(container)).toHaveLength(1);
    rerender(<Page on={false} />);
    expect(playing(container)).toEqual([]);
    await wait(5000);
    expect(playing(container)).toEqual([]);
  });

  it("stands still for a student who asked for less movement", async () => {
    document.documentElement.dataset.motion = "minimal";
    const { container } = render(<Page />);
    await wait(5000);
    expect(playing(container)).toEqual([]);
  });
});

describe("scenes out of sight", () => {
  it("hold still until the reader comes near, and move again on the next page", () => {
    let tell: (entries: { target: Element; isIntersecting: boolean }[]) => void = () => {};
    const watched: Element[] = [];
    vi.stubGlobal("IntersectionObserver", class {
      constructor(heard: typeof tell) {
        tell = heard;
      }
      observe(node: Element) {
        watched.push(node);
      }
      disconnect() {}
    });
    function Frame({ path }: { path: string }) {
      const root = useRef<HTMLDivElement>(null);
      useRestAway(root, path);
      return (
        <div ref={root}>
          <div className="dk" data-testid="desk" />
        </div>
      );
    }
    const { getByTestId, rerender } = render(<Frame path="/a" />);
    const desk = getByTestId("desk");
    expect(watched).toEqual([desk]);
    tell([{ target: desk, isIntersecting: false }]);
    expect(desk.hasAttribute("data-away")).toBe(true);
    tell([{ target: desk, isIntersecting: true }]);
    expect(desk.hasAttribute("data-away")).toBe(false);
    tell([{ target: desk, isIntersecting: false }]);
    rerender(<Frame path="/b" />);
    expect(desk.hasAttribute("data-away")).toBe(false);
  });
});

describe("sections far away", () => {
  it("are left out of the drawing until the reader comes near", () => {
    let tell: (entries: { target: Element; isIntersecting: boolean }[]) => void = () => {};
    vi.stubGlobal("IntersectionObserver", class {
      constructor(heard: typeof tell) {
        tell = heard;
      }
      observe() {}
      disconnect() {}
    });
    function Site() {
      const root = useRef<HTMLDivElement>(null);
      useSkipFar(root, "/a");
      return (
        <div ref={root}>
          <div className="ui-page">
            <div>
              <section data-testid="one" />
              <section data-testid="two" />
            </div>
          </div>
          <footer className="sh-foot" data-testid="foot" />
        </div>
      );
    }
    const { getByTestId, unmount } = render(<Site />);
    const [one, two, foot] = ["one", "two", "foot"].map((id) => getByTestId(id));
    expect([one, two, foot].map((block) => block.getAttribute("data-block"))).toEqual(["", "", ""]);
    tell([{ target: one, isIntersecting: true }, { target: foot, isIntersecting: false }]);
    expect(foot.getAttribute("data-block")).toBe("far");
    tell([{ target: foot, isIntersecting: true }]);
    expect(foot.getAttribute("data-block")).toBe("");
    unmount();
    expect(foot.hasAttribute("data-block")).toBe(false);
  });
});
