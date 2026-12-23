import { Fragment, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, Pencil } from "lucide-react";
import { motionAllowed } from "../foundation/motion";
import type { FocusSession } from "../state";
import { dropOpenLine, keepOpenLine, leftWhen, OPEN_LINE_MAX, useOpenLine, type OpenLine } from "./openLine";
import "./open-line.css";

/** The pen writes this many pixels in a second, and waits this long before the first word. */
const PACE = 300;
const LIFT_MS = 70;
const START_MS = 550;

/** As it lies in a right hand: from the tip down to the right, clear of the words. */
function Pen() {
  return (
    <svg className="ol-pen" viewBox="0 0 84 62" aria-hidden="true">
      <g transform="translate(2 2) rotate(33)">
        <path d="M0 0 17-5.5V5.5Z" fill="#f0b23c" />
        <path d="M4 0H15" stroke="#8a5a0a" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M17-6.5H31V6.5H17Z" fill="#14264d" />
        <path d="M31-7.2H35V7.2H31Z" fill="#ffcf5c" />
        <path d="M35-7.5H84A7.5 7.5 0 0 1 84 7.5H35Z" fill="#2554d8" />
        <path d="M39-3.8H82" stroke="#fff" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * The unfinished sentence on a page of a school notebook, with the pen lying where it
 * stopped. With `write` the pen first writes the words out again, then waits.
 */
export function OpenWords({ words, write = false }: { words: string; write?: boolean }) {
  const page = useRef<HTMLParagraphElement>(null);
  const list = words.replace(/(\.{3}|…)$/, "").trim().split(" ");
  useLayoutEffect(() => {
    const box = page.current;
    if (!box || !write || !motionAllowed()) return;
    const pen = box.querySelector(".ol-pen")!;
    const dots = box.querySelector(".ol-dots")!;
    const end = box.querySelector(".ol-end")!.getBoundingClientRect();
    const running: Animation[] = [];
    const path: { at: number; x: number; y: number }[] = [];
    let at = START_MS;
    for (const word of box.querySelectorAll(".ol-word")) {
      const { left, right, bottom, width } = word.getBoundingClientRect();
      const took = (width / PACE) * 1000;
      const strokes = Math.max(2, Math.round(width / 9));
      for (let i = 0; i <= strokes; i++)
        path.push({ at: at + (took * i) / strokes, x: left + ((right - left) * i) / strokes - end.left, y: bottom - end.bottom - (i % 2) * 4 });
      running.push(
        word.animate([{ clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% -6% -20% 0)" }], {
          delay: at,
          duration: took,
          fill: "backwards",
        }),
      );
      at += took + LIFT_MS;
    }
    running.push(
      dots.animate([{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }], { duration: at }),
      pen.animate(
        [
          { translate: `${path[0].x}px ${path[0].y}px`, offset: 0 },
          ...path.map((p) => ({ translate: `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`, offset: p.at / at })),
          { translate: "0px 0px", offset: 1 },
        ],
        { duration: at },
      ),
    );
    return () => running.forEach((one) => one.cancel());
  }, [words, write]);
  return (
    <p className="ol-page" data-ground="paper" ref={page}>
      {list.map((word, i) => {
        const last = i === list.length - 1;
        return (
          <Fragment key={i}>
            {i > 0 && " "}
            <span className={last ? "ol-last" : undefined}>
              <span className="ol-word">{word}</span>
              {last && (
                <span className="ol-end">
                  <span className="ol-dots">…</span>
                  <Pen />
                </span>
              )}
            </span>
          </Fragment>
        );
      })}
    </p>
  );
}

/** At the end of the 20 minutes: leave the sentence open and keep its first words. */
export function LeaveLine({
  session,
  title,
  onAllDone,
}: {
  session: FocusSession;
  title: string;
  /** Nothing is left unfinished this time. */
  onAllDone: () => void;
}) {
  const line = useOpenLine();
  const kept = line?.session === session.id ? line : null;
  const [editing, setEditing] = useState(false);
  const [words, setWords] = useState(kept?.words ?? "");
  const [blocked, setBlocked] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);

  const keep = (e: FormEvent) => {
    e.preventDefault();
    if (!words.trim()) return field.current?.focus();
    const saved = keepOpenLine(words, session, title);
    setBlocked(!saved);
    if (saved) setEditing(false);
  };

  if (kept && !editing)
    return (
      <section className="ol" data-kept="" aria-labelledby="ol-kept">
        <div className="ol-text">
          <h2 id="ol-kept" className="ui-h3">
            Để dành rồi
          </h2>
          <p className="ui-p" role="status">
            Phiên sau mở ra đúng câu này, em viết tiếp luôn.
          </p>
        </div>
        <OpenWords words={kept.words} write />
        <button
          type="button"
          className="ui-link"
          onClick={() => {
            setWords(kept.words);
            setEditing(true);
            window.requestAnimationFrame(() => field.current?.focus());
          }}
        >
          <Pencil size={16} aria-hidden="true" />
          Sửa lại
        </button>
      </section>
    );

  return (
    <section className="ol" aria-labelledby="ol-ask">
      <div className="ol-text">
        <h2 id="ol-ask" className="ui-h3">
          Câu đang viết dở, cứ để dở
        </h2>
        <p className="ui-p">Đừng viết nốt. Gõ lại mấy chữ đầu của câu đó, phiên sau sẽ mở ra đúng chỗ này.</p>
      </div>
      <form onSubmit={keep}>
        <textarea
          ref={field}
          className="ol-page ol-write ui-bare"
          data-ground="paper"
          aria-label="Mấy chữ đầu của câu em đang viết dở"
          placeholder="Ví dụ: Em nghĩ nhân vật buồn vì"
          rows={2}
          maxLength={OPEN_LINE_MAX}
          value={words}
          onChange={(e) => setWords(e.target.value.replace(/\n/g, " "))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.form?.requestSubmit();
          }}
        />
        <div className="ui-actions">
          <button type="submit" className="ui-btn" data-kind="gold">
            <Check size={18} aria-hidden="true" />
            Để dành câu này
          </button>
          <button type="button" className="ui-btn" data-kind="line" onClick={onAllDone}>
            Em viết xong rồi
          </button>
        </div>
        <p className="ui-small" role={blocked ? "alert" : undefined}>
          {blocked
            ? "Trình duyệt không cho lưu, nên câu này chưa được để dành. Em ghi nó lên đầu tờ giấy nhé."
            : "Chỉ lưu trên máy này, không gửi đi đâu."}
        </p>
      </form>
    </section>
  );
}

/** The next session opens here: the pen writes the sentence out again and stops where the student stopped. */
export function PickUpLine({
  line,
  now,
  action,
  busy = false,
  onGoOn,
}: {
  line: OpenLine;
  now: number;
  /** What going on does here: start the clock, or take the same task. */
  action: string;
  busy?: boolean;
  onGoOn: () => void;
}) {
  return (
    <section className="ol ol-band" data-tone="golden" aria-labelledby="ol-again">
      <div className="ol-text">
        <h2 id="ol-again" className="ui-h2">
          {leftWhen(line, now)} em dừng bút ở đây
        </h2>
        <p className="ui-p">{line.title ? `Bài: ${line.title}.` : "Viết nốt câu này là vào bài luôn."}</p>
        <div className="ui-actions" data-buddy-avoid="">
          <button type="button" className="ui-btn" data-kind="gold" data-size="lg" disabled={busy} onClick={onGoOn}>
            {action}
            <ArrowRight size={20} className="ui-go" aria-hidden="true" />
          </button>
          <button type="button" className="ui-btn" data-kind="line" onClick={dropOpenLine}>
            Câu này xong rồi
          </button>
        </div>
      </div>
      <OpenWords words={line.words} write />
    </section>
  );
}
