import { useEffect, useRef, type CSSProperties } from "react";
import { motionAllowed } from "../foundation/motion";
import "./drift.css";

/** Which margin, how far into it, how big, seconds for one fall, and how much of it is behind when the page opens. */
const MOTES = [
  ["left", 24, 18, 14, 0.08],
  ["left", 72, 9, 21, 0.62],
  ["left", 48, 14, 18, 0.4],
  ["left", 86, 7, 26, 0.83],
  ["right", 70, 15, 16, 0.3],
  ["right", 26, 8, 22, 0.72],
  ["right", 52, 19, 13, 0.55],
  ["right", 12, 7, 27, 0.14],
] as const;

/** Seconds each light takes to wander over and back again half way; drift.css says from where to where. */
const WANDER = [13, 17] as const;
/** Three small steps a second: the edges are too soft to tell them from gliding. */
const STEP_MS = 340;

/**
 * Moves the two lights, which are painted into the ground itself. As gliding layers of their own they
 * made the browser lay the whole window together again, twice over, in every single frame.
 */
function useWander() {
  const ground = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const beat = window.setInterval(() => {
      if (document.hidden || !motionAllowed()) return;
      WANDER.forEach((seconds, i) =>
        ground.current?.style.setProperty(`--way-${i}`, ((1 - Math.cos((Math.PI * performance.now()) / 1000 / seconds)) / 2).toFixed(3)),
      );
    }, STEP_MS);
    return () => window.clearInterval(beat);
  }, []);
  return ground;
}

/**
 * What lies behind every page: its ground with two wide lights that wander over it, and, where the
 * screen leaves a margin beside the text, a few motes of light sinking past it. Nothing here is
 * ever in front of a word, and all of it stands still for whoever asked for less movement.
 */
export default function Drift() {
  const ground = useWander();
  return (
    <div className="dft" ref={ground} aria-hidden="true">
      {(["left", "right"] as const).map((side) => (
        <div key={side} className="dft-side" data-side={side}>
          {MOTES.map(
            ([own, x, size, seconds, gone]) =>
              own === side && (
                <span
                  key={x}
                  style={{ "--x": `${x}%`, "--size": `${size}px`, "--t": `${seconds}s`, "--gone": gone } as CSSProperties}
                >
                  <b />
                </span>
              ),
          )}
        </div>
      ))}
    </div>
  );
}
