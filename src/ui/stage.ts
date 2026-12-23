import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { Location } from "react-router-dom";
import { motionAllowed } from "../foundation/motion";
import { bringsPieces } from "../foundation/pageSigns";
import { drawKernel } from "./gather/sprite";
import "./stage.css";

/** How each piece of a page arrives: headings rise, panels open, lists fall into place one by one. */
const KINDS: readonly (readonly [kind: string, selector: string])[] = [
  ["panel", "[data-ground='night'], [data-ground='deep'], [data-ground='gold']"],
  ["poster", ".ui-poster"],
  ["head", ".ui-h1, .ui-h2"],
  ["item", ":is(ol, ul) > li, .ui-folds > *, .ui-rows > *, .ui-picks > :not(legend), .ui-facts > *, .ui-pills > *, .ui-actions > *"],
];
/** Scenes that run their own motion, and pieces another part already reveals. */
const LEAVE = "[data-still], [data-reveal], [role='dialog'], [aria-live], [role='log']";
const STEPS = 8;
/** Panels that grew out of the page before: they are already here. */
const carried = new WeakSet<Element>();

/** Plays the arrival of every `.ui-page` piece once, as it scrolls into view. */
export function useStage(root: RefObject<HTMLElement | null>, routeKey: string) {
  useLayoutEffect(() => {
    const host = root.current;
    if (!host || !motionAllowed() || typeof IntersectionObserver !== "function") return;
    const seen = new WeakSet<Element>();
    let step = 0;
    let pause = 0;
    const eye = new IntersectionObserver(
      (entries) => {
        const here = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
        for (const { target } of here) {
          eye.unobserve(target);
          const node = target as HTMLElement;
          node.style.setProperty("--sg", String(Math.min(step++, STEPS)));
          node.classList.replace("sg-wait", "sg-in");
        }
        window.clearTimeout(pause);
        pause = window.setTimeout(() => (step = 0), 140);
      },
      { rootMargin: "0px 0px -7% 0px" },
    );
    const done = (event: AnimationEvent) => {
      const node = event.target as HTMLElement;
      if (!event.animationName.startsWith("sg-") || !node.classList.contains("sg-in")) return;
      // No transform stays behind: a full-screen child would be trapped inside it.
      node.classList.remove("sg-in");
      node.style.removeProperty("--sg");
    };
    host.addEventListener("animationend", done);
    host.addEventListener("animationcancel", done);
    const scan = () => {
      for (const page of host.querySelectorAll(".ui-page"))
        for (const [kind, selector] of KINDS)
          for (const node of page.querySelectorAll<HTMLElement>(selector)) {
            if (seen.has(node)) continue;
            seen.add(node);
            if (node.closest(LEAVE)) continue;
            // A small coloured chip is not a panel, and a panel in a panel opens with it.
            if (kind === "panel" && (node.offsetHeight < 140 || node.parentElement?.closest("[data-sg='panel']"))) continue;
            // A first screen that fills the window is the page itself: it is there at once, and what stands on it arrives.
            if (node.hasAttribute("data-bleed")) continue;
            if (kind === "item" && node.parentElement?.closest("[data-sg='item'], [data-sg='card'], [data-sg='poster']")) continue;
            // A card with a picture stands up from the page; a plain line only rises.
            node.dataset.sg = kind === "item" && node.offsetHeight > 120 && node.querySelector(".cc") ? "card" : kind;
            if (carried.has(node)) continue;
            node.classList.add("sg-wait");
            eye.observe(node);
          }
    };
    scan();
    let frame = 0;
    const changes = new MutationObserver((news) => {
      if (!frame && bringsPieces(news))
        frame = requestAnimationFrame(() => {
          frame = 0;
          scan();
        });
    });
    changes.observe(host, { childList: true, subtree: true });
    return () => {
      changes.disconnect();
      eye.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(pause);
      host.removeEventListener("animationend", done);
      host.removeEventListener("animationcancel", done);
      host.querySelectorAll(".sg-wait, .sg-in").forEach((node) => node.classList.remove("sg-wait", "sg-in"));
    };
  }, [root, routeKey]);
}

/** A press on a golden button pops a few kernels out of it, except inside `[data-quiet]` (a button pressed again and again). */
export function usePops() {
  useEffect(() => {
    if (!motionAllowed()) return;
    const pop = (event: PointerEvent) => {
      const button = (event.target as Element | null)?.closest?.(".ui-btn[data-kind='gold']:not(:disabled)");
      if (!button || button.closest("[data-quiet]")) return;
      const air = document.createElement("div");
      air.className = "sg-air";
      air.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 9; i++) {
        const kernel = drawKernel(i, 30);
        if (!kernel) return;
        const angle = -Math.PI * (0.1 + 0.1 * i);
        const far = 62 + ((i * 37) % 48);
        const [x, y] = [Math.cos(angle) * far * 1.35, Math.sin(angle) * far];
        kernel.style.cssText = `left:${event.clientX}px;top:${event.clientY}px`;
        air.append(kernel);
        kernel.animate?.(
          [
            { translate: "-50% -50%", scale: 0.2, opacity: 1, easing: "cubic-bezier(0.1, 0.7, 0.3, 1)" },
            { translate: `calc(-50% + ${x}px) calc(-50% + ${y}px)`, scale: 1, opacity: 1, offset: 0.42, easing: "cubic-bezier(0.5, 0, 0.9, 0.5)" },
            { translate: `calc(-50% + ${x * 1.3}px) calc(-50% + ${y + 170}px)`, rotate: `${(i - 4) * 70}deg`, scale: 0.8, opacity: 0 },
          ],
          { duration: 860 + i * 22, fill: "both" },
        );
      }
      document.body.append(air);
      window.setTimeout(() => air.remove(), 1200);
    };
    document.addEventListener("pointerdown", pop);
    return () => document.removeEventListener("pointerdown", pop);
  }, []);
}

/** Resolves when `ready` turns true, or after `limit` ms: the browser holds the old picture until then. */
function settled(watch: Element | null, options: MutationObserverInit, ready: () => boolean, limit: number) {
  return new Promise<void>((resolve) => {
    if (!watch || ready()) return resolve();
    const eye = new MutationObserver(() => ready() && finish());
    const timer = window.setTimeout(finish, limit);
    function finish() {
      eye.disconnect();
      window.clearTimeout(timer);
      resolve();
    }
    eye.observe(watch, options);
  });
}

/** Changes the palette as a circle of light that opens from the button just pressed. */
export function flipPalette(change: () => void) {
  const from = document.activeElement?.getBoundingClientRect();
  const app = document.querySelector<HTMLElement>(".app");
  if (typeof document.startViewTransition !== "function" || !motionAllowed() || !from?.width || !app) {
    change();
    return;
  }
  const x = from.left + from.width / 2;
  const y = from.top + from.height / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const before = app.dataset.palette;
  document.documentElement.dataset.flip = "";
  const flip = document.startViewTransition(() => {
    change();
    return settled(app, { attributes: true, attributeFilter: ["data-palette"] }, () => app.dataset.palette !== before, 700);
  });
  flip.ready
    .then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: 720, easing: "cubic-bezier(0.45, 0, 0.1, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => {
      // The browser skipped the transition; the palette has changed all the same.
    });
  void flip.finished.finally(() => delete document.documentElement.dataset.flip);
}

/** The big panel a page opens with, while it is on screen. */
function mainPanel(view: HTMLElement | null) {
  const panels = view?.querySelectorAll<HTMLElement>(`.ui-page :is(${KINDS[0][1]})`) ?? [];
  return Array.from(panels).find((panel) => {
    const { top, bottom, height } = panel.getBoundingClientRect();
    return height >= 180 && top < innerHeight * 0.75 && bottom > 120;
  });
}

/**
 * Turns pages: the big panel of the old page grows into the big panel of the new
 * one, and the rest fades across. Gives back the location to draw, which stays
 * the old one until the browser has its picture. Browsers without view
 * transitions, and students who asked for less motion, change page at once.
 */
export function usePageTurn(next: Location, view: RefObject<HTMLElement | null>): Location {
  const [shown, setShown] = useState(next);
  const latest = useRef(next);
  const turns = typeof document.startViewTransition === "function" && motionAllowed();
  const turning = turns && next.pathname !== shown.pathname;
  useLayoutEffect(() => {
    latest.current = next;
    if (!turning) {
      setShown(next);
      return;
    }
    const root = document.documentElement;
    const named = new Set<HTMLElement>();
    const name = (node: HTMLElement | null | undefined, label: string) => {
      if (!node) return;
      node.style.viewTransitionName = label;
      named.add(node);
    };
    const old = mainPanel(view.current);
    name(old, "stage");
    for (const part of ["sh-head", "sh-tabs", "b2-root"]) name(document.querySelector<HTMLElement>(`.${part}`), part);
    root.dataset.turn = "";
    const turn = document.startViewTransition(async () => {
      old?.style.removeProperty("view-transition-name");
      flushSync(() => setShown(latest.current));
      const page = view.current;
      if (page) page.style.animation = "none";
      const loaded = () => !!page?.childElementCount && !page.querySelector(".route-loading");
      await settled(page, { childList: true, subtree: true }, loaded, 450);
      const panel = mainPanel(page);
      if (!panel) return;
      carried.add(panel);
      panel.classList.remove("sg-wait");
      // Its own entrance, or its tab's, would make the panel see-through on the way.
      for (let node: HTMLElement | null = panel; node && node !== page; node = node.parentElement) node.style.animation = "none";
      name(panel, "stage");
    });
    turn.ready.catch(() => {
      // Skipped by the browser, for example in a hidden tab; the page has changed.
    });
    void turn.finished.finally(() => {
      named.forEach((node) => node.style.removeProperty("view-transition-name"));
      if (latest.current === next) delete root.dataset.turn;
    });
    // Only a new address turns the page.
  }, [next]);
  return turning ? shown : next;
}
