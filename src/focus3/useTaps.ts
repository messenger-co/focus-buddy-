import { useRef } from "react";

const TIMES = 7;
const WITHIN_MS = 3000;
/** Whoever presses that fast does not stop at seven: the rest is ignored until this long nothing comes. */
const QUIET_MS = 600;
/** How far apart two presses at one spot may be, in pixels of the screen. */
const NEAR = 90;
const KINDS = ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click"] as const;

type Spot = { screenX: number; screenY: number };

/**
 * Keeps the presses that still follow from what has opened under them in the meantime: a sheet, for
 * one, closes on a press beside it. Measured on the screen and not in the window, because leaving
 * full screen moves the page under the pointer. A press somewhere else is meant, and goes through.
 */
function ignoreTheRest(spot: Spot): void {
  let timer = 0;
  const stop = () => {
    window.clearTimeout(timer);
    KINDS.forEach((kind) => window.removeEventListener(kind, hear, true));
  };
  const wait = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(stop, QUIET_MS);
  };
  const hear = (event: Event) => {
    const { screenX, screenY }: Spot = (event as TouchEvent).changedTouches?.[0] ?? (event as MouseEvent);
    if (Math.hypot(screenX - spot.screenX, screenY - spot.screenY) > NEAR) return stop();
    event.preventDefault();
    event.stopPropagation();
    wait();
  };
  KINDS.forEach((kind) => window.addEventListener(kind, hear, { capture: true, passive: false }));
  wait();
}

/**
 * Seven quick presses on the clock end a running session, so that the site can be shown without
 * waiting 20 minutes. Nothing on the page says so, and the session does not count as a whole one.
 * It works for everybody, and the answer opens after it: the owner of the site wants it so.
 */
export function useTaps(end: () => void): (press: Spot) => void {
  const taps = useRef<number[]>([]);
  return ({ screenX, screenY }) => {
    const now = Date.now();
    taps.current = [...taps.current.filter((at) => now - at < WITHIN_MS), now];
    if (taps.current.length < TIMES) return;
    taps.current = [];
    ignoreTheRest({ screenX, screenY });
    end();
  };
}

/** Guided sessions that were ended this way, for the last step comes on a screen of its own. */
const tapped = new Set<string>();
export const noteTapped = (id: string): void => void tapped.add(id);
export const wasTapped = (id: string): boolean => tapped.has(id);
