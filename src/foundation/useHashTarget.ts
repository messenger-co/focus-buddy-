import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { systemAsksLess } from "./systemMotion";

/** True when the app's motion setting or the system asks for less movement. */
export function prefersLessMotion(): boolean {
  const { motion } = document.documentElement.dataset;
  if (motion === "off" || motion === "minimal") return true;
  return motion !== "enhanced" && systemAsksLess();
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

/**
 * Moves the reader to something that just replaced what they were looking at:
 * the keyboard and screen reader go on from it, and it scrolls into view only
 * when it is out of sight.
 */
export function present(node: HTMLElement | null) {
  if (!node) return;
  node.focus({ preventScroll: true });
  node.scrollIntoView?.({ block: "nearest", behavior: prefersLessMotion() ? "auto" : "smooth" });
}
