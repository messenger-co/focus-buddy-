import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { decimal } from "./language";
import { prefersLessMotion } from "./useHashTarget";
import "./motion.css";

/**
 * Scroll and pointer motion for editorial pages.
 *
 * Everything here is an enhancement: content is fully visible without it. It
 * runs only when the user allows motion (app setting and system setting) and
 * the browser has IntersectionObserver, so tests, print and reduced-motion
 * users get the static page. Animations use transform and opacity only.
 */
export function motionAllowed(): boolean {
  return typeof window !== "undefined" && typeof window.IntersectionObserver === "function" && !prefersLessMotion();
}

/** Fine pointer with hover: a mouse or trackpad, not a touch screen. */
function finePointer(): boolean {
  return window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches ?? false;
}

const REVEAL_MARGIN = "0px 0px -8% 0px";
/** Most 60ms steps a revealed piece waits, so nothing waits longer than 240ms. */
const REVEAL_STEPS = 4;

/**
 * Reveals every `[data-reveal]` element inside `root` as it scrolls into view.
 * The root gets `motion-on` before the first paint, so elements start hidden
 * only when they will be revealed; each element gets `is-in` once.
 *
 * Pieces that arrive together are ordered top to bottom, then left to right,
 * and wait one step each (`--rv`). A piece landing in the top half of the
 * screen, where the reader already is, starts at once.
 */
export function useReveal(root: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const host = root.current;
    if (!host || !motionAllowed()) return;
    host.classList.add("motion-on");
    const observer = new IntersectionObserver(
      (entries) => {
        const arrived = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
        let step = 0;
        for (const entry of arrived) {
          const node = entry.target as HTMLElement;
          observer.unobserve(node);
          const inReach = entry.boundingClientRect.top < window.innerHeight / 2;
          node.style.setProperty("--rv", String(inReach ? 0 : Math.min(step++, REVEAL_STEPS)));
          node.classList.add("is-in");
        }
      },
      { rootMargin: REVEAL_MARGIN },
    );
    host.querySelectorAll("[data-reveal]").forEach((node) => observer.observe(node));
    return () => {
      observer.disconnect();
      host.classList.remove("motion-on");
    };
  }, [root]);
}

/**
 * Pointer-driven depth for a band: `[data-tilt]` drifts a few pixels against
 * the pointer and `[data-light]` (a soft spotlight) follows it. Mouse and pen
 * only, at most one update per frame, and nothing at all on touch screens.
 */
export function usePointerLight(root: RefObject<HTMLElement | null>, drift = { x: 28, y: 18 }) {
  const { x: driftX, y: driftY } = drift;
  useEffect(() => {
    const host = root.current;
    if (!host || !motionAllowed() || !finePointer()) return;
    const tilt = host.querySelector<HTMLElement>("[data-tilt]");
    const light = host.querySelector<HTMLElement>("[data-light]");
    let frame = 0;
    let clientX = 0;
    let clientY = 0;

    const paint = () => {
      frame = 0;
      const box = host.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const x = clientX - box.left;
      const y = clientY - box.top;
      if (tilt) {
        const nx = x / box.width - 0.5;
        const ny = y / box.height - 0.5;
        tilt.style.transform = `translate3d(${(-nx * driftX).toFixed(2)}px, ${(-ny * driftY).toFixed(2)}px, 0)`;
      }
      if (light) light.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      clientX = event.clientX;
      clientY = event.clientY;
      host.classList.add("is-lit");
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const leave = () => {
      host.classList.remove("is-lit");
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (tilt) tilt.style.transform = "";
    };

    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      leave();
      if (light) light.style.transform = "";
    };
  }, [root, driftX, driftY]);
}

/** Longest wait for a key visual before its lamp starts anyway (slow network, failed decode). */
const LAMP_WAIT_MS = 4000;

/**
 * Marks `host` with `lamp-ready` once its key visual (`img`) has loaded and
 * decoded, so the "lamp on" entrance starts from the real picture instead of
 * an empty frame. Until then CSS keeps the picture hidden over the frame's own
 * dusk colour. A cached picture is ready at once; a failed or slow one is
 * released after LAMP_WAIT_MS so it is never held back for good.
 */
export function useLampReady(host: RefObject<HTMLElement | null>, imgSelector: string) {
  useLayoutEffect(() => {
    const box = host.current;
    const img = box?.querySelector<HTMLImageElement>(imgSelector);
    if (!box || !img) return;
    let done = false;
    let frame = 0;
    const mark = () => box.classList.add("lamp-ready");
    const ready = () => {
      if (done) return;
      done = true;
      // Next frame, so the hidden picture is painted at dusk on the lamp's first frame, not lit.
      if (typeof window.requestAnimationFrame === "function") frame = window.requestAnimationFrame(mark);
      else mark();
    };
    const decode = () => {
      if (typeof img.decode === "function") img.decode().then(ready, ready);
      else ready();
    };
    if (img.complete && img.naturalWidth > 0) decode();
    else {
      img.addEventListener("load", decode, { once: true });
      img.addEventListener("error", ready, { once: true });
    }
    const timer = window.setTimeout(ready, LAMP_WAIT_MS);
    return () => {
      done = true;
      window.clearTimeout(timer);
      if (frame) window.cancelAnimationFrame(frame);
      img.removeEventListener("load", decode);
      img.removeEventListener("error", ready);
      box.classList.remove("lamp-ready");
    };
  }, [host, imgSelector]);
}

const COUNT_MS = 1400;

/**
 * A number that counts up when it scrolls into view. The final value is always
 * in the DOM (read by screen readers, found by search and by tests); while the
 * count runs it is drawn transparent under an aria-hidden copy that animates.
 */
export function CountUp({
  value,
  from = 0,
  digits = 0,
  suffix = "",
}: {
  value: number;
  from?: number;
  digits?: number;
  suffix?: string;
}) {
  const host = useRef<HTMLSpanElement>(null);
  const live = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const box = host.current;
    const copy = live.current;
    if (!box || !copy || !motionAllowed()) return;
    const show = (n: number) => {
      copy.textContent = `${decimal(n, digits)}${suffix}`;
    };
    let frame = 0;
    box.classList.add("is-counting");
    show(from);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / COUNT_MS);
          show(from + (value - from) * (1 - (1 - t) ** 3));
          if (t < 1) {
            frame = requestAnimationFrame(tick);
            return;
          }
          box.classList.remove("is-counting");
          copy.textContent = "";
        };
        frame = requestAnimationFrame(tick);
      },
      // Start as soon as any of it shows, so a number at the fold never sits at its start value.
      { rootMargin: "0px" },
    );
    observer.observe(box);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      box.classList.remove("is-counting");
      copy.textContent = "";
    };
  }, [value, from, digits, suffix]);

  return (
    <span className="count-up" ref={host}>
      <span className="count-up-value">
        {decimal(value, digits)}
        {suffix}
      </span>
      <span className="count-up-live" ref={live} aria-hidden="true" />
    </span>
  );
}
