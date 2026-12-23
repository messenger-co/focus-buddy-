import type { ReactNode } from "react";
import type { Url } from "./Picture";

/** The dark of outlines and writing, and the pale lines on paper. */
export const INK = "#14264d";
export const RULE = "#c3cfe8";

/** A sheet of paper, its middle at x, y. */
export function Sheet({ u, x, y, w, h, r = 0, fill, children }: { u: Url; x: number; y: number; w: number; h: number; r?: number; fill?: string; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x={-w / 2 - 1} y={-h / 2 + 5} width={w + 2} height={h} rx="6" fill={INK} fillOpacity="0.2" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="5" fill={fill ?? u("page")} />
      {children}
    </g>
  );
}

/** Lines of writing: a start, their widths and the step between them. */
export const lines = (x: number, y: number, widths: readonly number[], gap = 10) => widths.map((w, i) => `M${x} ${y + i * gap}h${w}`).join("");
export const Rules = ({ d, color = RULE, width = 4 }: { d: string; color?: string; width?: number }) => (
  <path d={d} stroke={color} strokeWidth={width} strokeLinecap="round" fill="none" />
);

/** A pencil with its point at x, y. */
export function Pencil({
  x,
  y,
  r = 38,
  len = 74,
  color = "#ffbf3c",
  className,
}: {
  x: number;
  y: number;
  r?: number;
  len?: number;
  color?: string;
  className?: string;
}) {
  return (
    <g className={className} style={{ transformOrigin: `${x}px ${y}px` }}>
      <g transform={`translate(${x} ${y}) rotate(${r})`}>
        <path d="M0 0-6-15H6Z" fill="#f6d9ad" />
        <path d="M0 0-2.3-5.7H2.3Z" fill={INK} />
        <path d={`M-6-15h12v${15 - len}H-6Z`} fill={color} />
        <path d={`M1.5-15H6v${15 - len}H1.5Z`} fill={INK} fillOpacity="0.16" />
        <path d={`M-6 ${-len}h12v-7H-6Z`} fill="#c2cde6" />
        <path d={`M-6 ${-len - 7}h12v-6a4 4 0 0 0-4-4h-4a4 4 0 0 0-4 4Z`} fill="#ff8a6f" />
      </g>
    </g>
  );
}

/** A magnifying glass, the middle of its glass at x, y. */
export function Lens({ u, x, y, r = 30, className }: { u: Url; x: number; y: number; r?: number; className?: string }) {
  return (
    <g className={className}>
      <path d={`M${x + r * 0.74} ${y + r * 0.74}l${r * 0.86} ${r * 0.86}`} stroke="#8a4f24" strokeWidth="11" strokeLinecap="round" />
      <path d={`M${x + r * 0.74} ${y + r * 0.74}l6 6`} stroke={INK} strokeWidth="11" />
      <circle cx={x} cy={y} r={r} fill={u("glass")} stroke={INK} strokeWidth="6.5" />
      <path d={`M${x + r * 0.2} ${y - r * 0.66}a${r * 0.72} ${r * 0.72} 0 0 1 ${r * 0.48} ${r * 0.48}`} fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
    </g>
  );
}

/** A phone standing on the point x, y: from the front its screen, from behind its camera. */
export function Phone({ u, x, y, h = 60, r = 0, back, children }: { u: Url; x: number; y: number; h?: number; r?: number; back?: string; children?: ReactNode }) {
  const w = h * 0.54;
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x={-w / 2} y={-h} width={w} height={h} rx={h * 0.13} fill={back ?? INK} />
      {back ? (
        <>
          <path d={`M${w * 0.12} ${-h}h${w * 0.38 - h * 0.13}a${h * 0.13} ${h * 0.13} 0 0 1 ${h * 0.13} ${h * 0.13}V${-h * 0.3}Z`} fill="#fff" fillOpacity="0.18" />
          <rect x={-w * 0.36} y={-h * 0.92} width={w * 0.36} height={w * 0.36} rx={w * 0.11} fill={INK} fillOpacity="0.55" />
          <circle cx={-w * 0.18} cy={-h * 0.92 + w * 0.18} r={w * 0.09} fill="#a9c2ff" />
        </>
      ) : (
        <rect x={-w / 2 + h * 0.055} y={-h * 0.93} width={w - h * 0.11} height={h * 0.86} rx={h * 0.085} fill={u("screen")} />
      )}
      {children}
    </g>
  );
}

/** An open book, its spine at x. */
export function Book({ u, x, y, children }: { u: Url; x: number; y: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 74c-20-9-50-10-74-3V8C-50 0-20 2 0 11 20 2 50 0 74 8v63c-24-7-54-6-74 3Z" fill={INK} fillOpacity="0.2" transform="translate(0 5)" />
      <path d="M0 74c-20-9-50-10-76-2V6h152v66c-26-8-56-7-76 2Z" fill={u("cover")} />
      <path d="M0 8C-18-3-46-5-70 2v63c24-7 52-5 70 5Z" fill={u("page")} />
      <path d="M0 8C18-3 46-5 70 2v63C46 58 18 60 0 70Z" fill={u("page")} />
      <path d="M0 8c-8-5-18-8-28-9v63c10 1 20 4 28 8Z" fill={INK} fillOpacity="0.07" />
      {children}
    </g>
  );
}

export const Letter = ({ x, y, size, color = INK, children }: { x: number; y: number; size: number; color?: string; children: string }) => (
  <text x={x} y={y} textAnchor="middle" fill={color} style={{ font: `640 ${size}px var(--f)`, letterSpacing: "-0.03em" }}>
    {children}
  </text>
);

/** The face of Buddy the fox, 40 units wide, its corner at 0, 0. */
export const Fox = () => (
  <>
    <path d="M7.4 7.6 15.6 12.4a12.6 12.6 0 0 1 8.8 0l8.2-4.8c.7-.4 1.5.2 1.4 1l-1 11.6c-.6 7-6.9 12-13 12s-12.4-5-13-12L6 8.6c-.1-.8.7-1.4 1.4-1Z" fill="#f5872f" />
    <path d="M7.3 21.2c4.6-.9 9.6 2.2 12.7 9.2 3.1-7 8.1-10.1 12.7-9.2-1 6.6-6.9 11-12.7 11s-11.7-4.4-12.7-11Z" fill="#fff6e9" />
    <circle cx="14.3" cy="20.4" r="1.9" fill={INK} />
    <circle cx="25.7" cy="20.4" r="1.9" fill={INK} />
    <ellipse cx="20" cy="29.4" rx="2.3" ry="1.7" fill={INK} />
  </>
);
