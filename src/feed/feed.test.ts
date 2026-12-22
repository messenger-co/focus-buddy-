import { beforeEach, describe, expect, it } from "vitest";
import { addGolden, emptyResearch, grantConsent, type ResearchData } from "../research/store";
import { isBedtime, nightOf, vnClock } from "./bedtime";
import { buildFeed, vnDay, weekCard } from "./feed";
import {
  LETTER_DAYS,
  LETTER_KEEP,
  LETTER_KEY,
  openLetter,
  readLetters,
  saveLetters,
  sealedLetter,
  sealLetter,
} from "./letter";
import {
  addUrge,
  promptAt,
  readUrges,
  URGE_KEY,
  URGE_MAX_ENTRIES,
  URGE_PROMPTS,
  nameUrge,
  urgeStats,
  type UrgeEntry,
} from "./urge";
import { breath, dawnAt, levelAt, levelX, slope, stormAt, stormDuring, swell } from "./sea";

const NOW = Date.parse("2026-12-21T03:00:00.000Z");

function session(data: ResearchData, date: string, minutes: number, urges: number | null) {
  return addGolden(data, {
    date,
    startedAt: `${date}T08:00:00.000Z`,
    taskId: "doc-y-chinh",
    taskType: "doc-hieu",
    selectedBy: "recommended",
    aiPersonalized: false,
    plannedMinutes: 20,
    focusedMinutes: minutes,
    pausedMinutes: 0,
    endedEarly: false,
    completion: "done",
    distractions: 3,
    phoneUrges: urges,
    focusRating: 4,
    feedbackSource: "rules",
  });
}

beforeEach(() => localStorage.clear());

describe("the feed that ends", () => {
  it("always has the same five kinds of card, the same all day", () => {
    const data = emptyResearch();
    const today = buildFeed(data, "2026-12-21");
    expect(today.map((c) => c.kind)).toEqual(["week", "finding", "task", "challenge", "rule"]);
    expect(buildFeed(data, "2026-12-21")).toEqual(today);
    const tomorrow = buildFeed(data, "2026-12-22");
    expect(tomorrow).not.toEqual(today);
  });

  it("quotes only practice tasks on the task card; the team's scenarios have their own card", () => {
    for (let d = 1; d <= 20; d++) {
      const day = `2026-12-${String(d).padStart(2, "0")}`;
      const task = buildFeed(emptyResearch(), day)[2];
      expect(task.kind === "task" && task.task.source).toBe("focus-buddy");
    }
  });

  it("sums this student's last 7 days, and says when urges were not counted", () => {
    let data = grantConsent(emptyResearch(), NOW, { guardianForm: true });
    data = session(data, "2026-12-14", 20, 2); // 7 days before: outside the week
    data = session(data, "2026-12-15", 18, null);
    data = session(data, "2026-12-21", 20, 1);
    expect(weekCard(data, "2026-12-21")).toEqual({
      kind: "week",
      joined: true,
      sessions: 2,
      minutes: 38,
      urges: 1,
      urgeSessions: 1,
      days: [15, 16, 17, 18, 19, 20, 21].map((d) => ({ date: `2026-12-${d}`, sessions: d === 15 || d === 21 ? 1 : 0 })),
    });
    const quiet = session(grantConsent(emptyResearch(), NOW, { guardianForm: true }), "2026-12-20", 20, null);
    expect(weekCard(quiet, "2026-12-21").urges).toBeNull();
    expect(weekCard(emptyResearch(), "2026-12-21")).toMatchObject({ joined: false, sessions: 0 });
  });

  it("changes day at midnight in Vietnam", () => {
    expect(vnDay(Date.parse("2026-12-21T16:59:00.000Z"))).toBe("2026-12-21");
    expect(vnDay(Date.parse("2026-12-21T17:00:00.000Z"))).toBe("2026-12-22");
  });
});

describe("90 seconds with an urge", () => {
  const entry = (before: number, after: number): UrgeEntry => ({
    at: new Date(NOW).toISOString(),
    what: "video",
    before,
    after,
    seconds: 90,
  });

  it("gives one prompt per 15 seconds and holds the last one", () => {
    expect(promptAt(0)).toBe(URGE_PROMPTS[0]);
    expect(promptAt(15)).toBe(URGE_PROMPTS[1]);
    expect(promptAt(89)).toBe(URGE_PROMPTS[5]);
    expect(promptAt(400)).toBe(URGE_PROMPTS[5]);
  });

  it("keeps the newest entries, drops malformed ones and counts eased urges", () => {
    let list: UrgeEntry[] = [];
    for (let i = 0; i < URGE_MAX_ENTRIES + 5; i++) list = addUrge(list, entry(7, i % 2 ? 4 : 8));
    expect(list).toHaveLength(URGE_MAX_ENTRIES);
    expect(readUrges()).toEqual(list);
    expect(urgeStats([entry(7, 4), entry(5, 5), entry(3, 6)])).toEqual({ times: 3, eased: 1 });

    localStorage.setItem(URGE_KEY, JSON.stringify([entry(7, 4), { ...entry(7, 4), before: 11 }, "x", null]));
    expect(readUrges()).toEqual([entry(7, 4)]);
    localStorage.setItem(URGE_KEY, "{not json");
    expect(readUrges()).toEqual([]);
  });

  it("says afterwards what the student wanted to open, on that entry only", () => {
    const first = { ...entry(6, 5), at: new Date(NOW - 60_000).toISOString(), what: null };
    const list = addUrge([first], { ...entry(7, 4), what: null });
    const named = nameUrge(list, list[1].at, "chat");
    expect(named.map((e) => e.what)).toEqual([null, "chat"]);
    expect(readUrges()).toEqual(named);
    expect(nameUrge(named, list[1].at, null)[1].what).toBeNull();
  });

  it("puts each level on its own tenth of the water", () => {
    for (let n = 1; n <= 10; n++) expect(levelAt(levelX(n))).toBe(n);
    expect(levelAt(-0.2)).toBe(1);
    expect(levelAt(1.4)).toBe(10);
  });

  it("climbs across the scale; the wave of the 90 seconds rises, crests and settles", () => {
    for (let n = 2; n <= 10; n++) expect(slope(levelX(n))).toBeGreaterThan(slope(levelX(n - 1)));
    expect(swell(0)).toBeLessThan(0.05);
    expect(swell(0.42)).toBe(1);
    expect(swell(1)).toBeLessThan(0.05);
    expect(swell(1, 1.3)).toBeGreaterThan(swell(1));
  });

  it("brings heavier weather with a stronger urge, and clears after the crest", () => {
    expect([stormAt(1), stormAt(10)]).toEqual([0, 1]);
    for (let n = 2; n <= 10; n++) expect(stormAt(n)).toBeGreaterThan(stormAt(n - 1));
    expect(stormDuring(0.1, 8)).toBe(stormAt(8));
    expect(stormDuring(0.97, 8)).toBeLessThan(0.05);
    expect([dawnAt(0), dawnAt(0.4), dawnAt(1)]).toEqual([0, 0, 1]);
  });

  it("breathes in for 4 seconds and out for 6", () => {
    expect([breath(0), breath(4), breath(10), breath(14)]).toEqual([0, 1, 0, 1]);
    expect(breath(2)).toBeCloseTo(0.5);
    expect(breath(7)).toBeCloseTo(0.5);
  });
});

describe("the letter to the student's own self", () => {
  it("seals one letter for 49 days with a snapshot of the student's own records", () => {
    let data = grantConsent(emptyResearch(), NOW, { guardianForm: true });
    data = session(data, "2026-12-20", 20, 1);
    const list = sealLetter([], "  Gửi em của tháng Hai.  ", NOW, data);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      writtenOn: "2026-12-21",
      openOn: "2027-02-08",
      text: "Gửi em của tháng Hai.",
      then: { index: null, sessions: 1, minutes: 20 },
      openedAt: null,
    });
    expect(LETTER_DAYS).toBe(49);
    // Only one letter can be sealed at a time, and an empty letter is never sealed.
    expect(sealLetter(list, "Thư thứ hai", NOW, data)).toEqual(list);
    expect(sealLetter([], "   ", NOW, data)).toEqual([]);
  });

  it("opens, reads back what was saved and keeps a bounded number of letters", () => {
    const data = emptyResearch();
    let list = sealLetter([], "Thư một", NOW, data);
    list = openLetter(list, list[0].id, NOW + 1000);
    expect(sealedLetter(list)).toBeNull();
    expect(list[0].openedAt).toBe(new Date(NOW + 1000).toISOString());
    expect(saveLetters(list)).toBe(true);
    expect(readLetters()).toEqual(list);

    for (let i = 0; i < LETTER_KEEP + 3; i++) {
      list = sealLetter(list, `Thư ${i}`, NOW + i * 10_000, data);
      list = openLetter(list, sealedLetter(list)!.id, NOW + i * 10_000 + 1);
    }
    list = sealLetter(list, "Thư mới nhất", NOW + 999_999, data);
    expect(list).toHaveLength(LETTER_KEEP);
    expect(sealedLetter(list)?.text).toBe("Thư mới nhất");

    localStorage.setItem(LETTER_KEY, JSON.stringify([{ ...list[0], openOn: "ngày mai" }, list[1]]));
    expect(readLetters()).toEqual([list[1]]);
  });
});

describe("bedtime reminder window", () => {
  const vn = (iso: string) => Date.parse(iso + "+07:00");
  it("runs from 22:00 to 05:00 in Vietnam and belongs to the evening it started", () => {
    expect(isBedtime(vn("2026-12-21T21:59:00"))).toBe(false);
    expect(isBedtime(vn("2026-12-21T22:00:00"))).toBe(true);
    expect(isBedtime(vn("2026-12-22T04:59:00"))).toBe(true);
    expect(isBedtime(vn("2026-12-22T05:00:00"))).toBe(false);
    expect(nightOf(vn("2026-12-21T23:30:00"))).toBe("2026-12-21");
    expect(nightOf(vn("2026-12-22T01:10:00"))).toBe("2026-12-21");
    expect(vnClock(vn("2026-12-22T01:10:00"))).toBe("01:10");
  });
});
