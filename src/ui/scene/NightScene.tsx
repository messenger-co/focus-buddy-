import { type CSSProperties } from "react";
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
/** Lit windows of the village at the foot of the hills. */
const WINDOWS = [
  [414, 470],
  [428, 470],
  [470, 476],
  [522, 468],
  [724, 470],
  [738, 470],
  [776, 476],
  [842, 468],
] as const;

/**
 * Night over the hills and the river of Ninh Bình, behind whatever is being done
 * for 20 minutes. With a `share`, 0 to 1, the moon crosses the sky with it and the
 * sky behind the hills turns gold; without one the night stands still and says
 * nothing about the time.
 */
export default function NightScene({ share, className = "" }: { share?: number; className?: string }) {
  return (
    <div
      className={`nt ${className}`}
      data-crossing={share === undefined ? undefined : ""}
      style={share === undefined ? undefined : ({ "--share": share.toFixed(4) } as CSSProperties)}
      aria-hidden="true"
    >
      <svg className="nt-sky" viewBox="0 0 1200 240" preserveAspectRatio="xMidYMin slice">
        {STARS.map(([x, y, r], i) => (
          <circle key={x} cx={x} cy={y} r={r} data-twinkle={i < 8 || undefined} style={{ "--n": i } as CSSProperties} />
        ))}
      </svg>
      {share !== undefined && <span className="nt-glow" />}
      <span className="nt-moon" />
      <svg className="nt-land" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice">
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
          <linearGradient id="nt-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#24407f" />
            <stop offset="1" stopColor="#0b1632" />
          </linearGradient>
        </defs>
        <path
          fill="url(#nt-far)"
          fillOpacity="0.55"
          d="M-20 190c40-8 52-74 92-82 34-6 44 40 74 48 26-24 40-92 88-94 42-2 50 66 88 82 26-12 34-44 66-48 32-2 40 36 68 42 30-22 42-84 88-86 40 0 52 62 90 76 26-10 40-46 76-50 34-2 46 44 80 52 28-20 42-78 84-80 40 0 50 60 84 72 26-10 36-34 64-36 30 0 42 34 70 42 20-8 34-20 58-18 34 2 50 26 90 30v178H-20Z"
        />
        <path
          fill="url(#nt-mid)"
          d="M-20 214c50-6 74-62 116-66 40-2 54 36 96 42 34-22 56-72 104-72 40 0 56 46 98 56 40-6 58-22 96-20 40 2 60 22 104 22 46 0 66-30 104-34 36-2 50 24 84 30 34-20 54-66 98-66 42 0 58 48 96 58 36-10 56-40 96-38 42 2 66 40 154 46v140H-20Z"
        />
        <path fill="url(#nt-near)" d="M-20 236c70-14 120-34 190-30 70 4 110 24 180 22 60-2 90-14 150-12 70 2 130 16 210 12 80-4 120-26 200-24 90 2 160 26 310 24v80H-20Z" />
        <g transform="translate(0 -240)" className="nt-windows">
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
        <g className="nt-boat">
          <path d="M836 262c16 7 42 7 58 0-5 9-14 13-29 13s-24-4-29-13Z" fill="#050c20" />
          <path d="M856 263l4-14h9l4 14Z" fill="#050c20" />
          <circle cx="886" cy="256" r="3.6" fill="#ffd27a" />
          <circle cx="886" cy="256" r="16" fill="#ffd27a" fillOpacity="0.2" />
        </g>
      </svg>
    </div>
  );
}
