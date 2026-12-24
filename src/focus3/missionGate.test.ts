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

  it("suggests six others every day, the same six all day, gentle enough for every grade", () => {
    const seen = new Set<string>();
    for (let day = 20_000; day < 20_049; day++) {
      const six = curatedStarterMissions(TASK_BANK, day);
      expect(six).toHaveLength(6);
      expect(new Set(six.map((t) => t.type)).size).toBe(5);
      expect(six.every((t) => t.difficulty < 3 && t.grades.length === 4)).toBe(true);
      expect(curatedStarterMissions(TASK_BANK, day)).toEqual(six);
      const next = curatedStarterMissions(TASK_BANK, day + 1).map((t) => t.id);
      expect(six.filter((t) => next.includes(t.id))).toEqual([]);
      six.forEach((t) => seen.add(t.id));
    }
    // Over the seven weeks nearly every mission that can be suggested has had its day.
    const open = TASK_BANK.filter((t) => t.difficulty < 3 && t.grades.length === 4).length;
    expect(seen.size).toBe(open);
  });

  it("lays the gentle missions of a kind first", () => {
    const levels = filterMissions("quan-sat").map((t) => t.difficulty);
    expect(levels).toEqual([...levels].sort());
    expect(levels[0]).toBe(1);
  });

  it("draws a mission that was not done before, as long as there is one", () => {
    const pool = TASK_BANK.slice(0, 4);
    const done = new Set([pool[1].id, pool[2].id]);
    for (const r of [0, 0.5, 0.99]) expect(pickNextMission(pool, pool[0].id, r, done)?.id).toBe(pool[3].id);
    expect(pickNextMission(pool, null, 0, new Set(pool.map((t) => t.id)))?.id).toBe(pool[0].id);
  });

  it("picks a different mission when rolling a random mission", () => {
    const pool = TASK_BANK.slice(0, 4);
    const picked = pickNextMission(pool, pool[0].id, 0);
    expect(picked?.id).toBe(pool[1].id);
    expect(pickNextMission([], null)).toBeNull();
  });
});
