import { describe, expect, it } from "vitest";
import { changes, goldenSeries, goldenStats, goldenWeekly, indexSeries, usageByDay, usageTotals } from "./analysis";
import { addAssessment, addGolden, addUsage, emptyResearch, grantConsent, startJournal, type GoldenRecord, type NewGolden } from "./store";

const base = { attention: 2, distraction: 2, reading: 3, persistence: 3, device: 2 };
const golden = (over: Partial<GoldenRecord>): NewGolden => ({
  date: "2026-12-01",
  startedAt: "2026-12-01T08:00:00.000Z",
  taskId: "doc-tom-tat",
  taskType: "doc-hieu",
  selectedBy: "recommended",
  aiPersonalized: false,
  plannedMinutes: 20,
  focusedMinutes: 20,
  pausedMinutes: 0,
  endedEarly: false,
  completion: "done",
  distractions: 2,
  focusRating: 4,
  feedbackSource: "rules",
  ...over,
});

describe("phone-urge tally", () => {
  it("averages only sessions that recorded the tally, per week, and never exceeds the distractions", () => {
    let data = grantConsent(emptyResearch());
    // A 1.0-era session without the question stays out of the average instead of counting as 0.
    data = addGolden(data, golden({ date: "2026-12-01", startedAt: "2026-12-01T08:00:00.000Z", distractions: 5 }));
    data = addGolden(data, golden({ date: "2026-12-02", startedAt: "2026-12-02T08:00:00.000Z", distractions: 4, phoneUrges: 3 }));
    data = addGolden(data, golden({ date: "2026-12-03", startedAt: "2026-12-03T08:00:00.000Z", distractions: 2, phoneUrges: 9 }));
    data = addGolden(data, golden({ date: "2026-12-09", startedAt: "2026-12-09T08:00:00.000Z", distractions: 1, phoneUrges: 1 }));
    expect(data.golden.map((g) => g.phoneUrges)).toEqual([null, 3, 2, 1]);
    expect(goldenStats(data)).toMatchObject({ urgeSessions: 3, avgPhoneUrges: 2 });
    expect(goldenWeekly(data).map((w) => [w.week, w.urgeSessions, w.avgPhoneUrges])).toEqual([
      [1, 2, 2.5],
      [2, 1, 1],
    ]);
  });
});

describe("progress summaries", () => {
  it("computes the index series and first-vs-latest changes", () => {
    let data = grantConsent(emptyResearch());
    data = addAssessment(data, base);
    expect(changes(data)).toBeNull();
    data = addAssessment(data, { ...base, attention: 3 });
    data = addAssessment(data, { ...base, attention: 4, device: 3 });
    expect(indexSeries(data).map((p) => [p.index, p.baseline])).toEqual([
      [2.4, true],
      [2.6, false],
      [3, false],
    ]);
    const diff = changes(data)!;
    expect(diff.index).toEqual({ baseline: 2.4, latest: 3, change: 0.6 });
    expect(diff.criteria.find((c) => c.id === "attention")).toEqual({ id: "attention", baseline: 2, latest: 4, change: 2 });
    expect(diff.criteria.find((c) => c.id === "reading")!.change).toBe(0);
  });

  it("sums journal minutes per purpose for the 7 days and gives rounded shares", () => {
    let data = startJournal(grantConsent(emptyResearch()), "2026-12-01");
    const log = (date: string, start: string, end: string, purpose: "study" | "contact" | "entertainment") =>
      (data = addUsage(data, { date, device: "Máy", start, end, purpose, tasks: "", distractions: "", coping: "", completion: "done" }));
    log("2026-12-01", "19:00", "19:45", "study");
    log("2026-12-01", "20:00", "20:30", "entertainment");
    log("2026-12-03", "23:50", "00:10", "contact");
    log("2026-12-09", "10:00", "11:00", "study"); // outside the 7 days
    const days = usageByDay(data);
    expect(days).toHaveLength(7);
    expect(days[0]).toMatchObject({ day: "2026-12-01", minutes: { study: 45, contact: 0, entertainment: 30 }, total: 75 });
    expect(days[2].minutes.contact).toBe(20);
    const totals = usageTotals(days);
    expect(totals).toMatchObject({ total: 95, loggedDays: 2, minutes: { study: 45, contact: 20, entertainment: 30 } });
    expect(totals.share).toEqual({ study: 47, contact: 21, entertainment: 32 });
    expect(usageByDay(grantConsent(emptyResearch()))).toEqual([]);
    expect(usageTotals([]).share.study).toBe(0);
  });

  it("averages golden sessions with completion as a share of all sessions", () => {
    let data = grantConsent(emptyResearch());
    expect(goldenStats(data)).toBeNull();
    data = addGolden(data, golden({ startedAt: "2026-12-02T08:00:00.000Z", distractions: 1 }));
    data = addGolden(data, golden({ startedAt: "2026-12-01T08:00:00.000Z", completion: "partial", focusedMinutes: 12.5, endedEarly: true, distractions: 4, focusRating: 2 }));
    data = addGolden(data, golden({ startedAt: "2026-12-03T08:00:00.000Z", completion: "done", distractions: 0, focusRating: 5 }));
    expect(goldenStats(data)).toEqual({
      sessions: 3,
      completed: 2,
      completionRate: 67,
      endedEarly: 1,
      avgFocusedMinutes: 17.5,
      avgDistractions: 1.7,
      avgFocusRating: 3.7,
      urgeSessions: 0,
      avgPhoneUrges: null,
    });
    expect(goldenSeries(data).map((s) => [s.n, s.distractions])).toEqual([
      [1, 4],
      [2, 1],
      [3, 0],
    ]);
  });
});
