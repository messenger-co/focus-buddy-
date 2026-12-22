import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Shuffle, X } from "lucide-react";
import { motionAllowed } from "../foundation/motion";
import { useDialogFocus } from "../foundation/useDialogFocus";
import CardArt from "./CardArt";
import { CHALLENGES, type FocusChallenge } from "./challenges";
import { topicText, type ScoreMap } from "./run";

const FLIP_MS = 640;

function Front({ card, best }: { card: FocusChallenge; best?: number }) {
  return (
    <>
      <CardArt id={card.id} />
      <span className="ch-name">
        <strong>{card.title}</strong>
        <span>{topicText(card.topic)}</span>
        {best !== undefined && <span className="ui-chip">{`Cao nhất ${best}/10`}</span>}
      </span>
    </>
  );
}

/** The transform that puts the open card exactly over its place on the wall, face up. */
const onTheWall = (home: DOMRect, open: DOMRect) =>
  `perspective(1700px) translate(${home.left + home.width / 2 - open.left - open.width / 2}px, ${home.top + home.height / 2 - open.top - open.height / 2}px) scale(${home.width / open.width}, ${home.height / open.height}) rotateY(-180deg)`;
const IN_HAND = "perspective(1700px) translate(0, 0) scale(1, 1) rotateY(0deg)";

/** A card taken from the wall: it turns over on the way to the middle of the screen, and back on the way home. */
function OpenCard({
  card,
  best,
  home,
  close,
  start,
}: {
  card: FocusChallenge;
  best?: number;
  home: () => DOMRect | undefined;
  close: () => void;
  start: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const begin = useRef<HTMLButtonElement>(null);
  const leaving = useRef(false);
  useDialogFocus(dialog, { initial: begin });

  useLayoutEffect(() => {
    const el = sheet.current;
    const from = home();
    if (!el || !from?.width || !motionAllowed() || !el.animate) return;
    const to = el.getBoundingClientRect();
    if (front.current)
      Object.assign(front.current.style, {
        width: `${from.width}px`,
        height: `${from.height}px`,
        transform: `scale(${to.width / from.width}, ${to.height / from.height})`,
      });
    const turn = el.animate([{ transform: onTheWall(from, to) }, { transform: IN_HAND }], {
      duration: FLIP_MS,
      easing: "cubic-bezier(0.3, 0.75, 0.2, 1)",
    });
    return () => turn.cancel();
  }, [home]);

  const back = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    const el = sheet.current;
    const to = home();
    if (!el || !to?.width || !motionAllowed() || !el.animate) {
      close();
      return;
    }
    dialog.current?.setAttribute("data-leaving", "");
    const turn = el.animate([{ transform: IN_HAND }, { transform: onTheWall(to, el.getBoundingClientRect()) }], {
      duration: FLIP_MS * 0.72,
      easing: "cubic-bezier(0.4, 0, 0.3, 1)",
      fill: "forwards",
    });
    turn.onfinish = close;
  }, [close, home]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") back();
    };
    document.addEventListener("keydown", onKey);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = old;
    };
  }, [back]);

  return createPortal(
    <div
      ref={dialog}
      className="ch-over-all"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ch-open"
      onMouseDown={(event) => event.target === event.currentTarget && back()}
    >
      <div ref={sheet} className="ch-open">
        <div className="ch-open-front" aria-hidden="true">
          <div ref={front} className="ch-front">
            <Front card={card} best={best} />
          </div>
        </div>
        <div className="ch-open-back" data-live="">
          <CardArt id={card.id} />
          <div className="ch-open-text">
            <h2 id="ch-open" className="ui-h3">
              {card.title}
            </h2>
            <p>{card.scenario}</p>
            <button ref={begin} type="button" className="ui-btn" data-size="lg" onClick={start}>
              {best === undefined ? "Bắt đầu 20 phút" : "Làm lại 20 phút"}
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </button>
          </div>
          <button type="button" className="ch-shut" aria-label="Đóng thẻ" onClick={back}>
            <X size={21} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>,
    document.querySelector(".app") ?? document.body,
  );
}

/** All eleven cards, face up. Pressing one takes it off the wall and turns it over. */
export default function Wall({
  scores,
  start,
  draw,
}: {
  scores: ScoreMap;
  start: (id: string) => void;
  draw: () => void;
}) {
  const [open, setOpen] = useState<FocusChallenge | null>(null);
  const places = useRef(new Map<string, HTMLButtonElement>());
  const home = useCallback(() => (open ? places.current.get(open.id)?.getBoundingClientRect() : undefined), [open]);
  const close = useCallback(() => setOpen(null), []);
  return (
    <>
      <ul className="ch-wall">
        {CHALLENGES.map((card, i) => (
          <li key={card.id} data-reveal="open" data-out={open === card || undefined} style={{ "--c": i % 4 } as CSSProperties}>
            <button
              type="button"
              className="ch-front"
              aria-haspopup="dialog"
              ref={(el) => {
                if (el) places.current.set(card.id, el);
              }}
              onClick={() => setOpen(card)}
            >
              <Front card={card} best={scores[card.id]?.best} />
            </button>
          </li>
        ))}
        <li data-reveal="open" style={{ "--c": 3 } as CSSProperties}>
          <button type="button" className="ch-front ch-blind" onClick={draw}>
            <span className="ch-backs" aria-hidden="true">
              <i />
              <i />
              <i>
                <Shuffle size={34} />
              </i>
            </span>
            <span className="ch-name">
              <strong>Chưa biết chọn thẻ nào?</strong>
              <span>Để app rút giúp em</span>
            </span>
          </button>
        </li>
      </ul>
      {open && (
        <OpenCard card={open} best={scores[open.id]?.best} home={home} close={close} start={() => start(open.id)} />
      )}
    </>
  );
}
