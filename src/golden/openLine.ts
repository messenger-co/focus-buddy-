import { useEffect, useSyncExternalStore } from "react";
import { vietnamDay, type FocusSession } from "../state";
import { GOLDEN_PREFIX, MISSION_PREFIX } from "./prefix";

/**
 * "Dừng giữa câu": when the 20 minutes are over the student puts the pen down in
 * the middle of a sentence and keeps its first words here. The next session opens
 * with them. One sentence at a time and on this device only: it is never sent to
 * the AI and never enters the research record.
 */
export const OPEN_LINE_KEY = "focus-buddy-open-line-v1";
export const OPEN_LINE_MAX = 120;

export type OpenLine = {
  /** The first words of the sentence, or of the line of working, left unfinished. */
  words: string;
  /** What the student was working on. */
  title: string;
  /** Its id in the task bank; null when the student wrote the task themselves. */
  task: string | null;
  /** The session it was left in. */
  session: string;
  at: string;
  /** The later session that went on from it. */
  resumed?: string;
};

type Work = Pick<FocusSession, "id" | "task_id" | "goal">;

const CHANGED = "focus-buddy-open-line";
const tidy = (words: string) => words.replace(/\s+/g, " ").trim();

/** The bank task behind a session, whether it was started on the clock page or in the guided session. */
export function bankTask(session: Pick<Work, "task_id">): string | null {
  const prefix = [GOLDEN_PREFIX, MISSION_PREFIX].find((p) => session.task_id?.startsWith(p));
  return prefix ? session.task_id!.slice(prefix.length) : null;
}

function parse(raw: string | null): OpenLine | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Record<string, unknown> | null;
    if (!v || typeof v.words !== "string" || typeof v.session !== "string" || typeof v.at !== "string") return null;
    const words = tidy(v.words).slice(0, OPEN_LINE_MAX);
    if (!words || Number.isNaN(Date.parse(v.at))) return null;
    return {
      words,
      title: typeof v.title === "string" ? v.title.slice(0, 180) : "",
      task: typeof v.task === "string" ? v.task : null,
      session: v.session,
      at: v.at,
      ...(typeof v.resumed === "string" ? { resumed: v.resumed } : {}),
    };
  } catch {
    return null;
  }
}

let seen: { raw: string | null; line: OpenLine | null } = { raw: null, line: null };

/** The sentence kept on this device. The same object until it changes. */
export function readOpenLine(): OpenLine | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(OPEN_LINE_KEY);
  } catch {
    /* Storage blocked: nothing was kept. */
  }
  if (raw !== seen.raw) seen = { raw, line: parse(raw) };
  return seen.line;
}

/** False when the browser does not let the page keep anything. */
function write(line: OpenLine | null): boolean {
  try {
    if (line) localStorage.setItem(OPEN_LINE_KEY, JSON.stringify(line));
    else localStorage.removeItem(OPEN_LINE_KEY);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}

/** Keeps the words for the next session, in place of any earlier sentence. */
export function keepOpenLine(words: string, session: Work, title: string, now = Date.now()): boolean {
  const kept = tidy(words).slice(0, OPEN_LINE_MAX);
  if (!kept) return false;
  return write({ words: kept, title, task: bankTask(session), session: session.id, at: new Date(now).toISOString() });
}

export const dropOpenLine = () => write(null);

/** The same piece of work: the same bank task, or the same words for a task of the student's own. */
export const sameWork = (line: OpenLine, session: Work) =>
  line.task ? line.task === bankTask(session) : !bankTask(session) && line.title === session.goal;

/** The sentence the next session can open with. A finished session that went on from it uses it up. */
export function waitingLine(line: OpenLine | null, sessions: readonly FocusSession[]): OpenLine | null {
  const after = line?.resumed && sessions.find((s) => s.id === line.resumed);
  return after && after.status !== "cancelled" ? null : line;
}

/** "Hôm nay", "Hôm qua", or the day it was left. */
export function leftWhen(line: OpenLine, now: number): string {
  const day = vietnamDay(Date.parse(line.at));
  if (day === vietnamDay(now)) return "Hôm nay";
  if (day === vietnamDay(now - 86_400_000)) return "Hôm qua";
  const [, month, date] = day.split("-").map(Number);
  return `Ngày ${date}/${month}`;
}

function subscribe(update: () => void) {
  window.addEventListener(CHANGED, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(CHANGED, update);
    window.removeEventListener("storage", update);
  };
}

export const useOpenLine = () => useSyncExternalStore(subscribe, readOpenLine);

/** The sentence the running session goes on from: the one left waiting in the same piece of work. */
export function useResumedLine(session: FocusSession | undefined, sessions: readonly FocusSession[]): OpenLine | null {
  const line = useOpenLine();
  const goesOn =
    !!session && !!line && line.session !== session.id && waitingLine(line, sessions) !== null && sameWork(line, session);
  useEffect(() => {
    if (goesOn) write({ ...line!, resumed: session!.id });
  }, [goesOn]);
  return session && line && (goesOn || line.resumed === session.id) ? line : null;
}
