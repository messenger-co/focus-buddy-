import {
  SURVEY_ANSWERS,
  SURVEY_ITEMS,
  type ChatbotHelpful,
  type Completion,
  type Purpose,
  type SurveyAnswer,
  type SurveyItemId,
  type SurveyRound,
} from "./store";

/** What the saved codes are called on screen. */
export const PURPOSES: Record<Purpose, string> = {
  study: "Học tập",
  contact: "Liên lạc",
  entertainment: "Giải trí",
};
export const COMPLETIONS: Record<Completion, string> = {
  done: "Hoàn thành",
  partial: "Một phần",
  not: "Chưa hoàn thành",
};
export const ROUNDS: Record<SurveyRound, string> = { pre: "Lần 1", post: "Lần 2" };
export const HELPFUL: Record<ChatbotHelpful, string> = {
  yes: "Có, Chatbot giúp em chia nhỏ nhiệm vụ",
  no: "Chưa thấy hữu ích",
  unused: "Em chưa dùng Chatbot",
};

/** Text of one survey answer, such as "Đã nghe nhưng chưa hiểu rõ". */
export const answerText = (item: SurveyItemId, answer: SurveyAnswer) =>
  SURVEY_ITEMS.find((q) => q.id === item)!.options[SURVEY_ANSWERS.indexOf(answer)];

/** A saved day ("2026-12-21") as students write it: 21/12, or 21/12/2026. */
export const dm = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
export const dmy = (day: string) => `${dm(day)}/${day.slice(0, 4)}`;

export const errorText = (reason: unknown) => (reason instanceof Error ? reason.message : String(reason));

const WEEKDAYS = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
/** The weekday of a saved day: "Thứ Hai", or "T2" where there is little room. */
export const weekday = (day: string) => WEEKDAYS[weekdayOf(day)];
export const weekdayShort = (day: string) => (weekdayOf(day) ? `T${weekdayOf(day) + 1}` : "CN");

/** Minutes in words: "45 phút", "2 giờ", "2 giờ 15 phút". */
export function spellMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return `${m} phút`;
  return m ? `${h} giờ ${m} phút` : `${h} giờ`;
}
