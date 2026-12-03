import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  House,
  Leaf,
  ShieldCheck,
  Sparkles,
  Sun,
  Timer,
} from "lucide-react";
import CampaignShowcase, { TopCampaignBanner } from "../foundation/CampaignShowcase";
import { timeOfDayContext } from "../foundation/engagement";
import { english, locale, tr } from "../foundation/language";
import GoldenHomeFeature from "../golden/GoldenHomeFeature";
import HomeFindings from "./HomeFindings";
import { readingStats } from "./analysis";
import { detoxEnd, detoxStatus, journalDays, openDetox, type ResearchData } from "./store";
import { useResearch } from "./useResearch";
import "./research.css";
import "./home.css";

const time = (ms: number | string) =>
  new Date(ms).toLocaleString(locale, { weekday: "short", hour: "2-digit", minute: "2-digit" });

function surveyStatus(data: ResearchData) {
  const done = (round: "pre" | "post") => data.surveys.some((s) => s.round === round);
  const mark = (ok: boolean) => (ok ? tr("đã làm", "done") : tr("chưa làm", "not yet"));
  return tr(
    `Lần 1: ${mark(done("pre"))} · Lần 2: ${mark(done("post"))}`,
    `Round 1: ${mark(done("pre"))} · Round 2: ${mark(done("post"))}`,
  );
}

function detoxLine(data: ResearchData, now: number) {
  const open = openDetox(data);
  if (open) {
    const status = detoxStatus(open, now);
    if (status === "upcoming") return tr(`Thử thách 24 giờ bắt đầu ${time(open.startAt)}`, `24-hour challenge starts ${time(open.startAt)}`);
    if (status === "active") return tr(`Đang trong 24 giờ, kết thúc ${time(detoxEnd(open))}`, `In your 24 hours, ending ${time(detoxEnd(open))}`);
    return tr("Đã đủ 24 giờ: hãy ghi kết quả", "24 hours are up: record your result");
  }
  const recorded = data.detox.filter((c) => c.outcome);
  const done = recorded.filter((c) => c.outcome?.result === "done").length;
  return recorded.length
    ? tr(`Thử thách 24 giờ: ${done}/${recorded.length} lần trọn vẹn`, `24-hour challenge: ${done}/${recorded.length} completed`)
    : tr("Chưa đăng ký thử thách 24 giờ", "No 24-hour challenge yet");
}

function journalLine(data: ResearchData) {
  if (!data.journalStart) return tr("Nhật ký 7 ngày: chưa bắt đầu", "7-day journal: not started");
  const days = journalDays(data.journalStart).filter(
    (d) => data.usage.some((u) => u.date === d) || data.dayRatings[d],
  ).length;
  return tr(`Nhật ký 7 ngày: đã ghi ${days}/7 ngày`, `7-day journal: ${days}/7 days logged`);
}

type Card = {
  id: string;
  icon: typeof Leaf;
  kicker: [string, string];
  title: [string, string];
  about: [string, string];
  status: string[];
  to: string;
  action: [string, string];
};

/**
 * Home page built around the study: the pre/post survey and the report's four
 * solutions, each with this student's own progress. Shown unless the gamified
 * home is switched on under the beta settings.
 */
export default function ResearchHome({
  name,
  now,
  goldenRunning,
  openChat,
}: {
  name: string;
  now: number;
  goldenRunning: boolean;
  openChat: () => void;
}) {
  const [data] = useResearch();
  // The app clock ticks once a minute. Read the time again on arrival, so a
  // challenge started a moment ago on another page shows as running, not upcoming.
  const [arrivedAt] = useState(() => Date.now());
  const clock = Math.max(now, arrivedAt);
  const joined = data.consent.granted;
  const greeting = timeOfDayContext(clock, english);
  const reading = readingStats(data);
  const f = data.family;
  const cards: Card[] = [
    {
      id: "survey",
      icon: ClipboardList,
      kicker: ["Khảo sát", "Survey"],
      title: ["Phiếu khảo sát trước và sau tác động", "Before and after survey"],
      about: [
        "Bốn câu hỏi về nhận thức Popcorn Brain, thời gian giải trí, khả năng tập trung và biện pháp hạn chế.",
        "Four questions on Popcorn Brain awareness, screen entertainment, focus and the steps you take.",
      ],
      status: [surveyStatus(data)],
      to: "/nghien-cuu#khao-sat",
      action: ["Làm khảo sát", "Answer the survey"],
    },
    {
      id: "detox",
      icon: Leaf,
      kicker: ["Giải pháp 1", "Solution 1"],
      title: ["Chiến dịch Popcorn Brain Detox", "Popcorn Brain Detox campaign"],
      about: [
        "Thử thách 24 giờ không Bỏng ngô và Deep Reading Journal mỗi tuần.",
        "The 24 hours without popcorn challenge and a weekly Deep Reading Journal.",
      ],
      status: [
        detoxLine(data, clock),
        reading
          ? tr(`Đọc sâu: ${reading.sessions} phiên, trung bình ${reading.avgMinutes} phút`, `Deep reading: ${reading.sessions} sessions, ${reading.avgMinutes} min on average`)
          : tr("Đọc sâu: chưa có phiên nào", "Deep reading: no sessions yet"),
      ],
      to: "/popcorn-detox",
      action: ["Mở chiến dịch", "Open the campaign"],
    },
    {
      id: "index",
      icon: BookOpen,
      kicker: ["Giải pháp 2", "Solution 2"],
      title: ["Bộ chỉ số Popcorn Brain và Dấu chân số", "Popcorn Brain index and Digital Footprint"],
      about: [
        "Tự đánh giá 5 tiêu chí (1–5 điểm) và ghi Nhật ký Dấu chân số 7 ngày.",
        "Rate yourself on 5 criteria (1–5) and keep the 7-day Digital Footprint journal.",
      ],
      status: [
        data.assessments.length
          ? tr(`Đã tự đánh giá ${data.assessments.length} lần`, `${data.assessments.length} self-assessments`)
          : tr("Chưa tự đánh giá", "No self-assessment yet"),
        journalLine(data),
      ],
      to: "/nghien-cuu",
      action: ["Mở hồ sơ", "Open my record"],
    },
    {
      id: "golden",
      icon: Timer,
      kicker: ["Giải pháp 3", "Solution 3"],
      title: ["20 phút tập trung vàng cùng Chatbot AI", "Golden 20 minutes with the AI chatbot"],
      about: [
        "Nhận nhiệm vụ trong 1–2 phút, làm 20 phút trên giấy, tự đánh giá và nhận phản hồi.",
        "Get a task in 1–2 minutes, work 20 minutes on paper, reflect and get feedback.",
      ],
      status: [
        data.golden.length
          ? tr(`Đã lưu ${data.golden.length} phiên vào hồ sơ`, `${data.golden.length} sessions in your record`)
          : tr("Chưa có phiên nào trong hồ sơ", "No sessions in your record yet"),
      ],
      to: "/tap-trung-vang",
      action: ["Bắt đầu 20 phút", "Start 20 minutes"],
    },
    {
      id: "family",
      icon: House,
      kicker: ["Giải pháp 4", "Solution 4"],
      title: ["Ba nhà đồng hành", "Three homes together"],
      about: [
        "Quy tắc gia đình số, Cam kết học tập tập trung và công cụ quản lý thời gian màn hình.",
        "Family Digital Rules, the Focused Study Pledge and screen-time tools.",
      ],
      status: [
        `${f.rulesSignedAt ? tr("Quy tắc gia đình: đã ký", "Family rules: signed") : tr("Quy tắc gia đình: chưa ghi nhận", "Family rules: not recorded")} · ${
          f.pledgeSignedAt ? tr("Cam kết: đã ký", "Pledge: signed") : tr("Cam kết: chưa ghi nhận", "Pledge: not recorded")
        }`,
        f.tools.length
          ? tr(`Đang dùng ${f.tools.length} công cụ quản lý thời gian`, `Using ${f.tools.length} screen-time tools`)
          : tr("Chưa chọn công cụ quản lý thời gian", "No screen-time tool chosen"),
      ],
      to: "/ba-nha-dong-hanh",
      action: ["Mở mô hình", "Open the model"],
    },
  ];
  const pair = (p: [string, string]) => tr(p[0], p[1]);
  return (
    <>
      <div className="page-heading rh-intro">
        <div>
          <div className="eyebrow">{greeting.eyebrow}</div>
          <h1>{tr(`Chào ${name},`, `Hello ${name},`)}</h1>
          <p>
            {tr(
              "Focus Buddy là ứng dụng của đề tài nghiên cứu Popcorn Brain ở học sinh THCS: bốn giải pháp của đề tài trong một ứng dụng. Mọi ghi chép nghiên cứu chỉ lưu trên thiết bị này.",
              "Focus Buddy is the app of the Popcorn Brain study among lower-secondary students: the study's four solutions in one app. Research records stay on this device.",
            )}
          </p>
        </div>
        <div className="date-chip">
          <Sun size={17} aria-hidden="true" />
          {new Intl.DateTimeFormat(locale, {
            weekday: "long",
            day: "numeric",
            month: "numeric",
            timeZone: "Asia/Ho_Chi_Minh",
          }).format(new Date(clock))}
        </div>
      </div>
      <GoldenHomeFeature running={goldenRunning} />
      <HomeFindings />
      <section className="research-section rh-hub" aria-labelledby="rh-title">
        <span className="section-kicker">{tr("ĐỀ TÀI POPCORN BRAIN", "THE POPCORN BRAIN STUDY")}</span>
        <h2 id="rh-title">{tr("Hành trình của em qua bốn giải pháp", "Your path through the four solutions")}</h2>
        {!joined && (
          <div className="research-join" role="note">
            <ShieldCheck size={18} aria-hidden="true" />
            <div>
              <p>
                {tr(
                  "Tham gia nghiên cứu là tự nguyện và cần Phiếu đồng ý của cha mẹ (Phiếu IVd). Khi tham gia, em nhận một mã ẩn danh và tiến độ dưới đây được lưu trên thiết bị này.",
                  "Taking part is voluntary and needs your parent's consent form (Phiếu IVd). Once you join, you get an anonymous code and the progress below is saved on this device.",
                )}
              </p>
              <Link className="button secondary" to="/nghien-cuu">
                {tr("Tìm hiểu và tham gia", "Learn more and join")}
              </Link>
            </div>
          </div>
        )}
        <ul className="rh-cards">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <li key={card.id} className={`rh-card rh-${card.id}`}>
                <span className="rh-kicker">
                  <Icon size={16} aria-hidden="true" /> {pair(card.kicker)}
                </span>
                <h3 id={`rh-${card.id}-title`}>{pair(card.title)}</h3>
                <p>{pair(card.about)}</p>
                {joined && (
                  <ul className="rh-status" aria-label={tr("Tiến độ của em", "Your progress")}>
                    {card.status.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                )}
                <Link
                  className="text-link rh-link"
                  to={card.to}
                  aria-describedby={`rh-${card.id}-title`}
                >
                  {pair(card.action)} <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
        <button type="button" className="assistant-card rh-chat" onClick={openChat}>
          <span>
            <Sparkles size={21} aria-hidden="true" />
          </span>
          <div>
            <strong>{tr("Chatbot “Cứu trợ tập trung”", "“Focus Rescue” chatbot")}</strong>
            <small>{tr("Lập kế hoạch, chia nhỏ nhiệm vụ học tập", "Plan and break your study tasks into steps")}</small>
          </div>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </section>
      <TopCampaignBanner />
      <CampaignShowcase />
    </>
  );
}
