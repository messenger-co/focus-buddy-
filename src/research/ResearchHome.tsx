import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ClipboardList, Images, Mail, MessageCircle, Waves } from "lucide-react";
import { LETTER_PATH, URGE_SOS_PATH } from "../feed/paths";
import { greeting, locale } from "../foundation/language";
import { GOLDEN_TASK_PATH } from "../golden/prefix";
import { vietnamDay, type FocusSession } from "../state";
import { SolutionArt, type Tone } from "../ui/SolutionArt";
import SessionSteps from "../ui/SessionSteps";
import GatherCanvas from "../ui/gather/GatherCanvas";
import "../ui/gather/gather.css";
import { readingStats } from "./analysis";
import { nextStep } from "./nextStep";
import { detoxEnd, detoxStatus, journalDays, openDetox, type ResearchData } from "./store";
import { useResearch } from "./useResearch";
import "./home.css";

const FiniteFeed = lazy(() => import("../feed/FiniteFeed"));

const time = (ms: number | string) =>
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
    if (status === "upcoming") return `Thử thách 24 giờ bắt đầu ${time(open.startAt)}`;
    if (status === "active") return `Đang trong 24 giờ, kết thúc ${time(detoxEnd(open))}`;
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

/** The kernels wait this long, scattered, before they gather into the ring. */
const GATHER_AFTER_MS = 700;

/**
 * The student's own page: one thing to start, one thing to do next, then the
 * four solutions with their progress. Results and photos of the project live on
 * the project page. Shown unless the gamified home is switched on in Settings.
 */
export default function ResearchHome({
  name,
  now,
  sessions,
  goldenRunning,
  openChat,
}: {
  name: string;
  now: number;
  sessions: readonly FocusSession[];
  goldenRunning: boolean;
  openChat: () => void;
}) {
  const [data] = useResearch();
  // The app clock ticks once a minute. Read the time again on arrival, so a
  // challenge started a moment ago on another page shows as running, not upcoming.
  const [arrivedAt] = useState(() => Date.now());
  const clock = Math.max(now, arrivedAt);
  const [gathered, setGathered] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setGathered(true), GATHER_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);
  const joined = data.consent.granted;
  const today = vietnamDay(clock);
  const doneToday = sessions.filter(
    (s) => s.status === "completed" && vietnamDay(Date.parse(s.completed_at ?? s.ends_at)) === today,
  ).length;
  const next = nextStep(data, clock);
  // "Start a session" is already the big button, so it is not said twice.
  const showNext = next.id !== "golden" && next.id !== "rest";

  return (
    <div className="ui-page hm" data-no-reveal="">
      <section className="hm-start" data-ground="night" data-panel="" aria-labelledby="hm-hello">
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
          <p className="ui-lead">
            {goldenRunning
              ? "Phiên 20 phút của em vẫn đang chạy."
              : doneToday
                ? `Hôm nay em đã xong ${doneToday} phiên. Muốn làm thêm một việc nữa không?`
                : "Hôm nay chọn một việc trên giấy, rồi dành trọn 20 phút cho nó."}
          </p>
          <Link className="ui-btn" data-kind="gold" data-size="lg" to={goldenRunning ? GOLDEN_TASK_PATH : "/tap-trung-vang"}>
            {goldenRunning ? "Quay lại phiên 20 phút" : "Bắt đầu 20 phút"}
            <ArrowRight size={20} className="ui-go" aria-hidden="true" />
          </Link>
        </div>
        <div className="hm-dial" aria-hidden="true">
          <GatherCanvas gathered={gathered} shape="ring" radius={0.37} count={40} seed={12} />
          <p>
            <strong>20</strong>
            phút
          </p>
        </div>
      </section>

      {showNext && (
        <section className="hm-next" data-tone="trace" aria-labelledby="hm-next">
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
        <SessionSteps />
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
        <ul className="hm-tiles">
          {tilesFor(data, clock).map((tile) => (
            <li key={tile.tone} data-tone={tile.tone}>
              <Link className="hm-tile" to={tile.to}>
                <SolutionArt tone={tile.tone} />
                <strong>{tile.name}</strong>
                <span>{joined ? tile.status : tile.about}</span>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="ui-rows">
          <li>
            <Link className="ui-row" to="/nghien-cuu#khao-sat" data-tone="trace">
              <span className="ui-row-icon">
                <ClipboardList size={22} aria-hidden="true" />
              </span>
              <span className="ui-row-text">
                <strong>Phiếu khảo sát trước và sau 7 tuần</strong>
                <small>{joined ? surveyStatus(data) : "Bốn câu hỏi ngắn, làm lúc bắt đầu và lúc kết thúc"}</small>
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
        <ul className="ui-rows">
          <li>
            <Link className="ui-row" to={URGE_SOS_PATH} data-tone="detox">
              <span className="ui-row-icon">
                <Waves size={22} aria-hidden="true" />
              </span>
              <span className="ui-row-text">
                <strong>Đang muốn lướt điện thoại?</strong>
                <small>Ở lại với cảm giác đó 90 giây rồi mới quyết định</small>
              </span>
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </Link>
          </li>
          <li>
            <button type="button" className="ui-row" onClick={openChat} data-tone="golden">
              <span className="ui-row-icon">
                <MessageCircle size={22} aria-hidden="true" />
              </span>
              <span className="ui-row-text">
                <strong>Bài khó, chưa biết bắt đầu từ đâu?</strong>
                <small>Trợ lý “Cứu trợ tập trung” chia nhỏ việc học cùng em</small>
              </span>
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </button>
          </li>
          <li>
            <Link className="ui-row" to={LETTER_PATH} data-tone="family">
              <span className="ui-row-icon">
                <Mail size={22} aria-hidden="true" />
              </span>
              <span className="ui-row-text">
                <strong>Thư gửi em của 7 tuần sau</strong>
                <small>Viết hôm nay, niêm phong trên máy này, mở sau 49 ngày</small>
              </span>
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </section>

      <Suspense fallback={null}>
        <FiniteFeed data={data} now={clock} />
      </Suspense>

      <Link className="ui-row hm-project" to="/gioi-thieu-du-an#ket-qua" data-tone="ink">
        <span className="ui-row-icon">
          <Images size={22} aria-hidden="true" />
        </span>
        <span className="ui-row-text">
          <strong>Kết quả nghiên cứu và hình ảnh ở trường</strong>
          <small>Xem trên trang Giới thiệu dự án</small>
        </span>
        <ArrowRight size={20} className="ui-go" aria-hidden="true" />
      </Link>
    </div>
  );
}
