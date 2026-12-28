import { memo, useMemo } from "react";
import "./together.css";

/*
 * The river town of a class at night, 1200 by 460. A hundred lights in the order they come on:
 * windows first, then the lamps of the bridge, lanterns on the water, and at last those in the sky.
 */
const LIGHTS = 100;
type Kind = "window" | "lamp" | "boat" | "sky";
type Light = { x: number; y: number; kind: Kind };
/** Houses along the bank: left edge, width, height of the wall. */
const HOUSES = [
  [36, 96, 92],
  [144, 78, 122],
  [234, 104, 84],
  [350, 82, 134],
  [444, 92, 100],
  [704, 96, 112],
  [812, 84, 142],
  [908, 104, 90],
  [1024, 74, 126],
  [1110, 70, 98],
] as const;
const BANK = 306;
const spread = (n: number, i: number) => ((i * 0.618034 + n * 0.37) % 1 + 1) % 1;

const SPOTS: readonly Light[] = (() => {
  const windows: Light[] = HOUSES.flatMap(([x, w, h]) =>
    Array.from({ length: Math.floor((h - 26) / 32) }, (_, row) =>
      Array.from({ length: Math.floor(w / 34) }, (_, col): Light => ({ x: x + 20 + col * ((w - 40) / Math.max(1, Math.floor(w / 34) - 1)), y: BANK - 24 - row * 32, kind: "window" })),
    ).flat(),
  );
  const lamps = Array.from({ length: 13 }, (_, i): Light => ({ x: 548 + i * 12.2, y: 292 - Math.sin((i / 12) * Math.PI) * 26, kind: "lamp" }));
  const boats = Array.from({ length: 26 }, (_, i): Light => ({ x: 40 + spread(1, i) * 1120, y: 346 + (i / 25) * 92, kind: "boat" }));
  const rest = LIGHTS - lamps.length - boats.length;
  const lit = windows.slice(0, Math.min(windows.length, rest - 14));
  const sky = Array.from({ length: rest - lit.length }, (_, i): Light => ({ x: 70 + spread(2, i) * 1060, y: 34 + spread(5, i * 2) * 108, kind: "sky" }));
  // Neighbours do not come on one after the other: the town wakes up here and there.
  const mixed = lit.map((one, i) => ({ one, at: spread(3, i) })).sort((a, b) => a.at - b.at).map(({ one }) => one);
  return [...mixed, ...lamps, ...boats, ...sky];
})();

/** How many of the hundred are on. The first session lights one, the last one only when the goal is reached. */
export const lightsOn = (lit: number, target: number): number =>
  lit <= 0 ? 0 : lit >= target ? LIGHTS : Math.min(LIGHTS - 1, Math.max(1, Math.floor((lit / target) * LIGHTS)));

export default memo(function ClassPicture({ lit, target, className = "" }: { lit: number; target: number; className?: string }) {
  const on = lightsOn(lit, target);
  const town = useMemo(
    () => (
      <>
        <defs>
          <linearGradient id="cl-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0a1a38" />
            <stop offset="1" stopColor="#1d3a72" />
          </linearGradient>
          <linearGradient id="cl-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a3466" />
            <stop offset="1" stopColor="#0a1830" />
          </linearGradient>
          <radialGradient id="cl-glow">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.85" />
            <stop offset="0.4" stopColor="#ffb83c" stopOpacity="0.32" />
            <stop offset="1" stopColor="#ffb83c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M0 0h1200v460H0Z" fill="url(#cl-sky)" />
        <circle cx="1048" cy="74" r="25" fill="#fff0c4" />
        <path d="M0 262C60 176 104 150 150 200s70 26 116-40 92-40 130 34 70 20 118-60 100-60 146 26 78 34 122-30 92-60 140 18 76 44 118-26 96-52 160 40v144H0Z" fill="#17305f" />
        <path d="M0 292c90-70 150-52 226-20s150-24 236-14 160 40 260 6 160-40 250-4 150 6 228-12v80H0Z" fill="#12274f" />
        <path d={`M0 ${BANK}h1200v154H0Z`} fill="url(#cl-water)" />
        {HOUSES.map(([x, w, h], i) => (
          <g key={x}>
            <path d={`M${x} ${BANK}v-${h}h${w}v${h}Z`} fill={i % 3 === 1 ? "#2c477c" : i % 3 ? "#25406f" : "#223a68"} />
            <path d={`M${x - 9} ${BANK - h}l${w / 2 + 9}-34 ${w / 2 + 9} 34Z`} fill={i % 2 ? "#8d4232" : "#7a3a30"} />
          </g>
        ))}
        <path d={`M536 ${BANK}c40-52 124-52 170 0v10h-26c-30-34-92-34-120 0h-24Z`} fill="#3a4f7c" />
        <path d="M0 330h1200M80 372h180M340 398h220M660 366h160M900 410h200M200 432h140M760 436h180" stroke="#4d6fb0" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
    [],
  );
  return (
    <svg className={`cl-town ${className}`.trim()} viewBox="0 0 1200 460" role="img" aria-label={`Phố bên sông ban đêm, ${on} trên ${LIGHTS} ngọn đèn đã sáng`}>
      {town}
      {SPOTS.map(({ x, y, kind }, i) => (
        <g key={i} className="cl-light" data-kind={kind} data-on={i < on || undefined} style={{ transitionDelay: `${(i % 12) * 60}ms` }} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
          <circle r={kind === "window" ? 26 : 32} fill="url(#cl-glow)" />
          {kind === "window" ? <rect x="-7" y="-9" width="14" height="18" rx="1.5" /> : kind === "lamp" ? <circle r="4.5" /> : kind === "boat" ? <path d="M-11 4h22l-5 6H-6ZM-6 3c0-9 3-13 6-13s6 4 6 13Z" /> : <path d="M-8-9c0-6 16-6 16 0l-3 17H-5Z" />}
        </g>
      ))}
    </svg>
  );
});
