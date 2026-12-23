import { useLayoutEffect, type RefObject } from "react";
import { motionAllowed } from "./motion";
import { bringsPieces } from "./pageSigns";
import "./auto-reveal.css";

/**
 * Site-wide entrance motion for routed pages.
 *
 * Pages that hand-tune their motion use `[data-reveal]` (see motion.tsx), and a
 * hero with its own sequence opts out with `[data-no-reveal]`. Every other page
 * gets this pass: block-level pieces (sections, cards, panels, tiles, heroes)
 * fade in and rise into place as they scroll into view, a few
 * at a time, the way attention settles on one thing. Content stays fully
 * visible when motion is off (app or system setting), in print and in browsers
 * without IntersectionObserver.
 */
const CANDIDATES = [
  "section",
  "article",
  ".card",
  "[class*='-card']",
  "[class*='-section']",
  "[class*='-hero']",
  "[class*='-panel']",
  "[class*='-tile']",
  "[class*='-postcard']",
].join(",");

/** Subtrees that keep their own motion or must never be hidden. */
const SKIP =
  "[data-reveal], .motion-on, [data-no-reveal], [role='dialog'], .modal-backdrop, svg, canvas, video, iframe, [role='tabpanel'], [role='log'], [aria-live]";

/** At most four steps of stagger (see auto-reveal.css: 60 ms each), so nothing waits long. */
const MAX_STAGGER = 4;

function skippable(element: Element): boolean {
  if (element.matches(SKIP)) return true;
  const { position, display } = getComputedStyle(element);
  return position === "fixed" || position === "sticky" || display === "none" || display === "contents";
}

/**
 * Pieces to reveal. A page's own top-level blocks always count; deeper down,
 * only the card-like pieces above do. A piece taller than the screen is opened
 * up so its parts move instead, and nothing inside a revealed piece is touched
 * again, so later re-renders never replay the entrance.
 */
function collect(root: Element, seen: WeakSet<Element>, out: HTMLElement[]) {
  const tallest = window.innerHeight * 1.1;
  const walk = (node: Element, pageBlock: boolean) => {
    for (const child of Array.from(node.children)) {
      if (!(child instanceof HTMLElement) || skippable(child)) continue;
      const height = child.getBoundingClientRect().height;
      const block = pageBlock && height >= 24 && getComputedStyle(child).display !== "inline";
      if (pageBlock && !block) continue;
      if (block || child.matches(CANDIDATES)) {
        if (height <= tallest) {
          if (!seen.has(child)) out.push(child);
          continue;
        }
        walk(child, true);
        continue;
      }
      walk(child, false);
    }
  };
  // The routed page's wrapper itself never fades; its blocks do. A page (or a page-level
  // block such as a hero) that runs its own motion is left alone entirely.
  for (const page of Array.from(root.children)) {
    if (page.matches(SKIP)) continue;
    walk(page, true);
  }
}

export function useAutoReveal(root: RefObject<HTMLElement | null>, routeKey: string, enabled = true) {
  useLayoutEffect(() => {
    const host = root.current;
    if (!host || !enabled || !motionAllowed() || typeof MutationObserver !== "function") return;
    host.classList.add("ar-on");
    const seen = new WeakSet<Element>();
    let batch = 0;
    let batchTimer = 0;

    const reveal = new IntersectionObserver(
      (entries) => {
        // Arrivals take their turn in reading order (top to bottom, then left to right), and
        // anything that lands in the top half of the screen (where the reader already is,
        // e.g. after a long scroll) starts at once instead of waiting for its neighbours.
        const arrived = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
        for (const entry of arrived) {
          const node = entry.target as HTMLElement;
          reveal.unobserve(node);
          const inReach = entry.boundingClientRect.top < window.innerHeight / 2;
          node.style.setProperty("--ar-i", String(inReach ? 0 : Math.min(batch++, MAX_STAGGER)));
          node.classList.replace("ar-wait", "ar-in");
        }
        window.clearTimeout(batchTimer);
        batchTimer = window.setTimeout(() => (batch = 0), 120);
      },
      { rootMargin: "0px 0px -6% 0px" },
    );

    const settle = (event: AnimationEvent) => {
      const node = event.target as HTMLElement;
      // Phones use a shorter keyframe under its own name.
      if (!event.animationName.startsWith("fb-ar-in") || !node.classList.contains("ar-in")) return;
      node.classList.remove("ar-in");
      node.style.removeProperty("--ar-i");
    };
    host.addEventListener("animationend", settle);
    host.addEventListener("animationcancel", settle);

    const scan = () => {
      const found: HTMLElement[] = [];
      collect(host, seen, found);
      for (const node of found) {
        seen.add(node);
        node.classList.add("ar-wait");
        reveal.observe(node);
      }
    };
    scan();

    // Lazily loaded pages and later content (new list rows, opened panels) arrive after the first scan.
    let frame = 0;
    const mutations = new MutationObserver((changes) => {
      if (frame || !bringsPieces(changes)) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        scan();
      });
    });
    mutations.observe(host, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      reveal.disconnect();
      window.cancelAnimationFrame(frame);
      window.clearTimeout(batchTimer);
      host.removeEventListener("animationend", settle);
      host.removeEventListener("animationcancel", settle);
      host.classList.remove("ar-on");
      host.querySelectorAll(".ar-wait, .ar-in").forEach((node) => {
        node.classList.remove("ar-wait", "ar-in");
        (node as HTMLElement).style.removeProperty("--ar-i");
      });
    };
  }, [root, routeKey, enabled]);
}
