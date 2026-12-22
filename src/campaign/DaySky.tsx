import type { CSSProperties } from "react";
import { skyAt } from "./dayLight";
import "./day-sky.css";

const STARS = [
  [58, 58, 1.3],
  [82, 34, 1.7],
  [104, 62, 1],
  [132, 22, 1.4],
  [156, 48, 1.8],
  [178, 74, 1.1],
  [196, 58, 1.4],
  [38, 92, 1.2],
  [66, 84, 0.9],
  [120, 42, 1],
  [146, 78, 1.1],
  [208, 92, 1.2],
] as const;

const FAR =
  "M-10 142c16-3 22-38 40-42 14-3 19 20 31 23 9-14 20-48 41-50 21-1 25 37 39 45 10-9 19-31 35-33 16-1 23 24 37 28 10-7 16-22 30-23v90H-10Z";
const MID =
  "M-10 152c20-3 29-29 47-31 19-1 25 19 46 21 16-4 25-14 45-14 23 0 31 14 49 14 18-1 25-22 43-24 14-1 22 9 30 12v60H-10Z";
const BANK = "M-10 158c42-8 86-8 130-4s88 5 130-3v60H-10Z";
const WATER = "M-10 167c60-5 150-4 260 0v84H-10Z";
/** Each row of land is painted three times: by night, in the low sun, by day. */
const LAND = [
  { id: "far", d: FAR },
  { id: "mid", d: MID },
  { id: "bank", d: BANK },
] as const;

/** Every painted layer from its top down, for the three lights of a day. */
const PAINT = {
  "sky-dark": ["#05222b", "#1f7270"],
  "sky-low": ["#1d6a7a00", "#6d9f9bd9", "#f4b488", "#f79a68", "#ffdb9c"],
  "sky-day": ["#74cbd8", "#eafbe4"],
  "far-dark": ["#1b6a62", "#0f4a43"],
  "far-low": ["#4c8a80", "#f6bd8c"],
  "far-day": ["#7fcdb0", "#cdf0d6"],
  "mid-dark": ["#0f4d45", "#08312c"],
  "mid-low": ["#2f6d60", "#8d9270"],
  "mid-day": ["#35a681", "#8fdcb0"],
  "bank-dark": ["#093a33", "#062621"],
  "bank-low": ["#1b5a48", "#144638"],
  "bank-day": ["#1f9068", "#12694f"],
  "water-dark": ["#10554b", "#04211c"],
  "water-low": ["#eda06f", "#4a7864", "#1c6252", "#0f5143", "#093e32"],
  "water-day": ["#1d7f66", "#0b4a39"],
} as const;

const fill = (name: keyof typeof PAINT) => `url(#skw-${name})`;

/**
 * A round window onto the river of Ninh Bình at one hour of the day. The light
 * comes from --day, --low, --warm, --dark and --sun (dayLight.ts): the dial sets them
 * as time runs, and the sky, the hills, the house and the kite follow. `hour` sets
 * them here, for a window that stands still.
 */
export default function DaySky({ hour }: { hour?: number }) {
  return (
    <span className="skw" style={hour === undefined ? undefined : (skyAt(hour) as CSSProperties)} aria-hidden="true">
      <svg viewBox="0 0 240 240">
        <defs>
          {Object.entries(PAINT).map(([name, colours]) => (
            <linearGradient key={name} id={`skw-${name}`} x1="0" y1="0" x2="0" y2="1">
              {colours.map((colour, i) => (
                <stop key={colour} offset={i / (colours.length - 1)} stopColor={colour} />
              ))}
            </linearGradient>
          ))}
          <radialGradient id="skw-sun">
            <stop offset="0" stopColor="#fffbe0" />
            <stop offset="0.3" stopColor="#fff0b0" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="skw-moon">
            <stop offset="0" stopColor="#fff6da" stopOpacity="0.8" />
            <stop offset="0.35" stopColor="#d8f5e4" stopOpacity="0.3" />
            <stop offset="1" stopColor="#d8f5e4" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="skw-lamp">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ffbf4d" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="240" height="168" fill={fill("sky-dark")} />
        <g className="skw-dark" fill="#fff8e0">
          {STARS.map(([x, y, r], i) => (
            <circle key={x} className="skw-star" cx={x} cy={y} r={r} style={{ "--n": i } as CSSProperties} />
          ))}
        </g>
        <rect className="skw-low" data-sky="" y="-24" width="240" height="192" fill={fill("sky-low")} />
        <rect className="skw-day" width="240" height="168" fill={fill("sky-day")} />

        <g className="skw-orbit">
          <circle cx="120" cy="50" r="54" fill="url(#skw-sun)" />
          <circle cx="120" cy="50" r="13" fill="#fffbe2" />
          <circle className="skw-warm" cx="120" cy="50" r="13" fill="#ffab52" />
        </g>
        <g className="skw-orbit" data-moon="">
          <circle cx="120" cy="50" r="46" fill="url(#skw-moon)" />
          <circle cx="120" cy="50" r="12" fill="#fff4d2" />
          <g fill="#ecdba9" fillOpacity="0.75">
            <circle cx="115.500" cy="46" r="2.600" />
            <circle cx="123.500" cy="53" r="3.200" />
            <circle cx="117" cy="55.500" r="1.500" />
          </g>
        </g>

        <g className="skw-day" fill="#ffffff">
          <path className="skw-cloud" d="M46 66c-7 0-9-7-3-9 0-8 11-10 14-4 6-4 14 0 12 6 7 0 7 7 1 7Z" fillOpacity="0.92" />
          <path className="skw-cloud" data-slow="" d="M152 46c-6 0-8-6-3-8 0-6 9-8 12-3 5-3 12 0 10 5 6 0 6 6 1 6Z" fillOpacity="0.8" />
        </g>
        <g className="skw-birds skw-day" fill="none" stroke="#1d6d63" strokeWidth="1.500" strokeLinecap="round">
          <path d="M84 60q4-4 7 0 3-4 7 0M99 70q3-3 5.500 0 2.500-3 5.500 0" />
        </g>

        {LAND.map(({ id, d }) => (
          <g key={id}>
            <path className="skw-under" d={d} fill={fill(`${id}-dark`)} />
            <path className="skw-low" d={d} fill={fill(`${id}-low`)} />
            <path className="skw-day" d={d} fill={fill(`${id}-day`)} />
          </g>
        ))}

        <g className="skw-place">
          <path d="M34 157c2-16 0-30 3-45" fill="none" stroke="#8a6238" strokeWidth="2.200" strokeLinecap="round" />
          <path
            d="M37 112c-9-7-17-3-20 4 8-4 13-4 20-4Zm0 0c-3-10-12-13-18-10 8 1 13 5 18 10Zm0 0c2-10 11-13 18-9-8 0-13 4-18 9Zm0 0c9-5 17-1 19 6-7-5-12-6-19-6Zm0 0c-7 2-11 8-10 14 3-6 6-10 10-14Zm0 0c6 3 10 8 9 14-3-6-5-10-9-14Z"
            fill="#3fae78"
          />
          <path d="M99 157v-13" stroke="#7a5230" strokeWidth="2.600" strokeLinecap="round" />
          <circle cx="92.500" cy="145" r="8" fill="#27855a" />
          <circle cx="99" cy="138" r="11" fill="#33a06f" />
          <circle cx="106" cy="144" r="8.500" fill="#4dbd86" />
          <path d="M47 140h34v19H47Z" fill="#ffeecb" />
          <path d="M47 140h13v19H47Z" fill="#e9cf9f" />
          <path d="M41 141.500 64 124l23 17.500Z" fill="#dd5a39" />
          <path d="M64 124l23 17.500H70Z" fill="#f47a55" />
          <path d="M66.500 159v-12h8.500v12Z" fill="#8d5128" />
          <path d="M51 146h9v7.500h-9Z" fill="#4d8f86" />
        </g>
        <g className="skw-shadow" fill="#062a24">
          <path d="M47 159v-18l-6 .5L64 124l23 17.500-6-.5v18Z" />
          <path d="M97.700 157h2.600v-6h-2.600Z" />
          <circle cx="92.500" cy="145" r="8.300" />
          <circle cx="99" cy="138" r="11.300" />
          <circle cx="106" cy="144" r="8.800" />
          <path d="M33 157c2-16 0-30 3-45h2c-3 15-1 29-3 45ZM37 112c-9-7-17-3-20 4 8-4 13-4 20-4Zm0 0c-3-10-12-13-18-10 8 1 13 5 18 10Zm0 0c2-10 11-13 18-9-8 0-13 4-18 9Zm0 0c9-5 17-1 19 6-7-5-12-6-19-6Zm0 0c-7 2-11 8-10 14 3-6 6-10 10-14Zm0 0c6 3 10 8 9 14-3-6-5-10-9-14Z" />
        </g>
        <g className="skw-home">
          <circle cx="58" cy="150" r="26" fill="url(#skw-lamp)" />
          <path d="M51 146h9v7.500h-9Z" fill="#ffdc86" />
          <path d="M66.500 159v-12h8.500v12Z" fill="#ffc35a" fillOpacity="0.55" />
        </g>

        <g className="skw-day" transform="translate(170 160) scale(1.18) translate(-170 -160)">
          <g className="skw-kite">
            <path d="M136 95q8 24 27 45" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="0.900" />
            <path d="M131 101c-7 4-4 9-10 12s-5 8-11 10" fill="none" stroke="#f0613f" strokeWidth="1.600" strokeLinecap="round" />
            <path d="M144 74 121 80l10 21Z" fill="#e2472b" />
            <path d="m144 74 1 20-14 7Z" fill="#ffb342" />
          </g>
          <path d="M168 145.500 163 140" stroke="#f1c39b" strokeWidth="2" strokeLinecap="round" />
          <path d="M166.500 144.500h7l1 9h-9Z" fill="#ffffff" />
          <path d="m168 144.500 2 3.500 2-3.500Z" fill="#e2472b" />
          <path d="M165.500 153h9v7h-3.200l-1.300-4-1.300 4h-3.200Z" fill="#1c3f7e" />
          <circle cx="170" cy="140.500" r="3.700" fill="#f1c39b" />
          <path d="M166.200 140.500a3.900 3.900 0 0 1 7.700-.7c-2-.2-3-1-3.700-1.900-.8 1.200-2.200 2-4 2.600Z" fill="#2a1c18" />
        </g>

        <path d={WATER} fill={fill("water-dark")} />
        <path className="skw-low" d={WATER} fill={fill("water-low")} />
        <path className="skw-day" d={WATER} fill={fill("water-day")} />
        <path className="skw-glints" d="M30 173h26M150 171h34M196 177h18M22 182h16M206 187h12M96 176h14" fill="none" stroke="#e9fff4" strokeOpacity="0.4" strokeWidth="1.500" strokeLinecap="round" />
        <g className="skw-boat">
          <circle className="skw-home" cx="193" cy="164" r="13" fill="url(#skw-lamp)" />
          <path d="M190 170c10 4 25 4 35 0-3 5-8 7-17.500 7S193 175 190 170Z" fill="#0a2b25" />
          <path d="m208 171 2-8c.5-1.500 3.500-1.500 4 0l2 8Z" fill="#0a2b25" />
          <path d="m205.500 163.500 6.500-4.500 6.500 4.500Z" fill="#ffe3a0" />
          <circle className="skw-home" cx="193" cy="165" r="2" fill="#ffd27a" />
        </g>
      </svg>
    </span>
  );
}
