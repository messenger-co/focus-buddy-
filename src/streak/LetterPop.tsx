import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, X } from "lucide-react";
import { motionAllowed } from "../foundation/motion";
import { useModalFocus } from "../ui/useModalFocus";
import { letterDay } from "./letterDay";
import type { Letter } from "./server";
import "./letter-pop.css";

/** How long a letter takes to go away; the style sheet has the same time. */
const AWAY_MS = 260;

/**
 * A letter from the teacher, over whatever page is open: the envelope comes up, the seal gives way,
 * the flap swings open and the sheet slides out. With several waiting, the next one follows.
 */
export default function LetterPop({
  letter,
  more = 0,
  preview = false,
  onDone,
}: {
  letter: Letter;
  /** How many wait behind this one. */
  more?: number;
  /** A teacher looks at what the class will see. */
  preview?: boolean;
  onDone: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState("");
  const leaving = away === letter.id;
  const done = () => {
    if (leaving) return;
    if (!motionAllowed()) return onDone(letter.id);
    setAway(letter.id);
    window.setTimeout(() => onDone(letter.id), AWAY_MS);
  };
  useModalFocus(box, done);
  // Above the whole site, also when it is opened from inside a page.
  return createPortal(
    <div className="lx" data-away={(leaving && !more) || undefined}>
      <div
        ref={box}
        className="lx-box"
        role="dialog"
        aria-modal="true"
        aria-label={`Thư của ${letter.from}`}
        tabIndex={-1}
      >
        <button type="button" className="lx-x" aria-label="Cất thư" onClick={done}>
          <X size={24} aria-hidden="true" />
        </button>
        <div key={letter.id} className="lx-letter" data-away={leaving || undefined}>
          <article className="lx-sheet" data-ground="paper">
            <header>
              <p>
                {letter.mine ? "Gửi riêng em" : `Gửi lớp ${letter.class}`}
              </p>
              <time dateTime={letter.at}>{letterDay(letter.at)}</time>
            </header>
            <div className="lx-words" tabIndex={0}>
              {letter.body}
            </div>
            <p className="lx-from">
              <small>Thầy cô của em</small>
              <strong>{letter.from}</strong>
            </p>
          </article>
          <div className="lx-env" aria-hidden="true">
            <span className="lx-in" />
            <svg className="lx-flap" viewBox="0 0 520 150" preserveAspectRatio="none">
              <path className="lx-flap-in" d="M8 0h504c7 0 9 7 3 11L280 142c-12 7-28 7-40 0L5 11C-1 7 1 0 8 0Z" />
              <path className="lx-flap-out" d="M8 0h504c7 0 9 7 3 11L280 142c-12 7-28 7-40 0L5 11C-1 7 1 0 8 0Z" />
            </svg>
            <svg className="lx-front" viewBox="0 0 520 220" preserveAspectRatio="none">
              <path d="M0 8 250 118c6 3 14 3 20 0L520 8v204a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8Z" fill="#fbf3e2" />
              <path d="M0 214 232 108c17-8 39-8 56 0l232 106a8 8 0 0 1-8 6H8a8 8 0 0 1-8-6Z" fill="#f1e4c8" />
              <path d="M0 214 232 108c17-8 39-8 56 0l232 106" fill="none" stroke="#8a6a34" strokeOpacity="0.3" strokeWidth="1.5" />
            </svg>
            <span className="lx-edge" />
            <svg className="lx-seal" viewBox="0 0 80 80">
              <path d="M40 3c7 0 9 5 15 7s11-1 15 4 1 11 4 16 6 8 5 14-6 7-8 12-1 12-6 15-11 1-16 3-6 6-12 5-7-6-12-8-12 0-15-5 0-11-2-16-6-7-5-13 5-8 7-13 0-12 4-15 11 0 15-2 5-4 11-4Z" fill="#ffbf3c" />
              <circle cx="40" cy="40" r="25" fill="none" stroke="#b97608" strokeOpacity="0.55" strokeWidth="2.5" />
              <path d="M27 33h26v17a3 3 0 0 1-3 3H30a3 3 0 0 1-3-3Zm0 1 13 11 13-11" fill="none" stroke="#7a4b00" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
          </div>
        </div>
        <div className="lx-do">
          <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={done}>
            {preview ? "Đóng bản xem trước" : more ? "Đọc thư tiếp theo" : "Cất thư"}
            {more > 0 && !preview && <ArrowRight size={19} className="ui-go" aria-hidden="true" />}
          </button>
          <p>{preview ? "Học sinh thấy đúng như thế này." : "Thư được giữ ở Bảng xếp hạng, mục “Lớp của em”."}</p>
        </div>
      </div>
    </div>,
    document.querySelector(".app") ?? document.body,
  );
}
