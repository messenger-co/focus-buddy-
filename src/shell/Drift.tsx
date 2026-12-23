import { useEffect, useRef, type CSSProperties } from "react";
import { motionAllowed } from "../foundation/motion";
import { drawKernel } from "../ui/gather/sprite";
import "./drift.css";

/** Which margin, how far into it, how big, seconds for one fall, and how much of it is behind when the page opens. */
const KERNELS = [
  ["left", 24, 34, 12, 0.08],
  ["left", 72, 20, 18, 0.62],
  ["left", 48, 28, 15, 0.4],
  ["left", 86, 15, 22, 0.83],
  ["right", 70, 30, 13, 0.3],
  ["right", 26, 18, 19, 0.72],
  ["right", 52, 36, 11, 0.55],
  ["right", 12, 15, 23, 0.14],
] as const;
/** Smaller than this, a kernel is far away: paler, and out of focus. */
const FAR = 22;
/** The picture of a kernel is this much wider than the kernel, so that its shadow has room. */
const ROOM = 1.5;

/**
 * Paints one kernel and its shadow into its place, sharp on fine screens; without a canvas the
 * place stays empty. Shadow and blur are in the picture, because as filters they would have to be
 * worked out again in every frame.
 */
const kernel = (variant: number, size: number) => (place: HTMLElement | null) => {
  if (!place || place.firstChild) return;
  const far = size < FAR;
  // A far one is painted small and drawn large, which softens it.
  const sprite = drawKernel(variant, Math.round(size * (far ? 0.6 : 2)));
  const picture = document.createElement("canvas");
  const ctx = picture.getContext("2d");
  if (!sprite || !ctx) return;
  const side = (picture.width = picture.height = Math.round(sprite.width * ROOM));
  if (!far) {
    const shadow = ctx.createRadialGradient(side / 2, side * 0.6, 0, side / 2, side * 0.6, side * 0.37);
    shadow.addColorStop(0, "rgba(92, 62, 8, 0.28)");
    shadow.addColorStop(0.6, "rgba(92, 62, 8, 0.13)");
    shadow.addColorStop(1, "rgba(92, 62, 8, 0)");
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, side, side);
  }
  ctx.globalAlpha = far ? 0.72 : 1;
  ctx.drawImage(sprite, (side - sprite.width) / 2, (side - sprite.height) / 2);
  place.append(picture);
};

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
 * screen leaves a margin beside the text, a few kernels falling past it. Nothing here is
 * ever in front of a word, and all of it stands still for whoever asked for less movement.
 */
export default function Drift() {
  const ground = useWander();
  return (
    <div className="dft" ref={ground} aria-hidden="true">
      {(["left", "right"] as const).map((side) => (
        <div key={side} className="dft-side" data-side={side}>
          {KERNELS.map(
            ([own, x, size, seconds, gone], i) =>
              own === side && (
                <span
                  key={x}
                  style={{ "--x": `${x}%`, "--size": `${size * ROOM}px`, "--t": `${seconds}s`, "--gone": gone } as CSSProperties}
                >
                  <b ref={kernel(i, size)} />
                </span>
              ),
          )}
        </div>
      ))}
    </div>
  );
}
