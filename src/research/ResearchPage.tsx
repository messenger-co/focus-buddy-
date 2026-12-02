import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Download,
  FileJson,
  FlaskConical,
  Lock,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { locale, tr } from "../foundation/language";
import { campaignUrl } from "../foundation/campaignMedia";
import IndexCard from "./IndexCard";
import Journal7, { COMPLETIONS } from "./Journal7";
import ResearchProgress from "./ResearchProgress";
import {
  CRITERIA,
  deleteResearch,
  exportResearchCSV,
  exportResearchJSON,
  grantConsent,
  indexOf,
} from "./store";
import { useResearch } from "./useResearch";
import "./research.css";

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
  const [agreed, setAgreed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState("");
  const date = (iso: string) => new Date(iso).toLocaleString(locale);
  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <div className="research-page">
      <header className="research-hero">
        <div>
          <span className="section-kicker">
            <FlaskConical size={14} /> {tr("NGHIÊN CỨU POPCORN BRAIN · THCS ĐỒNG GIAO", "POPCORN BRAIN STUDY · DONG GIAO SECONDARY")}
          </span>
          <h1>{tr("Hồ sơ nghiên cứu của em", "My research record")}</h1>
          <p>
            {tr(
              "Tự đánh giá Bộ chỉ số Popcorn Brain, ghi Nhật ký Dấu chân số 7 ngày và lưu kết quả các phiên 20 phút tập trung vàng. Dữ liệu chỉ nằm trên thiết bị này.",
              "Self-assess with the Popcorn Brain index, keep the 7-day Digital Footprint journal and save your Golden 20-minute sessions. Data stays on this device.",
            )}
          </p>
        </div>
        <img
          src={campaignUrl("poster-digital-footprint.jpg")}
          alt={tr("Áp phích Bộ chỉ số Popcorn Brain và Dấu chân số", "Popcorn Brain index and Digital Footprint poster")}
          loading="lazy"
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
          </>
        ) : (
          <>
            <ul className="research-points">
              <li><Lock size={14} /> {tr("Chỉ lưu khi em đồng ý, và chỉ trên thiết bị này. Không gửi lên máy chủ.", "Saved only if you agree, and only on this device. Nothing is sent to a server.")}</li>
              <li><Lock size={14} /> {tr("Không cần tên thật: ứng dụng tạo một mã ẩn danh ngẫu nhiên.", "No real name needed: the app creates a random anonymous code.")}</li>
              <li><Lock size={14} /> {tr("Em có thể dừng và xóa toàn bộ dữ liệu bất cứ lúc nào.", "You can stop and delete all data at any time.")}</li>
            </ul>
            <label className="research-agree">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              {tr(
                "Em đã đọc thông tin trên, đã hỏi ý kiến bố mẹ hoặc thầy cô và tự nguyện tham gia.",
                "I have read the above, asked a parent or teacher, and I take part voluntarily.",
              )}
            </label>
            <button
              type="button"
              className="button primary"
              disabled={!agreed}
              onClick={() => update((old) => grantConsent(old))}
            >
              {tr("Tham gia hồ sơ nghiên cứu", "Join the research record")}
            </button>
          </>
        )}
      </section>

      <section className="card research-section">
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
                    <td><strong>{indexOf(a.scores).toFixed(2)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {data.consent.granted && (
        <section className="card research-section">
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
                    <td>{g.taskId}</td>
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
            <Link className="inline-link" to="/tap-trung-vang">{tr("Bắt đầu 20 phút vàng", "Start a Golden 20")}</Link>
          </p>
        )}
      </section>

      <section className="card research-section">
        <span className="section-kicker">{tr("GIAI ĐOẠN 5 · THEO DÕI TIẾN BỘ", "STAGE 5 · TRACK PROGRESS")}</span>
        <h2>{tr("Tiến bộ của em", "Your progress")}</h2>
        <ResearchProgress data={data} />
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
                    "Xóa vĩnh viễn mọi lần đánh giá, nhật ký, phiên đã lưu và mã tham gia trên thiết bị này?",
                    "Permanently delete every saved assessment, journal entry, session and the participant code on this device?",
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
