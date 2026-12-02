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
  focusRating: number;
};
export type Measured = {
  plannedMinutes: number;
  focusedMinutes: number;
  pausedMinutes: number;
  endedEarly: boolean;
};
export type Line = { vi: string; en: string; basis: "measured" | "self-report" | "task" };

const minutes = (n: number) => (Math.round(n * 10) / 10).toString();

export function ruleFeedback(task: FocusTask, ev: Evaluation, m: Measured) {
  const went: Line[] = [];
  const next: Line[] = [];
  if (!m.endedEarly && m.focusedMinutes >= m.plannedMinutes - 0.5)
    went.push({
      vi: `Em giữ trọn ${minutes(m.plannedMinutes)} phút làm việc không dùng thiết bị.`,
      en: `You kept all ${minutes(m.plannedMinutes)} minutes of device-free work.`,
      basis: "measured",
    });
  else
    next.push({
      vi: `Em làm được ${minutes(m.focusedMinutes)}/${minutes(m.plannedMinutes)} phút. Lần sau, chuẩn bị đủ đồ dùng và chọn nhiệm vụ dễ hơn một bậc nếu cần.`,
      en: `You worked ${minutes(m.focusedMinutes)}/${minutes(m.plannedMinutes)} minutes. Next time, get everything ready first and pick an easier task if needed.`,
      basis: "measured",
    });
  if (m.pausedMinutes >= 2)
    next.push({
      vi: `Phiên có ${minutes(m.pausedMinutes)} phút tạm dừng. Hãy giải quyết việc riêng trước khi bấm bắt đầu.`,
      en: `The session had ${minutes(m.pausedMinutes)} paused minutes. Sort out other things before you press start.`,
      basis: "measured",
    });
  if (ev.completion === "done")
    went.push({ vi: "Em hoàn thành nhiệm vụ.", en: "You completed the task.", basis: "self-report" });
  else if (ev.completion === "partial")
    next.push({
      vi: "Ghi lại bước em đang làm dở, rồi bắt đầu phiên sau từ đúng bước đó.",
      en: "Note the step you stopped at and start the next session from there.",
      basis: "self-report",
    });
  else
    next.push({
      vi: "Đọc kỹ bước 1 trước khi bắt đầu, hoặc chọn mức năng lượng thấp hơn để nhận nhiệm vụ nhẹ hơn.",
      en: "Read step 1 carefully before starting, or choose a lower energy level for a lighter task.",
      basis: "self-report",
    });
  if (ev.distractions === 0)
    went.push({ vi: "Em không ghi nhận lần xao nhãng nào.", en: "You noted no distractions.", basis: "self-report" });
  else if (ev.distractions <= 2)
    went.push({
      vi: `Em xao nhãng ${ev.distractions} lần và vẫn quay lại với bài.`,
      en: `You got distracted ${ev.distractions} time(s) and still came back to the task.`,
      basis: "self-report",
    });
  else
    next.push({
      vi: `Em xao nhãng ${ev.distractions} lần. Thử ghi ý nghĩ chen ngang vào tờ “Để sau” rồi quay lại bài ngay, và để điện thoại ở phòng khác.`,
      en: `You got distracted ${ev.distractions} times. Try writing stray thoughts on a “Later” sheet and going straight back, and keep your phone in another room.`,
      basis: "self-report",
    });
  if (ev.focusRating >= 4)
    went.push({
      vi: `Em tự chấm mức tập trung ${ev.focusRating}/5.`,
      en: `You rated your focus ${ev.focusRating}/5.`,
      basis: "self-report",
    });
  else if (ev.focusRating <= 2)
    next.push({
      vi: "Thử học vào lúc em tỉnh táo hơn trong ngày, sau khi đã nghỉ ngơi.",
      en: "Try a time of day when you feel more alert, after a rest.",
      basis: "self-report",
    });
  const check = typeof task.check === "string" ? { vi: task.check, en: task.check } : task.check;
  next.push({ vi: `Tự kiểm tra: ${check.vi}`, en: `Check yourself: ${check.en}`, basis: "task" });
  return { went, next };
}
