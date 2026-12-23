import type { CSSProperties } from "react";
import "./flock.css";

/** Where each bird flies in the flock, and how big it is. */
const BIRDS = [
  [0, 0, 1],
  [-34, 13, 0.82],
  [-30, -15, 0.76],
  [-70, 26, 0.7],
  [-66, -27, 0.64],
] as const;

/**
 * Birds on their way home across a sky, again and again. `from` and `to` are places in the
 * picture it is drawn in; without movement the flock hangs at `rest`.
 */
export default function Flock({
  from,
  to,
  rest,
  y,
  seconds,
  delay = 0,
  size = 1,
  color,
}: {
  from: number;
  to: number;
  rest: number;
  y: number;
  seconds: number;
  /** Seconds it has already flown when the page opens. */
  delay?: number;
  size?: number;
  color: string;
}) {
  return (
    <g className="flk" style={{ "--from": `${from}px`, "--to": `${to}px`, "--rest": `${rest}px`, "--t": `${seconds}s`, "--d": `${-delay}s` } as CSSProperties}>
      {BIRDS.map(([bx, by, r], i) => (
        <g key={i} transform={`translate(${bx * size} ${y + by * size}) scale(${r * size})`}>
          <path d="M-13 2Q-7-8 0 0 7-8 13 2" fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" style={{ "--n": i } as CSSProperties} />
        </g>
      ))}
    </g>
  );
}
