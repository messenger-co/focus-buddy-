import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Minus } from "lucide-react";
import { decimal } from "../foundation/language";
import { Fold } from "../ui/Fold";
import SmallArt from "../ui/scene/SmallArt";
import {
  encodeSummary,
  MAX_SUMMARY_CHARS,
  summarize,
  summaryLink,
  type Answers,
  type StudentSummary,
} from "./classSummary";
import { Files } from "./DataView";
import { CLASS_SCAN_PATH } from "./paths";
import { plainSummary } from "./plainSummary";
import QrCode from "./QrCode";
import { confirmGuardianForm, CRITERION_IDS, SURVEY_ITEM_IDS, type ResearchData, type Scores } from "./store";
import { trailPhases } from "./Trail";
import { useResearch } from "./useResearch";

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
      `${g.sessions} phiên, ${g.full} phiên trọn vẹn, ${g.completed} phiên tự báo hoàn thành, ${g.endedEarly} phiên dừng sớm, tổng ${decimal(g.focusedMinutes, Number.isInteger(g.focusedMinutes) ? 0 : 1)} phút, ${g.distractions} lần xao nhãng, ${g.urges} lần muốn cầm điện thoại, ${g.familyBothDone} phiên gia đình được tính`,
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

/** One student's results the way a teacher reads them: a sheet of plain sentences under the code. */
export function ResultSheet({ summary, level: Heading = "h3" }: { summary: StudentSummary; level?: "h2" | "h3" }) {
  return (
    <div className="qr-sheet" data-ground="paper">
      <Heading className="ui-h3">Kết quả của {summary.participant}</Heading>
      <ul>
        {plainSummary(summary).map((line, i) => (
          <li key={line} style={{ animationDelay: `${0.25 + i * 0.09}s` }}>
            {line.startsWith("Chưa") ? <Minus size={18} aria-hidden="true" /> : <Check size={18} strokeWidth={2.8} aria-hidden="true" />}
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** End-of-period hand-in: the anonymous summary as a QR code for the teacher's device. */
export default function SummaryQR({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const summary = useMemo(() => summarize(data), [data]);
  if (!summary)
    return (
      <div className="ui-note" role="group" aria-label="Phiếu đồng ý của cha mẹ">
        <p>
          Mã QR mở khi em đã xác nhận Phiếu đồng ý của cha mẹ (Phiếu IVd): cha mẹ hoặc người giám hộ đã ký và em đã nộp phiếu
          cho thầy cô.
        </p>
        <button type="button" className="ui-btn" data-size="sm" onClick={() => update((old) => confirmGuardianForm(old))}>
          Cha mẹ em đã ký Phiếu IVd
        </button>
      </div>
    );

  // The code holds a link to the teacher page, so any camera app opens the results.
  const text = summaryLink(encodeSummary(summary), window.location.origin + window.location.pathname);
  const fits = text.length <= MAX_SUMMARY_CHARS;
  const missing = trailPhases(data)
    .flatMap((p) => p.steps)
    .filter((s) => s.state === "todo" && ["pre", "index", "post", "index-again"].includes(s.id));
  return (
    <>
      {missing.length > 0 && (
        <div className="ui-note qr-missing">
          <p>Nếu nộp cho cuối đợt, em còn việc chưa làm:</p>
          {missing.map((s) => (
            <Link key={s.id} className="ui-link" to={s.to} state={s.round ? { round: s.round } : undefined}>
              {s.title}
            </Link>
          ))}
        </div>
      )}
      <section className="qr-stage" data-ground="deep" aria-labelledby="qr-stage">
        <div className="qr-copy">
          <h2 id="qr-stage" className="ui-h2">
            {fits ? "Đưa mã này cho thầy cô quét" : "Hồ sơ của em dài hơn một mã QR"}
          </h2>
          <p className="ui-lead">
            {fits
              ? "Em bật sáng màn hình và giữ máy yên. Thầy cô quét bằng camera điện thoại hoặc Zalo, lần đầu cần có mạng."
              : "Mã sẽ quá dày để camera đọc được. Em gửi tệp ở dưới cho thầy cô nhé."}
          </p>
        </div>
        {fits && (
          <div className="qr-code-card">
            <QrCode text={text} label={`Mã QR tóm tắt ẩn danh của ${summary.participant}`} />
          </div>
        )}
        <div className="qr-phone">
          <p>
            Thầy cô sẽ thấy
            <ArrowRight size={18} aria-hidden="true" />
          </p>
          <ResultSheet summary={summary} />
        </div>
      </section>
      <div className="ui-folds">
        <Fold icon={<SmallArt id="badge" />} title="Mã này chứa gì?" note="Mã tham gia và các con số tổng hợp, không có tên">
          <dl className="qr-contents">
            {describeSummary(summary).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="ui-p">Không có: tên, ghi chú, nội dung sách, ngày giờ của từng phiên hay từng lần ghi.</p>
        </Fold>
        <Fold icon={<SmallArt id="file" />} title="Nộp bằng tệp" note="Khi thầy cô cần bảng số liệu, hoặc không quét được mã">
          <Files data={data} />
        </Fold>
      </div>
      <p className="ui-small">
        Thầy cô đang giữ máy này? Mở trang <Link to={CLASS_SCAN_PATH}>Nhận kết quả của lớp</Link> trên máy của thầy cô.
      </p>
    </>
  );
}
