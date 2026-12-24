import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import CardArt from "../challenges/CardArt";
import RuleArt from "../family/RuleArt";
import { motionAllowed } from "../foundation/motion";
import TaskArt from "../golden/TaskArt";
import { textOf } from "../golden/taskBank";
import { REPORTED_SAMPLE } from "../research/findings";
import { weekdayShort } from "../research/labels";
import Lantern from "../research/Lantern";
import type { ResearchData } from "../research/store";
import { buildFeed, FEED_SEEN_KEY, FEED_SIZE, vnDay, type FeedCard } from "./feed";
import { URGE_SOS_PATH } from "./paths";
import "./feed.css";

const percent = (n: number) => `${n.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`;

function readSeen(): string | null {
  try {
    return localStorage.getItem(FEED_SEEN_KEY);
  } catch {
    return null;
  }
}
function writeSeen(day: string) {
  try {
    localStorage.setItem(FEED_SEEN_KEY, day);
  } catch {
    /* Private mode or blocked storage: the feed simply opens again next visit. */
  }
}

/** The colour of each kind of card, as on the page it leads to. */
const TONES: Record<FeedCard["kind"], string | undefined> = {
  week: undefined,
  finding: "trace",
  task: "golden",
  challenge: "detox",
  rule: "family",
};

/** Seven paper lotuses on the river, lit on the days with a session. The text beside them says the total. */
function Days({ days }: { days: readonly { date: string; sessions: number }[] }) {
  return (
    <span className="ff-river" aria-hidden="true">
      <svg viewBox="0 0 300 120" preserveAspectRatio="xMidYMax slice">
        <circle cx="236" cy="34" r="17" fill="#ffefc4" />
        <path d="M-300 120V96c40-4 52-40 84-42 34-2 44 34 70 34 28 0 36-50 74-52 34-2 42 40 72 42 26 2 40-34 72-34 34 0 40 38 70 38 32 0 44-46 78-46 36 0 44 44 74 46 30 2 44-28 76-24v62Z" fill="#23418f" />
        <path d="M-300 120v-10c60-2 76-26 116-26 38 0 52 24 92 24 36 0 50-34 88-34 36 0 48 30 84 32 40 2 58-20 96-20 34 0 48 18 82 18 40 0 60-22 100-18v34Z" fill="#17306f" />
      </svg>
      <span className="ff-days">
        {days.map((d, i) => (
          <span key={d.date} data-on={d.sessions ? "" : undefined} style={{ "--n": i } as CSSProperties}>
            <i>
              <Lantern share={d.sessions ? 1 : null} />
              {d.sessions > 1 && <b>{d.sessions}</b>}
            </i>
            {weekdayShort(d.date)}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Two columns out of a hundred: the same share before and after the seven weeks. */
function Shares({ before, after }: { before: number; after: number }) {
  return (
    <p className="ff-figure">
      <span style={{ "--v": before / 100 } as CSSProperties}>
        <i aria-hidden="true" />
        <strong>{percent(before)}</strong> Trước tác động
      </span>
      <span style={{ "--v": after / 100 } as CSSProperties}>
        <i aria-hidden="true" />
        <strong>{percent(after)}</strong> Sau 7 tuần
      </span>
    </p>
  );
}

function CardPicture({ card }: { card: FeedCard }) {
  switch (card.kind) {
    case "week":
      return <Days days={card.days} />;
    case "finding":
      return <Shares before={card.before} after={card.after} />;
    case "task":
      return <TaskArt id={card.task.id} className="ff-art" />;
    case "challenge":
      return <CardArt id={card.challenge.id} className="ff-art" />;
    case "rule":
      return <RuleArt rule={card.text} />;
  }
}

function CardText({ card }: { card: FeedCard }) {
  const go = (to: string, label: string, mission?: string) => (
    <Link className="ui-btn" data-kind={card.kind === "week" ? undefined : "tone"} data-size="sm" to={to} state={mission && { mission }} draggable={false}>
      {label}
      <ArrowRight size={18} className="ui-go" aria-hidden="true" />
    </Link>
  );
  switch (card.kind) {
    case "week":
      if (!card.joined)
        return (
          <>
            <h3>7 ngày qua của em</h3>
            <p>Số phiên và số phút của em sẽ hiện ở đây khi em tham gia nghiên cứu. Mọi số liệu chỉ lưu trên máy này.</p>
            <small>Từ hồ sơ nghiên cứu trên máy này</small>
            {go("/nghien-cuu#tham-gia", "Tìm hiểu và tham gia")}
          </>
        );
      if (!card.sessions)
        return (
          <>
            <h3>7 ngày qua: chưa có phiên nào</h3>
            <p>Mỗi ngày có phiên sẽ thắp một chiếc đèn hoa. Một phiên chỉ cần 20 phút làm bài trên giấy, điện thoại úp xuống hoặc để xa.</p>
            <small>Từ hồ sơ nghiên cứu trên máy này</small>
            {go("/tap-trung-vang", "Bắt đầu 20 phút")}
          </>
        );
      return (
        <>
          <h3>
            7 ngày qua: {card.sessions} phiên, {card.minutes} phút tập trung
          </h3>
          <p>
            {card.urges === null
              ? "Em chưa đếm số lần muốn cầm điện thoại ở phiên nào."
              : `Em đếm được ${card.urges} lần muốn cầm điện thoại trong ${card.urgeSessions} phiên có đếm.`}
          </p>
          <small>Từ hồ sơ nghiên cứu trên máy này. Đèn sáng là ngày có phiên.</small>
          {go("/hanh-trinh", "Xem tiến trình của em")}
        </>
      );
    case "finding":
      return (
        <>
          <h3>{card.label}</h3>
          <p>Tỉ lệ học sinh trước và sau 7 tuần thực hiện các giải pháp.</p>
          <small>{REPORTED_SAMPLE}</small>
          {go("/gioi-thieu-du-an", "Xem đề tài và kết quả")}
        </>
      );
    case "task":
      return (
        <>
          <h3>{textOf(card.task.title)}</h3>
          <ol>
            {card.task.steps.map((step) => (
              <li key={textOf(step)}>{textOf(step)}</li>
            ))}
          </ol>
          <small>Bài luyện thêm của ứng dụng, nhóm nghiên cứu chưa duyệt</small>
          {go("/tap-trung-vang", "Làm bài này trong 20 phút", card.task.id)}
        </>
      );
    case "challenge":
      return (
        <>
          <h3>{card.challenge.title}</h3>
          <p>{card.challenge.scenario}</p>
          <small>Tình huống số {card.number} của nhóm nghiên cứu</small>
          {go("/thu-thach", "Mở 20 phút thử thách")}
        </>
      );
    case "rule":
      return (
        <>
          <h3>{card.text}</h3>
          <p>Hôm nay nhà em đã làm được điều này chưa?</p>
          <small>{card.keep ? "Điều nên làm" : "Điều không nên làm"} trong Quy tắc gia đình số của đề tài</small>
          {go("/ba-nha-dong-hanh#quy-tac", "Xem Quy tắc gia đình số")}
        </>
      );
  }
}

/** The golden thread tied round the day's five cards. */
const Tie = () => (
  <span className="ff-tie" aria-hidden="true">
    <i />
    <i />
    <svg viewBox="-46 -32 92 64">
      <path d="M0 0c-10-24-40-26-38-10C-36 3-12 4 0 0ZM0 0c10-24 40-26 38-10C36 3 12 4 0 0ZM0 0c-3 14-12 22-20 26M0 0c4 14 12 20 22 23" pathLength={1} />
    </svg>
  </span>
);

/** Kernels on the back of a card, thrown wide and closing in on the golden ring: place, turn, size. */
const KERNELS = [
  [30, 26, 10, 1],
  [88, 44, 80, 0.8],
  [62, 92, 200, 1.05],
  [24, 138, 140, 0.8],
  [84, 158, 30, 0.95],
  [128, 22, 260, 0.9],
  [126, 178, 100, 0.8],
  [206, 30, 40, 0.85],
  [218, 172, 220, 0.95],
  [252, 60, 150, 1],
  [262, 116, 20, 0.85],
  [292, 24, 300, 0.95],
  [312, 82, 60, 1.05],
  [296, 160, 190, 0.9],
  [170, 186, 330, 0.7],
  [168, 12, 120, 0.7],
] as const;
const CardBack = () => (
  <svg className="ff-back" viewBox="0 0 340 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <circle cx="170" cy="100" r="52" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="2" />
    <circle cx="170" cy="100" r="80" fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="2" />
    <circle cx="170" cy="100" r="112" fill="none" stroke="#fff" strokeOpacity="0.08" strokeWidth="2" />
    <circle cx="170" cy="100" r="31" fill="none" stroke="#ffbf3c" strokeWidth="8" />
    {KERNELS.map(([x, y, turn, size]) => (
      <path
        key={x}
        transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}
        d="M-3-8c3-4 10-2 9 3 5 0 6 7 1 8 1 5-6 7-8 3-4 3-10-1-7-5-4-3-1-9 5-9Z"
        fill="#ffe3a0"
      />
    ))}
  </svg>
);

/** A little longer than one turn of a card. */
const TURN_MS = 900;

/**
 * Lets the cards of a deck be turned over in space. While nothing turns they lie flat, because
 * five cards with two sides each, standing in space, are drawn anew in every frame. The browser
 * has to see the cards in space before one changes sides, or there is nothing to turn.
 */
function raise(deck: HTMLElement | null) {
  if (deck?.dataset.flat === undefined) return;
  deck.dataset.flat = "rising";
  void deck.offsetWidth;
  delete deck.dataset.flat;
  void deck.offsetWidth;
}

type Hold = { id: number; x: number; at: number; card: HTMLElement; moved: boolean };

/**
 * The homepage's daily feed: a deck of five cards on the desk, and then no
 * more. Turning the last card is remembered for the day; on the next visit the
 * deck lies there tied up.
 */
export default function FiniteFeed({ data, now }: { data: ResearchData; now: number }) {
  const day = vnDay(now);
  const cards = useMemo(() => buildFeed(data, day), [data, day]);
  const [index, setIndex] = useState(0);
  const [folded, setFolded] = useState(() => readSeen() === day);
  /** Until the deck is in view all five cards lie face down; then the first one is turned over. */
  const [dealt, setDealt] = useState(() => !motionAllowed());
  const deck = useRef<HTMLOListElement>(null);
  const hold = useRef<Hold | null>(null);
  const dragged = useRef(false);
  const reopened = useRef(false);
  const last = FEED_SIZE; // the empty desk follows the five cards
  const atEnd = index === last;

  // A new day brings five new cards.
  useEffect(() => {
    setIndex(0);
    setFolded(readSeen() === day);
  }, [day]);

  useEffect(() => {
    if (atEnd) writeSeen(day);
  }, [atEnd, day]);

  useEffect(() => {
    const node = deck.current;
    if (!node) return;
    // The button that opened the deck again is gone: the deck takes its focus.
    if (reopened.current) node.focus({ preventScroll: true });
    reopened.current = false;
    if (dealt) return;
    const eye = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        raise(node);
        setDealt(true);
      },
      { threshold: 0.4 },
    );
    eye.observe(node);
    return () => eye.disconnect();
  }, [dealt, folded]);

  // Once a card has turned, all of them lie flat again (feed.css).
  useEffect(() => {
    const node = deck.current;
    if (!node) return;
    const timer = window.setTimeout(() => (node.dataset.flat = ""), TURN_MS);
    return () => window.clearTimeout(timer);
  }, [index, dealt, folded]);

  const go = (to: number) => {
    raise(deck.current);
    setDealt(true);
    setIndex(Math.max(0, Math.min(last, to)));
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    go(index + (event.key === "ArrowRight" ? 1 : -1));
  };

  /* The card follows the finger or the mouse, and is thrown to the side it was pulled to. */
  const onDown = (event: PointerEvent) => {
    dragged.current = false;
    const card = (event.target as Element).closest<HTMLElement>(".ff-card[data-side='now']");
    if (card && event.isPrimary && event.button === 0)
      hold.current = { id: event.pointerId, x: event.clientX, at: event.timeStamp, card, moved: false };
  };
  const onMove = (event: PointerEvent<HTMLOListElement>) => {
    const held = hold.current;
    if (!held || held.id !== event.pointerId) return;
    const by = event.clientX - held.x;
    if (!held.moved) {
      if (Math.abs(by) < 8) return;
      held.moved = dragged.current = true;
      held.card.dataset.held = "";
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    held.card.style.setProperty("--drag", by.toFixed(0));
  };
  const onLetGo = (event: PointerEvent) => {
    const held = hold.current;
    hold.current = null;
    if (!held?.moved) return;
    delete held.card.dataset.held;
    held.card.style.removeProperty("--drag");
    if (event.type === "pointercancel") return;
    const by = event.clientX - held.x;
    const speed = Math.abs(by) / Math.max(1, event.timeStamp - held.at);
    if (Math.abs(by) > 90 || speed > 0.55) go(index + (by < 0 ? 1 : -1));
  };
  /** A press on the pile beside the open card takes the next card, or brings the last one back. */
  const onPress = (event: MouseEvent<HTMLOListElement>) => {
    if (dragged.current) {
      dragged.current = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if ((event.target as Element).closest(".ff-card")) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    go(index + (event.clientX > left + width / 2 ? 1 : -1));
  };

  if (folded)
    return (
      <section className="ff ff-folded" data-ground="wood" data-panel="" aria-labelledby="ff-title">
        <span className="ff-bundle" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>
            <CardPicture card={cards[FEED_SIZE - 1]} />
          </span>
          <Tie />
        </span>
        <div>
          <h2 id="ff-title" className="ui-h2">Bảng tin có điểm dừng</h2>
          <p>Em đã đọc hết {FEED_SIZE} thẻ hôm nay. Thẻ mới có vào ngày mai.</p>
        </div>
        <button
          type="button"
          className="ui-btn"
          data-kind="line"
          onClick={() => {
            reopened.current = true;
            setIndex(0);
            setDealt(!motionAllowed());
            setFolded(false);
          }}
        >
          <RotateCcw size={19} aria-hidden="true" />
          Đọc lại {FEED_SIZE} thẻ
        </button>
      </section>
    );

  return (
    <section className="ff" data-ground="wood" data-panel="" aria-labelledby="ff-title">
      <header>
        <h2 id="ff-title" className="ui-h2">Bảng tin có điểm dừng</h2>
        <p className="ui-lead">Năm thẻ mỗi ngày, rồi hết. Không cuộn mãi như mạng xã hội.</p>
      </header>

      <ol
        ref={deck}
        className="ff-deck"
        aria-label="Bảng tin hôm nay, dùng phím mũi tên trái phải để chuyển thẻ"
        tabIndex={0}
        data-still=""
        data-end={atEnd || undefined}
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onLetGo}
        onPointerCancel={onLetGo}
        onClickCapture={onPress}
        onDragStart={(event) => event.preventDefault()}
      >
        {cards.map((card, i) => {
          const from = dealt ? i - index : i + 1;
          return (
            <li
              key={card.kind}
              className="ff-card"
              data-kind={card.kind}
              data-tone={TONES[card.kind]}
              data-side={from === 0 ? "now" : from < 0 ? "read" : "next"}
              data-top={from === 1 || undefined}
              data-lit={from === 0 || undefined}
              inert={from !== 0}
              style={{ "--p": Math.abs(from) } as CSSProperties}
            >
              <div className="ff-turn">
                <div className="ff-front" data-ground="paper">
                  <div className="ff-picture">
                    <CardPicture card={card} />
                  </div>
                  <div className="ff-text">
                    <CardText card={card} />
                  </div>
                </div>
                <CardBack />
              </div>
            </li>
          );
        })}
        <li className="ff-end" data-on={atEnd || undefined} inert={!atEnd}>
          <Tie />
          <div>
            <h3>Hết bảng tin hôm nay</h3>
            <p>Không có thẻ thứ sáu. Thẻ mới có vào ngày mai. Đây là lúc đặt màn hình xuống.</p>
            <div className="ui-actions">
              <Link className="ui-btn" data-kind="gold" to="/tap-trung-vang">
                Bắt đầu 20 phút tập trung vàng
              </Link>
              <Link className="ui-link" to={URGE_SOS_PATH}>
                Vẫn muốn lướt? Thử 90 giây
              </Link>
            </div>
          </div>
        </li>
      </ol>

      <div className="ff-controls">
        <button type="button" className="ff-back-one" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Thẻ trước">
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
        <div>
          <p aria-live="polite">{atEnd ? "Hết" : `Thẻ ${index + 1}/${FEED_SIZE}`}</p>
          <span className="ff-bars" aria-hidden="true">
            {cards.map((card, i) => (
              <i key={card.kind} data-on={i <= index || undefined} />
            ))}
          </span>
        </div>
        <button type="button" className="ui-btn" onClick={() => go(index + 1)} disabled={atEnd}>
          Thẻ tiếp
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
