import { useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import BrandMark from "../shell/BrandMark";
import { dmy } from "../research/labels";

/** The parts every pose shares, back to front: the inside, the flap, (paper), the pocket. */
const Flap = () => (
  <svg className="lt-flap" viewBox="0 0 560 164" preserveAspectRatio="none">
    <path d="M10 0h540c8 0 9 8 3 12L304 146c-14 10-34 10-48 0L7 12C1 8 2 0 10 0Z" />
  </svg>
);
const Pocket = () => (
  <svg className="lt-pocket" viewBox="0 0 560 268" preserveAspectRatio="none">
    <path className="lt-side" d="M0 14 300 164 0 268Z" />
    <path className="lt-side" d="M560 14 260 164l300 104Z" />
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
    <g className="lt-wax-kernel">
      <circle cx="50" cy="51" r="9" />
      <circle cx="42" cy="45" r="7.500" />
      <circle cx="53.500" cy="41.500" r="7.300" />
      <circle cx="60" cy="50.500" r="6.500" />
      <circle cx="53.700" cy="59" r="6.800" />
      <circle cx="42.500" cy="57" r="6.300" />
    </g>
  </svg>
);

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
 * slides in, the flap closes and the seal comes down.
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
