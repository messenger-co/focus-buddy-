import { useRef } from "react";

const TIMES = 7;
const WITHIN_MS = 3000;

/**
 * Seven quick presses on the clock end a running session, so that the site can be shown without
 * waiting 20 minutes. Nothing on the page says so, and the session does not count as a whole one.
 */
export function useTaps(end: () => void): () => void {
  const taps = useRef<number[]>([]);
  return () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((at) => now - at < WITHIN_MS), now];
    if (taps.current.length < TIMES) return;
    taps.current = [];
    end();
  };
}
