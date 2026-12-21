import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { QrCode as QrIcon } from "lucide-react";
import { decimal } from "../foundation/language";
import QrCode from "./QrCode";
import {
  encodeSummary,
  MAX_SUMMARY_CHARS,
  summarize,
  summaryLink,
  type Answers,
  type StudentSummary,
} from "./classSummary";
import { CLASS_SCAN_PATH, SUMMARY_QR_ID } from "./paths";
import { CRITERION_IDS, SURVEY_ITEM_IDS, type ResearchData, type Scores } from "./store";

const scoreList = (s: Scores | null) => (s ? CRITERION_IDS.map((id) => s[id]).join(" ") : "");
const answerList = (a: Answers | null) => (a ? SURVEY_ITEM_IDS.map((id) => a[id]).join(" ") : "chưa làm");
const yesNo = (v: boolean) => (v ? "đã ký" : "chưa ký");
const quiz = (q: number | null) => (q === null ? "" : `, điểm bài kiểm tra ${decimal(q, Number.isInteger(q) ? 0 : 2)}`);

/** Everything the code carries, in words, so the student sees what leaves the device. */
export function describeSummary(s: StudentSummary): [string, string][] {
  const g = s.golden;
  const i = s.index;
  return [
    ["Mã tham gia", s.participant],
    ["Phiên bản ứng dụng", s.version],
    [
      "Bộ chỉ số Popcorn Brain",
      i.assessments === 0
        ? "chưa đánh giá"
        : `${i.assessments} lần đánh giá; điểm 5 tiêu chí lần đầu ${scoreList(i.baseline)}` +
          (i.latest ? `, lần gần nhất ${scoreList(i.latest)}` : ""),
    ],
    [
      "Phiếu khảo sát",
      `Lần 1: ${answerList(s.survey.pre)}${quiz(s.survey.preQuiz)}. Lần 2: ${answerList(s.survey.post)}${quiz(s.survey.postQuiz)}`,
    ],
    [
      "Phiên 20 phút",
      `${g.sessions} phiên, ${g.full} phiên trọn vẹn, ${g.completed} phiên tự báo hoàn thành, ${g.endedEarly} phiên dừng sớm, tổng ${decimal(g.focusedMinutes, Number.isInteger(g.focusedMinutes) ? 0 : 1)} phút, ${g.distractions} lần sao nhãng, ${g.urges} lần muốn cầm điện thoại, ${g.familyBothDone} phiên gia đình được tính`,
    ],
    ["Theo tuần", s.weeks.length ? `số liệu trên cho từng tuần trong ${s.weeks.length} tuần` : "chưa có phiên"],
    [
      "Nhật ký 7 ngày",
      `${s.journal.days} ngày có ghi; ${s.journal.study} phút học tập, ${s.journal.contact} phút liên lạc, ${s.journal.entertainment} phút giải trí`,
    ],
    [
      "Detox, đọc sâu, Ba nhà đồng hành",
      `${s.detox.done} trên ${s.detox.recorded} thử thách 24 giờ hoàn thành; ${s.reading.entries} phiếu đọc sâu, ${s.reading.minutes} phút; bản cam kết ${yesNo(s.family.pledge)}, nội quy ${yesNo(s.family.rules)}, ${s.family.tools} công cụ quản lý thời gian`,
    ],
  ];
}

/** End-of-period hand-in: the anonymous summary as a QR code for the teacher's device. */
export default function SummaryQR({ data }: { data: ResearchData }) {
  const [shown, setShown] = useState(false);
  const summary = useMemo(() => summarize(data), [data]);
  // The code holds a link to the teacher page, so any camera app opens the results.
  const text = summary
    ? summaryLink(encodeSummary(summary), window.location.origin + window.location.pathname)
    : "";

  return (
    <div className="research-qr" id={SUMMARY_QR_ID} role="group" aria-labelledby="research-qr-title">
      <h3 id="research-qr-title">
        <QrIcon size={17} aria-hidden="true" /> Nộp bằng mã QR
      </h3>
      {!summary ? (
        <p className="muted">
          Nộp bằng mã QR mở khi em đã xác nhận Phiếu đồng ý của cha mẹ (Phiếu IVd) ở đầu trang.
        </p>
      ) : text.length > MAX_SUMMARY_CHARS ? (
        <p className="muted">
          Hồ sơ của em có quá nhiều số liệu để vừa một mã QR dễ quét. Hãy nộp tệp CSV ở trên.
        </p>
      ) : !shown ? (
        <>
          <p className="muted">
            Cuối đợt, em có thể cho thầy cô quét mã QR thay vì gửi tệp. Thầy cô quét bằng camera điện thoại hoặc Zalo là thấy kết quả của em bằng lời, và kết quả được cộng vào số liệu cả lớp trên máy thầy cô. Mã chỉ chứa mã tham gia và các con số tổng hợp, không có tên hay ghi chú.
          </p>
          <button type="button" className="button secondary" onClick={() => setShown(true)}>
            <QrIcon size={15} aria-hidden="true" /> Hiện mã QR cho thầy cô
          </button>
        </>
      ) : (
        <>
          <div className="research-qr-code">
            <QrCode text={text} label={`Mã QR tóm tắt ẩn danh của ${summary.participant}`} />
          </div>
          <p className="muted research-qr-tip">
            Tăng độ sáng màn hình và giữ máy yên. Thầy cô quét bằng camera điện thoại hoặc Zalo; trang{" "}
            <Link to={CLASS_SCAN_PATH}>Gộp mã QR của lớp</Link> sẽ mở ra (lần mở đầu tiên cần mạng).
          </p>
          <details className="research-qr-contents">
            <summary>Mã này chứa gì?</summary>
            <dl>
              {describeSummary(summary).map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="muted">
              Không có: tên, ghi chú, nội dung sách, ngày giờ của từng phiên hay từng lần ghi.
            </p>
          </details>
          <button type="button" className="button secondary" onClick={() => setShown(false)}>
            Ẩn mã QR
          </button>
        </>
      )}
    </div>
  );
}
