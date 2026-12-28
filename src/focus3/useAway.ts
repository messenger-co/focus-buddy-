import { useCallback, useEffect, useRef, useState } from "react";
import { isAwake } from "../foundation/awake";
import type { FocusSession } from "../state";

/** Shorter than this is a call that was pushed away, or a slip of the finger. */
export const AWAY_MS = 20_000;
/** Kept across a page that was closed: whoever comes back is asked all the same. */
export const LEFT_KEY = "focus-buddy-left-v1";

type Left = { id: string; at: number };
const read = (): Left | null => {
  try {
    const left = JSON.parse(localStorage.getItem(LEFT_KEY) ?? "null") as Left | null;
    return typeof left?.id === "string" && typeof left.at === "number" ? left : null;
  } catch {
    return null;
  }
};
const keep = (left: Left | null) => {
  try {
    if (left) localStorage.setItem(LEFT_KEY, JSON.stringify(left));
    else localStorage.removeItem(LEFT_KEY);
  } catch {
    // Without storage only a page that stays open is followed.
  }
};

/**
 * Notices when somebody goes somewhere else while the 20 minutes run. The page cannot see where: a
 * phone whose screen was switched off looks the same as one that shows another app, so whoever comes
 * back is asked. Only where the screen is kept on: any other phone goes dark by itself.
 */
export function useAway(session: FocusSession | undefined, on: boolean) {
  const [gone, tell] = useState<number | null>(null);
  const sum = useRef<number | null>(null);
  const left = useRef<number | null>(null);
  const setGone = useCallback((ms: number | null) => {
    sum.current = ms;
    tell(ms);
  }, []);
  const id = on && session && !session.paused_at && session.mode !== "stopwatch" ? session.id : null;
  useEffect(() => {
    if (!id) return;
    const before = read();
    left.current = before?.id === id ? before.at : null;
    const look = () => {
      if (document.visibilityState === "hidden" || !document.hasFocus()) {
        if (left.current !== null || !isAwake()) return;
        left.current = Date.now();
        keep({ id, at: left.current });
        return;
      }
      if (left.current === null) return;
      const ms = Date.now() - left.current;
      left.current = null;
      keep(null);
      if (ms >= AWAY_MS) setGone((sum.current ?? 0) + ms);
    };
    look();
    document.addEventListener("visibilitychange", look);
    window.addEventListener("blur", look);
    window.addEventListener("focus", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("blur", look);
      window.removeEventListener("focus", look);
      left.current = null;
      keep(null);
      setGone(null);
    };
  }, [id, setGone]);
  return {
    /** How long somebody was away who has not said yet why. */
    gone,
    /** The end of the session waits for the answer, also while nobody is back yet. */
    waits: useCallback(() => sum.current !== null || (left.current !== null && Date.now() - left.current >= AWAY_MS), []),
    clear: useCallback(() => setGone(null), [setGone]),
  };
}
