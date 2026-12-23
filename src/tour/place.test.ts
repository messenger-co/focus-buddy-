import { describe, expect, it } from "vitest";
import { layout } from "./place";

const wide = { screen: { w: 1440, h: 900 }, head: 72, floor: 900, longest: 4000, card: { w: 384, h: 220 }, buddy: 116 };
const phone = { screen: { w: 390, h: 800 }, head: 62, floor: 730, longest: 6000, card: { w: 370, h: 210 }, buddy: 88 };
type Got = ReturnType<typeof layout>;

const overlaps = (got: Got, card: { w: number; h: number }) =>
  got.card.x < got.light.x + got.light.w &&
  got.light.x < got.card.x + card.w &&
  got.card.y < got.light.y + got.light.h &&
  got.light.y < got.card.y + card.h;

describe("where the light, the card and Buddy stand", () => {
  it("scrolls a thing far down the page into sight, with the card under it", () => {
    const got = layout({ ...wide, thing: { x: 160, y: 2300, w: 1120, h: 340 }, room: 12, scroll: 100 });
    expect(got.top).toBeGreaterThan(1500);
    expect(got.light.y).toBeGreaterThanOrEqual(wide.head);
    expect(got.card.y).toBeGreaterThanOrEqual(got.light.y + got.light.h);
    expect(got.card.y + wide.card.h).toBeLessThanOrEqual(wide.screen.h);
    expect(got.side).toBe("up");
    expect(got.more).toBe(0);
  });

  it("puts the card beside a small thing when there is room", () => {
    const got = layout({ ...wide, thing: { x: 224, y: 320, w: 240, h: 58 }, room: 9, scroll: 0 });
    expect(got.card.x).toBeGreaterThan(got.light.x + got.light.w);
    expect(overlaps(got, wide.card)).toBe(false);
    expect(got.side).toBe("left");
  });

  it("does not scroll for a bar that stands still", () => {
    const got = layout({ ...wide, thing: { x: 240, y: 14, w: 890, h: 44 }, room: 7, still: true, scroll: 2158 });
    expect(got.top).toBe(2158);
    expect(got.light.y).toBe(7);
    expect(overlaps(got, wide.card)).toBe(false);
  });

  it("keeps the page inside its ends", () => {
    const first = layout({ ...wide, thing: { x: 200, y: 90, w: 240, h: 58 }, room: 9, scroll: 0 });
    expect(first.top).toBe(0);
    const last = layout({ ...wide, thing: { x: 160, y: 4700, w: 1120, h: 200 }, room: 12, scroll: 0 });
    expect(last.top).toBe(wide.longest);
  });

  it("lays the card at the bottom of a phone and says how much of a tall thing is left to show", () => {
    const got = layout({ ...phone, thing: { x: 12, y: 1500, w: 366, h: 760 }, room: 12, scroll: 0 });
    expect(got.card.y + phone.card.h).toBeLessThanOrEqual(phone.floor);
    expect(got.light.y + got.light.h).toBeLessThanOrEqual(got.card.y);
    expect(overlaps(got, phone.card)).toBe(false);
    // The rest of the thing, with its room, is exactly what the light does not cover.
    expect(got.light.h + got.more).toBeCloseTo(760 + 24, 0);
  });

  it("gives Buddy his own light in the corner, with the card pointing at him", () => {
    const got = layout({ ...wide, thing: { x: 1310, y: 768, w: 112, h: 112 }, room: 16, still: true, self: true, scroll: 500 });
    expect(got.tail).toBe("right");
    expect(got.card.x + wide.card.w).toBeLessThanOrEqual(got.light.x);
    expect(got.buddy.x).toBeGreaterThan(got.light.x);
  });
});
