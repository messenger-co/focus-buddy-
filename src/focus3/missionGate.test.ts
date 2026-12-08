import { describe, expect, it } from "vitest";
import { TASK_BANK } from "../golden/taskBank";
import {
  curatedStarterMissions,
  filterMissions,
  isMissionLocked,
  lockCuratedMission,
  lockCustomMission,
  normalizeCustomMission,
  pickNextMission,
} from "./missionGate";

describe("mandatory mission gate logic", () => {
  it("blocks starting when no mission is selected or custom text is too short", () => {
    expect(isMissionLocked(null)).toBe(false);
    expect(lockCustomMission("")).toBeNull();
    expect(lockCustomMission("   ab  ")).toBeNull();
    expect(isMissionLocked({ kind: "custom", title: "  a " })).toBe(false);
  });

  it("locks in valid curated and custom missions", () => {
    const curated = lockCuratedMission(TASK_BANK[0]);
    expect(isMissionLocked(curated)).toBe(true);
    expect(curated.kind).toBe("curated");
    expect(curated.title.length).toBeGreaterThan(0);

    const custom = lockCustomMission("  Đọc   bài Sang thu và ghi 3 ý chính  ", "Ngữ văn");
    expect(custom).not.toBeNull();
    expect(isMissionLocked(custom)).toBe(true);
    expect(custom?.title).toBe("Đọc bài Sang thu và ghi 3 ý chính");
    expect(normalizeCustomMission("   Toán   bài 2  ")).toBe("Toán bài 2");
  });

  it("returns diverse starter missions across categories and filters cleanly", () => {
    const starters = curatedStarterMissions(TASK_BANK);
    expect(starters).toHaveLength(6);
    const types = new Set(starters.map((t) => t.type));
    expect(types.size).toBe(5);

    const reading = filterMissions("doc-hieu", TASK_BANK);
    expect(reading.length).toBeGreaterThan(0);
    expect(reading.every((t) => t.type === "doc-hieu")).toBe(true);
    expect(filterMissions("custom", TASK_BANK)).toEqual([]);
  });

  it("picks a different mission when rolling a random mission", () => {
    const pool = TASK_BANK.slice(0, 4);
    const picked = pickNextMission(pool, pool[0].id, 0);
    expect(picked?.id).toBe(pool[1].id);
    expect(pickNextMission([], null)).toBeNull();
  });
});
