import { useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import { motionAllowed } from "../foundation/motion";
import ClipArt from "./ClipArt";
import { BEDTIME, isOver, OPENED, type ClipArtId, type Night } from "./nam";

/** The light each clip throws on the room. */
const GLOW: Record<ClipArtId, string> = {
  kick: "#8ccbff",
  save: "#8ccbff",
  score: "#ffd45e",
  row: "#d877b6",
  three: "#d877b6",
  list: "#7f9bff",
  box: "#ffdf8c",
  curtain: "#ff9a84",
  door: "#ffd778",
  sent: "#6fe3b8",
  pair: "#6fe3b8",
  ping: "#9db4ff",
  hearts: "#ff9d92",
  praise: "#ff9d92",
  more: "#ff8f88",
  flame: "#ff9450",
  week: "#ff9450",
  timer: "#ff9450",
};

const FLIGHT_MS = 640;

/** Nam's bedroom: the window with the moon, and the clock whose hands follow the story. */
function Room() {
  return (
    <>
      <svg className="nf-window" viewBox="0 0 150 210" aria-hidden="true">
        <defs>
          <linearGradient id="nf-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b3a8c" />
            <stop offset="1" stopColor="#5d7fd0" />
          </linearGradient>
          <clipPath id="nf-panes">
            <path d="M14 14h122v164H14Z" />
          </clipPath>
        </defs>
        <rect width="150" height="190" rx="8" fill="#3a4a86" />
        <path d="M14 14h122v164H14Z" fill="url(#nf-sky)" />
        <g clipPath="url(#nf-panes)">
          <g fill="#fff">
            <circle cx="34" cy="40" r="1.6" />
            <circle cx="112" cy="30" r="1.8" />
            <circle cx="58" cy="96" r="1.4" />
            <circle cx="122" cy="84" r="1.4" />
            <circle cx="90" cy="60" r="1.2" />
          </g>
          <circle className="nf-moon" data-at="" cx="75" cy="74" r="15" fill="#fff1c4" />
          <path d="M0 178v-28c20-14 34-16 52-6 16-24 44-28 58-6 12-6 26-4 40 6v34Z" fill="#16296a" />
        </g>
        <path d="M75 14v164M14 92h122" stroke="#3a4a86" strokeWidth="7" />
        <path d="M-8 188h166v12a6 6 0 0 1-6 6H-2a6 6 0 0 1-6-6Z" fill="#4a5b9c" />
      </svg>
      <svg className="nf-wall-clock" viewBox="-50 -50 100 100" aria-hidden="true">
        <circle r="48" cy="3" fill="#050b1f" fillOpacity="0.4" />
        <circle r="48" fill="#e9eeff" />
        <circle r="41" fill="#ffffff" />
        <g stroke="#24376f" strokeWidth="3.4" strokeLinecap="round">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d={i % 3 ? "M0-36v2" : "M0-36v6"} transform={`rotate(${i * 30})`} />
          ))}
          <path d="M0-37v8" transform="rotate(-60)" stroke="#f0a01c" strokeWidth="6" />
        </g>
        <path className="nf-hour" data-at="" d="M0 5v-24" stroke="#14264d" strokeWidth="5.4" strokeLinecap="round" />
        <path className="nf-minute" data-at="" d="M0 7v-37" stroke="#14264d" strokeWidth="3.6" strokeLinecap="round" />
        <circle r="4" fill="#e8492e" />
      </svg>
      <svg className="nf-blanket" viewBox="0 0 600 260" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="nf-cloth" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3d5fbe" />
            <stop offset="1" stopColor="#14265e" />
          </linearGradient>
        </defs>
        <path d="M-10 270V116C54 62 126 34 196 46c46 8 72 34 104 34s58-26 104-34c70-12 142 16 206 70v154Z" fill="url(#nf-cloth)" />
        <path d="M-10 164C70 118 130 104 196 116M610 164c-80-46-140-60-206-48M40 270c10-70 40-110 92-134M560 270c-10-70-40-110-92-134M300 80c-4 60-2 120 0 190" fill="none" stroke="#0c1a45" strokeOpacity="0.4" strokeWidth="3" />
      </svg>
    </>
  );
}

const SKIN = (
  <defs>
    <linearGradient id="nf-skin" x1="0" y1="0" x2="1" y2="0.6">
      <stop offset="0" stopColor="#f7c79e" />
      <stop offset="0.55" stopColor="#d99a72" />
      <stop offset="1" stopColor="#8a5a5c" />
    </linearGradient>
    <linearGradient id="nf-palm" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#c98a68" />
      <stop offset="1" stopColor="#7a4f58" />
    </linearGradient>
  </defs>
);

/** The hand that holds the phone: palm and wrist behind it, fingertips and thumb in front. */
const HandBehind = () => (
  <svg className="nf-hand" viewBox="-70 0 420 640" aria-hidden="true">
    {SKIN}
    <path d="M190 168c28 2 46 26 54 58 9 36 18 74 40 108 24 38 44 76 50 128l14 190H150c2-50-6-86-28-118-16-24-24-56-24-104Z" fill="url(#nf-palm)" />
    <path d="M128 548c70 26 150 22 224-14l30 130H118Z" fill="#e8eeff" />
    <path d="M130 566c70 26 150 22 226-14M133 594c72 26 152 22 230-14M136 622c72 26 154 22 234-14" fill="none" stroke="#6f8ee0" strokeWidth="8" />
  </svg>
);
const HandInFront = () => (
  <svg className="nf-hand" viewBox="-70 0 420 640" aria-hidden="true">
    <g fill="url(#nf-skin)">
      {[
        [188, 40],
        [232, 42],
        [277, 40],
        [319, 34],
      ].map(([y, h]) => (
        <g key={y}>
          <path d={`M-14 ${y + 3}h14a${h / 2 - 3} ${h / 2 - 3} 0 0 1 0 ${h - 6}h-14c-6 0-9-6-9-${h / 2 - 3}s3-${h / 2 - 3} 9-${h / 2 - 3}Z`} />
          <path d={`M-20 ${y + 8}c-4 6-4 ${h - 22} 0 ${h - 16}`} fill="none" stroke="#6d4350" strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
    </g>
    <g className="nf-thumb">
      <path d="M294 392c-24-10-42-32-58-52-18-22-40-34-62-49-19-13-34-28-32-45 2-16 19-23 36-14 25 13 48 26 67 47 24 26 40 66 49 113Z" fill="url(#nf-skin)" />
      <path d="M153 237c8-6 19-3 28 4 4 3 2 10-3 12-9 3-21 1-26-5-3-4-2-8 1-11Z" fill="#ffe6cf" fillOpacity="0.75" />
      <path d="M219 290c6 0 12-4 15-9M227 300c6-1 12-5 14-10" fill="none" stroke="#8a5a5c" strokeOpacity="0.55" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  </svg>
);

/**
 * What Nam sees all evening: the phone in one hand, the bedroom behind it, and
 * eyelids that get heavier. The student's clip flies from its card onto the screen.
 */
export default function NamView({
  night,
  begun,
  from,
}: {
  night: Night;
  begun: boolean;
  /** Where the newest clip was picked, if it came from a card. */
  from?: RefObject<DOMRect | null>;
}) {
  const { picks, stopped } = night;
  const now = picks.at(-1);
  const was = picks.at(-2);
  const over = isOver(night);
  const screen = useRef<HTMLDivElement>(null);
  const flyer = useRef<HTMLSpanElement>(null);
  const shown = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const start = from?.current;
    if (from) from.current = null;
    const node = flyer.current;
    const end = screen.current?.getBoundingClientRect();
    if (!node || !start || !end?.width || !motionAllowed() || typeof node.animate !== "function") return;
    // The flyer lies over the whole stage, exactly where the phone's screen is.
    const stage = node.offsetParent?.getBoundingClientRect() ?? end;
    Object.assign(node.style, {
      left: `${end.left - stage.left}px`,
      top: `${end.top - stage.top}px`,
      width: `${end.width}px`,
      height: `${end.height}px`,
    });
    // The card and the screen show the same picture, whole and centred, so one scale fits both.
    const scale = start.width / end.width;
    const crop = Math.max(0, (end.height - start.height / scale) / 2);
    const lift = end.height * (Number.parseFloat(getComputedStyle(node).getPropertyValue("--nf-lift")) || 0);
    const x = start.left + start.width / 2 - (end.left + end.width / 2);
    const y = start.top + start.height / 2 - (end.top + end.height / 2) + lift * scale;
    node.animate(
      [
        {
          visibility: "visible",
          transform: `translate(${x}px, ${y}px) scale(${scale})`,
          clipPath: `inset(${Math.max(0, crop - lift)}px 0px ${crop + lift}px round 28px)`,
        },
        { visibility: "visible", transform: "none", clipPath: "inset(0px 0px 0px round 24px)" },
      ],
      { duration: FLIGHT_MS, easing: "cubic-bezier(0.3, 0.6, 0.2, 1)" },
    );
    // It gives way to the same picture on the phone, under Nam's thumb.
    node.animate([{ opacity: 1 }, { opacity: 1, offset: 0.76 }, { opacity: 0 }], { duration: FLIGHT_MS });
    shown.current?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.75 }, { opacity: 1, offset: 0.76 }, { opacity: 1 }], {
      duration: FLIGHT_MS,
    });
  }, [now, from]);

  return (
    <>
      <div
        className="nf-view"
        data-tired={over ? undefined : picks.length >= 3 ? picks.length - 2 : undefined}
        data-end={over ? (stopped ? "slept" : "nodded") : undefined}
        style={{ "--nf-glow": stopped ? "#8fa9ff" : now ? GLOW[now.art] : "#9db4ff" } as CSSProperties}
        aria-hidden="true"
      >
        <Room />
        <div className="nf-hold">
          <div className="nf-phone">
            <HandBehind />
            <div className="nf-body">
              <div className="nf-screen" ref={screen}>
                {stopped ? null : now ? (
                  <span className="nf-now" key={picks.length} ref={shown}>
                    <ClipArt id={now.art} />
                    <b>{now.title}</b>
                    <i />
                  </span>
                ) : (
                  <span className="nf-first" data-begun={begun || undefined}>
                    <b data-clock="" />
                    <small>{begun ? "Đang chọn đoạn đầu tiên cho Nam" : "Nam vừa mở máy"}</small>
                  </span>
                )}
                {!stopped && was && (
                  <span className="nf-was" key={`was${picks.length}`}>
                    <ClipArt id={was.art} />
                  </span>
                )}
                {!stopped && now && <span className="nf-bar" data-clock="" />}
              </div>
            </div>
            <span className="nf-swipe" key={`swipe${picks.length}`} data-on={picks.length ? "" : undefined}>
              <HandInFront />
            </span>
          </div>
        </div>
        <span className="nf-lids" />
      </div>
      {from && now && !stopped && (
        <span className="nf-fly" key={`fly${picks.length}`} ref={flyer} aria-hidden="true">
          <ClipArt id={now.art} />
        </span>
      )}
    </>
  );
}

/** The evening as one strip: every clip as wide as the minutes it took, and the line Nam meant to stop at. */
const UNTIL = 24 * 60;
const along = (minutes: number) => `${(((minutes - OPENED) / (UNTIL - OPENED)) * 100).toFixed(2)}%`;

export function NightStrip({ night }: { night: Night }) {
  let at = OPENED;
  return (
    <div className="nf-strip" data-buddy-avoid="" aria-hidden="true">
      <span className="nf-reel">
        <span className="nf-film" data-at="">
          {night.picks.map((one, i) => {
            const left = along(at);
            at += one.minutes;
            return (
              <span key={i} style={{ left, width: `calc(${along(OPENED + one.minutes)} - 3px)` }}>
                <ClipArt id={one.art} />
              </span>
            );
          })}
        </span>
      </span>
      <span className="nf-bed" style={{ left: along(BEDTIME) }}>
        22:00, giờ Nam định ngủ
      </span>
      <span className="nf-hours">
        <span style={{ left: 0 }}>21:40</span>
        <span style={{ left: along(23 * 60) }}>23:00</span>
        <span style={{ left: "100%" }}>24:00</span>
      </span>
    </div>
  );
}
