import { useEffect, useRef, type RefObject } from "react";
import { motionAllowed } from "../foundation/motion";

/**
 * Goes through a row of things by itself, one step every `every` ms, while at least half
 * of the row is on the screen. It waits as long as a mouse rests on the row or a finger
 * holds it, and stops for good once something in it was pressed or reached by keyboard:
 * from then on the reader leads. `host` carries `data-turning` while it runs.
 *
 * `only` is a media query for rows that change the height of the page on some screens.
 */
export function useTurns(host: RefObject<HTMLElement | null>, every: number, next: () => void, only?: string) {
  const step = useRef(next);
  step.current = next;
  useEffect(() => {
    const box = host.current;
    if (!box || !motionAllowed() || (only && !window.matchMedia?.(only)?.matches)) return;
    let seen = false;
    let held = false;
    let led = false;
    let timer = 0;
    const run = () => {
      window.clearInterval(timer);
      delete box.dataset.turning;
      if (!seen || held || led) return;
      box.dataset.turning = "";
      timer = window.setInterval(() => {
        if (!document.hidden) step.current();
      }, every);
    };
    const eye = new IntersectionObserver(
      ([entry]) => {
        seen = Boolean(entry?.isIntersecting);
        run();
      },
      { threshold: 0.5 },
    );
    eye.observe(box);
    const hold = () => {
      held = true;
      run();
    };
    const release = () => {
      held = false;
      run();
    };
    const lead = () => {
      led = true;
      run();
    };
    const heard = [
      ["pointerenter", hold],
      ["pointerleave", release],
      ["pointercancel", release],
      ["click", lead],
      ["keyup", lead],
    ] as const;
    heard.forEach(([kind, act]) => box.addEventListener(kind, act, { passive: true }));
    return () => {
      window.clearInterval(timer);
      delete box.dataset.turning;
      eye.disconnect();
      heard.forEach(([kind, act]) => box.removeEventListener(kind, act));
    };
  }, [host, every, only]);
}
