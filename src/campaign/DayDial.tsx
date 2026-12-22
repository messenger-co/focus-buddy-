import { useState, type CSSProperties, type ReactNode } from "react";
import GatherCanvas from "../ui/gather/GatherCanvas";
import "../ui/gather/gather.css";
import type { Place } from "../ui/gather/kernels";
import { DETOX_HOURS } from "../research/store";
import { clock, HOUR } from "./detoxTime";

const TICKS = Array.from({ length: DETOX_HOURS }, (_, i) => i);
/** The clock is written at the start and every six hours after it: top, right, bottom, left. */
const MARKS = [0, 6, 12, 18] as const;
const NIGHT = { from: 22, hours: 8 };

/** One kernel for each hour, lying about the ring until the day begins. */
const AROUND: readonly Place[] = [
  [0.63, 0.06, 10], [0.73, 0.15, 5], [0.85, 0.09, 16], [0.8, 0.27, 6], [0.92, 0.23, 9], [0.9, 0.38, 13],
  [0.94, 0.53, 5], [0.87, 0.63, 10], [0.8, 0.73, 5], [0.92, 0.79, 15], [0.72, 0.85, 11], [0.62, 0.94, 5],
  [0.38, 0.92, 9], [0.27, 0.84, 5], [0.14, 0.91, 14], [0.2, 0.73, 8], [0.07, 0.66, 5], [0.1, 0.43, 10],
  [0.05, 0.26, 6], [0.18, 0.28, 4], [0.11, 0.1, 13], [0.3, 0.16, 9], [0.22, 0.05, 5], [0.4, 0.07, 5],
];
const AROUND_SMALL: readonly Place[] = [
  [0.9, 0.15, 11], [0.78, 0.24, 5], [0.94, 0.37, 6], [0.89, 0.64, 9], [0.76, 0.75, 5], [0.93, 0.86, 5],
  [0.23, 0.73, 6], [0.07, 0.85, 10], [0.12, 0.62, 4], [0.07, 0.42, 7], [0.25, 0.27, 5], [0.15, 0.12, 9],
];

/** 24 strokes in a circle, filled up to `hours`. Small enough to stand in a list. */
export function DayMark({ hours }: { hours: number }) {
  return (
    <svg className="dd-mark" viewBox="0 0 48 48" aria-hidden="true">
      {TICKS.map((i) => (
        <path key={i} d="M24 3.500v7" transform={`rotate(${i * 15 + 7.5} 24 24)`} data-on={i < hours || undefined} />
      ))}
    </svg>
  );
}

/**
 * One whole day as a ring: a stroke for every hour, starting at the top. The
 * night turns with the start time, the strokes light up as the hours pass, and
 * the hours in which the student wrote something down carry a dot.
 */
export default function DayDial({
  startAt,
  passed,
  state,
  notes = [],
  lit,
  children,
}: {
  startAt: number;
  /** Hours gone since the start, 0 to 24. */
  passed: number;
  state: "idle" | "upcoming" | "active" | "ended";
  notes?: readonly { id: string; at: string }[];
  /** The note being pointed at in the list. */
  lit?: string | null;
  children: ReactNode;
}) {
  const [phone] = useState(() => window.matchMedia?.("(max-width: 899px)").matches ?? false);
  const start = new Date(startAt);
  const night = (NIGHT.from - (start.getHours() + start.getMinutes() / 60)) * 15;
  const now = state === "active" ? Math.min(DETOX_HOURS - 1, Math.floor(passed)) : -1;
  const hourOf = (at: string) => Math.min(DETOX_HOURS - 1, Math.floor((Date.parse(at) - startAt) / HOUR));
  const written = new Set(notes.map((n) => hourOf(n.at)));
  const pointed = notes.find((n) => n.id === lit);
  return (
    <div className="dd" data-state={state}>
      <GatherCanvas
        className="dd-kernels"
        shape="ring"
        radius={0.2442}
        places={phone ? AROUND_SMALL : AROUND}
        line={false}
        seed={24}
        gathered={state === "active" || state === "ended"}
        rest={state === "ended"}
        alive
      />
      <svg viewBox="0 0 360 360" aria-hidden="true">
        <g className="dd-night" style={{ "--turn": `${night}deg` } as CSSProperties}>
          <circle cx="180" cy="180" r="80" pathLength="360" strokeDasharray={`${NIGHT.hours * 15} 360`} transform="rotate(-90 180 180)" />
          <g transform={`rotate(${(NIGHT.hours * 15) / 2} 180 180) translate(180 100)`}>
            <circle className="dd-moon-gap" r="16" />
            <path
              className="dd-moon"
              d="M9 1.800A9.500 9.500 0 1 1-1.800-9 7.400 7.400 0 0 0 9 1.800Z"
              style={{ "--turn": `${-night - (NIGHT.hours * 15) / 2}deg` } as CSSProperties}
            />
          </g>
        </g>
        {TICKS.map((i) => (
          <g key={i} transform={`rotate(${i * 15 + 7.5} 180 180)`}>
            <g
              className="dd-hour"
              data-hour={i === now ? "now" : i < passed ? "past" : "next"}
              data-lit={(pointed && hourOf(pointed.at) === i) || undefined}
              style={{ "--n": i } as CSSProperties}
            >
              <path d="M180 62v18" />
              {written.has(i) && <circle cx="180" cy="71" r="4.200" />}
            </g>
          </g>
        ))}
      </svg>
      {MARKS.map((after) => (
        <span key={`${after}-${clock(startAt)}`} className="dd-at" data-after={after} aria-hidden="true">
          {clock(startAt + after * HOUR)}
        </span>
      ))}
      <div className="dd-face">{children}</div>
    </div>
  );
}
