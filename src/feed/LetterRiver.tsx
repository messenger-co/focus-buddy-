import type { CSSProperties } from "react";
import { HULL, INSIDE } from "./boat";
import "./letter-river.css";

const WEEKS = [1, 2, 3, 4, 5, 6, 7] as const;

/** A ferryman, the sealed letter and a lamp over the bow, 132 by 92 like the boat of the 90 seconds. */
function LetterBoat() {
  return (
    <svg viewBox="0 0 132 92">
      <defs>
        <linearGradient id="lr-hull" x1="0" y1="56" x2="0" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#b5722f" />
          <stop offset="0.5" stopColor="#7d4619" />
          <stop offset="1" stopColor="#3c1e0a" />
        </linearGradient>
        <linearGradient id="lr-inside" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2c1609" />
          <stop offset="0.5" stopColor="#6b3a16" />
          <stop offset="1" stopColor="#d18a3e" />
        </linearGradient>
        <linearGradient id="lr-hat" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#c08f3c" />
          <stop offset="1" stopColor="#ffefbf" />
        </linearGradient>
        <linearGradient id="lr-shirt" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#14285a" />
          <stop offset="1" stopColor="#4a74c9" />
        </linearGradient>
        <radialGradient id="lr-light">
          <stop offset="0" stopColor="#ffe6a6" stopOpacity="0.9" />
          <stop offset="0.4" stopColor="#ffc857" stopOpacity="0.3" />
          <stop offset="1" stopColor="#ffc857" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={INSIDE} fill="url(#lr-inside)" />
      <circle className="lr-glow" cx="115" cy="35" r="44" fill="url(#lr-light)" />
      <path d="M105 66C107 50 105 34 107 26C108 21 114 21 115 25" fill="none" stroke="#3b1e0b" strokeWidth="3" strokeLinecap="round" />
      <path d="M110.500 28h9l1.200 2.2h-11.4Z" fill="#2b1507" />
      <path d="M109.800 30.2h10.400l1 8.6c.1 1.2-.7 2-1.9 2h-8.6c-1.2 0-2-.8-1.9-2Z" fill="#ffd873" />
      <path d="M110.500 40.5h9l-1 2.2h-7Z" fill="#2b1507" />

      <g className="lr-oar">
        <path d="M49 45 20 88" stroke="#8a5220" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M24.500 78 16 92c-1.5 2-4 .5-3-2l7.500-14Z" fill="#a9682f" />
      </g>
      <path d="M24 64C23 50 28 41 36 41S48 49 47 64Z" fill="url(#lr-shirt)" />
      <path d="M38 47c3 4 6 4.5 11.5-1.5" fill="none" stroke="#5b84d6" strokeWidth="6" strokeLinecap="round" />
      <circle cx="50" cy="45" r="3" fill="#f3bf92" />
      <circle cx="38" cy="33" r="7.6" fill="#eebc90" />
      <path d="M30.500 33c1-4 14-4 15.2 0l.3-3.5H30Z" fill="#8a5a34" fillOpacity="0.55" />
      <path d="M19 31.5C28 27 33.5 20.5 38 15c4.500 5.5 10 12 19 16.5-9 3.6-29 3.6-38 0Z" fill="url(#lr-hat)" />
      <path d="M38 15c-1.5 6-4 12-7.5 18.5M38 15c1.500 6 4 12 7.5 18.5" fill="none" stroke="#8a5a14" strokeOpacity="0.35" strokeWidth="0.9" />

      <g transform="rotate(-4 78 52)">
        <rect x="58" y="38" width="42" height="29" rx="3" fill="#fbf4e4" />
        <path d="m58 65 17-13.5M100 65 83 51.5" stroke="#d9c69f" strokeWidth="1" />
        <path d="M58.500 40.5 77 55c1.200 1 2.8 1 4 0l18.500-14.5C99 39 98 38 96.5 38h-35c-1.5 0-2.5 1-3 2.5Z" fill="#f1e4c8" stroke="#d3bd8f" strokeWidth="0.8" />
        <circle cx="79" cy="54" r="5" fill="#ffbf3c" />
        <circle cx="79" cy="54" r="3" fill="#f2ab22" stroke="#c98209" strokeWidth="0.7" />
      </g>
      <path d={HULL} fill="url(#lr-hull)" />
      <path d="M7 57C27 67 45 69 66 69C90 69 111 65 127 51" fill="none" stroke="#e8b065" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M14 66C32 74 48 75.5 66 75.5C88 75.5 106 73 119 65" fill="none" stroke="#230f03" strokeOpacity="0.42" strokeWidth="1.4" />
    </svg>
  );
}

/**
 * The 49 days as a stretch of river: a lamp on the water for each of the 7 weeks,
 * lit when the week is over, and the letter on its way between the two dates.
 */
export default function LetterRiver({ passed, days }: { passed: number; days: number }) {
  const share = Math.min(1, passed / days);
  return (
    <div
      className="lr"
      role="progressbar"
      aria-label="Chặng đường đến ngày mở thư"
      aria-valuemin={0}
      aria-valuemax={days}
      aria-valuenow={passed}
      aria-valuetext={`Đã qua ${passed} trên ${days} ngày`}
      style={{ "--p": share } as CSSProperties}
    >
      {WEEKS.map((week) => (
        <svg
          key={week}
          className="lr-lamp"
          viewBox="0 0 30 84"
          data-on={passed >= week * 7 || undefined}
          style={{ "--w": week / 7, "--n": week } as CSSProperties}
          aria-hidden="true"
        >
          <circle className="lr-halo" cx="15" cy="17" r="15" />
          <path className="lr-post" d="M15 24v58" />
          <path className="lr-cap" d="M9 9.5h12l2 2.5H7Z" />
          <path className="lr-pane" d="M8.500 12h13l1 10.5c.1 1.4-.8 2.3-2.2 2.3H9.700c-1.4 0-2.3-.9-2.2-2.3Z" />
          <path className="lr-cap" d="M9.500 24.5h11L19 27h-8Z" />
          <path className="lr-edge" d="M16.300 28v53M10 9.7h10.800" />
          <path className="lr-shine" d="M8 80h14M10.500 83h9" />
        </svg>
      ))}
      <span className="lr-boat" aria-hidden="true">
        <LetterBoat />
      </span>
    </div>
  );
}
