import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  ClipboardList,
  House,
  Leaf,
  Mail,
  ShieldCheck,
  Sparkles,
  Sun,
  Timer,
  Waves,
} from "lucide-react";
import CampaignShowcase, { TopCampaignBanner } from "../foundation/CampaignShowcase";
import { LETTER_PATH, URGE_SOS_PATH } from "../feed/paths";
import { greeting, locale } from "../foundation/language";
import GoldenHomeFeature from "../golden/GoldenHomeFeature";
import HomeFindings from "./HomeFindings";
import { readingStats } from "./analysis";
import { detoxEnd, detoxStatus, journalDays, openDetox, type ResearchData } from "./store";
import { useResearch } from "./useResearch";
import "./research.css";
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

type Card = {
  id: string;
  icon: typeof Leaf;
  kicker: string;
  title: string;
  about: string;
  status: string[];
  to: string;
  action: string;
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
  const reading = readingStats(data);
  const f = data.family;
  const cards: Card[] = [
    {
      id: "survey",
      icon: ClipboardList,
      kicker: "Khảo sát",
      title: "Phiếu khảo sát trước và sau tác động",
      about: "Bốn câu hỏi về nhận thức Popcorn Brain, thời gian giải trí, khả năng tập trung và biện pháp hạn chế.",
      status: [surveyStatus(data)],
      to: "/nghien-cuu#khao-sat",
      action: "Làm khảo sát",
    },
    {
      id: "detox",
      icon: Leaf,
      kicker: "Giải pháp 1",
      title: "Chiến dịch Popcorn Brain Detox",
      about: "Thử thách 24 giờ không Bỏng ngô và Deep Reading Journal (nhật ký đọc sâu) mỗi tuần.",
      status: [
        detoxLine(data, clock),
        reading
          ? `Đọc sâu: ${reading.sessions} phiên, trung bình ${reading.avgMinutes} phút`
          : "Đọc sâu: chưa có phiên nào",
      ],
      to: "/popcorn-detox",
      action: "Mở chiến dịch",
    },
    {
      id: "index",
      icon: BookOpen,
      kicker: "Giải pháp 2",
      title: "Bộ chỉ số Popcorn Brain và Dấu chân số",
      about: "Tự đánh giá 5 tiêu chí (1–5 điểm) và ghi Nhật ký Dấu chân số 7 ngày.",
      status: [
        data.assessments.length
          ? `Đã tự đánh giá ${data.assessments.length} lần`
          : "Chưa tự đánh giá",
        journalLine(data),
      ],
      to: "/nghien-cuu",
      action: "Mở hồ sơ",
    },
    {
      id: "golden",
      icon: Timer,
      kicker: "Giải pháp 3",
      title: "20 phút tập trung vàng cùng Chatbot AI",
      about: "Nhận nhiệm vụ trong 1–2 phút, làm 20 phút trên giấy, tự đánh giá và nhận phản hồi.",
      status: [
        data.golden.length
          ? `Đã lưu ${data.golden.length} phiên vào hồ sơ`
          : "Chưa có phiên nào trong hồ sơ",
      ],
      to: "/tap-trung-vang",
      action: "Bắt đầu 20 phút",
    },
    {
      id: "family",
      icon: House,
      kicker: "Giải pháp 4",
      title: "Ba nhà đồng hành",
      about: "Quy tắc gia đình số, Cam kết học tập tập trung và công cụ quản lý thời gian màn hình.",
      status: [
        `${f.rulesSignedAt ? "Đã ký Quy tắc gia đình số" : "Chưa ký Quy tắc gia đình số"}, ${
          f.pledgeSignedAt ? "đã ký Cam kết học tập" : "chưa ký Cam kết học tập"
        }`,
        f.tools.length
          ? `Đang dùng ${f.tools.length} công cụ quản lý thời gian`
          : "Chưa chọn công cụ quản lý thời gian",
      ],
      to: "/ba-nha-dong-hanh",
      action: "Mở mô hình",
    },
  ];
  return (
    <>
      <div className="page-heading rh-intro">
        <div>
                    <h1>{greeting(name)}</h1>
          <p>
            Focus Buddy là ứng dụng của đề tài nghiên cứu Popcorn Brain ở học sinh THCS: bốn giải pháp của đề tài trong một ứng dụng. Mọi ghi chép nghiên cứu chỉ lưu trên thiết bị này.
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
      <Suspense fallback={null}>
        <FiniteFeed data={data} now={clock} />
      </Suspense>
      <section className="rh-tools" aria-label="Hai việc nhỏ ngoài giờ học">
        <Link className="rh-tool" to={URGE_SOS_PATH}>
          <Waves size={20} aria-hidden="true" />
          <span>
            <strong>Đang muốn lướt điện thoại?</strong>
            <small>Ở lại với cảm giác đó 90 giây rồi mới quyết định.</small>
          </span>
        </Link>
        <Link className="rh-tool" to={LETTER_PATH}>
          <Mail size={20} aria-hidden="true" />
          <span>
            <strong>Thư gửi em của 7 tuần sau</strong>
            <small>Viết hôm nay, niêm phong trên máy này, mở sau 49 ngày.</small>
          </span>
        </Link>
      </section>
      <HomeFindings />
      <section className="research-section rh-hub" aria-labelledby="rh-title">
        <h2 id="rh-title">Hành trình của em qua bốn giải pháp</h2>
        {!joined && (
          <div className="research-join" role="note">
            <ShieldCheck size={18} aria-hidden="true" />
            <div>
              <p>
                Tham gia nghiên cứu là tự nguyện và cần Phiếu đồng ý của cha mẹ (Phiếu IVd). Khi tham gia, em nhận một mã ẩn danh và tiến độ dưới đây được lưu trên thiết bị này.
              </p>
              <Link className="button secondary" to="/nghien-cuu">
                Tìm hiểu và tham gia
              </Link>
            </div>
          </div>
        )}
        <ul className="rh-cards">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <li key={card.id} className={`rh-card rh-${card.id}`}>
                <h3 id={`rh-${card.id}-title`}>
                  <Icon size={18} aria-hidden="true" className="rh-title-icon" />
                  {card.title} <span className="heading-meta">{card.kicker}</span>
                </h3>
                <p>{card.about}</p>
                {joined && (
                  <ul className="rh-status" aria-label="Tiến độ của em">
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
                  {card.action}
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
            <strong>Chatbot “Cứu trợ tập trung”</strong>
            <small>Lập kế hoạch, chia nhỏ nhiệm vụ học tập</small>
          </div>
        </button>
      </section>
      <TopCampaignBanner />
      <CampaignShowcase />
    </>
  );
}
