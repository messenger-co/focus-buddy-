import type { CSSProperties } from "react";
import Picture, { Shade } from "../ui/scene/Picture";
import { INK, lines, Pencil, Rules } from "../ui/scene/parts";

/** Where the seven sparrows of the story stand: x, y, size, which way they look, how far they bend to the grass. */
const SPARROWS = [
  [176, 214, 1.05, 1, 0],
  [226, 198, 0.86, -1, 20],
  [214, 248, 1.2, 1, 24],
  [268, 226, 1, -1, 0],
  [150, 262, 1.24, 1, 0],
  [292, 262, 1.26, -1, 22],
  [320, 206, 0.86, -1, 0],
] as const;

function Sparrow({ x, y, size, look, bend }: { x: number; y: number; size: number; look: number; bend: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size * look} ${size})`}>
      <ellipse cx="0" cy="0.5" rx="14" ry="3" fill={INK} fillOpacity="0.24" />
      <path d="M-2-4v5M4-4v5" stroke="#d98a3c" strokeWidth="1.8" strokeLinecap="round" />
      <g transform={`rotate(${bend} 0 -8)`}>
        <path d="m-10-13-17-4 3 9 13 1Z" fill="#5f3b1f" />
        <ellipse cx="0" cy="-12" rx="13" ry="9.2" fill="#b07845" />
        <path d="M-7-6.5c6 4.6 16 3.5 19.5-4.5-6-3-15-2-19.5 4.5Z" fill="#f6e2c8" />
        <circle cx="10.5" cy="-21" r="7.2" fill="#8a5730" />
        <circle cx="12.5" cy="-19" r="3.9" fill="#f9ecd9" />
        <path d="m17-22 7 2.4-7 1.9Z" fill="#33261b" />
        <circle cx="13" cy="-22.5" r="1.4" fill={INK} />
        <path d="M-10-15c5-7 15-6 18 .5-3 7-13 8-18-.5Z" fill="#744823" />
        <path d="M-6-14.5c4-2.5 8-2.5 11 0" fill="none" stroke="#e6c79e" strokeWidth="1.7" strokeLinecap="round" />
      </g>
    </g>
  );
}

const DAISIES = [
  [372, 214, 0.8],
  [398, 208, 0.86],
  [426, 212, 0.8],
  [452, 207, 0.88],
  [360, 240, 1],
  [390, 236, 1.05],
  [420, 241, 1],
  [450, 236, 1.08],
  [374, 268, 1.2],
  [410, 266, 1.25],
  [446, 269, 1.2],
] as const;

/** What the twenty seconds of reading were about: the park, with its seven sparrows to count. */
export default function ParkScene() {
  return (
    <Picture
      behind="linear-gradient(180deg, #8fcdfb, #e2f3ff 50%, #86cf90 50%, #4fa86d)"
      view="0 0 480 300"
      className="pd-park"
    >
      {(u) => (
        <>
          <circle cx="396" cy="50" r="62" fill={u("sun")} />
          <circle cx="396" cy="50" r="19" fill="#ffd66b" />
          <g fill="#6fbf83">
            <ellipse cx="214" cy="146" rx="60" ry="22" />
            <ellipse cx="300" cy="148" rx="52" ry="17" />
            <ellipse cx="392" cy="146" rx="66" ry="25" />
            <ellipse cx="-60" cy="146" rx="90" ry="26" />
            <ellipse cx="560" cy="146" rx="90" ry="24" />
          </g>
          <rect x="-500" y="150" width="1480" height="700" fill="#79c787" />
          <path d="M-500 176c220-16 420 18 640 4s210-18 340-6 300 8 500-4v600H-500Z" fill="#4fa86d" fillOpacity="0.32" />
          <path d="M318 150h26c10 40-36 74-24 150v400H214V300c8-74 98-104 104-150Z" fill="#f4e3bf" />
          <path d="M340 150h4c10 40-36 74-24 150v400h-14V300c-8-74 42-108 34-150Z" fill="#d9bf8c" fillOpacity="0.5" />

          {/* The tropical almond tree, in its three tiers. */}
          <Shade u={u} x={86} y={214} r={96} h={15} />
          <path d="M78 96h15c0 50 4 84 14 118H64c11-34 14-68 14-118Z" fill="#7a4a26" />
          <path d="M88 96h5c0 50 4 84 14 118H94c-6-34-6-74-6-118Z" fill={INK} fillOpacity="0.16" />
          <ellipse cx="86" cy="124" rx="104" ry="29" fill="#0f7f56" />
          <ellipse cx="92" cy="117" rx="88" ry="20" fill="#2f9e6f" />
          <ellipse cx="86" cy="86" rx="78" ry="25" fill="#0f7f56" />
          <ellipse cx="93" cy="79" rx="63" ry="17" fill="#3fae7d" />
          <ellipse cx="86" cy="52" rx="48" ry="20" fill="#1c8e62" />
          <ellipse cx="92" cy="47" rx="36" ry="13" fill="#58bf8f" />

          {/* Minh's notebook, with the time they wrote down. */}
          <g transform="translate(66 236) rotate(-7)">
            <rect x="-37" y="-19" width="76" height="46" rx="4" fill={INK} fillOpacity="0.24" />
            <rect x="-38" y="-24" width="76" height="46" rx="4" fill="#2f6be6" />
            <rect x="-34" y="-21" width="33" height="40" rx="2" fill="#fff" />
            <rect x="1" y="-21" width="33" height="40" rx="2" fill="#fff" />
            <Rules d={lines(-28, -11, [20, 14, 18], 9)} width={3} />
            <text x="17.5" y="3" textAnchor="middle" fill={INK} style={{ font: "640 13px var(--f)" }}>
              7:15
            </text>
          </g>
          <Pencil x={22} y={272} r={64} len={38} />

          {/* The gardener's can. */}
          <Shade u={u} x={432} y={193} r={30} h={5} />
          <g transform="translate(434 176)">
            <path d="M-16-14h34l-3 30h-28Z" fill="#2f6be6" />
            <path d="M8-14h10l-3 30H7Z" fill={INK} fillOpacity="0.18" />
            <path d="M-13 6-37-12l-4 5 27 22Z" fill="#1f49bd" />
            <path d="m-45-18 13 9-5 7-13-9Z" fill="#8fb2ff" />
            <path d="M-9-14c1-13 21-13 22 0" fill="none" stroke="#1f49bd" strokeWidth="4.5" />
          </g>

          <g>
            {DAISIES.map(([x, y, s]) => (
              <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
                <path d="M0 0v13M0 9c-4-1-7-3-8-6M0 11c4-1 7-3 8-6" stroke="#0f7f56" strokeWidth="2.2" fill="none" strokeLinecap="round" />
                <g fill="#ffcb3d">
                  {[0, 45, 90, 135].map((a) => (
                    <ellipse key={a} rx="9" ry="3.2" transform={`rotate(${a})`} />
                  ))}
                </g>
                <circle r="3.4" fill="#c8790c" />
              </g>
            ))}
          </g>
          {SPARROWS.map(([x, y, size, look, bend], n) => (
            <g key={n} className="pd-sparrow" style={{ "--n": n, transformOrigin: `${x}px ${y}px` } as CSSProperties}>
              <Sparrow x={x} y={y} size={size} look={look} bend={bend} />
            </g>
          ))}
        </>
      )}
    </Picture>
  );
}
