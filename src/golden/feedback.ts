/**
 * Rule-based feedback after a golden session. Works offline and is always
 * shown, so the student gets feedback even when the AI is unavailable.
 * Each line says whether it comes from measured data or the self-report.
 */
import type { Completion } from "../research/store";
import type { FocusTask } from "./taskBank";

export type Evaluation = {
  completion: Completion;
  distractions: number;
  /** Of the distractions, urges to pick up the phone. Optional for callers without the tally. */
  phoneUrges?: number;
  focusRating: number;
};
export type Measured = {
  plannedMinutes: number;
  focusedMinutes: number;
  pausedMinutes: number;
  endedEarly: boolean;
};
/** What a line is about, so that it can be shown as well as said. */
export type About = "time" | "pause" | "done" | "halfway" | "easier" | "calm" | "returned" | "drifted" | "urges" | "rating" | "rest" | "check";
export type Line = { vi: string; basis: "measured" | "self-report" | "task"; about: About };

/** Minutes to one decimal, with the comma Vietnamese writes. */
const minutes = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

export function ruleFeedback(task: FocusTask, ev: Evaluation, m: Measured) {
  const went: Line[] = [];
  const next: Line[] = [];
  if (!m.endedEarly && m.focusedMinutes >= m.plannedMinutes - 0.5)
    went.push({
      vi: `Em giữ trọn ${minutes(m.plannedMinutes)} phút làm việc không dùng thiết bị.`,
      basis: "measured",
      about: "time",
    });
  else
    next.push({
      vi: `Em làm được ${minutes(m.focusedMinutes)}/${minutes(m.plannedMinutes)} phút. Lần sau, chuẩn bị đủ đồ dùng và chọn nhiệm vụ dễ hơn một bậc nếu cần.`,
      basis: "measured",
      about: "time",
    });
  if (m.pausedMinutes >= 2)
    next.push({
      vi: `Phiên có ${minutes(m.pausedMinutes)} phút tạm dừng. Hãy giải quyết việc riêng trước khi bấm bắt đầu.`,
      basis: "measured",
      about: "pause",
    });
  if (ev.completion === "done")
    went.push({ vi: "Em hoàn thành nhiệm vụ.", basis: "self-report", about: "done" });
  else if (ev.completion === "partial")
    next.push({
      vi: "Ghi lại bước em đang làm dở, rồi bắt đầu phiên sau từ đúng bước đó.",
      basis: "self-report",
      about: "halfway",
    });
  else
    next.push({
      vi: "Đọc kỹ bước 1 trước khi bắt đầu, hoặc chọn mức năng lượng thấp hơn để nhận nhiệm vụ nhẹ hơn.",
      basis: "self-report",
      about: "easier",
    });
  if (ev.distractions === 0)
    went.push({ vi: "Em không ghi nhận lần xao nhãng nào.", basis: "self-report", about: "calm" });
  else if (ev.distractions <= 2)
    went.push({
      vi: `Em xao nhãng ${ev.distractions} lần và vẫn quay lại với bài.`,
      basis: "self-report",
      about: "returned",
    });
  else
    next.push({
      vi: `Em xao nhãng ${ev.distractions} lần. Thử ghi ý nghĩ chen ngang vào tờ “Để sau” rồi quay lại bài ngay, và để điện thoại ở phòng khác.`,
      basis: "self-report",
      about: "drifted",
    });
  if (ev.phoneUrges)
    went.push({
      vi: `Em đã đếm được ${ev.phoneUrges} lần muốn cầm điện thoại trong phiên này.`,
      basis: "self-report",
      about: "urges",
    });
  if (ev.focusRating >= 4)
    went.push({
      vi: `Em tự chấm mức tập trung ${ev.focusRating}/5.`,
      basis: "self-report",
      about: "rating",
    });
  else if (ev.focusRating <= 2)
    next.push({
      vi: "Thử học vào lúc em tỉnh táo hơn trong ngày, sau khi đã nghỉ ngơi.",
      basis: "self-report",
      about: "rest",
    });
  const check = typeof task.check === "string" ? { vi: task.check } : task.check;
  next.push({ vi: `Tự kiểm tra: ${check.vi}`, basis: "task", about: "check" });
  return { went, next };
}
