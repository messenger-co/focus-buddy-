import { indexOf, type ResearchData } from "../research/store";
import { vnDay } from "./feed";

/**
 * "Thư gửi em của 7 tuần sau": a letter the student writes to themself, sealed
 * on this device for the 7 weeks of the intervention (49 days). It carries a
 * snapshot of the student's own records on the day it was written, so the
 * opened letter can sit next to the same figures on the day it is read.
 * Letters stay in this browser only; they are not part of the research
 * record, the export or the QR summary.
 */
export const LETTER_KEY = "focus-buddy-letters-v1";
export const LETTER_DAYS = 49;
export const LETTER_MAX_CHARS = 1500;
/** Opened letters kept for re-reading; the oldest go first. */
export const LETTER_KEEP = 10;

export type LetterSnapshot = {
  /** Popcorn Brain index (1–5) of the latest self-assessment, or null when there is none. */
  index: number | null;
  sessions: number;
  minutes: number;
};
export type Letter = {
  id: string;
  writtenAt: string;
  writtenOn: string;
  openOn: string;
  text: string;
  then: LetterSnapshot;
  openedAt: string | null;
};

/** Ways to begin, in the student's own voice: each puts its opening words on the paper. */
export const LETTER_STARTS: readonly string[] = [
  "Sau 7 tuần, mình mong",
  "Dạo này mình hay mở",
  "Khi đọc lại thư này, mình hãy nhớ",
];
/** The letter so far with one more beginning on it, ready to be written on. */
export const beginWith = (text: string, start: string) =>
  (text.trim() ? `${text.trimEnd()}\n\n${start} ` : `${start} `).slice(0, LETTER_MAX_CHARS);

const DAY_MS = 86_400_000;
export const addDays = (day: string, by: number) =>
  new Date(Date.parse(day + "T00:00:00Z") + by * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / DAY_MS);

export function letterSnapshot(data: ResearchData): LetterSnapshot {
  const latest = data.assessments[data.assessments.length - 1];
  return {
    index: latest ? indexOf(latest.scores) : null,
    sessions: data.golden.length,
    minutes: data.golden.reduce((sum, g) => sum + g.focusedMinutes, 0),
  };
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isCount = (n: unknown) => Number.isInteger(n) && (n as number) >= 0;

function isLetter(value: unknown): value is Letter {
  if (!value || typeof value !== "object") return false;
  const l = value as Record<string, unknown>;
  const then = l.then as Record<string, unknown> | null;
  return (
    typeof l.id === "string" &&
    typeof l.writtenAt === "string" &&
    !Number.isNaN(Date.parse(l.writtenAt)) &&
    typeof l.writtenOn === "string" &&
    DAY.test(l.writtenOn) &&
    typeof l.openOn === "string" &&
    DAY.test(l.openOn) &&
    typeof l.text === "string" &&
    l.text.trim().length > 0 &&
    l.text.length <= LETTER_MAX_CHARS &&
    (l.openedAt === null || (typeof l.openedAt === "string" && !Number.isNaN(Date.parse(l.openedAt)))) &&
    !!then &&
    typeof then === "object" &&
    (then.index === null || (typeof then.index === "number" && then.index >= 1 && then.index <= 5)) &&
    isCount(then.sessions) &&
    isCount(then.minutes)
  );
}

/** Saved letters, oldest first. Anything malformed is dropped. */
export function readLetters(): Letter[] {
  try {
    const raw = localStorage.getItem(LETTER_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isLetter) : [];
  } catch {
    return [];
  }
}

/** Saves the list; false when the browser refuses (private mode, full storage). */
export function saveLetters(list: readonly Letter[]): boolean {
  try {
    localStorage.setItem(LETTER_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/** The letter still sealed, if any: there is at most one. */
export const sealedLetter = (list: readonly Letter[]) => list.find((l) => l.openedAt === null) ?? null;

export function sealLetter(list: readonly Letter[], text: string, now: number, data: ResearchData): Letter[] {
  const body = text.trim().slice(0, LETTER_MAX_CHARS);
  if (!body || sealedLetter(list)) return [...list];
  const writtenOn = vnDay(now);
  const letter: Letter = {
    id: `thu-${now.toString(36)}`,
    writtenAt: new Date(now).toISOString(),
    writtenOn,
    openOn: addDays(writtenOn, LETTER_DAYS),
    text: body,
    then: letterSnapshot(data),
    openedAt: null,
  };
  const opened = list.filter((l) => l.openedAt !== null).slice(-(LETTER_KEEP - 1));
  return [...opened, letter];
}

export const openLetter = (list: readonly Letter[], id: string, now: number): Letter[] =>
  list.map((l) => (l.id === id && l.openedAt === null ? { ...l, openedAt: new Date(now).toISOString() } : l));

export const removeLetter = (list: readonly Letter[], id: string): Letter[] => list.filter((l) => l.id !== id);
