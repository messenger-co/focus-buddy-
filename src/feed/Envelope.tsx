import { useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import BrandMark from "../shell/BrandMark";
import { dmy } from "../research/labels";

/** The paints of the envelope. One envelope is on the page at a time, so the names are shared. */
const Paints = () => (
  <svg className="lt-paints" width="0" height="0">
    <defs>
      <linearGradient id="lt-p-flap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fffaf0" />
        <stop offset="1" stopColor="#f0e1c2" />
      </linearGradient>
      <linearGradient id="lt-p-side" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f5ead2" />
        <stop offset="1" stopColor="#e2d0a8" />
      </linearGradient>
      <linearGradient id="lt-p-low" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fdf6e7" />
        <stop offset="1" stopColor="#efe0c0" />
      </linearGradient>
      <linearGradient id="lt-p-lining" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#16296a" />
        <stop offset="1" stopColor="#2b4fae" />
      </linearGradient>
      <pattern id="lt-p-kernels" width="34" height="34" patternUnits="userSpaceOnUse">
        <g fill="#ffcf6e" fillOpacity="0.62">
          <circle cx="8" cy="8" r="2.4" />
          <circle cx="11.5" cy="7" r="1.9" />
          <circle cx="10" cy="10.5" r="1.9" />
          <circle cx="25" cy="25" r="2.4" />
          <circle cx="28.5" cy="24" r="1.9" />
          <circle cx="27" cy="27.5" r="1.9" />
        </g>
      </pattern>
      <radialGradient id="lt-p-wax" cx="0.62" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffdf8c" />
        <stop offset="0.5" stopColor="#ffbf3c" />
        <stop offset="1" stopColor="#dd8f0f" />
      </radialGradient>
    </defs>
  </svg>
);

/** The parts every pose shares, back to front: the inside, the flap, (paper), the pocket. */
const Flap = () => (
  <svg className="lt-flap" viewBox="0 0 560 164" preserveAspectRatio="none">
    <path className="lt-out" d="M10 0h540c8 0 9 8 3 12L304 146c-14 10-34 10-48 0L7 12C1 8 2 0 10 0Z" />
    <g className="lt-lining">
      <path d="M10 0h540c8 0 9 8 3 12L304 146c-14 10-34 10-48 0L7 12C1 8 2 0 10 0Z" fill="#efe0c0" />
      <path d="M34 0H526L300 130c-12 8-28 8-40 0Z" fill="url(#lt-p-lining)" />
      <path d="M34 0H526L300 130c-12 8-28 8-40 0Z" fill="url(#lt-p-kernels)" />
    </g>
  </svg>
);
const Pocket = () => (
  <svg className="lt-pocket" viewBox="0 0 560 268" preserveAspectRatio="none">
    <path className="lt-side" d="M0 14 300 164 0 268Z" />
    <path className="lt-side" d="M560 14 260 164l300 104Z" />
    <path className="lt-fold" d="M0 262 258 136c14-8 30-8 44 0l258 126v6H0Z" />
    <path className="lt-low" d="M0 268 258 140c14-8 30-8 44 0l258 128Z" />
  </svg>
);
/** Gold wax with a popped kernel pressed into it. */
const Wax = () => (
  <svg viewBox="0 0 100 100">
    <path
      className="lt-wax"
      d="M50 4c8 0 11 6 18 8s14-1 19 5 2 13 5 19 9 9 8 16-7 10-9 16-1 14-7 18-13 1-19 4-9 8-16 7-9-7-15-9-14 0-18-6 0-13-3-19-9-8-9-15 6-10 8-16 0-14 5-18 13-1 18-4 8-6 15-6Z"
    />
    <circle className="lt-wax-ring" cx="50" cy="50" r="32" />
    <path className="lt-wax-shine" d="M31 28c7-8 17-12 28-11M76 38c3 6 4 12 3 19" />
    <g className="lt-wax-kernel">
      <circle cx="50" cy="51" r="9" />
      <circle cx="42" cy="45" r="7.5" />
      <circle cx="53.5" cy="41.5" r="7.3" />
      <circle cx="60" cy="50.5" r="6.5" />
      <circle cx="53.7" cy="59" r="6.8" />
      <circle cx="42.5" cy="57" r="6.3" />
    </g>
  </svg>
);

/** What lies ready on the desk: a pen, a stick of gold wax and the brass stamp for the seal. */
export function SealKit() {
  return (
    <svg className="lt-kit" viewBox="0 0 330 150" aria-hidden="true">
      <defs>
        <linearGradient id="lt-k-pen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b84f0" />
          <stop offset="0.35" stopColor="#24429a" />
          <stop offset="1" stopColor="#0b1a4a" />
        </linearGradient>
        <linearGradient id="lt-k-brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0bd" />
          <stop offset="0.4" stopColor="#f2b63d" />
          <stop offset="1" stopColor="#99600c" />
        </linearGradient>
        <linearGradient id="lt-k-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d98d4c" />
          <stop offset="0.45" stopColor="#9b5423" />
          <stop offset="1" stopColor="#4a2008" />
        </linearGradient>
      </defs>
      <g className="lt-kit-pen">
        <g transform="translate(8 46) rotate(-8)">
          <path d="M9-9h66V9H9C3 9 0 5 0 0s3-9 9-9Z" fill="url(#lt-k-pen)" />
          <path d="M75-10h7v20h-7Z" fill="url(#lt-k-brass)" />
          <path d="M14-12.5h50c2.500 0 2.5 4 0 4H14Z" fill="url(#lt-k-brass)" />
          <path d="M82-8.5h54L152-6v12l-16 2.5H82Z" fill="url(#lt-k-pen)" />
          <path d="M152-6.5h4v13h-4Z" fill="url(#lt-k-brass)" />
          <path d="M156-5.5 184-1.5c2.500.5 2.5 2.5 0 3L156 5.5Z" fill="url(#lt-k-brass)" />
          <path d="M166 0h18" stroke="#6b430a" strokeWidth="0.9" />
        </g>
      </g>
      <g className="lt-kit-wax">
        <g transform="translate(206 122) rotate(-31)">
          <rect y="-9" width="96" height="18" rx="4" fill="url(#lt-k-brass)" />
          <path d="M84-9h13c7 1 9 5 13 9s1 9-6 9H84Z" fill="#e39a16" />
          <path d="M8-5.5h68" stroke="#fff6d6" strokeOpacity="0.7" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      </g>
      <g className="lt-kit-stamp">
        <g transform="translate(26 116) rotate(5)">
          <path d="M0 0c0-14 10-19 22-18 10 1 13 8 22 8s15-6 28-6 22 5 30 5V11c-8 0-17 5-30 5S53 10 44 10s-12 7-22 8C10 19 0 14 0 0Z" fill="url(#lt-k-wood)" />
          <path d="M8-8c5-6 13-6 18-2" fill="none" stroke="#ffe0b8" strokeOpacity="0.6" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M102-13h12v26h-12Z" fill="url(#lt-k-brass)" />
          <path d="M114-17h9c4 0 6 2 6 5v24c0 3-2 5-6 5h-9Z" fill="url(#lt-k-brass)" />
          <path d="M129-14c5 0 7 3 7 6V8c0 3-2 6-7 6Z" fill="#c4861a" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Paper standing in an open envelope: it is written on there, and read there
 * when the 49 days are over. With `broken` the golden seal cracks off first.
 */
export function OpenEnvelope({ broken = false, children }: { broken?: boolean; children: ReactNode }) {
  return (
    <div className="lt-object" data-pose="open" data-broken={broken || undefined}>
      <div className="lt-paper" data-ground="paper">
        {children}
      </div>
      <div className="lt-env" aria-hidden="true">
        <Paints />
        <span className="lt-in" />
        <Flap />
        <Pocket />
        {broken && (
          <>
            <span className="lt-seal lt-half">
              <Wax />
            </span>
            <span className="lt-seal lt-half">
              <Wax />
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * The letter in its envelope. It leans towards the mouse and turns over when
 * pressed; on the day it opens, pressing it opens it. With `fresh` the paper
 * slides in, the flap closes and the brass stamp comes down on the wax.
 */
export function SealedEnvelope({
  writtenOn,
  openOn,
  due,
  fresh,
  onOpen,
}: {
  writtenOn: string;
  openOn: string;
  due: boolean;
  /** The sheet as it stood a moment ago: its height and words. */
  fresh: { height: number; text: string } | null;
  onOpen: () => void;
}) {
  const [turned, setTurned] = useState(false);
  const lean = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--ry", `${(((event.clientX - box.left) / box.width - 0.5) * 16).toFixed(1)}deg`);
    event.currentTarget.style.setProperty("--rx", `${((0.5 - (event.clientY - box.top) / box.height) * 14).toFixed(1)}deg`);
  };
  return (
    <div className="lt-object" data-pose="sealed" data-due={due || undefined} data-fresh={fresh ? "" : undefined}>
      <button
        type="button"
        className="lt-turn"
        aria-label={due ? "Mở phong thư" : "Lật phong thư"}
        aria-pressed={due ? undefined : turned}
        onPointerMove={lean}
        onPointerLeave={(event) => {
          event.currentTarget.style.removeProperty("--rx");
          event.currentTarget.style.removeProperty("--ry");
        }}
        onClick={due ? onOpen : () => setTurned((t) => !t)}
      >
        <span className="lt-card" aria-hidden="true">
          <span className="lt-env lt-face">
            <Paints />
            <span className="lt-in" />
            {fresh && (
              <span className="lt-ghost" style={{ "--h": `${fresh.height}px` } as CSSProperties}>
                <b>Gửi mình của 7 tuần sau,</b>
                {fresh.text}
              </span>
            )}
            <Pocket />
            <Flap />
            <span className="lt-seal">
              <Wax />
            </span>
            {fresh && <i className="lt-press" />}
          </span>
          <span className="lt-env lt-face lt-address">
            <span className="lt-stamp">
              <BrandMark size={40} />
              <b>7 tuần</b>
            </span>
            <span className="lt-postmark">
              <svg viewBox="0 0 120 60">
                <circle cx="30" cy="30" r="26" />
                <circle cx="30" cy="30" r="19" />
                <path d="M62 14c8-6 14 6 22 0s14 6 22 0M62 26c8-6 14 6 22 0s14 6 22 0M62 38c8-6 14 6 22 0s14 6 22 0M62 50c8-6 14 6 22 0s14 6 22 0" />
              </svg>
              <i>{dmy(writtenOn).slice(0, 5)}</i>
            </span>
            <span className="lt-to">
              <small>Gửi</small>
              <strong>Mình của ngày {dmy(openOn)}</strong>
              <small>Từ mình của ngày {dmy(writtenOn)}</small>
            </span>
          </span>
        </span>
      </button>
      <p className="lt-hint">{due ? "Chạm vào phong thư để mở" : "Chạm để lật phong thư"}</p>
    </div>
  );
}
