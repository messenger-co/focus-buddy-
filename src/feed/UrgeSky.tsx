import type { CSSProperties } from "react";
import { HILLS, WINDOWS } from "../ui/scene/land";
import "./urge-sky.css";

/** Stars by place in the sky and size. */
const STARS = [
  [64, 40, 2],
  [148, 92, 1.5],
  [232, 30, 1.7],
  [318, 78, 1.3],
  [402, 36, 2.1],
  [476, 104, 1.4],
  [560, 56, 1.6],
  [648, 26, 1.3],
  [716, 88, 2],
  [782, 44, 1.5],
  [856, 112, 1.7],
  [934, 34, 1.4],
  [1002, 82, 2.1],
  [1078, 48, 1.4],
  [1146, 100, 1.8],
] as const;

/** The underside of a heavy sky, 1200 wide. The row behind hangs a little lower and lighter. */
const CEILING = [
  "M-60-40H1260V262C1232 292 1184 296 1154 272C1124 312 1058 318 1020 286C990 318 916 322 880 288C852 306 812 304 790 282C754 326 668 332 626 292C598 312 552 312 528 288C490 330 406 334 366 292C340 310 298 308 276 284C240 322 164 324 128 284C98 302 56 298 38 274C8 290-36 286-60 262Z",
  "M-60-40H1260V214C1224 250 1168 254 1132 226C1108 252 1058 254 1032 230C994 276 906 280 864 238C836 256 796 254 774 232C734 274 652 276 612 234C588 250 548 250 526 230C484 272 398 274 358 232C334 248 296 246 276 226C238 262 166 262 130 224C96 246 40 242 14 216C-8 228-40 226-60 212Z",
] as const;

/** The land by night, and the same land in the first light. */
const LAND = [
  { row: "far", night: ["#2f8478", "#154f49"], dawn: ["#7fb29f", "#f6c795"] },
  { row: "mid", night: ["#1a6058", "#0c3d38"], dawn: ["#4a8c78", "#c9b488"] },
  { row: "near", night: ["#0e453d", "#072b26"], dawn: ["#2c6f5b", "#1c5444"] },
] as const;

const FILLS: [id: string, colours: readonly string[]][] = [
  ...LAND.flatMap(({ row, night, dawn }): [string, readonly string[]][] => [
    [`${row}-night`, night],
    [`${row}-dawn`, dawn],
  ]),
  ["water-night", ["#2b8778", "#0d4c42"]],
  ["water-dawn", ["#ffd09a", "#8fae93"]],
  ["cloud-0", ["#0b2c2e", "#0e3637", "#1f5d58"]],
  ["cloud-1", ["#061f22", "#0a2b2d", "#143f3f"]],
];

/**
 * The river of Ninh Bình behind the 90 seconds. UrgeSea sets --storm (the clouds
 * come over it, stronger with the level that was chosen), --dawn (the morning that
 * comes with the seconds stayed) and --calm (where still water lies).
 */
export default function UrgeSky() {
  return (
    <div className="usk" aria-hidden="true">
      <i className="usk-dawn" />
      <svg className="usk-stars" viewBox="0 0 1200 140" preserveAspectRatio="xMidYMin slice">
        {STARS.map(([x, y, r], i) => (
          <circle key={x} cx={x} cy={y} r={r} style={{ "--n": i } as CSSProperties} />
        ))}
      </svg>
      <svg className="usk-moon" viewBox="0 0 160 160">
        <defs>
          <radialGradient id="usk-moonlight">
            <stop offset="0" stopColor="#fff6da" stopOpacity="0.75" />
            <stop offset="0.36" stopColor="#d8f5e4" stopOpacity="0.26" />
            <stop offset="1" stopColor="#d8f5e4" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="80" cy="80" r="80" fill="url(#usk-moonlight)" />
        <circle cx="80" cy="80" r="25" fill="#fff4d2" />
        <g fill="#ecdba9" fillOpacity="0.72">
          <circle cx="71" cy="72" r="5.4" />
          <circle cx="88" cy="86" r="6.8" />
          <circle cx="74" cy="92" r="3.200" />
          <circle cx="90" cy="69" r="2.800" />
        </g>
      </svg>
      <svg className="usk-land" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice">
        <defs>
          {FILLS.map(([id, colours]) => (
            <linearGradient key={id} id={`usk-${id}`} x1="0" y1="0" x2="0" y2="1">
              {colours.map((colour, i) => (
                <stop key={colour} offset={i / (colours.length - 1)} stopColor={colour} />
              ))}
            </linearGradient>
          ))}
          <radialGradient id="usk-sunlight">
            <stop offset="0" stopColor="#fff3c4" />
            <stop offset="0.3" stopColor="#ffdc93" stopOpacity="0.62" />
            <stop offset="1" stopColor="#ffc673" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="usk-sun">
          <circle cx="0" cy="0" r="170" fill="url(#usk-sunlight)" />
          <circle cx="0" cy="0" r="30" fill="#fff6d0" />
        </g>
        {LAND.map(({ row }) => (
          <g key={row}>
            <path d={HILLS[row]} fill={`url(#usk-${row}-night)`} />
            <path className="usk-day" d={HILLS[row]} fill={`url(#usk-${row}-dawn)`} />
          </g>
        ))}
        <g className="usk-windows">
          {WINDOWS.map(([x, y]) => (
            <rect key={x} x={x} y={y} width="6" height="7" rx="1.5" />
          ))}
        </g>
        <path fill="url(#usk-water-night)" d="M-20 247c220-7 440-7 640-4s400 4 600 0v80H-20Z" />
        <path className="usk-day" fill="url(#usk-water-dawn)" d="M-20 247c220-7 440-7 640-4s400 4 600 0v80H-20Z" />
        <path
          className="usk-glints"
          d="M360 256h54M452 264h88M600 256h70M700 266h54M806 257h84M930 265h48M250 265h60M120 257h70M1040 257h66"
          fill="none"
          stroke="#e9fff4"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <i className="usk-gloom" />
      {CEILING.map((d, n) => (
        <svg key={d} className="usk-cloud" data-n={n} viewBox="0 0 1200 340" preserveAspectRatio="xMidYMax slice">
          <path d={d} fill={`url(#usk-cloud-${n})`} />
        </svg>
      ))}
    </div>
  );
}
