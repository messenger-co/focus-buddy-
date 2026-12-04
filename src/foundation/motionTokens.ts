import { useEffect, useState } from "react";
import { prefersLessMotion } from "./useHashTarget";

/**
 * Focus Buddy motion tokens. The CSS custom properties in motion-system.css
 * carry the same values; keep the two in step.
 *
 * - instant: press feedback (80-120 ms)
 * - hover: hover and pressed colour changes (120-180 ms)
 * - nav: navigation, menus, page content (180-240 ms)
 * - panel: drawers and dialogs (220-300 ms)
 * - layout: larger layout changes (300-400 ms)
 */
export const DURATION = {
  instant: 0.1,
  hover: 0.15,
  nav: 0.21,
  panel: 0.26,
  layout: 0.34,
} as const;

/** Primary easing: a fast start that settles softly, cubic-bezier(0.22, 1, 0.36, 1). */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/**
 * Springs are used only where an element follows the user (the active-tab
 * indicator), because a spring keeps its velocity when a new target arrives
 * mid-flight. Bounce 0 is critically damped: no overshoot.
 */
export const SPRING_NAV = { type: "spring", visualDuration: DURATION.nav, bounce: 0 } as const;
export const SPRING_LAYOUT = { type: "spring", visualDuration: DURATION.layout, bounce: 0.06 } as const;

/** Default tween for motion components. */
export const TWEEN_NAV = { type: "tween", duration: DURATION.nav, ease: EASE_OUT } as const;

/** Milliseconds for timers that wait for a CSS exit animation. */
export const ms = (seconds: number) => Math.round(seconds * 1000);

/**
 * Keeps an element mounted while its exit animation plays.
 * Returns "open", "closing" (render it with data-state="closing") or null
 * (unmounted). With reduced motion the exit is skipped.
 */
export function useExitPresence(open: boolean, exitMs: number): "open" | "closing" | null {
  const [closing, setClosing] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    // Derived during render so the closing frame is never skipped.
    setWasOpen(open);
    setClosing(!open && exitMs > 0 && !prefersLessMotion());
  }
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => setClosing(false), exitMs);
    return () => window.clearTimeout(timer);
  }, [closing, exitMs]);
  if (open) return "open";
  return closing ? "closing" : null;
}
