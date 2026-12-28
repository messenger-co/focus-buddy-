import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Smartphone } from "lucide-react";
import type { Look } from "../care/CareCard";
import CaseCard from "../case/CaseCard";
import ClassTogether from "../together/ClassTogether";
import DoorHall from "../doors/DoorHall";
import Keyhole from "../doors/Keyhole";
import { LETTER_PATH, URGE_SOS_PATH } from "../feed/paths";
import { campaignImgProps } from "../foundation/campaignMedia";
import { greeting, locale } from "../foundation/language";
import { motionAllowed } from "../foundation/motion";
import { OpenWords } from "../golden/OpenLine";
import { leftWhen, useOpenLine, waitingLine } from "../golden/openLine";
import { GOLDEN_TASK_PATH } from "../golden/prefix";
import { vietnamDay, type FocusSession } from "../state";
import type { Day } from "../streak/server";
import PcAsk from "../screentime/PcAsk";
import ClassAsk from "../streak/ClassAsk";
import ClassDoor from "../streak/ClassDoor";
import StreakStrip from "../streak/StreakStrip";
import { TEACHER_PATH } from "../teacher/teacher";
import { TOUR_PATH } from "../tour/path";
import SessionSteps from "../ui/SessionSteps";
import { SolutionScene, type Tone } from "../ui/scene/SolutionScene";
import DeskScene, { dayTime } from "../ui/desk/DeskScene";
import SmallArt from "../ui/scene/SmallArt";
import { readingStats } from "./analysis";
import NeedArt from "./NeedArt";
import { nextStep, type NextStep } from "./nextStep";
import { detoxEnd, detoxStatus, journalDays, openDetox, type ResearchData } from "./store";
import StepPicture, { type StepPictureId } from "./StepPicture";
import { useResearch } from "./useResearch";
import "./home.css";

const FiniteFeed = lazy(() => import("../feed/FiniteFeed"));
const CareCard = lazy(() => import("../care/CareCard"));
const NightFeedBand = lazy(() => import("../feed/NightFeedBand"));

const moment = (ms: number | string) =>
  new Date(ms).toLocaleString(locale, { weekday: "short", hour: "2-digit", minute: "2-digit" });

function surveyStatus(data: ResearchData) {
  const done = (round: "pre" | "post") => data.surveys.some((s) => s.round === round);
  const mark = (ok: boolean) => (ok ? "đã làm" : "chưa làm");
  return `Lần 1: ${mark(done("pre"))}, lần 2: ${mark(done("post"))}`;
}

function detoxLine(data: ResearchData, now: number) {
  const open = openDetox(data);
  if (open) {
    const status = detoxStatus(open, now);
    if (status === "upcoming") return `Thử thách 24 giờ bắt đầu ${moment(open.startAt)}`;
    if (status === "active") return `Đang trong 24 giờ, kết thúc ${moment(detoxEnd(open))}`;
    return "Đã đủ 24 giờ: hãy ghi kết quả";
  }
  const recorded = data.detox.filter((c) => c.outcome);
  const done = recorded.filter((c) => c.outcome?.result === "done").length;
  return recorded.length
    ? `Thử thách 24 giờ: ${done}/${recorded.length} lần trọn vẹn`
    : "Chưa đăng ký thử thách 24 giờ";
}

function journalLine(data: ResearchData) {
  if (!data.journalStart) return "Nhật ký 7 ngày: chưa bắt đầu";
  const days = journalDays(data.journalStart).filter(
    (d) => data.usage.some((u) => u.date === d) || data.dayRatings[d],
  ).length;
  return `Nhật ký 7 ngày: đã ghi ${days}/7 ngày`;
}

type Tile = { tone: Tone; to: string; name: string; about: string; status: string };

/** The four solutions: what each one is, or where this student stands in it. */
function tilesFor(data: ResearchData, now: number): Tile[] {
  const reading = readingStats(data);
  const signed = [data.family.rulesSignedAt, data.family.pledgeSignedAt].filter(Boolean).length;
  return [
    {
      tone: "detox",
      to: "/popcorn-detox",
      name: "Popcorn Brain Detox",
      about: "24 giờ không lướt vô thức, và đọc sâu mỗi tuần",
      status: reading ? `${detoxLine(data, now)}. Đọc sâu ${reading.sessions} buổi` : detoxLine(data, now),
    },
    {
      tone: "trace",
      to: "/nghien-cuu",
      name: "Bộ chỉ số và Dấu chân số",
      about: "Tự chấm 5 tiêu chí, ghi nhật ký 7 ngày",
      status: `${data.assessments.length ? `Đã tự chấm ${data.assessments.length} lần` : "Chưa tự chấm lần nào"}. ${journalLine(data)}`,
    },
    {
      tone: "golden",
      to: "/tap-trung-vang",
      name: "20 phút tập trung vàng",
      about: "Một nhiệm vụ trên giấy, điện thoại úp xuống",
      status: data.golden.length ? `Đã lưu ${data.golden.length} phiên vào hồ sơ` : "Chưa có phiên nào trong hồ sơ",
    },
    {
      tone: "family",
      to: "/ba-nha-dong-hanh",
      name: "Ba nhà đồng hành",
      about: "Quy tắc và cam kết cùng bố mẹ, thầy cô",
      status: signed === 2 ? "Đã ký quy tắc và cam kết" : signed ? "Đã ký 1 trong 2 bản" : "Chưa ký quy tắc và cam kết",
    },
  ];
}

/** The picture of each next step (starting a session has the big button, so it needs none). */
const NEXT_ART: Partial<Record<NextStep["id"], StepPictureId>> = {
  join: "form",
  survey: "pre",
  assess: "index",
  "journal-start": "journal",
  "journal-today": "journal",
  "survey-again": "post",
  "assess-again": "index",
  reading: "reading",
};

/** The phone lies face up this long, then it is turned over and the kernels gather. */
const TURN_AFTER_MS = 1900;
const HOUR = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Ho_Chi_Minh" });

/**
 * The student's own page: one thing to start, one thing to do next, then the
 * four solutions with their progress. Results and photos of the project live on
 * the project page. Shown unless the gamified home is switched on in Settings.
 */
export default function ResearchHome({
  name,
  forStudent = false,
  day = null,
  onDayChanged,
  onSignIn = null,
  now,
  sessions,
  look,
  goldenRunning,
  openChat,
}: {
  name: string;
  /** A student is here, with or without an account: the way to the teachers' pages is left out. */
  forStudent?: boolean;
  /** The student's streak, once the server has told it. */
  day?: Day | null;
  /** The student has joined a class. */
  onDayChanged?: () => Promise<void>;
  /** To the start screen, for a guest: joining a class takes an account. */
  onSignIn?: (() => void) | null;
  now: number;
  sessions: readonly FocusSession[];
  /** Buddy as the student has it: brings the card with the status of Buddy. */
  look?: Look;
  goldenRunning: boolean;
  openChat: () => void;
}) {
  const [data] = useResearch();
  // The app clock ticks once a minute. Read the time again on arrival, so a
  // challenge started a moment ago on another page shows as running, not upcoming.
  const [arrivedAt] = useState(() => Date.now());
  const clock = Math.max(now, arrivedAt);
  const [phoneDown, setPhoneDown] = useState(() => !motionAllowed());
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (touched) return;
    const timer = window.setTimeout(() => setPhoneDown(true), TURN_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [touched]);
  const joined = data.consent.granted;
  const time = dayTime(Number(HOUR.format(new Date(clock))));
  const today = vietnamDay(clock);
  const doneToday = sessions.filter(
    (s) => s.status === "completed" && vietnamDay(Date.parse(s.completed_at ?? s.ends_at)) === today,
  ).length;
  // The sentence the student left open last time is the first thing to come back to.
  const line = waitingLine(useOpenLine(), sessions);
  const waiting = goldenRunning ? null : line;
  const next = nextStep(data, clock);
  // "Start a session" is already the big button, so it is not said twice.
  const showNext = next.id !== "golden" && next.id !== "rest";
  const nextArt = NEXT_ART[next.id];
  // Someone who has not finished a session yet may want to be shown round first.
  const isNew = !goldenRunning && !sessions.some((s) => s.status === "completed");

  return (
    <div className="ui-page hm" data-no-reveal="">
      {onSignIn ? <ClassDoor onSignIn={onSignIn} /> : onDayChanged && <ClassAsk day={day} onChanged={onDayChanged} />}
      <section className="hm-start" data-ground="night" data-panel="" data-desk="" data-time={time} aria-labelledby="hm-hello">
        <DeskScene down={phoneDown} time={time} className="hm-desk" writing>
          <p className="hm-count" data-gather-clear="">
            <strong>20</strong>
            phút
          </p>
        </DeskScene>
        <div className="hm-copy">
          <p className="hm-date">
            {new Intl.DateTimeFormat(locale, {
              weekday: "long",
              day: "numeric",
              month: "numeric",
              timeZone: "Asia/Ho_Chi_Minh",
            }).format(new Date(clock))}
          </p>
          <h1 id="hm-hello" className="ui-h1">
            {greeting(name)}
          </h1>
          {waiting && <OpenWords words={waiting.words} write />}
          <p className="ui-lead">
            {goldenRunning
              ? "Phiên 20 phút của em vẫn đang chạy."
              : waiting
                ? `${leftWhen(waiting, clock)} em dừng bút giữa câu này. Viết nốt là vào bài luôn.`
                : doneToday
                  ? `Hôm nay em đã xong ${doneToday} phiên. Muốn làm thêm một việc nữa không?`
                  : "Hôm nay chọn một việc trên giấy, rồi dành trọn 20 phút cho nó."}
          </p>
          <div className="ui-actions">
            <Link
              className="ui-btn"
              data-kind="gold"
              data-size="lg"
              data-tour="start"
              to={goldenRunning ? GOLDEN_TASK_PATH : "/tap-trung-vang"}
            >
              {goldenRunning ? "Quay lại phiên 20 phút" : waiting ? "Viết tiếp câu này" : "Bắt đầu 20 phút"}
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </Link>
            {isNew && (
              <Link className="ui-btn" data-kind="line" data-size="lg" to={TOUR_PATH} state={{ here: true }}>
                Xem cách dùng
              </Link>
            )}
          </div>
        </div>
        <button
          type="button"
          className="hm-flip"
          onClick={() => {
            setTouched(true);
            setPhoneDown(!phoneDown);
          }}
        >
          <Smartphone size={17} aria-hidden="true" />
          {phoneDown ? "Lật điện thoại lên" : "Úp điện thoại xuống"}
        </button>
        {/* Over the picture and not in it, for the picture is hidden from screen readers. */}
        <div className="hm-lock">
          <Keyhole id="thuyen" />
        </div>
      </section>

      {day && <StreakStrip day={day} now={clock} />}
      {look && (
        <Suspense fallback={<div className="hm-care" />}>
          <CareCard look={look} />
        </Suspense>
      )}
      {Boolean(day?.classes.length) && <ClassTogether />}
      <CaseCard />
      <DoorHall />
      <PcAsk />

      {showNext && (
        <section className="hm-next" data-tone="trace" aria-labelledby="hm-next">
          {nextArt && <StepPicture id={nextArt} className="hm-next-art" />}
          <div>
            <p>Việc nên làm tiếp</p>
            <h2 id="hm-next" className="ui-h3">
              {next.title}
            </h2>
            <p className="ui-p">{next.why}</p>
          </div>
          <Link className="ui-btn" to={next.to}>
            {next.action}
          </Link>
        </section>
      )}

      <section className="hm-sec" aria-labelledby="hm-how">
        <header className="ui-head">
          <h2 id="hm-how" className="ui-h2">
            Một phiên diễn ra thế nào?
          </h2>
        </header>
        <div data-tour="how">
          <SessionSteps />
        </div>
      </section>

      <section className="hm-sec" aria-labelledby="rh-title">
        <header className="ui-head">
          <h2 id="rh-title" className="ui-h2">
            Hành trình của em qua bốn giải pháp
          </h2>
          {!joined && (
            <p className="ui-p">
              Khi em <Link className="ui-link" to="/nghien-cuu#tham-gia">tham gia nghiên cứu</Link>, tiến độ của em hiện ngay trên từng ô. Việc này là tự nguyện.
            </p>
          )}
        </header>
        <ul className="hm-tiles" data-tour="ways">
          {tilesFor(data, clock).map((tile) => (
            <li key={tile.tone} data-tone={tile.tone}>
              <Link className="hm-tile" to={tile.to}>
                <SolutionScene tone={tile.tone} />
                <strong>{tile.name}</strong>
                <span>{joined ? tile.status : tile.about}</span>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="ui-rows">
          <li>
            <Link className="ui-row" to="/nghien-cuu#khao-sat" data-tone="trace">
              <SmallArt id="survey" />
              <span className="ui-row-text">
                <strong>Phiếu khảo sát trước và sau 7 tuần</strong>
                <small>{joined ? surveyStatus(data) : "Bốn câu hỏi ngắn, làm lúc bắt đầu và lúc kết thúc"}</small>
              </span>
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link className="ui-row" to="/nghien-cuu#nhat-ky" data-tone="trace">
              <SmallArt id="device" />
              <span className="ui-row-text">
                <strong>Thời gian dùng máy của em</strong>
                <small>Chọn ảnh chụp trang Thời gian sử dụng, điện thoại tự đọc số giờ vào nhật ký</small>
              </span>
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </section>

      <section className="hm-sec" aria-labelledby="hm-when">
        <header className="ui-head">
          <h2 id="hm-when" className="ui-h2">
            Khi em cần
          </h2>
        </header>
        <ul className="hm-needs" data-tour="needs">
          <li data-tone="detox">
            <Link className="hm-need" to={URGE_SOS_PATH}>
              <NeedArt need="urge" />
              <strong>Đang muốn lướt điện thoại?</strong>
              <span>Ở lại với cảm giác đó 90 giây rồi mới quyết định</span>
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </Link>
          </li>
          <li data-tone="golden">
            <button type="button" className="hm-need" onClick={openChat}>
              <NeedArt need="stuck" />
              <strong>Bài khó, chưa biết bắt đầu từ đâu?</strong>
              <span>Trợ lý “Cứu trợ tập trung” chia nhỏ việc học cùng em</span>
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </button>
          </li>
          <li data-tone="family">
            <Link className="hm-need" to={LETTER_PATH}>
              <NeedArt need="letter" />
              <strong>Thư gửi em của 7 tuần sau</strong>
              <span>Viết hôm nay, niêm phong trên máy này, mở sau 49 ngày</span>
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </section>

      <Suspense fallback={null}>
        <NightFeedBand />
        <FiniteFeed data={data} now={clock} />
      </Suspense>

      <Link className="hm-project" to="/gioi-thieu-du-an#ket-qua" data-ground="night">
        <img {...campaignImgProps("desk-night-banner.webp", "(max-width: 1260px) 100vw, 1204px")} alt="" loading="lazy" decoding="async" />
        <span>
          <strong>Kết quả nghiên cứu và hình ảnh ở trường</strong>
          <small>
            Xem trên trang Giới thiệu dự án
            <ArrowRight size={18} className="ui-go" aria-hidden="true" />
          </small>
        </span>
      </Link>

      {!forStudent && (
        <ul className="ui-rows">
          <li>
            <Link className="ui-row" to={TEACHER_PATH}>
              <SmallArt id="teacher" />
              <span className="ui-row-text">
                <strong>Dành cho thầy cô</strong>
                <small>Mỗi lớp có một quyển sổ riêng để nhận kết quả của các em</small>
              </span>
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </Link>
          </li>
        </ul>
      )}
    </div>
  );
}
