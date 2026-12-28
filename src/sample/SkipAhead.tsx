import { FastForward } from "lucide-react";
import { faceMs } from "../focus3/model";
import type { Buddy, FocusSession } from "../state";
import { sampleRole } from "./role";

const LEFT_MS = 10_000;
const WHOLE_MS = 20 * 60_000;

/** During a look round nobody waits 20 minutes to see how a session ends. Real students never get this. */
export default function SkipAhead({ buddy, session, now }: { buddy: Buddy; session: FocusSession; now: number }) {
  if (!sampleRole() || session.paused_at) return null;
  const timed = session.mode !== "stopwatch";
  if (timed && faceMs(session, now) <= LEFT_MS) return null;
  // Without the clock support the app only counts up, and the student says when 20 minutes are over.
  if (!timed && faceMs(session, now) >= WHOLE_MS) return null;
  return (
    <button type="button" className="ui-btn" data-kind="line" onClick={() => void buddy.retimeFocus(session.id, timed ? LEFT_MS : -WHOLE_MS).catch(() => undefined)}>
      <FastForward size={18} aria-hidden="true" />
      {timed ? "Tua tới 10 giây cuối" : "Tua tới phút 20"}
    </button>
  );
}
