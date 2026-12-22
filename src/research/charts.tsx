/**
 * The pictures behind the progress answers. Marks are plain elements sized in
 * CSS, so they follow the panel at any width. Pointing at, tapping or walking
 * to a mark with the arrow keys writes that mark out in words underneath, and
 * every number is also in the table folded under the picture.
 * Colours for the three purposes come from progress-page.css (validated set).
 */
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Star } from "../ui/Stars";
import { PURPOSE_ORDER, type DayUsage } from "./analysis";
import { num } from "./answers";
import { dm, PURPOSES, spellMinutes, weekday, weekdayShort } from "./labels";
import type { Purpose } from "./store";

const vars = (values: Record<string, string | number>) => values as CSSProperties;

/** One tab stop for a whole chart; the arrow keys walk its marks and a finger may slide along them. */
function useMarks(count: number) {
  const [at, setAt] = useState<number | null>(null);
  const marks = useRef<(HTMLButtonElement | null)[]>([]);
  const stop = at ?? count - 1;
  const slide = {
    onPointerMove: (event: PointerEvent) => {
      if (event.pointerType === "mouse") return;
      const under = document.elementFromPoint(event.clientX, event.clientY)?.closest("button");
      const i = marks.current.indexOf(under ?? null);
      if (under && i >= 0) setAt(i);
    },
  };
  const mark = (i: number) => ({
    type: "button" as const,
    ref: (node: HTMLButtonElement | null) => {
      marks.current[i] = node;
    },
    tabIndex: i === stop ? 0 : -1,
    "data-at": at === i || undefined,
    onPointerEnter: () => setAt(i),
    onFocus: () => setAt(i),
    onClick: () => setAt(i),
    onKeyDown: (event: KeyboardEvent) => {
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: count - 1 }[event.key];
      if (to === undefined || to < 0 || to >= count) return;
      event.preventDefault();
      marks.current[to]?.focus();
    },
  });
  return [at, mark, slide] as const;
}

/** The mark that is picked, in words; before that, how to read the picture. */
function Told({ children, hint }: { children: ReactNode; hint: string }) {
  return <p className="ch-told">{children || hint}</p>;
}

/** One popped kernel, the campaign's own sign for attention that has scattered. */
const Popcorn = () => (
  <svg className="ch-pop" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12.500" r="5.600" />
    <circle cx="7.300" cy="9" r="4.700" />
    <circle cx="14.200" cy="6.700" r="4.500" />
    <circle cx="18.200" cy="12.300" r="4" />
    <circle cx="14.300" cy="17.500" r="4.200" />
    <circle cx="7.500" cy="16.200" r="3.900" />
  </svg>
);

export type SessionMark = { id: string; n: number; date: string; minutes: number; planned: number; distractions: number };
const FULL = 20;
/** As many as stay readable on a phone. */
const MOST_SESSIONS = 30;
const MOST_POPS = 6;
/** Until there are this many, the sessions still to come are sketched in. */
const FEW = 6;
const lost = (n: number) => (n ? `${n} lần xao nhãng` : "không xao nhãng lần nào");

/** Every session side by side: how long it ran above the line, its distractions as popcorn below. */
export function SessionColumns({ sessions }: { sessions: SessionMark[] }) {
  const shown = sessions.slice(-MOST_SESSIONS);
  const [at, mark, slide] = useMarks(shown.length);
  const top = Math.max(FULL, ...shown.map((s) => s.minutes));
  const places = Math.max(FEW, shown.length);
  const say = (s: SessionMark) => `Phiên ${s.n}, ngày ${dm(s.date)}: ngồi ${num(s.minutes)} phút, ${lost(s.distractions)}`;
  return (
    <figure className="ch">
      <ul className="ch-key">
        <li>
          <i className="ch-gold" />
          Số phút em ngồi
        </li>
        <li>
          <Popcorn />
          Một lần xao nhãng
        </li>
      </ul>
      <div
        className="sc"
        {...slide}
        role="group"
        aria-label={`${sessions.length} phiên 20 phút: số phút và số lần xao nhãng của từng phiên`}
        style={vars({ "--n": places, "--line": FULL / top })}
      >
        <span className="sc-line" aria-hidden="true">
          20 phút
        </span>
        {shown.map((s, i) => (
          <button key={s.id} {...mark(i)} aria-label={say(s)} style={vars({ "--h": s.minutes / top, "--i": i })}>
            <i className="ch-gold" />
            <span className="sc-pops">
              {Array.from({ length: Math.min(MOST_POPS, s.distractions) }, (_, k) => (
                <Popcorn key={k} />
              ))}
              {s.distractions > MOST_POPS && <small>+{s.distractions - MOST_POPS}</small>}
            </span>
          </button>
        ))}
        {Array.from({ length: places - shown.length }, (_, i) => (
          <i key={i} className="sc-next" style={vars({ "--h": FULL / top })} />
        ))}
      </div>
      <p className="ch-ends" aria-hidden="true" style={vars({ "--n": shown.length })}>
        <span>{shown.length < sessions.length ? `Phiên ${shown[0].n}` : "Phiên đầu"}</span>
        {shown.length > 1 && <span>Gần nhất</span>}
      </p>
      <Told hint="Chạm vào một cột để đọc phiên đó.">{at !== null && `${say(shown[at])}.`}</Told>
    </figure>
  );
}

export type CurvePoint = { key: string; at: number; value: number; tick: string; detail: string };
/** A line through a few numbers, each written on its point so no scale has to be read. */
export function Curve({
  points,
  floor = 0,
  top,
  show,
  label,
  hint,
}: {
  /** `at` places a point along the line, so a week without a number leaves a gap in its place. */
  points: CurvePoint[];
  floor?: number;
  top: number;
  show: (value: number) => string;
  label: string;
  hint: string;
}) {
  const [at, mark, slide] = useMarks(points.length);
  const first = points[0].at;
  const span = points[points.length - 1].at - first || 1;
  const x = (p: CurvePoint) => ((p.at - first) / span) * 100;
  const y = (p: CurvePoint) => (1 - (p.value - floor) / (top - floor || 1)) * 100;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(p).toFixed(2)},${y(p).toFixed(2)}`).join("");
  return (
    <figure className="ch">
      <div className="cv" {...slide} role="group" aria-label={label} data-many={points.length > 8 || undefined}>
        <div className="cv-plot">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path className="cv-under" d={`${line}L100,100L0,100Z`} />
            <path className="cv-line" d={line} vectorEffect="non-scaling-stroke" />
          </svg>
          {points.map((p, i) => (
            <button
              key={p.key}
              {...mark(i)}
              aria-label={`${p.detail}: ${show(p.value)}`}
              style={vars({ left: `${x(p)}%`, top: `${y(p)}%`, "--i": i })}
            >
              <span>{show(p.value)}</span>
            </button>
          ))}
        </div>
        <p className="cv-ticks" aria-hidden="true">
          {points.map((p) => (
            <span key={p.key} style={{ left: `${x(p)}%` }}>
              {p.tick}
            </span>
          ))}
        </p>
      </div>
      <Told hint={hint}>{at !== null && `${points[at].detail}: ${show(points[at].value)}.`}</Told>
    </figure>
  );
}

const stars = (from: number, to: number) =>
  from === to ? `Vẫn ${to} sao` : `${from} ${to > from ? "lên" : "xuống"} ${to} sao`;
/** The first score against the latest, star by star: gold is what was gained since. */
export function StarRows({
  rows,
  once = false,
}: {
  rows: { key: string; name: string; from: number; to: number }[];
  /** Only one score exists yet, so there is nothing to compare. */
  once?: boolean;
}) {
  const moved = rows.some((r) => r.to > r.from);
  const fell = rows.some((r) => r.to < r.from);
  const kind = (n: number, from: number, to: number) =>
    n <= Math.min(from, to) ? "kept" : n <= to ? "up" : n <= from ? "down" : "none";
  return (
    <figure className="ch">
      {(moved || fell) && (
        <ul className="ch-key">
          <li>
            <Star kind="kept" />
            Có từ lần đầu
          </li>
          {moved && (
            <li>
              <Star kind="up" />
              Tăng thêm
            </li>
          )}
          {fell && (
            <li>
              <Star kind="down" />
              Giảm đi
            </li>
          )}
        </ul>
      )}
      <ul className="sco">
        {rows.map((r, row) => (
          <li key={r.key}>
            <span>{r.name}</span>
            <span className="sco-stars" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} kind={kind(n, r.from, r.to)} style={vars({ "--i": row + n })} />
              ))}
            </span>
            <strong>{once ? `${r.to} sao` : stars(r.from, r.to)}</strong>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Where all the logged minutes went: one bar, and each part written out. */
export function PurposeShare({ minutes, share }: { minutes: Record<Purpose, number>; share: Record<Purpose, number> }) {
  return (
    <div className="ps">
      <div className="ps-bar" aria-hidden="true">
        {PURPOSE_ORDER.map((p) => minutes[p] > 0 && <i key={p} data-purpose={p} style={{ flexGrow: minutes[p] }} />)}
      </div>
      <dl>
        {PURPOSE_ORDER.map((p) => (
          <div key={p} data-purpose={p}>
            <dt>{PURPOSES[p]}</dt>
            <dd>
              <strong>{share[p]}%</strong> {spellMinutes(minutes[p])}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The seven journal days, each a column in the same three colours. */
export function PurposeDays({ days }: { days: DayUsage[] }) {
  const [at, mark, slide] = useMarks(days.length);
  const most = Math.max(...days.map((d) => d.total), 1);
  // A line for every hour, or every few hours once there are many.
  const step = [60, 120, 180, 240, 360].find((s) => most / s <= 4) ?? 480;
  const top = Math.ceil(most / step) * step;
  const say = (d: DayUsage) => {
    const parts = PURPOSE_ORDER.filter((p) => d.minutes[p]).map((p) => `${PURPOSES[p].toLowerCase()} ${spellMinutes(d.minutes[p])}`);
    return `${weekday(d.day)} ${dm(d.day)}: ${d.total ? `${spellMinutes(d.total)}, gồm ${parts.join(", ")}` : "chưa ghi"}`;
  };
  return (
    <figure className="ch">
      <div className="pm" {...slide} role="group" aria-label="Thời gian dùng máy từng ngày, theo mục đích">
        <span className="pm-lines" aria-hidden="true">
          {Array.from({ length: top / step }, (_, i) => (
            <span key={i} style={{ bottom: `${((i + 1) / (top / step)) * 100}%` }}>
              {((i + 1) * step) / 60} giờ
            </span>
          ))}
        </span>
        {days.map((d, i) => (
          <button key={d.day} {...mark(i)} aria-label={say(d)} style={vars({ "--i": i })}>
            <span className="pm-stack">
              {PURPOSE_ORDER.map(
                (p) => d.minutes[p] > 0 && <i key={p} data-purpose={p} style={{ height: `${(d.minutes[p] / top) * 100}%` }} />,
              )}
            </span>
            <span className="pm-day">{weekdayShort(d.day)}</span>
          </button>
        ))}
      </div>
      <Told hint="Chạm vào một ngày để đọc ngày đó.">{at !== null && `${say(days[at])}.`}</Told>
    </figure>
  );
}

/** What the student wrote down, filling the box of what the phone measured. */
export function MeasuredRows({ days }: { days: { day: string; logged: number; tool: number }[] }) {
  const top = Math.max(...days.flatMap((d) => [d.logged, d.tool]), 1);
  return (
    <figure className="ch">
      <ul className="ch-key">
        <li>
          <i className="mr-logged" />
          Em ghi trong nhật ký
        </li>
        <li>
          <i className="mr-tool" />
          Máy đo được
        </li>
      </ul>
      <ul className="mr">
        {days.map((d, i) => (
          <li key={d.day} style={vars({ "--logged": d.logged / top, "--tool": d.tool / top, "--i": i })}>
            <span>
              {weekdayShort(d.day)} <small>{dm(d.day)}</small>
            </span>
            <span className="mr-bar" aria-hidden="true">
              <i className="mr-tool" />
              <i className="mr-logged" />
            </span>
            <span>
              Ghi {d.logged}, máy đo {d.tool} phút
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
