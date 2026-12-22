import { useId, type ReactNode } from "react";
import "./picture.css";

/** The fill of a shared colour, by name. */
export type Url = (name: string) => string;

/** A soft shadow where a thing stands on the ground. */
export const Shade = ({ u, x, y, r, h = 7 }: { u: Url; x: number; y: number; r: number; h?: number }) => (
  <ellipse cx={x} cy={y} rx={r} ry={h} fill={u("shade")} />
);

/**
 * The frame every small picture of the app is drawn in, with the lit colours
 * they share: light from the upper right, a soft shadow on the ground. The
 * subject always shows whole; the ground and the sky run on past it, so one
 * picture fills a tall card or a wide band.
 */
export default function Picture({
  behind,
  view = "0 0 200 170",
  className = "",
  children,
}: {
  /** What lies behind the subject, as a CSS background. */
  behind: string;
  view?: string;
  className?: string;
  children: (u: Url) => ReactNode;
}) {
  const key = `cc${useId().replaceAll(":", "")}`;
  const g = (name: string) => `${key}${name}`;
  return (
    <span className={`cc ${className}`} style={{ background: behind }} aria-hidden="true">
      <svg viewBox={view}>
        <defs>
          <radialGradient id={g("shade")}>
            <stop offset="0" stopColor="#0d1b3e" stopOpacity="0.42" />
            <stop offset="1" stopColor="#0d1b3e" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={g("sea")} cx="0.68" cy="0.24" r="0.86">
            <stop offset="0" stopColor="#a9e2ff" />
            <stop offset="0.45" stopColor="#3f93dc" />
            <stop offset="1" stopColor="#123f86" />
          </radialGradient>
          <clipPath id={g("globe")}>
            <circle cx="100" cy="98" r="52" />
          </clipPath>
          <radialGradient id={g("sun")}>
            <stop offset="0" stopColor="#fff6cf" />
            <stop offset="0.3" stopColor="#ffe08a" stopOpacity="0.72" />
            <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={g("green")}>
            <stop offset="0" stopColor="#4be39a" stopOpacity="0.75" />
            <stop offset="1" stopColor="#4be39a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={g("red")} cx="0.68" cy="0.26" r="0.9">
            <stop offset="0" stopColor="#ff9c82" />
            <stop offset="0.5" stopColor="#e24a30" />
            <stop offset="1" stopColor="#9c2110" />
          </radialGradient>
          <linearGradient id={g("tank")} x1="0" x2="1">
            <stop offset="0" stopColor="#a82312" />
            <stop offset="0.55" stopColor="#e8492e" />
            <stop offset="0.86" stopColor="#ff8a6f" />
            <stop offset="1" stopColor="#d23a22" />
          </linearGradient>
          <linearGradient id={g("gold")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffd873" />
            <stop offset="1" stopColor="#f3a01c" />
          </linearGradient>
          <linearGradient id={g("wood")} x1="0" y1="0" x2="0" y2="0.25">
            <stop offset="0" stopColor="#d99b5a" />
            <stop offset="1" stopColor="#a4683a" />
          </linearGradient>
          <linearGradient id={g("water")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a6dcff" />
            <stop offset="1" stopColor="#3b8fe4" />
          </linearGradient>
          <linearGradient id={g("beam")} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#dbe8ff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#dbe8ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={g("steel")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f3f6ff" />
            <stop offset="1" stopColor="#98a9d3" />
          </linearGradient>
          <linearGradient id={g("screen")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#35539f" />
            <stop offset="1" stopColor="#101f49" />
          </linearGradient>
          <linearGradient id={g("skin")} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#e8a97a" />
            <stop offset="1" stopColor="#ffe3c6" />
          </linearGradient>
          <linearGradient id={g("way")} x1="0" x2="1">
            <stop offset="0.2" stopColor="#ffe29a" />
            <stop offset="0.62" stopColor="#f0b463" />
            <stop offset="1" stopColor="#6a619c" />
          </linearGradient>
          <radialGradient id={g("corn")} cx="0.4" cy="0.34" r="0.7">
            <stop offset="0" stopColor="#fffefa" />
            <stop offset="0.6" stopColor="#fff3d8" />
            <stop offset="1" stopColor="#f2cd8c" />
          </radialGradient>
          <linearGradient id={g("page")} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#dde6fa" />
            <stop offset="0.6" stopColor="#ffffff" />
          </linearGradient>
          <linearGradient id={g("cover")} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#1c3f9e" />
            <stop offset="1" stopColor="#4c7bf3" />
          </linearGradient>
          <linearGradient id={g("leaf")} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#0f7f56" />
            <stop offset="1" stopColor="#5fd096" />
          </linearGradient>
          <radialGradient id={g("glass")} cx="0.68" cy="0.28" r="0.9">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#cfe2ff" stopOpacity="0.3" />
          </radialGradient>
        </defs>
        {children((name) => `url(#${key}${name})`)}
      </svg>
    </span>
  );
}
