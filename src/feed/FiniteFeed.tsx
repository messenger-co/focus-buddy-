import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { BarChart3, CalendarDays, ChevronLeft, ChevronRight, House, PencilLine, Puzzle, type LucideIcon } from "lucide-react";
import { textOf } from "../golden/taskBank";
import { REPORTED_SAMPLE } from "../research/findings";
import { weekdayShort } from "../research/labels";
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

const ICONS: Record<FeedCard["kind"], LucideIcon> = {
  week: CalendarDays,
  finding: BarChart3,
  task: PencilLine,
  challenge: Puzzle,
  rule: House,
};

/** The seven days as rings, closed on the days with a session. The text beside them says the total. */
function Days({ days }: { days: readonly { date: string; sessions: number }[] }) {
  return (
    <span className="ff-days" aria-hidden="true">
      {days.map((d, i) => (
        <span key={d.date} data-on={d.sessions ? "" : undefined} style={{ "--n": i } as CSSProperties}>
          <i>{d.sessions > 1 ? d.sessions : ""}</i>
          {weekdayShort(d.date)}
        </span>
      ))}
    </span>
  );
}

function CardBody({ card }: { card: FeedCard }) {
  switch (card.kind) {
    case "week":
      if (!card.joined)
        return (
          <>
            <h3>7 ngày qua của em</h3>
            <p>Số phiên và số phút của em sẽ hiện ở đây khi em tham gia nghiên cứu. Mọi số liệu chỉ lưu trên máy này.</p>
            <p className="ff-source">Từ hồ sơ nghiên cứu trên máy này</p>
            <Link className="ui-link ff-link" to="/nghien-cuu#tham-gia">
              Tìm hiểu và tham gia
            </Link>
          </>
        );
      if (!card.sessions)
        return (
          <>
            <h3>7 ngày qua: chưa có phiên nào</h3>
            <Days days={card.days} />
            <p>Một phiên chỉ cần 20 phút làm bài trên giấy, điện thoại úp xuống hoặc để xa.</p>
            <p className="ff-source">Từ hồ sơ nghiên cứu trên máy này</p>
            <Link className="ui-link ff-link" to="/tap-trung-vang">
              Bắt đầu 20 phút tập trung vàng
            </Link>
          </>
        );
      return (
        <>
          <h3>
            7 ngày qua: {card.sessions} phiên, {card.minutes} phút tập trung
          </h3>
          <Days days={card.days} />
          <p>
            {card.urges === null
              ? "Em chưa đếm số lần muốn cầm điện thoại ở phiên nào."
              : `Em đếm được ${card.urges} lần muốn cầm điện thoại trong ${card.urgeSessions} phiên có đếm.`}
          </p>
          <p className="ff-source">Từ hồ sơ nghiên cứu trên máy này</p>
          <Link className="ui-link ff-link" to="/hanh-trinh">
            Xem tiến trình của em
          </Link>
        </>
      );
    case "finding":
      return (
        <>
          <h3>{card.label}</h3>
          <p className="ff-figure">
            <span>
              Trước tác động <strong>{percent(card.before)}</strong>
              <i aria-hidden="true" style={{ "--v": card.before / 100 } as CSSProperties} />
            </span>
            <span>
              Sau 7 tuần <strong>{percent(card.after)}</strong>
              <i aria-hidden="true" style={{ "--v": card.after / 100 } as CSSProperties} />
            </span>
          </p>
          <p className="ff-source">{REPORTED_SAMPLE}</p>
          <Link className="ui-link ff-link" to="/gioi-thieu-du-an">
            Xem đề tài và kết quả
          </Link>
        </>
      );
    case "task":
      return (
        <>
          <h3>{textOf(card.task.title)}</h3>
          <ol className="ff-steps">
            {card.task.steps.map((step) => (
              <li key={textOf(step)}>{textOf(step)}</li>
            ))}
          </ol>
          <p className="ff-source">Bài luyện thêm của ứng dụng, nhóm nghiên cứu chưa duyệt</p>
          <Link className="ui-link ff-link" to="/tap-trung-vang">
            Làm trong 20 phút tập trung vàng
          </Link>
        </>
      );
    case "challenge":
      return (
        <>
          <h3>{card.challenge.title}</h3>
          <p>{card.challenge.scenario}</p>
          <p className="ff-source">Tình huống số {card.number} của nhóm nghiên cứu</p>
          <Link className="ui-link ff-link" to="/thu-thach">
            Mở 20 phút thử thách
          </Link>
        </>
      );
    case "rule":
      return (
        <>
          <h3>{card.text}</h3>
          <p>Hôm nay nhà em đã làm được điều này chưa?</p>
          <p className="ff-source">
            {card.keep ? "Điều nên làm" : "Điều không nên làm"} trong Quy tắc gia đình số của đề tài
          </p>
          <Link className="ui-link ff-link" to="/ba-nha-dong-hanh">
            Xem Quy tắc gia đình số
          </Link>
        </>
      );
  }
}

/**
 * The homepage's daily feed of five cards that ends. Reaching the last card
 * is remembered for the day, and the section then folds to one line.
 */
export default function FiniteFeed({ data, now }: { data: ResearchData; now: number }) {
  const day = vnDay(now);
  const cards = useMemo(() => buildFeed(data, day), [data, day]);
  const [index, setIndex] = useState(0);
  const [folded, setFolded] = useState(() => readSeen() === day);
  const track = useRef<HTMLOListElement>(null);
  const last = FEED_SIZE; // the end card follows the five cards
  const atEnd = index === last;

  // A new day brings five new cards.
  useEffect(() => {
    setIndex(0);
    setFolded(readSeen() === day);
  }, [day]);

  useEffect(() => {
    if (atEnd) writeSeen(day);
  }, [atEnd, day]);

  const go = (to: number) => {
    const next = Math.max(0, Math.min(last, to));
    setIndex(next);
    const el = track.current;
    const target = el?.children[next] as HTMLElement | undefined;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !target || !first) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo?.({ left: target.offsetLeft - first.offsetLeft, behavior: reduce ? "auto" : "smooth" });
  };

  // Swiping moves the track itself: read the card nearest its left edge.
  const onScroll = () => {
    const el = track.current;
    if (!el || el.children.length < 2) return;
    const a = el.children[0] as HTMLElement;
    const b = el.children[1] as HTMLElement;
    const step = b.offsetLeft - a.offsetLeft;
    if (step <= 0) return;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setIndex(end ? last : Math.max(0, Math.min(last, Math.round(el.scrollLeft / step))));
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(index - 1);
    }
  };

  if (folded)
    return (
      <section className="ff ff-folded" aria-labelledby="ff-title">
        <div>
          <h2 id="ff-title" className="ui-h2">Bảng tin có điểm dừng</h2>
          <p>Em đã đọc hết {FEED_SIZE} thẻ hôm nay. Thẻ mới có vào ngày mai.</p>
        </div>
        <button
          type="button"
          className="ui-btn" data-kind="line"
          onClick={() => {
            setIndex(0);
            setFolded(false);
          }}
        >
          Đọc lại {FEED_SIZE} thẻ
        </button>
      </section>
    );

  return (
    <section className="ff" aria-labelledby="ff-title">
      <header className="ui-head">
        <h2 id="ff-title" className="ui-h2">Bảng tin có điểm dừng</h2>
        <p className="ui-lead">Năm thẻ mỗi ngày, rồi hết. Không cuộn mãi như mạng xã hội.</p>
      </header>

      <div className="ff-bars" aria-hidden="true">
        {cards.map((_, i) => (
          <span key={i} className={i <= index ? "is-read" : undefined} />
        ))}
      </div>

      <ol
        ref={track}
        className="ff-track"
        aria-label="Bảng tin hôm nay, dùng phím mũi tên trái phải để chuyển thẻ"
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={onKey}
      >
        {cards.map((card, i) => {
          const Icon = ICONS[card.kind];
          return (
            <li key={card.kind} className={`ff-card ff-${card.kind}${i === index ? " is-current" : ""}`}>
              <span className="ff-icon" aria-hidden="true">
                <Icon size={22} />
              </span>
              <CardBody card={card} />
            </li>
          );
        })}
        <li className={`ff-card ff-end${atEnd ? " is-current" : ""}`}>
          <h3>Hết bảng tin hôm nay</h3>
          <span className="ff-stop-line" aria-hidden="true" />
          <p>Không có thẻ thứ sáu. Thẻ mới có vào ngày mai. Đây là lúc đặt màn hình xuống.</p>
          <Link className="ui-btn ff-cta" data-kind="gold" to="/tap-trung-vang">
            Bắt đầu 20 phút tập trung vàng
          </Link>
          <Link className="ui-link ff-link" to={URGE_SOS_PATH}>
            Vẫn muốn lướt? Thử 90 giây
          </Link>
        </li>
      </ol>

      <div className="ff-controls">
        <button type="button" className="ff-nav" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Thẻ trước">
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <p className="ff-count" aria-live="polite">
          {atEnd ? "Hết" : `Thẻ ${index + 1}/${FEED_SIZE}`}
        </p>
        <button type="button" className="ff-nav" onClick={() => go(index + 1)} disabled={atEnd} aria-label="Thẻ tiếp">
          <ChevronRight size={22} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
