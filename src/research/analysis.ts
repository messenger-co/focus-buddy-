/**
 * Transparent summaries of ONE student's own research record. Every number
 * shown on the progress charts comes from these functions, and each has a
 * plain-language formula next to it on screen. Nothing here estimates the
 * effect of the intervention; a single self-reported record cannot do that.
 */
import {
  CRITERIA,
  indexOf,
  journalDays,
  type CriterionId,
  type Purpose,
  type ResearchData,
} from "./store";

const round = (n: number, digits: number) => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};

export type IndexPoint = { id: string; date: string; index: number; baseline: boolean };
/** Popcorn Brain index per saved assessment, oldest first. */
export function indexSeries(data: ResearchData): IndexPoint[] {
  return data.assessments.map((a, i) => ({ id: a.id, date: a.date, index: indexOf(a.scores), baseline: i === 0 }));
}

export type CriterionChange = { id: CriterionId; baseline: number; latest: number; change: number };
/** Baseline (first) vs latest assessment, per criterion and for the index. */
export function changes(data: ResearchData): {
  criteria: CriterionChange[];
  index: { baseline: number; latest: number; change: number };
} | null {
  if (data.assessments.length < 2) return null;
  const first = data.assessments[0].scores;
  const last = data.assessments[data.assessments.length - 1].scores;
  const baseline = indexOf(first);
  const latest = indexOf(last);
  return {
    criteria: CRITERIA.map((c) => ({ id: c.id, baseline: first[c.id], latest: last[c.id], change: last[c.id] - first[c.id] })),
    index: { baseline, latest, change: round(latest - baseline, 2) },
  };
}

export const PURPOSE_ORDER: Purpose[] = ["study", "contact", "entertainment"];
export type DayUsage = { day: string; minutes: Record<Purpose, number>; total: number };
/** Minutes per purpose for each of the 7 journal days. */
export function usageByDay(data: ResearchData): DayUsage[] {
  if (!data.journalStart) return [];
  return journalDays(data.journalStart).map((day) => {
    const minutes: Record<Purpose, number> = { study: 0, contact: 0, entertainment: 0 };
    for (const u of data.usage) if (u.date === day) minutes[u.purpose] += u.minutes;
    return { day, minutes, total: minutes.study + minutes.contact + minutes.entertainment };
  });
}

/** Totals and shares (percent of all logged minutes, rounded) per purpose. */
export function usageTotals(rows: DayUsage[]) {
  const minutes: Record<Purpose, number> = { study: 0, contact: 0, entertainment: 0 };
  for (const r of rows) for (const p of PURPOSE_ORDER) minutes[p] += r.minutes[p];
  const total = minutes.study + minutes.contact + minutes.entertainment;
  const share = Object.fromEntries(
    PURPOSE_ORDER.map((p) => [p, total ? Math.round((minutes[p] / total) * 100) : 0]),
  ) as Record<Purpose, number>;
  const loggedDays = rows.filter((r) => r.total > 0).length;
  return { minutes, total, share, loggedDays };
}

export type GoldenStats = {
  sessions: number;
  completed: number;
  /** Percent of sessions self-reported as completed. */
  completionRate: number;
  endedEarly: number;
  avgFocusedMinutes: number;
  avgDistractions: number;
  avgFocusRating: number;
};
export function goldenStats(data: ResearchData): GoldenStats | null {
  const rows = data.golden;
  if (!rows.length) return null;
  const n = rows.length;
  const sum = (pick: (g: (typeof rows)[number]) => number) => rows.reduce((s, g) => s + pick(g), 0);
  const completed = rows.filter((g) => g.completion === "done").length;
  return {
    sessions: n,
    completed,
    completionRate: Math.round((completed / n) * 100),
    endedEarly: rows.filter((g) => g.endedEarly).length,
    avgFocusedMinutes: round(sum((g) => g.focusedMinutes) / n, 1),
    avgDistractions: round(sum((g) => g.distractions) / n, 1),
    avgFocusRating: round(sum((g) => g.focusRating) / n, 1),
  };
}

/** Golden sessions in time order, for the per-session trend. */
export function goldenSeries(data: ResearchData) {
  return [...data.golden]
    .sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt))
    .map((g, i) => ({ id: g.id, n: i + 1, date: g.date, distractions: g.distractions, focusedMinutes: g.focusedMinutes }));
}
