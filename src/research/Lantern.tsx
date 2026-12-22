import { useId, type CSSProperties } from "react";
import "./lantern.css";

/** A paper petal standing on the point 0, 0. */
const petal = (length: number, width: number) =>
  `M0 0C${-width} ${(-length * 0.3).toFixed(1)} ${(-width * 0.86).toFixed(1)} ${(-length * 0.74).toFixed(1)} 0 ${-length}C${(width * 0.86).toFixed(1)} ${(-length * 0.74).toFixed(1)} ${width} ${(-length * 0.3).toFixed(1)} 0 0Z`;
const BACK = { d: petal(62, 19), turns: [-34, 34, 0] };
const FRONT = { d: petal(50, 18), turns: [-80, 80, -48, 48, -17, 17] };

/**
 * A paper lotus with a candle in it, as they are set on the river of Ninh Bình.
 * It shines as far as the session went: all 20 minutes, full light. Without a
 * session it is still dark.
 */
export default function Lantern({ share }: { share: number | null }) {
  const key = `lan${useId().replaceAll(":", "")}`;
  const flower = (part: "back" | "front", light: "lit" | "dark") => {
    const { d, turns } = part === "back" ? BACK : FRONT;
    return turns.map((turn) => (
      <path key={turn} d={d} transform={`translate(0 ${part === "back" ? -4 : 0}) rotate(${turn})`} fill={`url(#${key}${part}${light})`} />
    ));
  };
  return (
    <svg
      className="lan"
      viewBox="-60 -72 120 112"
      data-lit={share !== null || undefined}
      style={{ "--share": share === null ? 0 : Math.min(1, Math.max(0, share)).toFixed(2) } as CSSProperties}
      aria-hidden="true"
    >
      <defs>
        {(
          [
            ["backlit", "#fff6cc", "#ffc868", "#f0874f"],
            ["frontlit", "#ffe39c", "#fba257", "#de5f3e"],
            ["backdark", "#3c56a4", "#34509c", "#2a4490"],
            ["frontdark", "#4c69bc", "#3f5bab", "#304b98"],
          ] as const
        ).map(([name, foot, middle, tip]) => (
          <linearGradient key={name} id={`${key}${name}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={foot} />
            <stop offset="0.5" stopColor={middle} />
            <stop offset="1" stopColor={tip} />
          </linearGradient>
        ))}
        <radialGradient id={`${key}halo`}>
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#ffb55e" stopOpacity="0.34" />
          <stop offset="1" stopColor="#ffb55e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${key}fire`}>
          <stop offset="0" stopColor="#fffdf0" />
          <stop offset="0.35" stopColor="#ffefb0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd978" stopOpacity="0" />
        </radialGradient>
      </defs>
      {share !== null && <circle className="lan-halo" cx="0" cy="-20" r="84" fill={`url(#${key}halo)`} />}
      <g className="lan-water">
        <path d="M-27 14h54" />
        <path d="M-18 22h37" />
        <path d="M-10 30h19" />
      </g>
      <g className="lan-float">
        <ellipse cx="0" cy="5" rx="47" ry="7.5" fill="#071a34" fillOpacity="0.7" />
        <ellipse cx="0" cy="2.5" rx="45" ry="6.5" fill={share === null ? "#1f4a68" : "#2f8a63"} />
        <g stroke="#a9beff" strokeOpacity="0.46">
          {flower("back", "dark")}
          {flower("front", "dark")}
        </g>
        {share !== null && (
          <g className="lan-lit">
            {flower("back", "lit")}
            <circle className="lan-fire" cx="0" cy="-26" r="27" fill={`url(#${key}fire)`} />
            <g stroke="#ffe9bd" strokeOpacity="0.5">
              {flower("front", "lit")}
            </g>
            <ellipse className="lan-fire" cx="0" cy="-17" rx="19" ry="23" fill={`url(#${key}fire)`} fillOpacity="0.72" />
          </g>
        )}
      </g>
    </svg>
  );
}
