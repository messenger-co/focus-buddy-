import { useRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTurns } from "./turns";

let see: (seen: boolean) => void = () => {};
let wide = true;
beforeEach(() => {
  wide = true;
  vi.useFakeTimers();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
      see = (seen) => act(() => tell([{ isIntersecting: seen }]));
    }
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: !query.includes("reduce") && wide, media: query, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.motion;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function Row() {
  const host = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  useTurns(host, 1000, () => setAt((now) => now + 1), "(min-width: 861px)");
  return (
    <div ref={host} data-testid="row">
      <button type="button">{at}</button>
    </div>
  );
}
const at = () => Number(screen.getByRole("button").textContent);
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("a row that goes on by itself", () => {
  it("moves only while it is on the screen", async () => {
    render(<Row />);
    await wait(3000);
    expect(at()).toBe(0);
    see(true);
    expect(screen.getByTestId("row").hasAttribute("data-turning")).toBe(true);
    await wait(2100);
    expect(at()).toBe(2);
    see(false);
    await wait(3000);
    expect(at()).toBe(2);
    expect(screen.getByTestId("row").hasAttribute("data-turning")).toBe(false);
  });

  it("waits under the pointer, and leaves the lead to the reader after a press", async () => {
    render(<Row />);
    see(true);
    const row = screen.getByTestId("row");
    fireEvent.pointerEnter(row);
    await wait(3000);
    expect(at()).toBe(0);
    fireEvent.pointerLeave(row);
    await wait(1100);
    expect(at()).toBe(1);
    fireEvent.click(screen.getByRole("button"));
    await wait(5000);
    see(true);
    await wait(5000);
    expect(at()).toBe(1);
  });

  it("never starts for a student who asked for less movement, or on a screen it is not meant for", async () => {
    document.documentElement.dataset.motion = "minimal";
    const { unmount } = render(<Row />);
    see(true);
    await wait(3000);
    expect(at()).toBe(0);
    unmount();
    delete document.documentElement.dataset.motion;
    wide = false;
    see = () => {};
    render(<Row />);
    see(true);
    await wait(3000);
    expect(at()).toBe(0);
  });
});
