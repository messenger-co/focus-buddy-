import { describe, expect, it } from "vitest";
import { participationWeek, readOverrides, sinceDay, supportsFor, supportsToday } from "./supports";

describe("Buddy steps back week by week", () => {
  it("counts weeks from the first session day", () => {
    expect(participationWeek(null, "2026-12-02")).toBe(1);
    expect(participationWeek("2026-12-02", "2026-12-02")).toBe(1);
    expect(participationWeek("2026-12-02", "2026-12-08")).toBe(1);
    expect(participationWeek("2026-12-02", "2026-12-09")).toBe(2);
    expect(participationWeek("2026-10-15", "2026-12-02")).toBe(7);
    // A start day in the future (clock changed) never gives week 0.
    expect(participationWeek("2026-12-20", "2026-12-02")).toBe(1);
    expect(participationWeek("bad", "2026-12-02")).toBe(1);
  });

  it("switches the reminder off from week 3, the clock from week 5 and the suggestion from week 7", () => {
    expect(supportsFor(2)).toEqual({ reminder: true, clock: true, suggestion: true });
    expect(supportsFor(3)).toEqual({ reminder: false, clock: true, suggestion: true });
    expect(supportsFor(5)).toEqual({ reminder: false, clock: false, suggestion: true });
    expect(supportsFor(7)).toEqual({ reminder: false, clock: false, suggestion: false });
    // The student's own choice wins over the schedule, both ways.
    expect(supportsFor(7, { clock: true })).toEqual({ reminder: false, clock: true, suggestion: false });
    expect(supportsFor(1, { suggestion: false })).toEqual({ reminder: true, clock: true, suggestion: false });
  });

  it("starts week 1 at the earliest saved day and reads only valid overrides", () => {
    expect(sinceDay(null, [])).toBeNull();
    expect(sinceDay("2026-11-20", ["2026-11-25", "2026-11-18", "x"])).toBe("2026-11-18");
    expect(supportsToday(null, ["2026-10-15"], {}, "2026-12-02")).toEqual({
      since: "2026-10-15",
      week: 7,
      supports: { reminder: false, clock: false, suggestion: false },
    });
    expect(readOverrides({ clock: true, suggestion: "yes", other: false })).toEqual({ clock: true });
    expect(readOverrides([true])).toEqual({});
    expect(readOverrides(null)).toEqual({});
  });
});
