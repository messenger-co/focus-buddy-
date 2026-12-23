import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { decimal } from "../foundation/language";
import Flock from "../ui/scene/Flock";
import { readingStats } from "./analysis";
import { dmy } from "./labels";
import { SUMMARY_QR_ID } from "./paths";
import StepPicture, { type StepPictureId } from "./StepPicture";
import { indexOf, journalDays, openDetox, type ResearchData } from "./store";

const PATH = "/nghien-cuu";

export type TrailState = "done" | "part" | "todo";
export type TrailStep = {
  /** Also names the picture of the task. */
  id: StepPictureId;
  title: string;
  /** What it is, or how far the student has come with it. */
  note: string;
  to: string;
  /** Opens the survey on this round. */
  round?: "pre" | "post";
  state: TrailState;
};
export type TrailPhase = { title: string; steps: TrailStep[] };

/** Days of the 7-day journal that hold an entry or a rating. */
export const journalLogged = (data: ResearchData) =>
  data.journalStart
    ? journalDays(data.journalStart).filter((d) => data.usage.some((u) => u.date === d) || data.dayRatings[d]).length
    : 0;

/** Everything the study asks of a student, in order, with what this student has recorded so far. */
export function trailPhases(data: ResearchData): TrailPhase[] {
  const pre = data.surveys.find((s) => s.round === "pre");
  const post = data.surveys.find((s) => s.round === "post");
  const [first] = data.assessments;
  const last = data.assessments.at(-1);
  const days = journalLogged(data);
  const recorded = data.detox.filter((c) => c.outcome).length;
  const won = data.detox.filter((c) => c.outcome?.result === "done").length;
  const reading = readingStats(data);
  const signed = [data.family.rulesSignedAt, data.family.pledgeSignedAt].filter(Boolean).length;
  return [
    {
      title: "Lúc bắt đầu",
      steps: [
        {
          id: "pre",
          title: "Khảo sát lần 1",
          note: pre ? `Đã làm ngày ${dmy(pre.date)}` : "Bốn câu hỏi ngắn",
          to: `${PATH}#khao-sat`,
          round: "pre",
          state: pre ? "done" : "todo",
        },
        {
          id: "index",
          title: "Tự chấm 5 tiêu chí",
          note: first ? `Trung bình ${decimal(indexOf(first.scores), 2)} sao, ngày ${dmy(first.date)}` : "Mỗi tiêu chí từ 1 đến 5 sao",
          to: `${PATH}#bo-chi-so`,
          state: first ? "done" : "todo",
        },
        {
          id: "journal",
          title: "Nhật ký Dấu chân số 7 ngày",
          note: days ? `Đã ghi ${days} trong 7 ngày` : "Ghi lại mỗi lần em dùng máy",
          to: `${PATH}#nhat-ky`,
          state: days >= 7 ? "done" : days ? "part" : "todo",
        },
      ],
    },
    {
      title: "Trong 7 tuần",
      steps: [
        {
          id: "golden",
          title: "20 phút tập trung vàng",
          note: data.golden.length ? `Đã lưu ${data.golden.length} phiên` : "Một việc trên giấy, điện thoại úp xuống",
          to: "/tap-trung-vang",
          state: data.golden.length ? "done" : "todo",
        },
        {
          id: "detox",
          title: "24 giờ không Bỏng ngô",
          note: openDetox(data)
            ? "Đang có một thử thách chưa ghi kết quả"
            : recorded
              ? `${won} trong ${recorded} lần hoàn thành trọn vẹn`
              : "Một ngày không lướt vô thức",
          to: "/popcorn-detox",
          state: recorded ? "done" : openDetox(data) ? "part" : "todo",
        },
        {
          id: "reading",
          title: "Đọc sâu mỗi tuần",
          note: reading
            ? `${reading.sessions} buổi, trung bình ${decimal(reading.avgMinutes, Number.isInteger(reading.avgMinutes) ? 0 : 1)} phút`
            : "Đọc sách giấy 20 đến 30 phút",
          to: "/popcorn-detox#doc-sau",
          state: reading ? "done" : "todo",
        },
        {
          id: "family",
          title: "Quy tắc và cam kết với gia đình",
          note: signed === 2 ? "Đã ký cả hai bản" : signed ? "Đã ký 1 trong 2 bản" : "Hai bản giấy, cả nhà cùng ký",
          to: `/ba-nha-dong-hanh#${data.family.rulesSignedAt ? "cam-ket" : "quy-tac"}`,
          state: signed === 2 ? "done" : signed ? "part" : "todo",
        },
      ],
    },
    {
      title: "Lúc kết thúc",
      steps: [
        {
          id: "post",
          title: "Khảo sát lần 2",
          note: post ? `Đã làm ngày ${dmy(post.date)}` : "Vẫn những câu hỏi ấy, để em so với lần 1",
          to: `${PATH}#khao-sat`,
          round: "post",
          state: post ? "done" : "todo",
        },
        {
          id: "index-again",
          title: "Tự chấm lần nữa",
          note:
            last && data.assessments.length > 1
              ? `Lần gần nhất: ${decimal(indexOf(last.scores), 2)} sao, ngày ${dmy(last.date)}`
              : "Để em thấy mình thay đổi ra sao",
          to: `${PATH}#bo-chi-so`,
          state: data.assessments.length > 1 ? "done" : "todo",
        },
      ],
    },
  ];
}

/** A shoe print, the campaign's "dấu chân số": sole and heel, mirrored for the left foot. */
export function Print({ left = false }: { left?: boolean }) {
  return (
    <g className="tr-print" transform={left ? "scale(-1 1)" : undefined}>
      <path className="tr-sole" d="M-6.8 7.4C-7.5 5-8.1 3.3-8.5 1-10-7-8.2-21.5.5-21.5 8.7-21.5 10-12 8.6-4 8 0 7.3 3.8 7 7.4z" />
      <path className="tr-heel" d="M-6.2 12.8H6.8c.1 1 .1 2 .1 3 0 7.6-12.9 7.6-12.9 0 0-1-.1-2-.2-3z" />
    </g>
  );
}

/** The path of the walk: from the grass in front to the sunrise between the hills. */
const PATH_LINE = [
  [96, 470],
  [470, 414],
  [196, 262],
  [470, 184],
] as const;
const NEAR = 470;
const FAR = 184;

function onPath(t: number) {
  const u = 1 - t;
  const [a, b, c, d] = PATH_LINE;
  const at = (k: 0 | 1) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
  const lean = (k: 0 | 1) => 3 * u * u * (b[k] - a[k]) + 6 * u * t * (c[k] - b[k]) + 3 * t * t * (d[k] - c[k]);
  const y = at(1);
  return { x: at(0), y, angle: Math.atan2(lean(1), lean(0)), size: Math.max(0, (y - FAR) / (NEAR - FAR)) };
}
const STOPS = Array.from({ length: 61 }, (_, i) => onPath(i / 60));

/** The ground of the path: as wide as a road in front, a thread at the horizon. */
const WAY = (() => {
  const side = (way: 1 | -1) =>
    STOPS.map(({ x, y, angle, size }) => {
      const half = (way * (12 + size * 124)) / 2;
      return `${(x - Math.sin(angle) * half).toFixed(1)} ${(y + Math.cos(angle) * half).toFixed(1)}`;
    });
  return `M${side(1).join("L")}L${side(-1).reverse().join("L")}Z`;
})();

/** Where so many prints fall: left and right by turns, closer together the further they are. */
function footfalls(count: number) {
  const scale = (size: number) => 0.62 + size * 0.86;
  const walked = [0];
  for (let i = 1; i < STOPS.length; i++) {
    const [a, b] = [STOPS[i - 1], STOPS[i]];
    walked.push(walked[i - 1] + Math.hypot(b.x - a.x, b.y - a.y) / scale(b.size));
  }
  const whole = walked[walked.length - 1];
  return Array.from({ length: count }, (_, i) => {
    const goal = whole * (0.075 + (i / Math.max(1, count - 1)) * 0.86);
    const at = STOPS[walked.findIndex((w) => w >= goal)];
    const grown = scale(at.size);
    const side = (i % 2 ? 1 : -1) * 15 * grown;
    return {
      x: (at.x - Math.sin(at.angle) * side).toFixed(1),
      y: (at.y + Math.cos(at.angle) * side).toFixed(1),
      turn: ((at.angle * 180) / Math.PI + 90).toFixed(1),
      size: grown.toFixed(2),
    };
  });
}

/**
 * The seven weeks as a walk towards the morning: one print for each task, pressed in once it is
 * done. Light keeps walking the way ahead, print by print, and the sun comes up as it arrives.
 */
export function TrailArt({
  steps,
  next,
  hot,
  onHot,
  onOpen,
}: {
  steps: TrailStep[];
  next?: string;
  hot: string | null;
  onHot: (id: string | null) => void;
  onOpen: (step: TrailStep) => void;
}) {
  const falls = footfalls(steps.length);
  return (
    <svg className="tr-art" viewBox="0 0 640 470" preserveAspectRatio="xMidYMax slice" aria-hidden="true" onPointerLeave={() => onHot(null)}>
      <defs>
        <radialGradient id="tr-sun">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset="0.16" stopColor="#ffd98a" stopOpacity="0.86" />
          <stop offset="0.5" stopColor="#ffb55e" stopOpacity="0.3" />
          <stop offset="1" stopColor="#ffb55e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tr-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3c5cc4" />
          <stop offset="1" stopColor="#6f8fe6" />
        </linearGradient>
        <linearGradient id="tr-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2447b0" />
          <stop offset="1" stopColor="#3f66d8" />
        </linearGradient>
        <linearGradient id="tr-land" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c55c6" />
          <stop offset="0.34" stopColor="#1b3d9f" />
          <stop offset="1" stopColor="#0a1a55" />
        </linearGradient>
        <linearGradient id="tr-way" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#6d8de4" />
          <stop offset="0.5" stopColor="#a9bff5" />
          <stop offset="1" stopColor="#ffe6b8" />
        </linearGradient>
      </defs>
      <circle className="tr-glow" cx="470" cy="176" r="210" fill="url(#tr-sun)" />
      <circle className="tr-sun" cx="470" cy="166" r="31" fill="#fff3d0" />
      <g className="tr-clouds" fill="#dfe8ff" fillOpacity="0.2">
        <path d="M296 118c17-2 21-9 37-8 7-10 25-11 33-2 12-5 24-1 28 6 16-1 25 3 45 4Z" />
        <path d="M476 74c14-2 18-7 31-7 6-8 21-9 28-1 10-5 20-1 23 5 13-1 20 2 36 3Z" />
      </g>
      <Flock from={150} to={720} rest={392} y={74} seconds={19} delay={8} size={0.62} color="#dbe6ff" />
      <path d="M150 190c16-6 24-48 48-50 20 0 24 30 44 34 14-12 24-62 56-64 28 0 32 48 54 58 12-8 20-32 40-34 20 0 26 38 48 52 20 4 34 2 48-6 16-10 24-74 58-76 30 0 36 52 60 62 14-10 20-30 42-32v64H150Z" fill="url(#tr-far)" />
      <path d="M210 206c20-4 28-34 54-36 22 0 28 22 50 28 24-4 40-14 70-12 40 2 62 14 92 10 26-6 34-44 66-46 30 0 38 32 66 38 16 4 26 0 40-2v60H210Z" fill="url(#tr-hill)" />
      <path d="M0 238c90-34 210-52 340-52 120 0 220 8 330 22v292H0Z" fill="url(#tr-land)" />
      <path d={WAY} fill="url(#tr-way)" />
      <g className="tr-grass" stroke="#4f79e6" strokeWidth="3.5" strokeLinecap="round" fill="none">
        <path d="M66 372c-2-12-8-18-14-22M66 372c0-14 2-22 6-28M66 372c4-9 11-13 18-15" />
        <path d="M404 366c-2-11-7-17-13-20M404 366c0-13 2-20 6-26M404 366c3-9 10-13 17-14" strokeWidth="3" />
        <path d="M228 276c-1-7-5-11-8-13M228 276c0-8 1-13 4-17M228 276c2-5 6-8 11-9" strokeWidth="2.4" />
        <path d="M528 246c-1-6-4-9-7-11M528 246c0-7 1-10 3-14M528 246c2-4 5-6 9-7" strokeWidth="2.2" />
        <path d="M590 372c-2-11-7-17-13-20M590 372c0-13 2-20 6-26M590 372c3-9 10-13 17-14" strokeWidth="3" />
      </g>
      {steps.map((step, i) => {
        const { x, y, turn, size } = falls[i];
        return (
          <g key={step.id} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
            <g
              className="tr-step"
              data-state={step.state}
              data-next={step.id === next || undefined}
              data-hot={step.id === hot || undefined}
              style={{ "--i": i } as CSSProperties}
              onPointerEnter={() => onHot(step.id)}
              onClick={() => onOpen(step)}
            >
              {step.id === next && <circle className="tr-ring" r="30" />}
              <circle className="tr-reach" r="27" />
              <Print left={i % 2 === 0} />
              <g className="tr-walk">
                <Print left={i % 2 === 0} />
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

const WORD: Record<TrailState, string> = { done: "Đã làm", part: "Đang làm", todo: "" };

/** One task: its picture, what it is, and how far the student has come. */
function TrailCard({ step, next, onHot }: { step: TrailStep; next: boolean; onHot?: (id: string | null) => void }) {
  const word = next && step.state !== "part" ? "Việc tiếp theo" : WORD[step.state];
  return (
    <Link
      className="tr-card"
      to={step.to}
      state={step.round ? { round: step.round } : undefined}
      data-state={step.state}
      data-next={next || undefined}
      onPointerEnter={() => onHot?.(step.id)}
      onPointerLeave={() => onHot?.(null)}
      onFocus={() => onHot?.(step.id)}
      onBlur={() => onHot?.(null)}
    >
      <StepPicture id={step.id} className="tr-pic" />
      <span className="tr-text">
        <strong>{step.title}</strong>
        <small>{step.note}</small>
        {word && (
          <span className="tr-word">
            {step.state === "done" && !next && <Check size={16} strokeWidth={2.6} aria-hidden="true" />}
            {word}
          </span>
        )}
      </span>
    </Link>
  );
}

/** The same tasks as cards to press: before, during and after the seven weeks, side by side. */
export function TrailList({
  phases,
  joined,
  next,
  onHot,
}: {
  phases: TrailPhase[];
  joined: boolean;
  next?: string;
  onHot?: (id: string | null) => void;
}) {
  return (
    <div className="tr-list">
      {phases.map((phase, p) => (
        <section key={phase.title} aria-labelledby={`tr-phase-${p}`}>
          <h3 id={`tr-phase-${p}`} className="ui-h3">
            {phase.title}
          </h3>
          <ul>
            {phase.steps.map((step) => (
              <li key={step.id}>
                <TrailCard step={step} next={step.id === next} onHot={onHot} />
              </li>
            ))}
            {p === phases.length - 1 && joined && (
              <li>
                <Link className="tr-card" to={`${PATH}#${SUMMARY_QR_ID}`}>
                  <StepPicture id="send" className="tr-pic" />
                  <span className="tr-text">
                    <strong>Nộp cho thầy cô</strong>
                    <small>Thầy cô quét một mã QR là xong</small>
                  </span>
                </Link>
              </li>
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}
