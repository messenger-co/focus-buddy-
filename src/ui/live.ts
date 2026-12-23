import { useEffect, type RefObject } from "react";
import { motionAllowed } from "../foundation/motion";
import "./live.css";

/** The pictures on the cards and rows, in the windows, and of the four solutions. */
const PICTURES = ".cc, .lsc";
/** Not while the card is still arriving, not beside a session at work, and not what already plays. */
const LEAVE = ".sg-wait, .sg-in, .ar-wait, .ar-in, [data-quiet], [data-live]";
const BEAT_MS = 800;
const TURN_MS = 2600;
/** Pictures that play at the same moment: one for every four in sight. */
const crowd = (inSight: number) => Math.min(3, Math.ceil(inSight / 4));

const running = (node: Element) => (node.getAnimations?.({ subtree: true }) ?? []);

/**
 * Lets a picture finish what it is doing: every loop its turn started comes round
 * to where it began, so that nothing jumps when the turn is over.
 */
async function rest(node: Element, before: ReadonlySet<Animation>) {
  if (!node.matches(":hover")) {
    const loops = running(node).filter((move) => !before.has(move) && move.effect?.getTiming().iterations === Infinity);
    await Promise.all(
      loops.map((move) => {
        const round = (move.effect!.getComputedTiming().currentIteration ?? 0) + 1;
        const there = move.effect!.getTiming().direction?.startsWith("alternate") ? 2 : 1;
        move.effect!.updateTiming({ iterations: Math.ceil(round / there) * there });
        return move.finished.catch(() => undefined);
      }),
    );
  }
  node.removeAttribute("data-live");
}

/**
 * The pictures of a page take turns to play while they are on the screen, a few
 * at a time, so that a page is alive also for a finger, which cannot hover. The one
 * that has waited longest is next.
 */
export function useLivePictures(root: RefObject<HTMLElement | null>, routeKey: string, on: boolean) {
  useEffect(() => {
    const host = root.current;
    if (!host || !on || !motionAllowed()) return;
    const last = new WeakMap<Element, number>();
    const playing = new Set<Element>();
    const turns = new Set<number>();
    let turn = 0;
    const next = () => {
      if (document.hidden) return;
      const sight = Array.from(host.querySelectorAll(PICTURES)).filter((node) => {
        const { top, bottom, height } = node.getBoundingClientRect();
        return height > 0 && top > 0 && bottom - height * 0.35 < innerHeight && !node.closest(LEAVE);
      });
      if (!sight.length || playing.size >= crowd(sight.length + playing.size)) return;
      const waited = (node: Element) => last.get(node) ?? -1;
      const longest = Math.min(...sight.map(waited));
      const ready = sight.filter((node) => waited(node) === longest);
      const node = ready[Math.floor(Math.random() * ready.length)];
      last.set(node, ++turn);
      playing.add(node);
      const before = new Set(running(node));
      node.setAttribute("data-live", "");
      const timer = window.setTimeout(() => {
        turns.delete(timer);
        void rest(node, before).then(() => playing.delete(node));
      }, TURN_MS);
      turns.add(timer);
    };
    const beat = window.setInterval(next, BEAT_MS);
    return () => {
      window.clearInterval(beat);
      turns.forEach((timer) => window.clearTimeout(timer));
      playing.forEach((node) => node.removeAttribute("data-live"));
    };
  }, [root, routeKey, on]);
}

/** Drawn scenes; the icons and the small pictures cost nothing while they stand still. */
const SCENES = "svg[viewBox], .dk, .nt, .ff-deck";
const SCENE_WIDTH = 150;

/** The big pieces a page is made of, or the box that holds them all is made of, and the foot of the site. */
function blocks(host: HTMLElement) {
  const found = Array.from(host.querySelectorAll(".sh-foot"));
  for (const page of host.querySelectorAll(".ui-page")) found.push(...(page.childElementCount === 1 ? page.children[0] : page).children);
  return found;
}

/**
 * Leaves out of the drawing every big piece of the page that is more than a screen away: it keeps
 * its height, can be searched, read aloud and jumped to, and is drawn again before it comes into view.
 */
export function useSkipFar(root: RefObject<HTMLElement | null>, routeKey: string) {
  useEffect(() => {
    const host = root.current;
    if (!host || typeof IntersectionObserver !== "function") return;
    const seen = new WeakSet<Element>();
    const eye = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => target.setAttribute("data-block", isIntersecting ? "" : "far")), {
      rootMargin: "100% 0px",
    });
    const look = () => {
      for (const block of blocks(host)) {
        if (seen.has(block)) continue;
        seen.add(block);
        block.setAttribute("data-block", "");
        eye.observe(block);
      }
    };
    look();
    const beat = window.setInterval(look, 1200);
    return () => {
      window.clearInterval(beat);
      eye.disconnect();
      host.querySelectorAll("[data-block]").forEach((block) => block.removeAttribute("data-block"));
    };
  }, [root, routeKey]);
}

/** Holds the scenes that are out of sight, above, below or at the foot of the page, so that a slow computer only moves what is seen. */
export function useRestAway(root: RefObject<HTMLElement | null>, routeKey: string) {
  useEffect(() => {
    const host = root.current;
    if (!host || !motionAllowed()) return;
    const seen = new WeakSet<Element>();
    const eye = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => target.toggleAttribute("data-away", !isIntersecting)), {
      rootMargin: "240px 0px",
    });
    const look = () => {
      for (const scene of host.querySelectorAll(SCENES)) {
        if (seen.has(scene)) continue;
        seen.add(scene);
        if (!(scene instanceof SVGSVGElement) || scene.viewBox?.baseVal?.width >= SCENE_WIDTH) eye.observe(scene);
      }
    };
    look();
    // Pages load in parts, and folds bring their pictures with them.
    const beat = window.setInterval(look, 1200);
    return () => {
      window.clearInterval(beat);
      eye.disconnect();
      host.querySelectorAll("[data-away]").forEach((scene) => scene.removeAttribute("data-away"));
    };
  }, [root, routeKey]);
}
