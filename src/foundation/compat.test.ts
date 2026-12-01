import { describe, expect, it } from "vitest";
import { roundRectPath, uuidFromBytes } from "./compat";

describe("uuid fallback for plain-http classroom devices", () => {
  it("formats random bytes as an RFC 4122 version 4 id", () => {
    const id = uuidFromBytes(new Uint8Array(16).fill(255));
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(uuidFromBytes(new Uint8Array(16))).toBe(
      "00000000-0000-4000-8000-000000000000",
    );
  });
});

describe("canvas roundRect fallback for older devices", () => {
  it("draws a closed rounded rectangle and clamps oversized radii", () => {
    const calls: string[] = [];
    const path = {
      moveTo: (x: number, y: number) => calls.push(`M${x},${y}`),
      arcTo: (x1: number, y1: number, x2: number, y2: number, r: number) =>
        calls.push(`A${x1},${y1},${x2},${y2},${r}`),
      closePath: () => calls.push("Z"),
    };
    roundRectPath(path, 10, 20, 40, 10, 99);
    expect(calls[0]).toBe("M15,20");
    expect(calls.filter((c) => c.startsWith("A"))).toHaveLength(4);
    expect(calls.every((c) => !c.startsWith("A") || c.endsWith(",5"))).toBe(true);
    expect(calls.at(-1)).toBe("Z");
    calls.length = 0;
    roundRectPath(path, 0, 0, 30, 30, [4]);
    expect(calls[0]).toBe("M4,0");
  });
});
