import { useEffect, type RefObject } from "react";
import { motionAllowed } from "./motion";

/**
 * One slow clock for everything that moves by itself: Buddy breathing, kernels drifting,
 * water, stars, lanterns.
 *
 * Every picture in which the browser's main thread has a part costs the page a whole round of
 * work, however little has changed in it. For slow movement thirty pictures a second look the
 * same as sixty, and they leave an older computer twice the room for what the student does.
 * And because everything keeps to one clock, one round of work serves it all.
 */
const GAP_MS = 22; // and then the next picture the screen shows: 30 a second on a screen that shows 60

type Tick = (now: number) => void;
const ticks = new Set<Tick>();
let timer = 0;
let frame = 0;

function run(now: number) {
  frame = 0;
  for (const tick of [...ticks]) tick(now);
  plan();
}
function plan() {
  if (!ticks.size || timer || frame) return;
  timer = window.setTimeout(() => {
    timer = 0;
    frame = window.requestAnimationFrame(run);
  }, GAP_MS);
}

/** Calls `tick` at every beat of the slow clock, until the function it gives back is called. */
export function onSlowClock(tick: Tick): () => void {
  ticks.add(tick);
  plan();
  return () => {
    ticks.delete(tick);
    if (ticks.size) return;
    window.clearTimeout(timer);
    window.cancelAnimationFrame(frame);
    timer = frame = 0;
  };
}

/** What the browser moves without its main thread, on a piece of HTML. */
const LIGHT = new Set(["transform", "translate", "rotate", "scale", "opacity", "offset", "easing", "composite", "computedOffset"]);
/** Shorter than this it is an arrival, or the answer to a press, and keeps its full speed. */
const LONG_MS = 4000;
const RESTING = '[data-away], [data-block="far"]';

function heavy(move: Animation) {
  const effect = move.effect as KeyframeEffect | null;
  const node = effect?.target;
  if (!effect || !node || move.timeline !== document.timeline) return false;
  if (!(Number(effect.getComputedTiming().activeDuration) >= LONG_MS)) return false;
  // A part of a drawing is always moved by the main thread, a whole drawing or a box only by some of its styles.
  if (node instanceof SVGElement && node.ownerSVGElement) return true;
  return effect.getKeyframes().some((at) => Object.keys(at).some((name) => !LIGHT.has(name)));
}

/**
 * Puts the long CSS animations that need the main thread on the slow clock, and holds the ones
 * out of sight. The style sheets stay as they are: an animation is taken over when it starts,
 * and let go when its rule no longer holds.
 */
export function useSlowLoops(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const host = root.current;
    if (!host || typeof host.getAnimations !== "function" || !motionAllowed()) return;
    const held = new Set<Animation>();
    let last = 0;
    let stop: (() => void) | null = null;

    const beat = (now: number) => {
      const passed = last ? Math.min(250, now - last) : 0;
      last = now;
      // First everything is read and then everything is written: in turns, each reading would
      // have the browser work out the styles again after the writing before it.
      const due: [move: Animation, time: number, over: boolean][] = [];
      for (const move of held) {
        const node = (move.effect as KeyframeEffect | null)?.target;
        if (move.playState !== "paused" || !node?.isConnected) held.delete(move);
        else if (!node.closest(RESTING)) {
          const time = Number(move.currentTime) + passed;
          due.push([move, time, time >= Number(move.effect!.getComputedTiming().endTime)]);
        }
      }
      for (const [move, time, over] of due) {
        if (!over) move.currentTime = time;
        else {
          held.delete(move);
          move.finish();
        }
      }
      if (held.size) return;
      stop?.();
      stop = null;
    };
    const take = (moves: Animation[]) => {
      for (const move of moves) {
        if (move.playState !== "running" || held.has(move) || !heavy(move)) continue;
        move.pause();
        held.add(move);
      }
      if (!held.size || stop) return;
      last = 0;
      stop = onSlowClock(beat);
    };
    const started = (event: AnimationEvent) => take((event.target as Element).getAnimations(event.pseudoElement ? { subtree: true } : undefined));

    take(host.getAnimations({ subtree: true }));
    host.addEventListener("animationstart", started);
    return () => {
      host.removeEventListener("animationstart", started);
      stop?.();
      held.forEach((move) => move.playState === "paused" && move.play());
    };
  }, [root]);
}
