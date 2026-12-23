import type { CSSProperties } from "react";
import { drawKernel } from "../ui/gather/sprite";
import "./drift.css";

/** Which margin, how far into it, how big, seconds for one fall, and how much of it is behind when the page opens. */
const KERNELS = [
  ["left", 24, 34, 17, 0.08],
  ["left", 72, 20, 25, 0.62],
  ["left", 48, 28, 21, 0.4],
  ["left", 86, 15, 31, 0.83],
  ["right", 70, 30, 19, 0.3],
  ["right", 26, 18, 27, 0.72],
  ["right", 52, 36, 16, 0.55],
  ["right", 12, 15, 33, 0.14],
] as const;

/** Paints one kernel into its place, sharp on fine screens; without a canvas the place stays empty. */
const kernel = (variant: number, size: number) => (place: HTMLElement | null) => {
  if (!place || place.firstChild) return;
  const sprite = drawKernel(variant, size * 2);
  if (sprite) place.append(sprite);
};

/**
 * What lies behind every page: two wide lights that wander over the ground, and, where the
 * screen leaves a margin beside the text, a few kernels falling past it. Nothing here is
 * ever in front of a word, and all of it stands still for whoever asked for less movement.
 */
export default function Drift() {
  return (
    <div className="dft" aria-hidden="true">
      <i className="dft-light" />
      <i className="dft-light" data-gold="" />
      {(["left", "right"] as const).map((side) => (
        <div key={side} className="dft-side" data-side={side}>
          {KERNELS.map(
            ([own, x, size, seconds, gone], i) =>
              own === side && (
                <span
                  key={x}
                  data-far={size < 22 || undefined}
                  style={{ "--x": `${x}%`, "--size": `${size}px`, "--t": `${seconds}s`, "--gone": gone } as CSSProperties}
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
