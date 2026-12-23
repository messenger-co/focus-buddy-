import { elapsedMs, MINUTE } from "../focus3/model";
import type { FocusSession } from "../state";
import { dayInVietnam } from "./nextStep";
import type { ResearchData } from "./store";

/** The minutes that light a lantern all the way. */
const WHOLE = 20;

/** One lantern on the river: a session in the student's record, or one that only the clock has kept. */
export type Light = {
  id: string;
  date: string;
  minutes: number;
  /** How far the lantern shines, 0 to 1. */
  share: number;
  /** Distractions the student counted; null when the session was only timed. */
  lost: number | null;
};

/**
 * Every finished session on this device. The guided ones are in the record once
 * the student has joined; the clock keeps all of them, so a session found in both
 * is counted once.
 */
export function lights(data: ResearchData, clock: readonly FocusSession[]): Light[] {
  const recorded = new Set(data.golden.map((g) => Date.parse(g.startedAt)));
  const timed = clock.flatMap((s) => {
    if (s.status !== "completed" || recorded.has(Date.parse(s.started_at))) return [];
    const minutes = Math.floor(elapsedMs(s) / MINUTE);
    if (minutes < 1) return [];
    const ended = Date.parse(s.completed_at ?? s.ends_at);
    return [{ id: s.id, date: dayInVietnam(ended), minutes, share: Math.min(1, minutes / WHOLE), lost: null }];
  });
  return [
    ...data.golden.map((g) => ({
      id: g.id,
      date: g.date,
      minutes: g.focusedMinutes,
      share: Math.min(1, g.focusedMinutes / (g.plannedMinutes || WHOLE)),
      lost: g.distractions,
    })),
    ...timed,
  ];
}
