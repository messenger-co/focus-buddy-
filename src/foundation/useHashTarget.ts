import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** True when the app's motion setting or the system asks for less movement. */
export function prefersLessMotion(): boolean {
  if (["off", "minimal"].includes(document.documentElement.dataset.motion ?? "")) return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}

/**
 * Scrolls to the element named by the route's #hash (e.g. /popcorn-detox#doc-sau).
 * The app resets the scroll position on every route change, so the scroll waits
 * until that reset and the lazily loaded page have both finished.
 */
export function useHashTarget() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash || hash.length < 2) return;
    const id = decodeURIComponent(hash.slice(1));
    const timer = window.setTimeout(() => {
      const target = document.getElementById(id);
      target?.scrollIntoView?.({ behavior: prefersLessMotion() ? "auto" : "smooth", block: "start" });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [hash]);
}
