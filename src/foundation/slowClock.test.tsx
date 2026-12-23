import { useRef } from "react";
import { fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { onSlowClock, useSlowLoops } from "./slowClock";

let screens: FrameRequestCallback[] = [];
/** Lets the gap pass and shows the next picture. */
function beat(now: number) {
  vi.advanceTimersByTime(40);
  const due = screens;
  screens = [];
  due.forEach((draw) => draw(now));
}

beforeEach(() => {
  vi.useFakeTimers();
  screens = [];
  vi.stubGlobal("requestAnimationFrame", (draw: FrameRequestCallback) => screens.push(draw));
  vi.stubGlobal("cancelAnimationFrame", () => (screens = []));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the slow clock", () => {
  it("serves everyone in the same picture, and rests when nobody listens", () => {
    const [water, stars] = [vi.fn(), vi.fn()];
    const stopWater = onSlowClock(water);
    const stopStars = onSlowClock(stars);
    vi.advanceTimersByTime(40);
    expect(screens).toHaveLength(1);
    beat(100);
    expect(water).toHaveBeenCalledWith(100);
    expect(stars).toHaveBeenCalledWith(100);
    stopWater();
    stopStars();
    beat(200);
    expect(water).toHaveBeenCalledTimes(1);
    expect(screens).toHaveLength(0);
  });
});

describe("long animations of a drawing", () => {
  const move = (target: Element, length: number) => {
    const effect = { target, getKeyframes: () => [{ transform: "none" }], getComputedTiming: () => ({ activeDuration: length, endTime: length }) };
    const one = { effect, timeline: document.timeline, playState: "running", currentTime: 0, pause: vi.fn(() => (one.playState = "paused")), play: vi.fn(), finish: vi.fn(() => (one.playState = "finished")) };
    return one;
  };

  it("run on the slow clock, at their own pace, while they are in sight", () => {
    vi.stubGlobal("IntersectionObserver", class {});
    let moves: ReturnType<typeof move>[] = [];
    const proto = Element.prototype as unknown as { getAnimations?: () => unknown };
    proto.getAnimations = function (this: Element) {
      return moves.filter(({ effect }) => effect.target === this);
    };
    function Page() {
      const root = useRef<HTMLDivElement>(null);
      useSlowLoops(root);
      return (
        <div ref={root}>
          <svg data-testid="scene">
            <circle data-testid="star" />
            <path data-testid="wave" />
          </svg>
          <i data-testid="kernel" />
        </div>
      );
    }
    const { getByTestId } = render(<Page />);
    const twinkle = move(getByTestId("star"), Infinity);
    const arrival = move(getByTestId("wave"), 600);
    const fall = move(getByTestId("kernel"), Infinity);
    moves = [twinkle, arrival, fall];
    for (const { effect } of moves) fireEvent(effect.target, Object.assign(new Event("animationstart", { bubbles: true }), { animationName: "x", pseudoElement: "" }));
    expect(twinkle.pause).toHaveBeenCalled();
    expect(arrival.pause).not.toHaveBeenCalled();
    expect(fall.pause).not.toHaveBeenCalled();

    beat(1000);
    beat(1033);
    expect(twinkle.currentTime).toBe(33);
    getByTestId("scene").setAttribute("data-away", "");
    beat(1066);
    expect(twinkle.currentTime).toBe(33);
    getByTestId("scene").removeAttribute("data-away");
    twinkle.effect.getComputedTiming = () => ({ activeDuration: 50, endTime: 50 });
    beat(1099);
    expect(twinkle.finish).toHaveBeenCalled();
    delete proto.getAnimations;
  });
});
