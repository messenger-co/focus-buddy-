/**
 * Small, dependency-free SVG charts for the research record.
 * Thin marks, hairline grid, one y-axis, a legend for 2+ series, hover AND
 * keyboard tooltips, and every value is also in a table next to the chart.
 * Colors come from CSS custom properties in research.css (validated palette).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

function useWidth(fallback = 640) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => setWidth(Math.max(260, Math.round(el.clientWidth)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

type Tip = { x: number; y: number; value: string; label: string } | null;

function Tooltip({ tip }: { tip: Tip }) {
  if (!tip) return null;
  return (
    <div className="pb-tip" style={{ left: tip.x, top: tip.y }} role="presentation">
      <strong>{tip.value}</strong>
      <span>{tip.label}</span>
    </div>
  );
}

const PAD = { top: 18, right: 46, bottom: 30, left: 34 };

/** Single-series line with dots; y-domain fixed by the caller. */
export function LineChart({
  points,
  min,
  max,
  ticks,
  height = 200,
  label,
  format = (v) => String(v),
}: {
  points: { key: string; x: string; value: number; detail: string }[];
  min: number;
  max: number;
  ticks: number[];
  height?: number;
  label: string;
  format?: (v: number) => string;
}) {
  const [ref, width] = useWidth();
  const [tip, setTip] = useState<Tip>(null);
  const plotW = width - PAD.left - PAD.right;
  const plotH = height - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => PAD.top + (1 - (v - min) / (max - min)) * plotH;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join("");
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(plotW / 70))));
  const show = (i: number) => {
    const p = points[i];
    setTip({ x: x(i), y: y(p.value) - 10, value: format(p.value), label: p.detail });
  };
  return (
    <div className="pb-chart" ref={ref}>
      <svg width={width} height={height} role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="pb-grid" x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
            <text className="pb-axis" x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        {points.map((p, i) =>
          i % every === 0 || i === points.length - 1 ? (
            <text key={p.key} className="pb-axis" x={x(i)} y={height - 8} textAnchor="middle">
              {p.x}
            </text>
          ) : null,
        )}
        <path className="pb-line" d={path} />
        {points.map((p, i) => (
          <g key={p.key}>
            <circle className="pb-dot" cx={x(i)} cy={y(p.value)} r={4} />
            {/* Direct labels on the endpoints only: first above its dot, last to the right. */}
            {i === points.length - 1 ? (
              <text className="pb-value" x={x(i) + 9} y={y(p.value)} dy="0.32em">
                {format(p.value)}
              </text>
            ) : i === 0 ? (
              <text className="pb-value" x={x(i) + 2} y={y(p.value) - 11}>
                {format(p.value)}
              </text>
            ) : null}
            <rect
              className="pb-hit"
              x={x(i) - 14}
              y={y(p.value) - 14}
              width={28}
              height={28}
              tabIndex={0}
              aria-label={`${p.detail}: ${format(p.value)}`}
              onPointerEnter={() => show(i)}
              onPointerLeave={() => setTip(null)}
              onFocus={() => show(i)}
              onBlur={() => setTip(null)}
            />
          </g>
        ))}
      </svg>
      <Tooltip tip={tip} />
    </div>
  );
}

/** Before → after per row (two shades of one hue), on a shared x-scale. */
export function Dumbbell({
  rows,
  min,
  max,
  label,
  fromName,
  toName,
}: {
  rows: { key: string; name: string; from: number; to: number; change: string }[];
  min: number;
  max: number;
  label: string;
  fromName: string;
  toName: string;
}) {
  const [ref, width] = useWidth();
  const [tip, setTip] = useState<Tip>(null);
  const nameW = Math.min(190, Math.round(width * 0.36));
  const right = 52;
  const rowH = 34;
  const top = 8;
  const height = top + rows.length * rowH + 26;
  const x = (v: number) => nameW + ((v - min) / (max - min)) * (width - nameW - right);
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <div className="pb-chart" ref={ref}>
      <Legend items={[{ name: fromName, className: "from" }, { name: toName, className: "to" }]} kind="dot" />
      <svg width={width} height={height} role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="pb-grid" x1={x(t)} x2={x(t)} y1={top} y2={top + rows.length * rowH} />
            <text className="pb-axis" x={x(t)} y={height - 8} textAnchor="middle">
              {t}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const cy = top + i * rowH + rowH / 2;
          const show = () =>
            setTip({ x: x(r.to), y: cy - 12, value: `${r.from} → ${r.to} (${r.change})`, label: r.name });
          return (
            <g key={r.key}>
              <foreignObject x={0} y={cy - rowH / 2} width={nameW - 10} height={rowH}>
                <div className="pb-row-name">{r.name}</div>
              </foreignObject>
              <line className="pb-connector" x1={x(r.from)} x2={x(r.to)} y1={cy} y2={cy} />
              <circle className="pb-dot from" cx={x(r.from)} cy={cy} r={5} />
              <circle className="pb-dot to" cx={x(r.to)} cy={cy} r={5} />
              <text className="pb-value" x={width - 6} y={cy} dy="0.32em" textAnchor="end">
                {r.change}
              </text>
              <rect
                className="pb-hit"
                x={nameW}
                y={cy - rowH / 2}
                width={width - nameW - right}
                height={rowH}
                tabIndex={0}
                aria-label={`${r.name}: ${fromName} ${r.from}, ${toName} ${r.to}, ${r.change}`}
                onPointerEnter={show}
                onPointerLeave={() => setTip(null)}
                onFocus={show}
                onBlur={() => setTip(null)}
              />
            </g>
          );
        })}
      </svg>
      <Tooltip tip={tip} />
    </div>
  );
}

/** Stacked columns (one per day) with a legend and totals on the caps. */
export function StackedColumns({
  rows,
  series,
  label,
  unit,
}: {
  rows: { key: string; name: string; detail: string; values: number[] }[];
  series: { name: string; className: string }[];
  label: string;
  unit: string;
}) {
  const [ref, width] = useWidth();
  const [tip, setTip] = useState<Tip>(null);
  const height = 220;
  const pad = { top: 22, right: 10, bottom: 30, left: 40 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const totals = rows.map((r) => r.values.reduce((s, v) => s + v, 0));
  const step = niceStep(Math.max(30, ...totals));
  const max = Math.max(step, Math.ceil(Math.max(...totals, 1) / step) * step);
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step);
  const band = plotW / rows.length;
  const barW = Math.min(24, band * 0.6);
  const y = (v: number) => pad.top + (1 - v / max) * plotH;
  const GAP = 2;
  return (
    <div className="pb-chart" ref={ref}>
      <Legend items={series} kind="rect" />
      <svg width={width} height={height} role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line className={t === 0 ? "pb-base" : "pb-grid"} x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} />
            <text className="pb-axis" x={pad.left - 8} y={y(t)} dy="0.32em" textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const cx = pad.left + band * i + band / 2;
          let acc = 0;
          const parts = r.values.map((v, s) => {
            if (v <= 0) return null;
            const y0 = y(acc);
            acc += v;
            const y1 = y(acc);
            const isTop = r.values.slice(s + 1).every((n) => n <= 0);
            const h = Math.max(0, y0 - y1 - (acc - v > 0 ? GAP : 0));
            const show = () =>
              setTip({ x: cx, y: y1 - 6, value: `${v} ${unit}`, label: `${series[s].name} · ${r.detail}` });
            return (
              <g key={s}>
                <path className={`pb-seg ${series[s].className}`} d={column(cx - barW / 2, y1, barW, h, isTop ? 4 : 0)} />
                <rect
                  className="pb-hit"
                  x={cx - Math.max(barW, 24) / 2}
                  y={y1}
                  width={Math.max(barW, 24)}
                  height={Math.max(h, 8)}
                  tabIndex={0}
                  aria-label={`${r.detail}, ${series[s].name}: ${v} ${unit}`}
                  onPointerEnter={show}
                  onPointerLeave={() => setTip(null)}
                  onFocus={show}
                  onBlur={() => setTip(null)}
                />
              </g>
            );
          });
          return (
            <g key={r.key}>
              {parts}
              {totals[i] > 0 && (
                <text className="pb-value" x={cx} y={y(totals[i]) - 6} textAnchor="middle">
                  {totals[i]}
                </text>
              )}
              <text className="pb-axis" x={cx} y={height - 8} textAnchor="middle">
                {r.name}
              </text>
            </g>
          );
        })}
      </svg>
      <Tooltip tip={tip} />
    </div>
  );
}

/** Column path: square at the baseline, 4px rounded data end. */
function column(x: number, y: number, w: number, h: number, r: number) {
  if (h <= 0) return "";
  const rr = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

function niceStep(max: number) {
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

export function Legend({ items, kind }: { items: { name: string; className: string }[]; kind: "rect" | "dot" | "line" }) {
  return (
    <ul className="pb-legend">
      {items.map((item) => (
        <li key={item.name}>
          <span className={`pb-key ${kind} ${item.className}`} aria-hidden="true" />
          {item.name}
        </li>
      ))}
    </ul>
  );
}

export function StatTile({ label, value, formula }: { label: string; value: ReactNode; formula: string }) {
  return (
    <div className="pb-tile">
      <span className="pb-tile-label">{label}</span>
      <strong className="pb-tile-value">{value}</strong>
      <small className="pb-tile-formula">{formula}</small>
    </div>
  );
}
