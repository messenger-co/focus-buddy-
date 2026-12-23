import { type CSSProperties } from "react";
import { HILLS, WINDOWS } from "./land";
import "./night.css";

/** Stars by place in the sky and size. The first ones twinkle. */
const STARS = [
  [212, 96, 2.4],
  [318, 52, 1.8],
  [402, 148, 2.2],
  [486, 70, 1.6],
  [742, 58, 2.2],
  [812, 132, 1.7],
  [906, 82, 2.6],
  [1006, 150, 1.9],
  [118, 190, 1.7],
  [262, 214, 1.4],
  [344, 118, 1.2],
  [558, 34, 1.4],
  [640, 112, 1.2],
  [698, 172, 1.4],
  [868, 206, 1.3],
  [958, 28, 1.4],
  [1092, 74, 2],
  [1132, 196, 1.4],
  [60, 70, 1.8],
  [440, 226, 1.2],
] as const;

/** The hills by night, the village at their foot and the river in front. */
export function NightLand({ className, boat = true }: { className: string; boat?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="nt-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a55a0" />
          <stop offset="1" stopColor="#1d3068" />
        </linearGradient>
        <linearGradient id="nt-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a4182" />
          <stop offset="1" stopColor="#142350" />
        </linearGradient>
        <linearGradient id="nt-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a2c62" />
          <stop offset="1" stopColor="#0b1738" />
        </linearGradient>
        <radialGradient id="nt-lamp">
          <stop offset="0" stopColor="#ffdf9a" stopOpacity="0.95" />
          <stop offset="0.24" stopColor="#ffc45c" stopOpacity="0.44" />
          <stop offset="1" stopColor="#ffb340" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="nt-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24407f" />
          <stop offset="1" stopColor="#0b1632" />
        </linearGradient>
      </defs>
      <path fill="url(#nt-far)" fillOpacity="0.55" d={HILLS.far} />
      <path fill="url(#nt-mid)" d={HILLS.mid} />
      <path fill="url(#nt-near)" d={HILLS.near} />
      <g className="nt-windows">
        {WINDOWS.map(([x, y], i) => (
          <rect key={x} x={x} y={y} width="6" height="7" rx="1.5" style={{ "--n": i } as CSSProperties} />
        ))}
      </g>
      <path fill="url(#nt-water)" d="M-20 248c200-8 420-10 640-6 220 4 420 4 600 0v80H-20Z" />
      <path
        className="nt-glints"
        d="M470 262h64M560 256h90M690 264h54M518 276h110M650 282h72M430 286h48M744 278h40"
        fill="none"
        stroke="#8fabff"
        strokeOpacity="0.5"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {boat && (
        <g className="nt-boat">
          <path d="M836 262c16 7 42 7 58 0-5 9-14 13-29 13s-24-4-29-13Z" fill="#050c20" />
          <path d="M856 263l4-14h9l4 14Z" fill="#050c20" />
          <circle cx="886" cy="256" r="32" fill="url(#nt-lamp)" />
          <circle cx="886" cy="256" r="3.6" fill="#ffe3a0" />
          <path d="M876 282h20M881 288h11" stroke="#ffcf74" strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/**
 * Night over the hills and the river of Ninh Bình, behind whatever is being done
 * for 20 minutes. With a `share`, 0 to 1, the moon crosses the sky with it and the
 * sky behind the hills turns gold; without one the night stands still and says
 * nothing about the time. Without `land` only the sky is drawn, for a page that
 * puts the hills where it needs them. `alive` is for
 * a page where nobody is at work yet: the boat goes further and now and then a star falls.
 */
export default function NightScene({
  share,
  land = true,
  alive = false,
  className = "",
}: {
  share?: number;
  land?: boolean;
  alive?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`nt ${className}`}
      data-crossing={share === undefined ? undefined : ""}
      data-alive={alive || undefined}
      style={share === undefined ? undefined : ({ "--share": share.toFixed(4) } as CSSProperties)}
      aria-hidden="true"
    >
      <svg className="nt-sky" viewBox="0 0 1200 240" preserveAspectRatio="xMidYMin slice">
        {STARS.map(([x, y, r], i) => (
          <circle key={x} cx={x} cy={y} r={r} data-twinkle={i < 8 || undefined} style={{ "--n": i } as CSSProperties} />
        ))}
      </svg>
      {alive && <span className="nt-fall" />}
      {share !== undefined && <span className="nt-glow" />}
      <span className="nt-moon" />
      {land && <NightLand className="nt-land" />}
    </div>
  );
}
