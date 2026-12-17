import { beforeEach, describe, expect, it } from "vitest";
import { APP_TIME_KEY, createAppTimeCounter, readAppTime } from "./appTime";

const START = Date.parse("2026-12-02T08:00:00Z"); // 15:00 in Vietnam
let t = START;
let visible = true;
let focused = true;
let paused = false;
const env = () => ({
  now: () => t,
  visible: () => visible,
  focused: () => focused,
  paused: () => paused,
  storage: localStorage,
});
const seconds = (n: number) => (t += n * 1000);
const today = () => Math.round((readAppTime()["2026-12-02"] ?? 0) / 1000);

beforeEach(() => {
  localStorage.clear();
  t = START;
  visible = focused = true;
  paused = false;
});

describe("screen time on this device", () => {
  it("counts visible, focused, recently used time only", () => {
    const c = createAppTimeCounter(env());
    seconds(15);
    c.tick();
    expect(today()).toBe(15);
    // Hidden for an hour: nothing is added, also not when the page comes back.
    visible = false;
    c.tick();
    seconds(3600);
    visible = true;
    c.tick();
    expect(today()).toBe(15);
    // Open but untouched for more than 2 minutes stops counting…
    for (let i = 0; i < 12; i++) {
      seconds(15);
      c.tick();
    }
    const idle = today();
    expect(idle).toBeLessThanOrEqual(15 + 135);
    seconds(15);
    c.tick();
    expect(today()).toBe(idle);
    // …until the student touches the page again.
    c.input();
    seconds(15);
    c.tick();
    expect(today()).toBe(idle + 15);
  });

  it("leaves Golden session time to the paper and caps a long sleep", () => {
    const c = createAppTimeCounter(env());
    paused = true;
    c.tick();
    seconds(600);
    c.tick();
    expect(today()).toBe(0);
    paused = false;
    c.input();
    c.tick();
    seconds(600); // the laptop slept between ticks
    c.tick();
    expect(today()).toBe(30);
  });

  it("reads only valid days", () => {
    localStorage.setItem(APP_TIME_KEY, JSON.stringify({ "2026-12-01": 60000, bad: 5, "2026-12-02": -1 }));
    expect(readAppTime()).toEqual({ "2026-12-01": 60000 });
    localStorage.setItem(APP_TIME_KEY, "not json");
    expect(readAppTime()).toEqual({});
  });
});
