import { elapsedMs, MINUTE } from "../focus3/model";
import type { FocusSession } from "../state";
import type { Measured } from "./feedback";
import { SELF_TIMED_CAP_MINUTES } from "./supports";

/** Every Golden session is planned as 20 minutes, also when the student times it. */
export const GOLDEN_MINUTES = 20;

const round1 = (n: number) => Math.round(n * 10) / 10;

/** What the clock recorded of a session. */
export function measure(session: FocusSession, now = Date.now()): Measured {
  // A self-timed session runs as a stopwatch: the plan is still 20 minutes, and
  // pressing "Em đã xong" before it counts as ending early.
  const selfTimed = session.mode === "stopwatch";
  const plannedMinutes = selfTimed ? GOLDEN_MINUTES : (session.minutes ?? GOLDEN_MINUTES);
  // It never counts past the cap, also when the app was closed until long after it.
  const elapsed = elapsedMs(session, now);
  const focusedMinutes = round1((selfTimed ? Math.min(elapsed, SELF_TIMED_CAP_MINUTES * MINUTE) : elapsed) / MINUTE);
  return {
    plannedMinutes,
    focusedMinutes,
    pausedMinutes: round1((session.paused_ms ?? 0) / MINUTE),
    endedEarly: session.status === "cancelled" || (selfTimed && focusedMinutes < plannedMinutes - 0.5),
  };
}
