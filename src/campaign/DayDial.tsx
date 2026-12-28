import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import Keyhole from "../doors/Keyhole";
import { motionAllowed } from "../foundation/motion";
import GatherCanvas from "../ui/gather/GatherCanvas";
import "../ui/gather/gather.css";
import type { Place } from "../ui/gather/kernels";
import { DETOX_HOURS } from "../research/store";
import DaySky from "./DaySky";
import { skyAt } from "./dayLight";
import { clock, HOUR } from "./detoxTime";

const TICKS = Array.from({ length: DETOX_HOURS }, (_, i) => i);
/** The clock is written at the start and every six hours after it: top, right, bottom, left. */
const MARKS = [0, 6, 12, 18] as const;
const NIGHT = { from: 22, hours: 8 };
/** The time a whole day takes to pass over the window when the page opens. */
const DAY_MS = 4600;
/** Nearer to the middle than this, in 360ths of the ring's width, the pointer means no hour. */
const HUB = 34;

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

const hourOfDay = (ms: number) => {
  const d = new Date(ms);
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
};
/** `x` brought into 0–24, with a hair below a whole day read as none at all. */
const wrap = (x: number) => {
  const rest = ((x % 24) + 24) % 24;
  return rest > 23.995 ? 0 : rest;
};
const nearest = (from: number, hour: number) => hour + Math.round((from - hour) / 24) * 24;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/**
 * Lets time pass over the ring and its window. The hour that is shown lives in
 * custom properties on the ring, so the light changes without a render. It runs
 * once from `since` hours ago when the ring is first seen, and forward again
 * whenever `hour` changes; without motion the light simply stands at `hour`.
 */
function useDaylight(hour: number, since: number, startHour: number) {
  const ring = useRef<HTMLDivElement>(null);
  const [first] = useState(() => (motionAllowed() ? hour - since : hour));
  const shown = useRef(first);
  const goal = useRef({ hour, startHour });
  goal.current = { hour, startHour };
  const frame = useRef(0);
  const seen = useRef(false);

  const run = (to: number, ms: number) => {
    cancelAnimationFrame(frame.current);
    const node = ring.current;
    if (!node) return;
    const paint = (h: number) => {
      shown.current = h;
      for (const [name, value] of Object.entries(skyAt(h))) node.style.setProperty(name, value);
      node.style.setProperty("--at", wrap(h - goal.current.startHour).toFixed(3));
    };
    const from = shown.current;
    if (ms <= 0 || !motionAllowed()) return paint(to);
    const begun = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - begun) / ms));
      paint(from + (to - from) * ease(t));
      if (t < 1) frame.current = requestAnimationFrame(step);
      else node.removeAttribute("data-run");
    };
    node.toggleAttribute("data-run", ms > 800);
    frame.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    const node = ring.current;
    if (!node) return;
    if (!motionAllowed()) {
      seen.current = true;
      return;
    }
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        seen.current = true;
        run(goal.current.hour, Math.max(900, (since / 24) * DAY_MS));
      },
      { threshold: 0.6 },
    );
    watch.observe(node);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame.current);
    };
    // Once per ring: later hours are followed by the effect below.
  }, []);

  useEffect(() => {
    if (!seen.current) return;
    const ahead = wrap(hour - shown.current);
    run(shown.current + ahead, ahead < 0.1 ? 0 : 520 + ahead * 74);
  }, [hour]);

  return {
    ring,
    first,
    /** Shows another hour for as long as something points at it; null goes back to the hour itself. */
    peek: (h: number | null) => run(nearest(shown.current, h ?? hour), h === null ? 760 : 200),
  };
}

/**
 * One whole day as a ring: a stroke for every hour, starting at the top. The
 * night turns with the start time, the strokes light up as the hours pass, and
 * the hours in which the student wrote something down carry a dot. The window in
 * the middle shows the light of the hour; moving around the ring goes through
 * the day.
 */
export default function DayDial({
  startAt,
  passed,
  state,
  notes = [],
  lit,
  onPoint,
  children,
}: {
  startAt: number;
  /** Hours gone since the start, 0 to 24. */
  passed: number;
  state: "idle" | "upcoming" | "active" | "ended";
  notes?: readonly { id: string; at: string }[];
  /** The note being pointed at in the list. */
  lit?: string | null;
  /** Called with the note of the hour being pointed at on the ring. */
  onPoint?: (id: string | null) => void;
  children: ReactNode;
}) {
  const [phone] = useState(() => window.matchMedia?.("(max-width: 899px)").matches ?? false);
  const start = new Date(startAt);
  const night = (NIGHT.from - (start.getHours() + start.getMinutes() / 60)) * 15;
  const now = state === "active" ? Math.min(DETOX_HOURS - 1, Math.floor(passed)) : -1;
  const hourOf = (at: string) => Math.min(DETOX_HOURS - 1, Math.floor((Date.parse(at) - startAt) / HOUR));
  const written = new Set(notes.map((n) => hourOf(n.at)));
  const pointed = notes.find((n) => n.id === lit);
  const startHour = hourOfDay(startAt);
  const day = useDaylight(
    hourOfDay(startAt + passed * HOUR),
    state === "active" ? passed : DETOX_HOURS,
    startHour,
  );
  /** Hours after the start that the pointer is on, in steps of five minutes. */
  const [aim, setAim] = useState<number | null>(null);

  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width - 0.5) * 360;
    const y = ((e.clientY - box.top) / box.height - 0.5) * 360;
    if (Math.hypot(x, y) < HUB) return;
    const at = Math.round((((Math.atan2(x, -y) / (2 * Math.PI)) * 24 + 24) % 24) * 12) / 12;
    if (at === aim) return;
    setAim(at);
    day.peek(startHour + at);
    onPoint?.(notes.find((n) => hourOf(n.at) === Math.floor(at))?.id ?? null);
  };
  const leave = () => {
    if (aim === null) return;
    setAim(null);
    day.peek(null);
    onPoint?.(null);
  };

  return (
    <div
      ref={day.ring}
      className="dd"
      data-state={state}
      data-aim={aim === null ? undefined : ""}
      style={{ ...skyAt(day.first), "--at": wrap(day.first - startHour) } as CSSProperties}
      onPointerDown={follow}
      onPointerMove={follow}
      onPointerLeave={leave}
      onPointerCancel={leave}
    >
      <GatherCanvas
        className="dd-kernels"
        shape="ring"
        radius={0.2923}
        places={phone ? AROUND_SMALL : AROUND}
        line={false}
        seed={24}
        gathered={state === "active" || state === "ended"}
        rest={state === "ended"}
        alive
      />
      <DaySky />
      <svg viewBox="0 0 360 360" aria-hidden="true">
        <circle className="dd-rim" cx="180" cy="180" r="108" />
        <g className="dd-night" style={{ "--turn": `${night}deg` } as CSSProperties}>
          <circle cx="180" cy="180" r="108" pathLength="360" strokeDasharray={`${NIGHT.hours * 15} 360`} transform="rotate(-90 180 180)" />
          <g transform={`rotate(${(NIGHT.hours * 15) / 2} 180 180) translate(180 72)`}>
            <circle className="dd-moon-gap" r="15" />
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
              <path d="M180 42v15" />
              {written.has(i) && <circle cx="180" cy="49.500" r="4.200" />}
            </g>
          </g>
        ))}
      </svg>
      <svg className="dd-sweep" viewBox="0 0 360 360" aria-hidden="true">
        {TICKS.map((i) => (
          <path key={i} d="M180 42v15" transform={`rotate(${i * 15 + 7.5} 180 180)`} />
        ))}
      </svg>
      {MARKS.map((after) => (
        <span key={`${after}-${clock(startAt)}`} className="dd-at" data-after={after} aria-hidden="true">
          {clock(startAt + after * HOUR)}
        </span>
      ))}
      <div className="dd-face">{children}</div>
      <Keyhole id="hai-viec" />
      {aim !== null && (
        <div className="dd-face" data-aim="" aria-hidden="true">
          <div>
            <strong>{clock(startAt + aim * HOUR)}</strong>
            <small>giờ thứ {Math.floor(aim) + 1}</small>
          </div>
        </div>
      )}
    </div>
  );
}
