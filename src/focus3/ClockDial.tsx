import type { CSSProperties, MouseEvent, ReactNode } from "react";
import GatherCanvas from "../ui/gather/GatherCanvas";
import { clockText, MINUTE } from "./model";

export type DialState = "empty" | "ready" | "running" | "paused" | "resting";

/** The ring's radius as a share of the canvas, which reaches past the dial on every side. */
const RING = 0.2178;
const NEAR = { x0: 0.03, x1: 0.97, y0: 0.05, y1: 0.72 };

/**
 * The clock face: a ring that shortens as time passes, with one tick per planned
 * minute that goes out as the minute does. Before a task is chosen the ring is
 * empty and kernels drift around it; choosing one gathers them into it. When the
 * time is up the ring becomes a sun, with a ray for every minute that was kept.
 */
export default function ClockDial({
  ms,
  duration,
  countUp = false,
  state,
  color,
  caption,
  label,
  breath,
  kept,
  onTap,
}: {
  ms: number;
  duration: number;
  countUp?: boolean;
  state: DialState;
  /** Ring colour, #rrggbb. */
  color: string;
  caption: ReactNode;
  /** What the time is, for screen readers. */
  label: string;
  /** Breathing exercise: the disc behind the time grows and shrinks with it. */
  breath?: "inhale" | "hold" | "exhale";
  /** During the break: the minutes of the session that has just ended. */
  kept?: number;
  /** A press on the face. It says nothing on the page: it is for trying the clock out. */
  onTap?: (press: MouseEvent) => void;
}) {
  const share = countUp ? (ms % MINUTE) / MINUTE : Math.max(0, Math.min(1, duration ? ms / duration : 0));
  const planned = kept ?? Math.round(duration / MINUTE);
  const ticks = countUp || planned < 1 || planned > 60 ? 60 : planned;
  const lit = state === "empty" ? 0 : kept ? ticks : Math.ceil(share * ticks - 0.001);
  return (
    <div className="fc-dial" data-state={state} data-breath={breath} onClick={onTap}>
      <GatherCanvas
        className="fc-kernels"
        shape="ring"
        radius={RING}
        count={32}
        seed={20}
        zone={NEAR}
        gathered={state !== "empty" && state !== "paused"}
        orbit={70}
        rest={state === "running" || state === "resting"}
        color={color}
      />
      <span className="fc-breath" aria-hidden="true" />
      <svg viewBox="0 0 240 240" aria-hidden="true">
        <g className="fc-ticks">
          {Array.from({ length: ticks }, (_, i) => (
            <line
              key={i}
              x1="120"
              x2="120"
              y1={ticks > 30 ? 7 : 4}
              y2="13"
              className={i < lit ? "is-lit" : undefined}
              style={{ "--n": i } as CSSProperties}
              transform={`rotate(${((i + 0.5) / ticks) * 360} 120 120)`}
            />
          ))}
        </g>
        <circle className="fc-track" cx="120" cy="120" r="92" />
        <circle
          className="fc-fill"
          cx="120"
          cy="120"
          r="92"
          pathLength="100"
          strokeDasharray="100 100"
          strokeDashoffset={100 * (1 - (state === "empty" ? 0 : share))}
          transform="rotate(-90 120 120)"
        />
      </svg>
      <div className="fc-face" data-gather-clear="">
        <span role="timer" className="fc-time" aria-label={`${label} ${clockText(ms, countUp)}`}>
          {clockText(ms, countUp)}
        </span>
        <span className="fc-caption">{caption}</span>
      </div>
    </div>
  );
}
