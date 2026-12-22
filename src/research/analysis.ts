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
  /** Sessions that recorded the phone-urge tally (fb-golden-1.1 and later). */
  urgeSessions: number;
  /** Phone urges ÷ sessions that recorded them, one decimal; null when none did. */
  avgPhoneUrges: number | null;
};
export function goldenStats(data: ResearchData): GoldenStats | null {
  const rows = data.golden;
  if (!rows.length) return null;
  const n = rows.length;
  const sum = (pick: (g: (typeof rows)[number]) => number) => rows.reduce((s, g) => s + pick(g), 0);
  const completed = rows.filter((g) => g.completion === "done").length;
  const urges = urgeCounts(rows);
  return {
    sessions: n,
    completed,
    completionRate: Math.round((completed / n) * 100),
    endedEarly: rows.filter((g) => g.endedEarly).length,
    avgFocusedMinutes: round(sum((g) => g.focusedMinutes) / n, 1),
    avgDistractions: round(sum((g) => g.distractions) / n, 1),
    avgFocusRating: round(sum((g) => g.focusRating) / n, 1),
    urgeSessions: urges.length,
    avgPhoneUrges: urges.length ? round(urges.reduce((s, u) => s + u, 0) / urges.length, 1) : null,
  };
}

/** Phone-urge counts of the sessions that asked for them; older records (null) are left out, not counted as 0. */
const urgeCounts = (rows: ResearchData["golden"]) =>
  rows.flatMap((g) => (g.phoneUrges === null ? [] : [g.phoneUrges]));

/** Golden sessions in time order, for the per-session trend. */
export function goldenSeries(data: ResearchData) {
  return [...data.golden]
    .sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt))
    .map((g, i) => ({
      id: g.id,
      n: i + 1,
      date: g.date,
      distractions: g.distractions,
      phoneUrges: g.phoneUrges,
      focusedMinutes: g.focusedMinutes,
      plannedMinutes: g.plannedMinutes,
    }));
}

const mean = (values: number[]) => round(values.reduce((s, v) => s + v, 0) / values.length, 1);
/**
 * Distractions per session at the start against now: the average of the first
 * sessions and of the latest ones, three on each side when there are enough
 * so that one good or bad day decides less. null before the second session.
 */
export function distractionChange(data: ResearchData): { each: number; from: number; to: number } | null {
  const counts = goldenSeries(data).map((s) => s.distractions);
  if (counts.length < 2) return null;
  const each = Math.min(3, Math.floor(counts.length / 2));
  return { each, from: mean(counts.slice(0, each)), to: mean(counts.slice(-each)) };
}

const dayNumber = (day: string) => Math.floor(Date.parse(day + "T00:00:00Z") / 86_400_000);
const dayFrom = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10);

/** A session counts as "full" when the timer ran the whole plan, it was not ended early and no distraction was reported. */
export const isFullSession = (g: ResearchData["golden"][number]) =>
  !g.endedEarly && g.focusedMinutes >= g.plannedMinutes - 0.5 && g.distractions === 0;

export type GoldenWeek = {
  week: number;
  from: string;
  to: string;
  sessions: number;
  full: number;
  /** Sessions with at least one self-reported distraction. */
  distracted: number;
  /** distracted ÷ sessions × 100, one decimal; null for a week without sessions. */
  distractionRate: number | null;
  avgFocusedMinutes: number | null;
  /** Sessions this week that recorded the phone-urge tally. */
  urgeSessions: number;
  /** Phone urges ÷ urgeSessions, one decimal; null when no session this week recorded them. */
  avgPhoneUrges: number | null;
  /** All phone urges recorded this week (0 when no session recorded them). */
  urges: number;
};
/**
 * The chatbot indicators of the report's Table 2, for this student only:
 * sessions per week, full vs distracted sessions, the weekly distraction
 * rate and the average timer minutes. Week 1 starts on the day of the first
 * saved session; weeks without sessions are kept so gaps stay visible.
 */
export function goldenWeekly(data: ResearchData): GoldenWeek[] {
  if (!data.golden.length) return [];
  const days = data.golden.map((g) => dayNumber(g.date));
  const first = Math.min(...days);
  const weeks = Math.floor((Math.max(...days) - first) / 7) + 1;
  return Array.from({ length: weeks }, (_, i) => {
    const rows = data.golden.filter((g) => Math.floor((dayNumber(g.date) - first) / 7) === i);
    const n = rows.length;
    const distracted = rows.filter((g) => g.distractions > 0).length;
    const urges = urgeCounts(rows);
    const urgeTotal = urges.reduce((s, u) => s + u, 0);
    return {
      week: i + 1,
      from: dayFrom(first + i * 7),
      to: dayFrom(first + i * 7 + 6),
      sessions: n,
      full: rows.filter(isFullSession).length,
      distracted,
      distractionRate: n ? round((distracted / n) * 100, 1) : null,
      avgFocusedMinutes: n ? round(rows.reduce((s, g) => s + g.focusedMinutes, 0) / n, 1) : null,
      urgeSessions: urges.length,
      avgPhoneUrges: urges.length ? round(urgeTotal / urges.length, 1) : null,
      urges: urgeTotal,
    };
  });
}

export type ToolDay = { day: string; logged: number; tool: number | null };
/** Journal minutes next to the minutes a screen-time tool reported, per journal day (Solution 4, step 5). */
export function journalVsTool(data: ResearchData): ToolDay[] {
  return usageByDay(data).map((d) => ({
    day: d.day,
    logged: d.total,
    tool: data.screenTime[d.day] ?? null,
  }));
}

export type ReadingStats = {
  sessions: number;
  totalMinutes: number;
  avgMinutes: number;
  /** Sessions within the activity's 20–30 minutes. */
  inTarget: number;
  longest: number;
  shared: number;
};
export function readingStats(data: ResearchData): ReadingStats | null {
  const rows = data.reading;
  if (!rows.length) return null;
  const total = rows.reduce((s, r) => s + r.minutes, 0);
  return {
    sessions: rows.length,
    totalMinutes: total,
    avgMinutes: round(total / rows.length, 1),
    inTarget: rows.filter((r) => r.minutes >= 20 && r.minutes <= 30).length,
    longest: Math.max(...rows.map((r) => r.minutes)),
    shared: rows.filter((r) => r.shared).length,
  };
}
