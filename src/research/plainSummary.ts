import { decimal } from "../foundation/language";
import type { StudentSummary } from "./classSummary";
import { indexOf } from "./store";

const one = (n: number) => decimal(n, Number.isInteger(n) ? 0 : 1);
const signed = (v: boolean) => (v ? "đã ký" : "chưa ký");

/** One student's scanned summary in plain sentences, for the teacher reading it. */
export function plainSummary(s: StudentSummary): string[] {
  const g = s.golden;
  const out: string[] = [];

  if (g.sessions === 0) {
    out.push("Chưa làm phiên 20 phút tập trung nào.");
  } else {
    out.push(
      `Đã làm ${g.sessions} phiên 20 phút tập trung, ${g.full} phiên trọn vẹn, tổng ${one(g.focusedMinutes)} phút.`,
    );
    out.push(
      `Trung bình mỗi phiên: sao nhãng ${one(g.distractions / g.sessions)} lần, tự chấm mức tập trung ${one(g.ratingSum / g.sessions)} trên 5.`,
    );
    if (g.urgeSessions > 0)
      out.push(`Muốn cầm điện thoại trung bình ${one(g.urges / g.urgeSessions)} lần mỗi phiên (em tự đếm).`);
    if (g.familyBothDone > 0) out.push(`${g.familyBothDone} phiên làm cùng bố mẹ.`);
  }

  const { baseline, latest, assessments } = s.index;
  out.push(
    !baseline
      ? "Chưa tự đánh giá Popcorn Brain."
      : `Tự đánh giá Popcorn Brain (thang 1 đến 5): lần đầu ${one(indexOf(baseline))}` +
          (latest && assessments > 1 ? `, lần gần nhất ${one(indexOf(latest))}.` : "."),
  );

  const quiz = (q: number | null) => (q === null ? "" : ` (điểm kiểm tra ${one(q)})`);
  const { pre, post } = s.survey;
  out.push(
    !pre && !post
      ? "Chưa làm phiếu khảo sát."
      : `Phiếu khảo sát: lần 1 ${pre ? "đã làm" + quiz(s.survey.preQuiz) : "chưa làm"}, lần 2 ${post ? "đã làm" + quiz(s.survey.postQuiz) : "chưa làm"}.`,
  );

  out.push(s.journal.days > 0 ? `Nhật ký 7 ngày: ghi ${s.journal.days} ngày.` : "Chưa ghi nhật ký 7 ngày.");
  if (s.detox.recorded > 0)
    out.push(`Thử thách 24 giờ không điện thoại: hoàn thành ${s.detox.done} trên ${s.detox.recorded} lần.`);
  if (s.reading.entries > 0) out.push(`Đọc sâu: ${s.reading.entries} lần, ${s.reading.minutes} phút.`);
  out.push(`Gia đình: bản cam kết ${signed(s.family.pledge)}, nội quy ${signed(s.family.rules)}.`);
  return out;
}
