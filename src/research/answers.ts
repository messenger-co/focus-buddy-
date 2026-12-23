import { decimal, locale } from "../foundation/language";
import {
  changes,
  distractionChange,
  goldenSeries,
  goldenWeekly,
  indexSeries,
  journalVsTool,
  PURPOSE_ORDER,
  usageByDay,
  usageTotals,
} from "./analysis";
import { PURPOSES, spellMinutes } from "./labels";
import { URGE_CURVE_ID } from "./paths";
import type { ResearchData } from "./store";

/**
 * The five questions of the progress page, each answered in one line from what
 * the student saved. An answer only compares the student's own numbers; it
 * never says why they moved, and no answer is given before there is a number.
 */
export type QuestionId = "xao-nhang" | typeof URGE_CURVE_ID | "tu-cham" | "dung-may" | "khop-may";
export type Question = {
  id: QuestionId;
  ask: string;
  /** What the records say, or null while they cannot say anything. */
  said: string | null;
  /** What brings the first answer, and where to do it. */
  missing: string;
  to: string;
};

export const num = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });
export const two = (n: number) => decimal(n, 2);

/** "Có, từ 3 xuống 1 lần mỗi phiên": both numbers are there, so the first word can be checked. */
function moved(from: number, to: number, better: "less" | "more", unit: string, show = num) {
  if (from === to) return `Vẫn ${show(to)} ${unit}, như lúc đầu`;
  const word = to < from === (better === "less") ? "Có" : "Chưa";
  return `${word}, từ ${show(from)} ${to > from ? "lên" : "xuống"} ${show(to)} ${unit}`;
}

function distraction(data: ResearchData) {
  const change = distractionChange(data);
  if (change) return moved(change.from, change.to, "less", "lần mỗi phiên");
  const [only] = goldenSeries(data);
  if (!only) return null;
  return `Phiên đầu ${only.distractions ? `${only.distractions} lần xao nhãng` : "không lần xao nhãng nào"}. Thêm một phiên nữa là so được`;
}

/** The weeks in which the student counted urges, the only ones that can be compared. */
export const countedWeeks = (data: ResearchData) => goldenWeekly(data).filter((w) => w.avgPhoneUrges !== null);

function urges(data: ResearchData) {
  const weeks = countedWeeks(data);
  if (!weeks.length) return null;
  const first = weeks[0].avgPhoneUrges!;
  if (weeks.length === 1) return `Tuần ${weeks[0].week}: trung bình ${num(first)} lần mỗi phiên. Sang tuần sau là so được`;
  return moved(first, weeks[weeks.length - 1].avgPhoneUrges!, "less", "lần mỗi phiên");
}

function stars(data: ResearchData) {
  const diff = changes(data);
  if (diff) return moved(diff.index.baseline, diff.index.latest, "more", "sao", two);
  const [only] = indexSeries(data);
  return only ? `Lần đầu trung bình ${two(only.index)} sao. Chấm thêm một lần là so được` : null;
}

function purposes(data: ResearchData) {
  const { minutes, share, total } = usageTotals(usageByDay(data));
  if (!total) return null;
  const most = Math.max(...PURPOSE_ORDER.map((p) => minutes[p]));
  const top = PURPOSE_ORDER.filter((p) => minutes[p] === most);
  return top.length > 1
    ? `${top.map((p) => PURPOSES[p]).join(" và ")} bằng nhau`
    : `${PURPOSES[top[0]]}, ${share[top[0]]}% thời gian em đã ghi`;
}

/** The journal days that also have the phone's own number. */
export const measuredDays = (data: ResearchData) =>
  journalVsTool(data).flatMap((d) => (d.tool === null ? [] : [{ day: d.day, logged: d.logged, tool: d.tool }]));

function match(data: ResearchData) {
  const days = measuredDays(data);
  if (!days.length) return null;
  const gap = days.reduce((s, d) => s + d.tool - d.logged, 0);
  if (!gap) return "Đủ, khớp với số máy đo được";
  return gap > 0
    ? `Còn ${spellMinutes(gap)} máy đo được mà em chưa ghi`
    : `Em ghi nhiều hơn máy đo ${spellMinutes(-gap)}`;
}

const GOLDEN = "/tap-trung-vang/nhiem-vu";
const JOURNAL = "/nghien-cuu#nhat-ky";
export function questions(data: ResearchData): Question[] {
  return [
    {
      id: "xao-nhang",
      ask: "Em có ít xao nhãng hơn không?",
      said: distraction(data),
      missing: "Làm một phiên 20 phút có hướng dẫn",
      to: GOLDEN,
    },
    {
      id: URGE_CURVE_ID,
      ask: "Em có bớt muốn cầm điện thoại không?",
      said: urges(data),
      missing: "Trong phiên 20 phút, gạch một vạch mỗi lần muốn cầm máy",
      to: GOLDEN,
    },
    {
      id: "tu-cham",
      ask: "Số sao em tự chấm có tăng không?",
      said: stars(data),
      missing: "Tự chấm 5 tiêu chí",
      to: "/nghien-cuu#bo-chi-so",
    },
    {
      id: "dung-may",
      ask: "Em dùng máy nhiều nhất vào việc gì?",
      said: purposes(data),
      missing: "Ghi Nhật ký Dấu chân số",
      to: JOURNAL,
    },
    {
      id: "khop-may",
      ask: "Nhật ký của em đã ghi đủ chưa?",
      said: match(data),
      missing: "Trong nhật ký, ghi thêm số phút máy đo được",
      to: JOURNAL,
    },
  ];
}
