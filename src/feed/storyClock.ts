import { useLayoutEffect, useRef, type RefObject } from "react";
import { motionAllowed } from "../foundation/motion";
import { clockFace } from "./nam";

const ROLL_MS = 1700;

/**
 * Carries the story's time to every clock in `host`: the hands on the wall, the phone,
 * the moon and the strip read `--at`, and `[data-clock]` elements show it in figures.
 * When the time moves on, they all run there together.
 */
export function useStoryClock(host: RefObject<HTMLElement | null>, to: number) {
  const at = useRef(to);
  const paint = (now: number) => {
    at.current = now;
    const node = host.current;
    if (!node) return;
    node.style.setProperty("--at", now.toFixed(2));
    const face = clockFace(Math.floor(now));
    for (const clock of node.querySelectorAll("[data-clock]")) clock.textContent = face;
  };
  const painting = useRef(paint);
  painting.current = paint;

  // Clocks that have just come into the picture show the time it is.
  useLayoutEffect(() => painting.current(at.current));
  useLayoutEffect(() => {
    const from = at.current;
    if (to <= from || !motionAllowed()) return painting.current(to);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const share = Math.min(1, Math.max(0, now - start) / ROLL_MS);
      painting.current(share < 1 ? from + (to - from) * (1 - (1 - share) ** 3) : to);
      if (share < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);
}
