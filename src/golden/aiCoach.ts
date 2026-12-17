/**
 * Optional AI personalization for the golden session, through the existing
 * Edge Function (Groq `openai/gpt-oss-120b`, server-side moderation and
 * rate limits). The student opts in for each request.
 *
 * Privacy: requests carry only grade, energy, the names of the weakest
 * criteria, recent task types, short free text the student typed (contacts
 * redacted) and the candidate list. Never the participant code, nickname
 * or saved records.
 *
 * Reliability: the AI may only choose among the rule-ranked candidates. Any
 * timeout, error or invalid reply falls back to the offline rules.
 */
import { streamChat, type ChatOptions } from "../chat";
import { CRITERIA, redactContacts, type Completion, type CriterionId } from "../research/store";
import { ENERGY_NAMES, type Energy, type Ranked } from "./select";
import { TASK_TYPES, type FocusTask, type Text2 } from "./taskBank";

export const AI_TIMEOUT_MS = 30_000;
export type AiPick = { taskId: string; reason: string; tip: string };
type Stream = typeof streamChat;

const pick = (t: Text2) => (typeof t === "string" ? t : t.vi);
/** Single line, contacts hidden, length capped. */
export function cleanText(value: string, max: number) {
  return redactContacts(value.replace(/\s+/g, " ").trim()).slice(0, max);
}

export type RecommendContext = {
  grade: number | null;
  energy: Energy;
  weakest: CriterionId[];
  subject: string;
  recentTypes: string[];
  candidates: Ranked[];
  /** Optional anonymous summary of the approved 7-day journal (counts/shares only, no free text). */
  journalSummary?: {
    entertainmentShare: number;
    distractedStudyLogs: number;
    avgDayRating: number | null;
  } | null;
};

export function recommendationPrompt(ctx: RecommendContext): string {
  const name = (id: CriterionId) => {
    const c = CRITERIA.find((x) => x.id === id)!;
    return c.vi;
  };
  const type = (id: string) =>
    id in TASK_TYPES ? pick(TASK_TYPES[id as keyof typeof TASK_TYPES]) : id;
  const rows = ctx.candidates.map(({ task, score }) =>
    [
      task.id,
      type(task.type),
      `${task.difficulty}/3`,
      pick(task.title),
      task.trains.map(name).join(", "),
      score,
    ].join(" | "),
  );
  const subject = cleanText(ctx.subject, 80);
  const j = ctx.journalSummary;
  const journalLineVi = j
    ? `Nhật ký 7 ngày (chỉ số ẩn danh): ${j.entertainmentShare}% thời gian giải trí, ${j.distractedStudyLogs} lượt học bị xao nhãng${j.avgDayRating !== null ? `, điểm tự đánh giá ngày TB ${j.avgDayRating}/5` : ""}.`
    : "";
  return [
    "Hãy chọn MỘT nhiệm vụ tập trung 20 phút, làm trên giấy và không dùng thiết bị, phù hợp nhất với học sinh THCS ẩn danh dưới đây. Chỉ chọn trong danh sách ứng viên.",
    `Học sinh: lớp ${ctx.grade ?? "không nêu"}; năng lượng ${ENERGY_NAMES[ctx.energy].vi}; tiêu chí tự chấm thấp nhất: ${ctx.weakest.map(name).join(", ") || "chưa có"}; môn định học: ${subject || "không nêu"}; dạng nhiệm vụ gần đây: ${ctx.recentTypes.map(type).join(", ") || "chưa có"}.`,
    ...(journalLineVi ? [journalLineVi] : []),
    "Ứng viên (id | dạng | độ khó | tên | tiêu chí rèn luyện | điểm theo quy tắc):",
    ...rows,
    'Chỉ trả lời đúng một đối tượng JSON, không thêm chữ nào khác: {"taskId":"<id trong danh sách>","reason":"<1–2 câu vì sao hợp với học sinh>","tip":"<1 câu mẹo để bắt đầu>"}',
  ].join("\n");
}

/** Accepts the AI reply only if it is valid JSON naming a candidate id. */
export function parsePick(reply: string, candidateIds: readonly string[]): AiPick | null {
  const start = reply.indexOf("{");
  const end = reply.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const value = JSON.parse(reply.slice(start, end + 1)) as Record<string, unknown>;
    const taskId = typeof value.taskId === "string" ? value.taskId.trim() : "";
    if (!candidateIds.includes(taskId)) return null;
    const line = (v: unknown) => (typeof v === "string" ? cleanText(v, 300) : "");
    const reason = line(value.reason);
    if (!reason) return null;
    return { taskId, reason, tip: line(value.tip) };
  } catch {
    return null;
  }
}

/** Collects one streamed reply; aborts after `timeoutMs`. */
export async function askAi(
  prompt: string,
  options: ChatOptions,
  { stream = streamChat, timeoutMs = AI_TIMEOUT_MS, signal }: { stream?: Stream; timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<string> {
  const controller = new AbortController();
  const stop = () => controller.abort();
  signal?.addEventListener("abort", stop);
  const timer = setTimeout(stop, timeoutMs);
  let text = "";
  try {
    await stream([{ role: "user", content: prompt }], (delta) => (text += delta), controller.signal, options);
    return text;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}

export type FeedbackContext = {
  task: FocusTask;
  plannedMinutes: number;
  focusedMinutes: number;
  pausedMinutes: number;
  endedEarly: boolean;
  completion: Completion;
  distractions: number;
  /** Of the distractions, urges to pick up the phone (tally marks on the sheet). */
  phoneUrges?: number;
  focusRating: number;
  reflection: string;
};

const COMPLETION_TEXT: Record<Completion, string> = {
  done: "hoàn thành",
  partial: "một phần",
  not: "chưa hoàn thành",
};

export function feedbackPrompt(c: FeedbackContext): string {
  const reflection = cleanText(c.reflection, 240);
  const type = pick(TASK_TYPES[c.task.type]);
  return [
    "Một học sinh THCS ẩn danh vừa làm xong phiên 20 phút tập trung không dùng thiết bị.",
    `Nhiệm vụ: ${pick(c.task.title)} (${type}, độ khó ${c.task.difficulty}/3).`,
    `Ứng dụng đo được: làm ${c.focusedMinutes}/${c.plannedMinutes} phút, tạm dừng ${c.pausedMinutes} phút, kết thúc sớm: ${c.endedEarly ? "có" : "không"}.`,
    `Học sinh tự báo cáo: nhiệm vụ ${COMPLETION_TEXT[c.completion]}; xao nhãng ${c.distractions} lần${c.phoneUrges ? ` (trong đó muốn cầm điện thoại ${c.phoneUrges} lần)` : ""}; mức tập trung ${c.focusRating}/5.`,
    reflection ? `Ghi chú của học sinh: "${reflection}"` : "Học sinh không ghi chú.",
    "Viết phản hồi ngắn (tối đa 120 từ) gồm: một điểm làm tốt dựa trên số liệu, một gợi ý cụ thể cho phiên sau và một câu hỏi tự suy ngẫm. Không chẩn đoán, không chấm điểm, không so sánh với bạn khác.",
  ].join("\n");
}
