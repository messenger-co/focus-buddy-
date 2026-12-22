import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Send } from "lucide-react";
import { decimal } from "../foundation/language";
import { readingStats } from "./analysis";
import { dmy } from "./labels";
import { SUMMARY_QR_ID } from "./paths";
import { indexOf, journalDays, openDetox, type ResearchData } from "./store";

const PATH = "/nghien-cuu";

export type TrailState = "done" | "part" | "todo";
export type TrailStep = {
  id: string;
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
      <path className="tr-sole" d="M-6.800 7.400C-7.500 5-8.100 3.300-8.500 1-10-7-8.200-21.500.5-21.500 8.700-21.500 10-12 8.600-4 8 0 7.300 3.800 7 7.400z" />
      <path className="tr-heel" d="M-6.200 12.800H6.800c.1 1 .1 2 .1 3 0 7.600-12.900 7.600-12.900 0 0-1-.1-2-.2-3z" />
    </g>
  );
}

const CURVE = [
  [34, 262],
  [250, 330],
  [170, 20],
  [446, 46],
] as const;

/** Where the nth of so many prints falls: left and right by turns along one curve. */
function footfall(i: number, count: number) {
  const t = 0.03 + (i / (count - 1)) * 0.94;
  const u = 1 - t;
  const [a, b, c, d] = CURVE;
  const on = (k: 0 | 1) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
  const lean = (k: 0 | 1) => 3 * u * u * (b[k] - a[k]) + 6 * u * t * (c[k] - b[k]) + 3 * t * t * (d[k] - c[k]);
  const angle = Math.atan2(lean(1), lean(0));
  const side = i % 2 ? 21 : -21;
  return {
    x: (on(0) - Math.sin(angle) * side).toFixed(1),
    y: (on(1) + Math.cos(angle) * side).toFixed(1),
    turn: ((angle * 180) / Math.PI + 90).toFixed(1),
  };
}

/** The walk so far: one print per task, filled once it is done, the next one waiting. */
export function TrailArt({
  steps,
  next,
  hot,
  onHot,
}: {
  steps: TrailStep[];
  next?: string;
  hot: string | null;
  onHot: (id: string | null) => void;
}) {
  return (
    <svg className="tr-art" viewBox="0 0 480 330" aria-hidden="true" onPointerLeave={() => onHot(null)}>
      {steps.map((step, i) => {
        const { x, y, turn } = footfall(i, steps.length);
        return (
          <g key={step.id} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <g
              className="tr-step"
              data-state={step.state}
              data-next={step.id === next || undefined}
              data-hot={step.id === hot || undefined}
              style={{ "--i": i } as CSSProperties}
              onPointerEnter={() => onHot(step.id)}
            >
              {step.id === next && <circle className="tr-ring" r="42" />}
              <circle className="tr-reach" r="34" />
              <g transform="scale(1.5)">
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

/** The same tasks as a list to press, a print beside each. */
export function TrailList({
  phases,
  joined,
  onHot,
}: {
  phases: TrailPhase[];
  joined: boolean;
  onHot?: (id: string | null) => void;
}) {
  let foot = 0;
  return (
    <div className="tr-list">
      {phases.map((phase, p) => (
        <section key={phase.title} aria-labelledby={`tr-phase-${p}`}>
          <h3 id={`tr-phase-${p}`} className="ui-h3">
            {phase.title}
          </h3>
          <ul>
            {phase.steps.map((step) => {
              const left = foot++ % 2 === 0;
              return (
                <li key={step.id}>
                  <Link
                    className="tr-row"
                    to={step.to}
                    state={step.round ? { round: step.round } : undefined}
                    data-state={step.state}
                    data-left={left || undefined}
                    onPointerEnter={() => onHot?.(step.id)}
                    onPointerLeave={() => onHot?.(null)}
                    onFocus={() => onHot?.(step.id)}
                    onBlur={() => onHot?.(null)}
                  >
                    <svg viewBox="-14 -25 28 50" aria-hidden="true">
                      <Print left={left} />
                    </svg>
                    <span className="tr-text">
                      <strong>{step.title}</strong>
                      <small>{step.note}</small>
                    </span>
                    {WORD[step.state] && <span className="tr-word">{WORD[step.state]}</span>}
                    <ArrowRight size={20} className="ui-go" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
            {p === phases.length - 1 && joined && (
              <li>
                <Link className="tr-row" to={`${PATH}#${SUMMARY_QR_ID}`}>
                  <span className="tr-send" aria-hidden="true">
                    <Send size={22} />
                  </span>
                  <span className="tr-text">
                    <strong>Nộp cho thầy cô</strong>
                    <small>Thầy cô quét một mã QR là xong</small>
                  </span>
                  <ArrowRight size={20} className="ui-go" aria-hidden="true" />
                </Link>
              </li>
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}
