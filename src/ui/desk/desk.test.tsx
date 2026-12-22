import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import DeskScene, { dayTime } from "./DeskScene";
import { handwriting } from "./handwriting";

afterEach(cleanup);

describe("the desk at home", () => {
  it("shows the light of the hour", () => {
    expect([4, 5, 7, 8, 16, 17, 18, 19, 23].map(dayTime)).toEqual(["night", "dawn", "dawn", "day", "day", "dusk", "dusk", "night", "night"]);
  });

  it("turns the phone over, and is only a picture to a screen reader", () => {
    const { container, rerender } = render(<DeskScene down={false} />);
    const desk = container.querySelector<HTMLElement>(".dk")!;
    expect(desk.dataset.phone).toBe("up");
    expect(desk.closest("[aria-hidden='true']")).not.toBeNull();
    rerender(<DeskScene down />);
    expect(desk.dataset.phone).toBe("down");
  });
});

describe("handwriting", () => {
  it("is the same for the same seed and stays inside its line", () => {
    const line = handwriting(7, 20, 100, 220);
    expect(line).toBe(handwriting(7, 20, 100, 220));
    expect(line).not.toBe(handwriting(8, 20, 100, 220));
    const starts = [...line.matchAll(/M([\d.]+) /g)].map((m) => Number(m[1]));
    expect(starts.length).toBeGreaterThan(2);
    expect(Math.min(...starts)).toBeGreaterThanOrEqual(20);
    expect(Math.max(...starts)).toBeLessThan(220);
  });
});
