import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Download,
  FileJson,
  FlaskConical,
  Lock,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { decimal, locale, tr } from "../foundation/language";
import { campaignImgProps } from "../foundation/campaignMedia";
import { useHashTarget } from "../foundation/useHashTarget";
import { findTask, textOf } from "../golden/taskBank";
import IndexCard from "./IndexCard";
import Journal7, { COMPLETIONS } from "./Journal7";
import Survey from "./Survey";
import { readingStats } from "./analysis";
import {
  confirmGuardianForm,
  CRITERIA,
  deleteResearch,
  exportResearchCSV,
  exportResearchJSON,
  grantConsent,
  indexOf,
  type ResearchData,
} from "./store";
import { useResearch } from "./useResearch";
import "./research.css";

/** The task's title in the current language; ids from older task banks stay as saved. */
const taskTitle = (id: string) => {
  const task = findTask(id);
  return task ? textOf(task.title) : id;
};

export function downloadText(name: string, content: string, type: string) {
  if (typeof URL.createObjectURL !== "function") return false;
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export default function ResearchPage() {
  const [data, update] = useResearch();
  useHashTarget();
  const [agreed, setAgreed] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState("");
  const date = (iso: string) => new Date(iso).toLocaleString(locale);
  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <div className="research-page">
      <header className="research-hero">
        <div>
          <span className="section-kicker">
            <FlaskConical size={14} />{" "}
            {tr(
              "NGHIÊN CỨU POPCORN BRAIN · THCS ĐỒNG GIAO, TÂY SƠN, QUANG TRUNG",
              "POPCORN BRAIN STUDY · DONG GIAO, TAY SON, QUANG TRUNG SECONDARY",
            )}
          </span>
          <h1>{tr("Hồ sơ nghiên cứu của em", "My research record")}</h1>
          <p>
            {tr(
              "Làm phiếu khảo sát trước và sau tác động, tự đánh giá Bộ chỉ số Popcorn Brain, ghi Nhật ký Dấu chân số 7 ngày và lưu kết quả các phiên 20 phút tập trung vàng. Dữ liệu chỉ nằm trên thiết bị này.",
              "Answer the before and after surveys, self-assess with the Popcorn Brain index, keep the 7-day Digital Footprint journal and save your Golden 20-minute sessions. Data stays on this device.",
            )}
          </p>
        </div>
        <img
          {...campaignImgProps("poster-digital-footprint.jpg", "(max-width: 640px) 92vw, 430px")}
          alt={tr("Áp phích Bộ chỉ số Popcorn Brain và Dấu chân số", "Popcorn Brain index and Digital Footprint poster")}
          fetchPriority="high"
        />
      </header>

      <section className="card research-consent">
        <h2>
          <ShieldCheck size={19} /> {tr("Tham gia tự nguyện", "Voluntary participation")}
        </h2>
        {data.consent.granted ? (
          <>
            <p>
              {tr("Mã tham gia ẩn danh", "Anonymous participant code")}: <strong className="research-code">{data.participant}</strong>
              {data.consent.at && (
                <span className="muted"> · {tr("đồng ý lúc", "agreed on")} {date(data.consent.at)}</span>
              )}
            </p>
            <p className="muted">
              {tr(
                "Mã này thay cho tên thật. Khi nộp dữ liệu cho nhóm nghiên cứu, em chỉ gửi tệp xuất ra bên dưới.",
                "This code replaces your real name. To share data with the research team, send only the exported file below.",
              )}
            </p>
            {data.consent.guardianFormAt ? (
              <p className="research-guardian">
                <ShieldCheck size={14} aria-hidden="true" />{" "}
                {tr("Đã xác nhận Phiếu đồng ý của cha mẹ (Phiếu IVd) lúc", "Parent consent form (Phiếu IVd) confirmed on")}{" "}
                {date(data.consent.guardianFormAt)}
              </p>
            ) : (
              <div className="research-guardian missing" role="group" aria-label={tr("Phiếu đồng ý của cha mẹ", "Parent consent form")}>
                <p>
                  {tr(
                    "Theo kế hoạch nghiên cứu, cha mẹ hoặc người giám hộ cần ký Phiếu đồng ý (Phiếu IVd) trước khi em tham gia. Hãy xác nhận khi phiếu đã được ký và nộp cho thầy cô.",
                    "Under the research plan, a parent or guardian signs the consent form (Phiếu IVd) before you take part. Confirm once the form is signed and handed to your teacher.",
                  )}
                </p>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => update((old) => confirmGuardianForm(old))}
                >
                  {tr("Cha mẹ em đã ký Phiếu IVd", "My parent signed Phiếu IVd")}
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            <ul className="research-points">
              <li><Lock size={14} /> {tr("Chỉ lưu khi em đồng ý, và chỉ trên thiết bị này. Không gửi lên máy chủ.", "Saved only if you agree, and only on this device. Nothing is sent to a server.")}</li>
              <li><Lock size={14} /> {tr("Không cần tên thật: ứng dụng tạo một mã ẩn danh ngẫu nhiên.", "No real name needed: the app creates a random anonymous code.")}</li>
              <li><Lock size={14} /> {tr("Em có thể dừng và xóa toàn bộ dữ liệu bất cứ lúc nào.", "You can stop and delete all data at any time.")}</li>
              <li>
                <Lock size={14} />{" "}
                {tr(
                  "Nghiên cứu thực hiện theo Điều 4 Thông tư 84/2026/TT-BGDĐT về nghiên cứu trên người chưa thành niên: nhà trường đã xem xét mức độ an toàn và cha mẹ đồng ý bằng văn bản (Phiếu IVd).",
                  "The study follows Article 4 of Circular 84/2026/TT-BGDĐT on research involving minors: the school reviewed its safety and parents give written consent (Phiếu IVd).",
                )}
              </li>
            </ul>
            <label className="research-agree">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              {tr(
                "Em đã đọc thông tin trên, đã hỏi ý kiến bố mẹ hoặc thầy cô và tự nguyện tham gia.",
                "I have read the above, asked a parent or teacher, and I take part voluntarily.",
              )}
            </label>
            <label className="research-agree">
              <input type="checkbox" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} />
              {tr(
                "Cha mẹ hoặc người giám hộ của em đã ký Phiếu đồng ý (Phiếu IVd) và nộp cho thầy cô.",
                "My parent or guardian signed the consent form (Phiếu IVd) and it went to my teacher.",
              )}
            </label>
            <button
              type="button"
              className="button primary"
              disabled={!agreed || !guardian}
              onClick={() => update((old) => grantConsent(old, Date.now(), { guardianForm: true }))}
            >
              {tr("Tham gia hồ sơ nghiên cứu", "Join the research record")}
            </button>
          </>
        )}
      </section>

      {data.consent.granted && (
        <section className="card research-section" id="khao-sat">
          <span className="section-kicker">
            {tr("KHẢO SÁT · TRƯỚC VÀ SAU TÁC ĐỘNG", "SURVEY · BEFORE AND AFTER")}
          </span>
          <h2>{tr("Phiếu khảo sát Popcorn Brain", "Popcorn Brain survey")}</h2>
          <p className="muted">
            {tr(
              "Bốn câu hỏi theo phiếu khảo sát trong báo cáo nghiên cứu. Làm Lần 1 khi bắt đầu và Lần 2 khi kết thúc đợt can thiệp, để so sánh sự thay đổi của chính em.",
              "The four questions from the study's survey. Answer Round 1 at the start and Round 2 at the end of the intervention to compare your own change.",
            )}
          </p>
          <Survey />
        </section>
      )}

      <section className="card research-section" id="bo-chi-so">
        <div className="section-heading">
          <div>
            <span className="section-kicker">{tr("GIAI ĐOẠN 1 · ĐÁNH GIÁ", "STAGE 1 · ASSESSMENT")}</span>
            <h2>{tr("Bộ chỉ số Popcorn Brain", "Popcorn Brain index")}</h2>
          </div>
        </div>
        <p className="muted">
          {tr(
            "Chấm trung thực mỗi tiêu chí từ 1 đến 5 sao. Lần lưu đầu tiên là mốc ban đầu (baseline) để so sánh về sau.",
            "Score each criterion honestly from 1 to 5 stars. Your first saved assessment is the baseline for later comparison.",
          )}
        </p>
        <IndexCard />
        {data.assessments.length > 0 && (
          <div className="dcs-table-wrap" tabIndex={0}>
            <table className="dcs-table">
              <caption className="sr-only">{tr("Các lần đánh giá đã lưu", "Saved assessments")}</caption>
              <thead>
                <tr>
                  <th scope="col">{tr("Ngày", "Date")}</th>
                  {CRITERIA.map((c) => (
                    <th scope="col" key={c.id}>{tr(c.vi, c.en)}</th>
                  ))}
                  <th scope="col">{tr("Trung bình", "Average")}</th>
                </tr>
              </thead>
              <tbody>
                {data.assessments.map((a, i) => (
                  <tr key={a.id}>
                    <td>
                      {a.date}
                      {i === 0 && <span className="research-tag">{tr("Ban đầu", "Baseline")}</span>}
                    </td>
                    {CRITERIA.map((c) => (
                      <td key={c.id}>{a.scores[c.id]}</td>
                    ))}
                    <td><strong>{decimal(indexOf(a.scores), 2)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {data.consent.granted && (
        <section className="card research-section" id="nhat-ky">
          <span className="section-kicker">{tr("GIAI ĐOẠN 1 · NHẬT KÝ", "STAGE 1 · JOURNAL")}</span>
          <h2>{tr("Nhật ký Dấu chân số 7 ngày", "7-day Digital Footprint journal")}</h2>
          <Journal7 />
        </section>
      )}

      <section className="card research-section">
        <span className="section-kicker">{tr("GIAI ĐOẠN 3–4 · PHIÊN TẬP TRUNG", "STAGES 3–4 · FOCUS SESSIONS")}</span>
        <h2>{tr("Các phiên 20 phút tập trung vàng", "Golden 20-minute sessions")}</h2>
        {data.golden.length ? (
          <div className="dcs-table-wrap" tabIndex={0}>
            <table className="dcs-table">
              <caption className="sr-only">{tr("Kết quả các phiên", "Session results")}</caption>
              <thead>
                <tr>
                  <th scope="col">{tr("Ngày", "Date")}</th>
                  <th scope="col">{tr("Nhiệm vụ", "Task")}</th>
                  <th scope="col">{tr("Đo được: phút chạy đồng hồ", "Measured: elapsed timer minutes")}</th>
                  <th scope="col">{tr("Tự báo cáo: hoàn thành", "Self-report: completion")}</th>
                  <th scope="col">{tr("Tự báo cáo: lần xao nhãng", "Self-report: distractions")}</th>
                  <th scope="col">{tr("Tự đánh giá tập trung", "Self-rated focus")}</th>
                </tr>
              </thead>
              <tbody>
                {data.golden.map((g) => (
                  <tr key={g.id}>
                    <td>{g.date}</td>
                    <td>{taskTitle(g.taskId)}</td>
                    <td>{g.focusedMinutes}{g.endedEarly ? tr(" (dừng sớm)", " (ended early)") : ""}</td>
                    <td>{tr(...COMPLETIONS[g.completion])}</td>
                    <td>{g.distractions}</td>
                    <td>{g.focusRating}/5</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">
            {tr("Chưa có phiên nào được lưu.", "No sessions saved yet.")}{" "}
            <Link className="inline-link" to="/tap-trung-vang/nhiem-vu">{tr("Bắt đầu 20 phút vàng", "Start a Golden 20")}</Link>
          </p>
        )}
      </section>

      {data.consent.granted && <ActivitySummary data={data} />}

      <section className="card research-section">
        <span className="section-kicker">{tr("GIAI ĐOẠN 5 · THEO DÕI TIẾN BỘ", "STAGE 5 · TRACK PROGRESS")}</span>
        <h2>{tr("Tiến bộ của em", "Your progress")}</h2>
        <p className="muted">
          {tr(
            "Biểu đồ Bộ chỉ số, nhật ký và các phiên 20 phút, kèm cách tính và bước tiếp theo gợi ý từ chính số liệu của em, nằm ở trang Tiến trình.",
            "The charts for the index, the journal and the Golden 20 sessions, with how they are computed and a next step drawn from your own data, are on the Progress page.",
          )}
        </p>
        <Link className="button secondary" to="/hanh-trinh">
          {tr("Mở trang Tiến trình", "Open the Progress page")} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>

      {data.consent.granted && (
        <section className="card research-section research-export">
          <h2><Download size={18} /> {tr("Xuất dữ liệu ẩn danh", "Export anonymous data")}</h2>
          <p className="muted">
            {tr(
              "Tệp chỉ có mã tham gia, không có tên. Số điện thoại và email trong ghi chú được tự động ẩn. Hãy gửi tệp cho thầy cô phụ trách nghiên cứu, không đăng công khai.",
              "Files contain only the participant code, no names. Phone numbers and emails in notes are hidden automatically. Send the file to the supervising teacher; don't post it publicly.",
            )}
          </p>
          <div className="button-row">
            <button
              type="button"
              className="button secondary"
              onClick={() =>
                setNotice(
                  downloadText(`focus-buddy-research-${data.participant}-${stamp}.csv`, exportResearchCSV(data), "text/csv;charset=utf-8")
                    ? tr("Đã tạo tệp CSV.", "CSV file created.")
                    : tr("Trình duyệt chưa hỗ trợ tải tệp.", "This browser can't download files."),
                )
              }
            >
              <Download size={15} /> CSV
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() =>
                setNotice(
                  downloadText(`focus-buddy-research-${data.participant}-${stamp}.json`, exportResearchJSON(data), "application/json")
                    ? tr("Đã tạo tệp JSON.", "JSON file created.")
                    : tr("Trình duyệt chưa hỗ trợ tải tệp.", "This browser can't download files."),
                )
              }
            >
              <FileJson size={15} /> JSON
            </button>
          </div>
          <div className="research-delete">
            {!confirmDelete ? (
              <button type="button" className="text-link" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={14} /> {tr("Rút khỏi nghiên cứu và xóa dữ liệu", "Withdraw and delete my data")}
              </button>
            ) : (
              <div role="group" aria-label={tr("Xác nhận xóa", "Confirm deletion")}>
                <p>
                  {tr(
                    "Xóa vĩnh viễn mọi phiếu khảo sát, lần đánh giá, nhật ký, phiên, thử thách, phiếu đọc sâu, cam kết đã lưu và mã tham gia trên thiết bị này?",
                    "Permanently delete every saved survey, assessment, journal entry, session, challenge, reading entry, pledge and the participant code on this device?",
                  )}
                </p>
                <div className="button-row">
                  <button type="button" className="button secondary" onClick={() => setConfirmDelete(false)}>
                    {tr("Giữ lại", "Keep")}
                  </button>
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => {
                      deleteResearch();
                      setConfirmDelete(false);
                      setNotice(tr("Đã xóa dữ liệu nghiên cứu.", "Research data deleted."));
                    }}
                  >
                    {tr("Xóa vĩnh viễn", "Delete permanently")}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
      {notice && <p className="form-success research-notice" role="status">{notice}</p>}
    </div>
  );
}

/** Solutions 1 and 4 keep their records here too; the tools live on their own pages. */
function ActivitySummary({ data }: { data: ResearchData }) {
  const done = data.detox.filter((c) => c.outcome?.result === "done").length;
  const recorded = data.detox.filter((c) => c.outcome).length;
  const open = data.detox.find((c) => !c.outcome);
  const reading = readingStats(data);
  const f = data.family;
  return (
    <section className="card research-section">
      <span className="section-kicker">{tr("GIẢI PHÁP 1 VÀ 4 · HOẠT ĐỘNG", "SOLUTIONS 1 AND 4 · ACTIVITIES")}</span>
      <h2>{tr("Chiến dịch Detox và Ba nhà đồng hành", "Detox campaign and the three-way partnership")}</h2>
      <ul className="research-activity">
        <li>
          <strong>{tr("Thử thách 24 giờ không Bỏng ngô", "24 hours without Popcorn challenge")}</strong>
          <span>
            {open
              ? tr("Đang có một thử thách chưa ghi kết quả.", "One challenge is waiting for its result.")
              : recorded
                ? tr(`${done}/${recorded} lần hoàn thành trọn vẹn.`, `${done}/${recorded} fully completed.`)
                : tr("Chưa đăng ký.", "Not registered yet.")}
          </span>
          <Link className="inline-link" to="/popcorn-detox">{tr("Mở", "Open")}</Link>
        </li>
        <li>
          <strong>{tr("Phiếu đọc sâu (Deep Reading Journal)", "Deep Reading Journal")}</strong>
          <span>
            {reading
              ? tr(
                  `${reading.sessions} lần đọc · trung bình ${reading.avgMinutes} phút liên tục.`,
                  `${reading.sessions} sessions · ${reading.avgMinutes} continuous minutes on average.`,
                )
              : tr("Chưa có phiếu nào.", "No entries yet.")}
          </span>
          <Link className="inline-link" to="/popcorn-detox#doc-sau">{tr("Mở", "Open")}</Link>
        </li>
        <li>
          <strong>{tr("Cam kết học tập tập trung", "Focused study pledge")}</strong>
          <span>{f.pledgeSignedAt ? tr("Đã ký bản giấy.", "Signed on paper.") : tr("Chưa ghi nhận.", "Not recorded.")}</span>
          <Link className="inline-link" to="/ba-nha-dong-hanh#cam-ket">{tr("Mở", "Open")}</Link>
        </li>
        <li>
          <strong>{tr("Quy tắc gia đình số 5 Không – 5 Có", "Family digital rules: 5 Don'ts – 5 Do's")}</strong>
          <span>{f.rulesSignedAt ? tr("Gia đình đã ký.", "Signed by the family.") : tr("Chưa ghi nhận.", "Not recorded.")}</span>
          <Link className="inline-link" to="/ba-nha-dong-hanh#quy-tac">{tr("Mở", "Open")}</Link>
        </li>
      </ul>
    </section>
  );
}
