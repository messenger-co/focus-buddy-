import { useEffect, useRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { motionAllowed } from "../../foundation/motion";
import GatherCanvas from "../gather/GatherCanvas";
import type { Place } from "../gather/kernels";
import "../gather/gather.css";
import { handwriting } from "./handwriting";
import "./desk.css";

export type DayTime = "dawn" | "day" | "dusk" | "night";

/** What the window shows at an hour of the day, 0 to 23. */
export function dayTime(hour: number): DayTime {
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "dusk";
  return "night";
}

/** The kernels that pour out of the phone, and where each one hangs: shares of the wall. */
const POURED: readonly Place[] = [
  [0.2, 0.7, 6], [0.13, 0.62, 9], [0.27, 0.64, 5], [0.08, 0.5, 12], [0.18, 0.5, 15], [0.31, 0.53, 8],
  [0.04, 0.36, 7], [0.13, 0.35, 10], [0.24, 0.4, 6], [0.4, 0.62, 11], [0.02, 0.2, 13], [0.1, 0.19, 5],
  [0.2, 0.24, 14], [0.3, 0.09, 9], [0.14, 0.06, 8], [0.42, 0.05, 13], [0.55, 0.1, 6], [0.5, 0.58, 7],
  [0.66, 0.2, 10], [0.62, 0.5, 14], [0.7, 0.36, 5], [0.74, 0.08, 12], [0.8, 0.27, 7], [0.58, 0.32, 5],
  [0.84, 0.46, 9], [0.36, 0.3, 5], [0.46, 0.36, 9], [0.9, 0.15, 6], [0.05, 0.08, 6], [0.52, 0.72, 5],
];

/** Six lines of homework, on the right page of the notebook. */
const LINES = [0, 1, 2, 3, 4, 5].map((i) => handwriting(31 + i * 7, 253, 62 + i * 30, i === 5 ? 340 : 418 - (i % 3) * 10));
const DONE = [0, 1, 2, 3, 4, 5, 6].map((i) => handwriting(90 + i * 5, 46, 62 + i * 30, 204 - ((i * 3) % 4) * 11));

/**
 * The student's desk: a window, a lamp, a notebook, a phone, and the ring of
 * 20 minutes on the wall. While the phone lies face up, popcorn pours out of it
 * and the lamp is dim; face down, the kernels gather into the ring and the lamp
 * comes up. It is drawn, not photographed, so it can change under the visitor's
 * hand. Decorative: whatever it says is also written beside it.
 *
 * With `writing`, the lines write themselves while the phone is face down and
 * stop when it is turned up. Otherwise page code moves the picture on through
 * custom properties on the host: --ink (0 to 1) writes the lines, --fill (0 to 1)
 * fills the ring, --stars (0 to 5) lights them.
 */
export default function DeskScene({
  down,
  time = "night",
  children,
  host,
  className = "",
  pour = true,
  writing = false,
}: {
  /** The phone lies face down. */
  down: boolean;
  time?: DayTime;
  /** What stands in the ring. */
  children?: ReactNode;
  host?: Ref<HTMLDivElement>;
  className?: string;
  /** Draw the popcorn; off where another field already does. */
  pour?: boolean;
  /** The lines write themselves while the phone is face down. */
  writing?: boolean;
}) {
  const own = useRef<HTMLDivElement>(null);

  // A slight shift of view under a mouse: near things move more than far ones. Only the
  // parts that move are told, or the browser would work out the whole picture again.
  useEffect(() => {
    const el = own.current;
    const area = el?.closest<HTMLElement>("[data-desk]") ?? el?.parentElement;
    if (!el || !area || !motionAllowed() || !window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches) return;
    const depths = el.querySelectorAll<HTMLElement>(".dk-far, .dk-top, .dk-lamp, .dk-dust");
    let frame = 0;
    let at = { x: 0, y: 0 };
    const paint = () => {
      frame = 0;
      for (const depth of depths) {
        depth.style.setProperty("--px", at.x.toFixed(3));
        depth.style.setProperty("--py", at.y.toFixed(3));
      }
    };
    const move = (event: PointerEvent) => {
      const box = area.getBoundingClientRect();
      at = { x: ((event.clientX - box.left) / box.width) * 2 - 1, y: ((event.clientY - box.top) / box.height) * 2 - 1 };
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const leave = () => {
      at = { x: 0, y: 0 };
      if (!frame) frame = requestAnimationFrame(paint);
    };
    area.addEventListener("pointermove", move, { passive: true });
    area.addEventListener("pointerleave", leave);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div
      className={`dk ${className}`.trim()}
      ref={(node) => {
        own.current = node;
        if (typeof host === "function") host(node);
        else if (host) host.current = node;
      }}
      data-phone={down ? "down" : "up"}
      data-time={time}
      data-writing={writing || undefined}
      aria-hidden="true"
    >
      <div className="dk-halo" />
      <div className="dk-blue" />
      <Wood />
      <div className="dk-far">
        <Window />
      </div>
      <Desk />
      <Lamp />
      <div className="dk-dust">
        {DUST.map(({ x, y, r }, i) => (
          <i key={i} style={{ "--x": x.toFixed(1), "--y": y.toFixed(1), "--r": r.toFixed(1), "--n": i } as CSSProperties} />
        ))}
      </div>
      <svg className="dk-ring" viewBox="0 0 300 300">
        <circle cx="150" cy="150" r="128" />
        <circle className="dk-ring-fill" cx="150" cy="150" r="128" pathLength={1} />
      </svg>
      {pour && (
        <GatherCanvas
          gathered={down}
          shape="ring"
          places={POURED}
          seed={12}
          centre={[0.5, 0.36]}
          from={[0.29, 0.94]}
          radius={0.2286}
          className="dk-field"
        />
      )}
      <div className="dk-count">{children}</div>
    </div>
  );
}

/** The window, with the limestone hills of Ninh Bình outside and the hour of the day in the sky. */
function Window() {
  return (
    <svg viewBox="0 0 1000 700">
      <defs>
        <linearGradient id="dk-sky" x1="0" y1="0" x2="0" y2="1">
          <stop className="dk-sky-a" offset="0" />
          <stop className="dk-sky-b" offset="0.62" />
          <stop className="dk-sky-c" offset="1" />
        </linearGradient>
        <radialGradient id="dk-glow">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="0.3" stopColor="#e8f0ff" stopOpacity="0.36" />
          <stop offset="1" stopColor="#cfe0ff" stopOpacity="0" />
        </radialGradient>
        <clipPath id="dk-pane">
          <rect x="618" y="34" width="286" height="300" rx="4" />
        </clipPath>
      </defs>
      <g clipPath="url(#dk-pane)">
        <rect x="618" y="34" width="286" height="300" fill="url(#dk-sky)" />
        <g className="dk-stars">
          {[[650, 70], [704, 112], [742, 58], [676, 158], [812, 84], [868, 128], [842, 52], [786, 150]].map(([x, y], i) => (
            <circle key={x} cx={x} cy={y} r={i % 3 ? 1.5 : 2.2} style={{ "--n": i } as CSSProperties} />
          ))}
        </g>
        <g className="dk-orb">
          <circle cx="690" cy="104" r="84" fill="url(#dk-glow)" />
          <circle className="dk-disc" cx="690" cy="104" r="17" />
        </g>
        <path className="dk-cloud" d="M640 176c17-2 21-9 37-8 7-10 25-11 33-2 12-5 24-1 28 6 16-1 25 3 45 4Z" />
        <path className="dk-cloud" data-high="" d="M760 128c13-2 17-7 29-6 6-8 20-8 26-1 10-4 19-1 22 5 13-1 20 1 35 2Z" />
        <path
          className="dk-hill-c"
          d="M612 262c14-8 20-44 38-48 16-4 22 26 34 30 10-22 22-66 44-68 22-2 28 40 40 58 12-10 18-34 34-36 18-2 24 30 36 38 12-14 22-32 38-30 14 2 24 26 34 34v110H612Z"
        />
        <path
          className="dk-hill-b"
          d="M612 300c16-6 24-46 46-50 22-3 30 32 46 40 14-14 24-52 48-54 24-1 30 38 46 50 12-8 22-28 40-28 20 0 28 24 40 32 10-6 18-14 32-12v76H612Z"
        />
        <path className="dk-hill-a" d="M612 322c40-16 86-20 130-10 48 10 96 6 168-14v50H612Z" />
      </g>
      <g className="dk-frame">
        <rect x="611" y="27" width="300" height="314" rx="7" />
        <path d="M761 30v308M614 138h294" />
      </g>
      <path className="dk-sill" d="M592 341h338a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5H592a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5Z" />
      <g className="dk-books">
        <rect x="618" y="414" width="148" height="23" rx="4" fill="#1f6d58" />
        <rect x="744" y="417" width="22" height="17" rx="2" fill="#efe3c8" />
        <rect x="628" y="392" width="132" height="22" rx="4" fill="#b84a31" />
        <rect x="628" y="395" width="20" height="16" rx="2" fill="#efe3c8" />
        <rect x="622" y="371" width="126" height="21" rx="4" fill="#2c56c9" />
        <rect x="728" y="374" width="20" height="15" rx="2" fill="#efe3c8" />
        <path d="M654 382h44M668 403h52M652 426h58" stroke="#fff" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Where a point of the desk top, tilted 63 degrees and seen from 1500 away, comes to lie on the picture. */
const seen = (x: number, y: number) => {
  const near = 1500 / (1500 - 0.891 * y);
  return `${(x * near).toFixed(1)} ${(0.454 * y * near).toFixed(1)}`;
};
/** The grain runs almost level; its lines are set evenly on the wood, so towards the wall they draw together. */
const GRAIN = Array.from({ length: 14 }, (_, i) => {
  const line = (y: number) => `M${seen(-1440, y - 15)} ${seen(1440, y + 15)}`;
  const near = 1500 / (1500 - 0.891 * (16 + i * 40));
  return { dark: line(16 + i * 40), light: line(37 + i * 40), width: 0.454 * near * near };
});

/** The desk top itself, drawn as it is seen: as a plane in space it would be the dearest thing on the page to draw. */
function Wood() {
  return (
    <svg className="dk-wood" viewBox="-1440 0 2880 380" preserveAspectRatio="none">
      <defs>
        <linearGradient id="dk-plank" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a5a2c" />
          <stop offset="0.45" stopColor="#a56e38" />
          <stop offset="1" stopColor="#84542a" />
        </linearGradient>
        <radialGradient id="dk-lit" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" fx="0" fy="-0.29" gradientTransform="translate(101 212) scale(1170 281)">
          <stop offset="0" stopColor="#ffd68c" stopOpacity="0.62" />
          <stop offset="0.58" stopColor="#ffb854" stopOpacity="0.2" />
          <stop offset="1" stopColor="#ffb854" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-1440" width="2880" height="380" fill="url(#dk-plank)" />
      {GRAIN.map(({ dark, light, width }) => (
        <g key={dark} fill="none">
          <path d={dark} stroke="#3c1c06" strokeOpacity="0.16" strokeWidth={(2.9 * width).toFixed(2)} />
          <path d={light} stroke="#ffd696" strokeOpacity="0.08" strokeWidth={(3.6 * width).toFixed(2)} />
        </g>
      ))}
      <rect className="dk-unlit" x="-1440" width="2880" height="380" />
      <rect className="dk-pool" x="-1440" width="2880" height="380" fill="url(#dk-lit)" />
    </svg>
  );
}

/** What lies on the desk, in real perspective, so the phone can truly be turned over on it. */
function Desk() {
  return (
    <div className="dk-top">
      <div className="dk-book">
        <svg viewBox="0 0 440 280">
          <defs>
            <linearGradient id="dk-fold" x1="0" x2="1">
              <stop offset="0" stopColor="#c9b58f" stopOpacity="0" />
              <stop offset="0.44" stopColor="#a88f62" stopOpacity="0.16" />
              <stop offset="0.5" stopColor="#6d5730" stopOpacity="0.55" />
              <stop offset="0.56" stopColor="#a88f62" stopOpacity="0.16" />
              <stop offset="1" stopColor="#c9b58f" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="0" y="4" width="440" height="276" rx="9" fill="#173a86" />
          <path d="M7 10c70-9 150-9 213 2 63-11 143-11 213-2v258c-70-8-150-8-213 3-63-11-143-11-213-3Z" fill="#fffdf6" />
          <path
            d={[62, 92, 122, 152, 182, 212, 242].map((y) => `M16 ${y + 5}h192M232 ${y + 5}h192`).join("")}
            stroke="#9fb6dd"
            strokeOpacity="0.55"
          />
          <path d="M38 14v254M244 14v254" stroke="#e07a66" strokeOpacity="0.8" strokeWidth="1.4" />
          <g className="dk-done">
            {DONE.map((d) => (
              <path key={d.slice(0, 40)} d={d} />
            ))}
          </g>
          <g className="dk-write">
            {LINES.map((d, i) => (
              <path key={d.slice(0, 40)} d={d} style={{ "--n": i } as CSSProperties} />
            ))}
          </g>
          <g className="dk-marks">
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                style={{ "--n": i } as CSSProperties}
                transform={`translate(${268 + i * 33} 247)`}
                d="M0-13 3.8-4.7 12.9-3.7 6.1 2.4 8 11.4 0 6.9-8 11.4-6.1 2.4-12.9-3.7-3.8-4.700Z"
              />
            ))}
          </g>
          <rect x="0" y="0" width="440" height="280" fill="url(#dk-fold)" />
        </svg>
        <i className="dk-pencil" />
      </div>
      <div className="dk-phone">
        <span className="dk-phone-shade">
          <i />
        </span>
        <div className="dk-phone-body">
          <span className="dk-phone-front">
            <i />
            <i />
            <i />
          </span>
          <span className="dk-phone-back" />
        </div>
      </div>
    </div>
  );
}

/** Where the dust hangs in the light: down the cone of the lamp, and out to its edges. */
const DUST = Array.from({ length: 15 }, (_, i) => {
  const along = 96 + i * 23;
  const aside = (((i * 37) % 100) / 50 - 1) * 0.72 * (52 + (along - 40) * 0.45);
  return { x: 778 - 0.545 * along + 0.839 * aside, y: 176 + 0.839 * along + 0.545 * aside, r: 1.9 + ((i * 5) % 4) * 0.7 };
});

/** The brass lamp of the campaign's photos. */
function Lamp() {
  return (
    <svg className="dk-lamp" viewBox="0 0 1000 700">
      <defs>
        <linearGradient id="dk-brass" x1="0" x2="1">
          <stop offset="0" stopColor="#6f4d1d" />
          <stop offset="0.34" stopColor="#f3d28b" />
          <stop offset="0.6" stopColor="#b98434" />
          <stop offset="1" stopColor="#5d3f17" />
        </linearGradient>
        <linearGradient id="dk-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe2a0" stopOpacity="0.62" />
          <stop offset="0.5" stopColor="#ffd079" stopOpacity="0.2" />
          <stop offset="1" stopColor="#ffc45c" stopOpacity="0" />
        </linearGradient>
        <filter id="dk-soft" x="-30%" y="-10%" width="160%" height="130%">
          <feGaussianBlur stdDeviation="20" />
        </filter>
      </defs>
      <g className="dk-beam">
        <path d="M-52 40h104L250 480H-250Z" transform="translate(778 176) rotate(33)" fill="url(#dk-cone)" filter="url(#dk-soft)" />
      </g>
      <ellipse cx="884" cy="476" rx="76" ry="15" fill="#1c1006" opacity="0.5" />
      <path d="M816 462c0-13 30-21 68-21s68 8 68 21v7c0 12-30 20-68 20s-68-8-68-20Z" fill="url(#dk-brass)" />
      <ellipse cx="884" cy="461" rx="68" ry="17" fill="#d9ab5c" />
      <ellipse cx="872" cy="457" rx="40" ry="8" fill="#ffe7b0" opacity="0.55" />
      <g strokeLinecap="round">
        <path d="M884 456 940 292" stroke="#6b481a" strokeWidth="13" />
        <path d="M882 455 938 291" stroke="#d6a657" strokeWidth="6" />
        <path d="M940 292 796 158" stroke="#6b481a" strokeWidth="12" />
        <path d="M938 289 794 155" stroke="#d6a657" strokeWidth="5.5" />
      </g>
      <circle cx="940" cy="291" r="14" fill="url(#dk-brass)" />
      <circle cx="937" cy="288" r="5" fill="#ffe7b0" opacity="0.8" />
      <g transform="translate(778 176) rotate(33)">
        <path d="M-15-52h30l5 17c25 9 47 36 51 75-24 11-118 11-142 0 4-39 26-66 51-75Z" fill="url(#dk-brass)" />
        <ellipse cx="0" cy="41" rx="70" ry="15" fill="#4a3110" />
        <ellipse className="dk-bulb" cx="0" cy="42" rx="63" ry="11.5" />
      </g>
    </svg>
  );
}
