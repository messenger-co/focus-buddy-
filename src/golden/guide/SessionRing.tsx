import type { CSSProperties, MouseEvent, ReactNode } from "react";
import GatherCanvas from "../../ui/gather/GatherCanvas";

/** The ring's radius as a share of the canvas, which reaches past the ring on every side. */
const RADIUS = 0.2178;
/** The kernels stay above and beside the ring, off whatever is written below it. */
const AROUND = { x0: 0.04, x1: 0.96, y0: 0.04, y1: 0.79 };
/** One part of a ring drawn in parts, out of 400 round the circle, with a gap after it. */
const GAP = 14;

/**
 * The ring of the 20 minutes, without a time on it: whole while a session runs,
 * in parts while the student gets ready, partly filled when it is over. Kernels
 * drift around it and gather into it when everything is in place.
 */
export default function SessionRing({
  gathered,
  rest = false,
  parts,
  lit = 0,
  share = 1,
  state,
  onTap,
  children,
}: {
  gathered: boolean;
  /** Stop drawing once settled, so a screen left alone costs nothing. */
  rest?: boolean;
  /** Draw this many separate arcs instead of one, `lit` of them gold. */
  parts?: number;
  lit?: number;
  /** How much of a whole ring is gold, 0 to 1. */
  share?: number;
  state?: string;
  /** A press on the ring. It says nothing on the page: it is for trying the session out. */
  onTap?: (press: MouseEvent) => void;
  children: ReactNode;
}) {
  const arc = parts ? 400 / parts - GAP : 400;
  const arcs = parts
    ? Array.from({ length: parts }, (_, i) => ({ turn: (i * 360) / parts + (GAP / 2 / 400) * 360, on: i < lit ? arc : 0 }))
    : [{ turn: 0, on: Math.max(0, Math.min(1, share)) * 400 }];
  return (
    <div className="sr" data-state={state} onClick={onTap}>
      <GatherCanvas
        className="sr-kernels"
        shape="ring"
        radius={RADIUS}
        zone={AROUND}
        count={28}
        seed={64}
        gathered={gathered}
        rest={rest}
        alive
      />
      <svg viewBox="0 0 240 240" aria-hidden="true">
        {arcs.map(({ turn, on }, i) => (
          <g key={i} transform={`rotate(${turn - 90} 120 120)`} style={{ "--arc": arc, "--on": on } as CSSProperties}>
            <circle className="sr-track" cx="120" cy="120" r="92" pathLength="400" />
            <circle className="sr-fill" cx="120" cy="120" r="92" pathLength="400" />
          </g>
        ))}
      </svg>
      <div className="sr-face" data-gather-clear="">
        {children}
      </div>
    </div>
  );
}
