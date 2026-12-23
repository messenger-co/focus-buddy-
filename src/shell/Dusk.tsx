import type { CSSProperties } from "react";
import Flock from "../ui/scene/Flock";
import { HILLS, WINDOWS } from "../ui/scene/land";

/** Where the three copies of the land stand; the outer two are mirrored, so the ridges meet. */
const COPIES = ["translate(0 0) scale(-1 1)", "", "translate(2400 0) scale(-1 1)"] as const;

/**
 * Evening over the river of Ninh Bình, at the end of every page: the sun goes
 * down behind the hills as the last of the page comes into view, and the water
 * runs on into the footer.
 */
export default function Dusk() {
  return (
    <div className="sh-dusk" aria-hidden="true">
      <svg viewBox="-1200 0 3600 300">
        <defs>
          <radialGradient id="sh-sunlight">
            <stop className="sh-ray" offset="0" stopOpacity="0.95" />
            <stop className="sh-ray" offset="0.16" stopOpacity="0.6" />
            <stop className="sh-ray" offset="0.36" stopOpacity="0.3" />
            <stop className="sh-ray" offset="0.6" stopOpacity="0.11" />
            <stop className="sh-ray" offset="0.82" stopOpacity="0.025" />
            <stop className="sh-ray" offset="1" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sh-lamp">
            <stop offset="0" stopColor="#ffdf9a" stopOpacity="0.95" />
            <stop offset="0.24" stopColor="#ffc45c" stopOpacity="0.46" />
            <stop offset="1" stopColor="#ffb340" stopOpacity="0" />
          </radialGradient>
          {(["far", "mid", "near", "water"] as const).map((row) => (
            <linearGradient key={row} id={`sh-${row}`} x1="0" y1="0" x2="0" y2="1">
              <stop className={`sh-${row}-1`} offset="0" />
              <stop className={`sh-${row}-2`} offset="1" />
            </linearGradient>
          ))}
        </defs>
        <g className="sh-sun">
          <circle cx="788" cy="112" r="190" fill="url(#sh-sunlight)" />
          <circle className="sh-disc" cx="788" cy="112" r="30" />
        </g>
        <Flock from={-700} to={1900} rest={420} y={42} seconds={48} delay={17} size={0.8} color="var(--sh-bird)" />
        <Flock from={1950} to={-700} rest={980} y={22} seconds={64} delay={30} size={0.6} color="var(--sh-bird)" />
        {(["far", "mid", "near"] as const).map((row) => (
          <g key={row} className={`sh-row-${row}`}>
            {COPIES.map((place) => (
              <path key={place} transform={place || undefined} d={HILLS[row]} fill={`url(#sh-${row})`} />
            ))}
          </g>
        ))}
        <g className="sh-lights">
          {WINDOWS.map(([x, y], i) => (
            <rect key={x} x={x} y={y} width="6" height="7" rx="1.5" style={{ "--n": i } as CSSProperties} />
          ))}
        </g>
        <path fill="url(#sh-water)" d="M-1200 247c420-7 820-7 1200-4s800-4 1200 0 800 0 1200 4v53h-3600Z" />
        <path className="sh-glints" d="M735 258h106M759 268h70M721 278h52M791 279h74M749 289h92M560 266h58M400 276h74M1040 270h60M240 268h46M1420 276h70M-60 272h64" />
        <g className="sh-boat">
          <circle cx="611" cy="251" r="38" fill="url(#sh-lamp)" />
          <path d="M600 283h22M606 289h12" stroke="#ffcf74" strokeOpacity="0.75" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M602 259c26 9 66 9 92 0-7 11-20 16-46 16s-39-5-46-16Z" fill="#050c20" />
          <path d="M611 262v-15" stroke="#050c20" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="611" cy="251" r="4" fill="#ffd27a" />
          <path d="m658 262 5-20c1-3 8-3 9 0l5 20Z" fill="#050c20" />
          <path d="m651 243 16.5-10.5 16.5 10.5Z" fill="#ffe3a0" />
          <path d="m676 246 20 27" stroke="#050c20" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}
