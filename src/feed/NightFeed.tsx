import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, BookOpenText, Moon, RotateCcw, Smartphone } from "lucide-react";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { Fold } from "../ui/Fold";
import ClipArt from "./ClipArt";
import {
  BEDTIME,
  clockFace,
  EVENING,
  isOver,
  lateBy,
  letSleep,
  longSpan,
  OPENED,
  show,
  timeNow,
  TRICKS,
  tricksLeft,
  tricksUsed,
  TURNS,
  type Clip,
  type Night,
  type TrickId,
} from "./nam";
import NamView, { NightStrip } from "./NamView";
import { URGE_SOS_PATH } from "./paths";
import { useStoryClock } from "./storyClock";
import "./night-feed.css";

/** One clip that stands for a trick the student did not use. */
const EXAMPLE: Record<TrickId, Clip> = Object.fromEntries(
  TURNS.flatMap((turn) => turn.clips)
    .reverse()
    .map((clip) => [clip.trick, clip]),
) as Record<TrickId, Clip>;

function ending(night: Night): [title: string, line: string, more: string] {
  const time = clockFace(timeNow(night));
  const late = lateBy(night);
  if (night.stopped)
    return [
      late ? `Nam ngủ lúc ${time}, muộn ${longSpan(late)}` : `Nam ngủ lúc ${time}, trước giờ đã định`,
      "Bảng tin thật không có nút “Cho Nam đi ngủ”.",
      "Trên máy của em, người bấm nút đó là em.",
    ];
  return [
    `Nam ngủ quên lúc ${time}, muộn ${longSpan(late)}`,
    "Không lúc nào Nam quyết định thức khuya cả. Lần nào cũng chỉ là thêm một đoạn nữa.",
    "Bảng tin thật cũng chọn cho em như vậy, từng đoạn một.",
  ];
}

/** One evening as the feed on somebody's phone: pick what Nam sees next, then see which tricks that took. */
export default function NightFeed() {
  const [begun, setBegun] = useState(false);
  const [night, setNight] = useState<Night>(EVENING);
  const stage = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const tricks = useRef<HTMLHeadingElement>(null);
  const from = useRef<DOMRect | null>(null);
  const acted = useRef(false);
  const over = isOver(night);
  const turn = night.picks.length;
  useStoryClock(stage, timeNow(night));

  // Focus follows to the next question, so keyboard and screen-reader users come along.
  useEffect(() => {
    if (acted.current) heading.current?.focus({ preventScroll: true });
  }, [begun, turn, over]);

  /** Every step is seen from the top of the stage: on a small screen the cards lie under Nam's phone. */
  const act = (what: () => void) => {
    acted.current = true;
    what();
    const box = stage.current?.getBoundingClientRect();
    if (box && (box.top < 60 || box.bottom > window.innerHeight - 60))
      stage.current?.scrollIntoView?.({ block: "start", behavior: prefersLessMotion() ? "auto" : "smooth" });
  };
  const pick = (clip: Clip, card: HTMLElement) =>
    act(() => {
      from.current = card.querySelector(".cc")?.getBoundingClientRect() ?? null;
      setNight(show(night, clip));
    });
  const again = () => act(() => setNight(EVENING));
  const toTricks = () => {
    tricks.current?.focus({ preventScroll: true });
    tricks.current?.scrollIntoView?.({ block: "start", behavior: prefersLessMotion() ? "auto" : "smooth" });
  };

  const now = begun && !over ? TURNS[turn] : null;
  const end = over ? ending(night) : null;
  const used = tricksUsed(night);
  const left = tricksLeft(night);

  return (
    <div className="ui-page nf" data-no-reveal="">
      <header className="ui-top">
        <h1 className="ui-h1">Một đêm làm bảng tin</h1>
      </header>

      <section
        ref={stage}
        className="nf-stage"
        data-still=""
        data-ground="night"
        data-panel=""
        data-lamp="off"
        data-gather-clear=""
        aria-labelledby="nf-step"
      >
        <NamView night={night} begun={begun} from={from} />

        <div className="nf-side" key={over ? "end" : begun ? turn : "start"} data-buddy-avoid="">
          {end ? (
            <>
              <h2 id="nf-step" ref={heading} tabIndex={-1} className="ui-h2">
                {end[0]}
              </h2>
              <p>{end[1]}</p>
              <p>{end[2]}</p>
              <div className="ui-actions">
                <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={toTricks}>
                  {used.length ? "Xem chiêu em vừa dùng" : "Xem sáu chiêu"}
                  <ArrowDown size={20} aria-hidden="true" />
                </button>
                <button type="button" className="ui-btn" data-kind="line" data-size="lg" onClick={again}>
                  <RotateCcw size={18} aria-hidden="true" />
                  Chơi lại
                </button>
              </div>
            </>
          ) : now ? (
            <>
              <p className="nf-nam">
                <span className="ui-sr">{clockFace(timeNow(night))}. </span>
                {now.nam}
              </p>
              <h2 id="nf-step" ref={heading} tabIndex={-1} className="ui-h3">
                Đoạn {turn + 1} trong {TURNS.length}: cho Nam xem gì?
              </h2>
              <ul className="nf-clips">
                {now.clips.map((clip) => (
                  <li key={clip.art}>
                    <button type="button" className="nf-clip" onClick={(event) => pick(clip, event.currentTarget)}>
                      <ClipArt id={clip.art} />
                      <span>
                        <strong>{clip.title}</strong>
                        <span>{clip.note}</span>
                        <small>Giữ Nam {clip.minutes} phút</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="ui-btn nf-sleep" data-kind="line" onClick={() => act(() => setNight(letSleep(night)))}>
                <Moon size={18} aria-hidden="true" />
                Cho Nam đi ngủ
              </button>
            </>
          ) : (
            <>
              <h2 id="nf-step" ref={heading} tabIndex={-1} className="ui-h2">
                Đêm nay em là bảng tin trên máy Nam
              </h2>
              <p>
                Nam bằng tuổi em, định ngủ lúc {clockFace(BEDTIME)}. Em chọn từng đoạn phim để Nam lướt tiếp, rồi xem lại mình vừa dùng những
                chiêu nào.
              </p>
              <div className="ui-actions">
                <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={() => act(() => setBegun(true))}>
                  Bắt đầu lúc {clockFace(OPENED)}
                </button>
              </div>
              <p className="nf-aside">Khoảng 2 phút. Nam là nhân vật tưởng tượng, app không lưu lựa chọn của em.</p>
            </>
          )}
        </div>

        <NightStrip night={night} />
      </section>

      {over && (
        <section className="nf-tricks" aria-labelledby="nf-tricks">
          <header className="ui-head">
            <h2 id="nf-tricks" ref={tricks} tabIndex={-1} className="ui-h2">
              {used.length ? `Em vừa dùng ${used.length} chiêu` : "Sáu chiêu bảng tin hay dùng"}
            </h2>
            <p className="ui-lead">Bảng tin thật cũng dùng những chiêu này. Mỗi chiêu có một cách gỡ.</p>
          </header>
          {used.length > 0 && (
            <ul className="nf-list">
              {used.map(({ trick, clips }) => (
                <TrickRow key={trick} id={trick} clips={clips} chosen />
              ))}
            </ul>
          )}
          {left.length > 0 && (
            <>
              {used.length > 0 && <h3 className="ui-h3">Chiêu em chưa dùng tới</h3>}
              <ul className="nf-list" data-quiet={used.length ? "" : undefined}>
                {left.map((trick) => (
                  <TrickRow key={trick} id={trick} clips={[EXAMPLE[trick]]} />
                ))}
              </ul>
            </>
          )}
          <div className="ui-actions">
            <Link className="ui-btn" data-kind="gold" data-size="lg" to="/tap-trung-vang">
              Cất máy, học 20 phút
            </Link>
            <Link className="ui-link" to={URGE_SOS_PATH}>
              Đang muốn lướt? Ở lại 90 giây
            </Link>
          </div>
        </section>
      )}

      <div className="ui-folds">
        <Fold icon={<BookOpenText size={22} aria-hidden="true" />} title="Chuyện này dựa vào đâu?">
          <p className="ui-p">
            Nam, các đoạn phim và số phút là chuyện kể để em hình dung, không phải số đo. Sáu chiêu dựa theo sáu cách mà app và game miễn phí
            giữ người dùng, do{" "}
            <a className="ui-link" href="https://doi.org/10.3390/ijerph16142612" target="_blank" rel="noreferrer">
              Montag và các cộng sự (2019)
            </a>{" "}
            tổng hợp.
          </p>
          <p className="ui-p">Nhóm tác giả cũng viết rằng rất khó biết riêng từng cách mạnh tới đâu, nên trang này không xếp hạng chiêu nào.</p>
        </Fold>
      </div>
    </div>
  );
}

function TrickRow({ id, clips, chosen = false }: { id: TrickId; clips: readonly Clip[]; chosen?: boolean }) {
  const { name, how, undo } = TRICKS[id];
  return (
    <li>
      <span className="nf-shots" data-two={clips.length > 1 || undefined}>
        {clips.slice(0, 2).map((clip) => (
          <ClipArt key={clip.art} id={clip.art} />
        ))}
      </span>
      <div className="nf-how">
        <h3 className="ui-h3">{name}</h3>
        <p>{how}</p>
        {chosen && <p className="ui-small">Em đã chọn: {clips.map((clip) => `“${clip.title}”`).join(", ")}.</p>}
      </div>
      <p className="nf-undo">
        <Smartphone size={22} aria-hidden="true" />
        <span>
          <strong>Trên máy của em</strong>
          {undo}
        </span>
      </p>
    </li>
  );
}
