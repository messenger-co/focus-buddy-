import { CHALLENGES, type FocusChallenge } from "../challenges/challenges";
import { RULES_NO, RULES_YES } from "../family/familyText";
import { TASK_BANK, type FocusTask } from "../golden/taskBank";
import { REPORTED_SHARES } from "../research/findings";
import type { ResearchData } from "../research/store";

/**
 * "Bảng tin có điểm dừng": a daily feed of exactly five cards that ends.
 * Every card quotes something the app already holds (the student's own
 * records, the report's figures, the task bank, the team's scenarios and the
 * Family Digital Rules). The same five cards show all day and change at
 * midnight in Vietnam; nothing is fetched, ranked or invented.
 */
export const FEED_SIZE = 5;
/** Remembers the day on which this browser reached the end of the feed. */
export const FEED_SEEN_KEY = "focus-buddy-feed-seen-v1";

export type WeekCard = {
  kind: "week";
  joined: boolean;
  sessions: number;
  minutes: number;
  /** Urges to pick up the phone, summed over sessions that counted them; null when none did. */
  urges: number | null;
  urgeSessions: number;
  /** Sessions on each of the 7 days, the oldest first. */
  days: readonly { date: string; sessions: number }[];
};
export type FindingCard = {
  kind: "finding";
  label: string;
  before: number;
  after: number;
};
export type TaskCard = { kind: "task"; task: FocusTask };
export type ChallengeCard = { kind: "challenge"; challenge: FocusChallenge; number: number };
export type RuleCard = { kind: "rule"; text: string; keep: boolean };
export type FeedCard = WeekCard | FindingCard | TaskCard | ChallengeCard | RuleCard;

/** The calendar day in Vietnam, as YYYY-MM-DD. */
export const vnDay = (ms: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(ms));

const DAY_MS = 86_400_000;
const dayNumber = (day: string) => Math.floor(Date.parse(day + "T00:00:00Z") / DAY_MS);
const shiftDay = (day: string, by: number) =>
  new Date(Date.parse(day + "T00:00:00Z") + by * DAY_MS).toISOString().slice(0, 10);
const nth = <T>(list: readonly T[], n: number): T => list[((n % list.length) + list.length) % list.length];

/** Practice tasks of the app's own bank; the team's scenarios get their own card. */
const PRACTICE_TASKS = TASK_BANK.filter((t) => t.source === "focus-buddy");
const RULES: readonly { text: string; keep: boolean }[] = [
  ...RULES_YES.map((text) => ({ text, keep: true })),
  ...RULES_NO.map((text) => ({ text, keep: false })),
];

/** This student's Golden sessions over the 7 days ending on `day`. */
export function weekCard(data: ResearchData, day: string): WeekCard {
  const from = shiftDay(day, -6);
  const week = data.golden.filter((g) => g.date >= from && g.date <= day);
  const counted = week.filter((g) => g.phoneUrges !== null);
  return {
    kind: "week",
    joined: data.consent.granted,
    sessions: week.length,
    minutes: week.reduce((sum, g) => sum + g.focusedMinutes, 0),
    urges: counted.length ? counted.reduce((sum, g) => sum + (g.phoneUrges ?? 0), 0) : null,
    urgeSessions: counted.length,
    days: Array.from({ length: 7 }, (_, i) => {
      const date = shiftDay(from, i);
      return { date, sessions: week.filter((g) => g.date === date).length };
    }),
  };
}

/** The five cards for `day`, in reading order. */
export function buildFeed(data: ResearchData, day: string): FeedCard[] {
  const n = dayNumber(day);
  const share = nth(REPORTED_SHARES, n);
  const challengeIndex = ((n % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length;
  return [
    weekCard(data, day),
    { kind: "finding", label: share.label, before: share.before, after: share.after },
    { kind: "task", task: nth(PRACTICE_TASKS, n) },
    { kind: "challenge", challenge: CHALLENGES[challengeIndex], number: challengeIndex + 1 },
    { kind: "rule", ...nth(RULES, n) },
  ];
}
