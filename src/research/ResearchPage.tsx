import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Download,
  FileJson,
  Lock,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { decimal, locale } from "../foundation/language";
import { downloadText } from "../foundation/download";
import { useHashTarget } from "../foundation/useHashTarget";
import { findTask, textOf } from "../golden/taskBank";
import IndexCard from "./IndexCard";
import Journal7, { COMPLETIONS } from "./Journal7";
import Survey from "./Survey";
import SummaryQR from "./SummaryQR";
import { CLASS_SCAN_PATH } from "./paths";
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
import { CampaignHeroPhoto } from "../foundation/CampaignShowcase";

/** The task's title in the current language; ids from older task banks stay as saved. */
const taskTitle = (id: string) => {
  const task = findTask(id);
  return task ? textOf(task.title) : id;
};

export default function ResearchPage() {
  const [data, update] = useResearch();
  useHashTarget();
  const [agreed, setAgreed] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState("");
  const date = (iso: string) => new Date(iso).toLocaleString(locale);
  const stamp = new Date().toISOString().slice(0, 10);
  /** A saved day ("2026-12-21") as students write it: 21/12/2026. */
  const day = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

  return (
    <div className="research-page">
      <header className="research-hero">
        <div>
          <h1>Hồ sơ nghiên cứu của em</h1>
          <p>
            Làm phiếu khảo sát trước và sau tác động, tự đánh giá Bộ chỉ số Popcorn Brain, ghi Nhật ký Dấu chân số 7 ngày và lưu kết quả các phiên 20 phút tập trung vàng. Dữ liệu chỉ nằm trên thiết bị này.
          </p>
        </div>
        <CampaignHeroPhoto assetId="survey-popcorn" posterId="poster-digital-footprint" />
      </header>

      <section className="card research-consent">
        <h2>
          <ShieldCheck size={19} /> Tham gia tự nguyện
        </h2>
        {data.consent.granted ? (
          <>
            <p>
              Mã tham gia ẩn danh: <strong className="research-code">{data.participant}</strong>
              {data.consent.at && (
                <span className="muted">, đồng ý lúc {date(data.consent.at)}</span>
              )}
            </p>
            <p className="muted">
              Mã này thay cho tên thật. Khi nộp dữ liệu cho nhóm nghiên cứu, em chỉ gửi tệp xuất ra bên dưới, hoặc cho thầy cô quét mã QR tóm tắt.
            </p>
            {data.consent.guardianFormAt ? (
              <p className="research-guardian">
                <ShieldCheck size={14} aria-hidden="true" />{" "}
                Đã xác nhận Phiếu đồng ý của cha mẹ (Phiếu IVd) lúc{" "}
                {date(data.consent.guardianFormAt)}
              </p>
            ) : (
              <div className="research-guardian missing" role="group" aria-label="Phiếu đồng ý của cha mẹ">
                <p>
                  Theo kế hoạch nghiên cứu, cha mẹ hoặc người giám hộ cần ký Phiếu đồng ý (Phiếu IVd) trước khi em tham gia. Hãy xác nhận khi phiếu đã được ký và nộp cho thầy cô.
                </p>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => update((old) => confirmGuardianForm(old))}
                >
                  Cha mẹ em đã ký Phiếu IVd
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            <ul className="research-points">
              <li><Lock size={14} /> Chỉ lưu khi em đồng ý, và chỉ trên thiết bị này. Không gửi lên máy chủ.</li>
              <li><Lock size={14} /> Không cần tên thật: ứng dụng tạo một mã ẩn danh ngẫu nhiên.</li>
              <li><Lock size={14} /> Em có thể dừng và xóa toàn bộ dữ liệu bất cứ lúc nào.</li>
              <li>
                <Lock size={14} />{" "}
                Nghiên cứu thực hiện theo Điều 4 Thông tư 84/2026/TT-BGDĐT về nghiên cứu trên người chưa thành niên: nhà trường đã xem xét mức độ an toàn và cha mẹ đồng ý bằng văn bản (Phiếu IVd).
              </li>
            </ul>
            <label className="research-agree">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              Em đã đọc thông tin trên, đã hỏi ý kiến bố mẹ hoặc thầy cô và tự nguyện tham gia.
            </label>
            <label className="research-agree">
              <input type="checkbox" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} />
              Cha mẹ hoặc người giám hộ của em đã ký Phiếu đồng ý (Phiếu IVd) và nộp cho thầy cô.
            </label>
            <button
              type="button"
              className="button primary"
              disabled={!agreed || !guardian}
              onClick={() => update((old) => grantConsent(old, Date.now(), { guardianForm: true }))}
            >
              Tham gia hồ sơ nghiên cứu
            </button>
          </>
        )}
      </section>

      {data.consent.granted && (
        <section className="card research-section" id="khao-sat">
          <h2>Phiếu khảo sát Popcorn Brain</h2>
          <p className="muted">
            Bốn câu hỏi theo phiếu khảo sát trong báo cáo nghiên cứu. Làm Lần 1 khi bắt đầu và Lần 2 khi kết thúc đợt can thiệp, để so sánh sự thay đổi của chính em.
          </p>
          <Survey />
        </section>
      )}

      <section className="card research-section" id="bo-chi-so">
        <div className="section-heading">
          <div>
            <h2>Bộ chỉ số Popcorn Brain <span className="heading-meta">Làm lúc bắt đầu</span></h2>
          </div>
        </div>
        <p className="muted">
          Chấm trung thực mỗi tiêu chí từ 1 đến 5 sao. Lần lưu đầu tiên là mốc ban đầu, để sau này em so sánh.
        </p>
        <IndexCard />
        {data.assessments.length > 0 && (
          <div className="dcs-table-wrap" tabIndex={0}>
            <table className="dcs-table">
              <caption className="sr-only">Các lần đánh giá đã lưu</caption>
              <thead>
                <tr>
                  <th scope="col">Ngày</th>
                  {CRITERIA.map((c) => (
                    <th scope="col" key={c.id}>{c.vi}</th>
                  ))}
                  <th scope="col">Trung bình</th>
                </tr>
              </thead>
              <tbody>
                {data.assessments.map((a, i) => (
                  <tr key={a.id}>
                    <td>
                      {day(a.date)}
                      {i === 0 && <span className="research-tag">Ban đầu</span>}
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
          <h2>Nhật ký Dấu chân số 7 ngày <span className="heading-meta">Làm lúc bắt đầu</span></h2>
          <Journal7 />
        </section>
      )}

      <section className="card research-section">
        <h2>Các phiên 20 phút tập trung vàng <span className="heading-meta">Trong 7 tuần</span></h2>
        {data.golden.length ? (
          <div className="dcs-table-wrap" tabIndex={0}>
            <table className="dcs-table">
              <caption className="sr-only">Kết quả các phiên</caption>
              <thead>
                <tr>
                  <th scope="col">Ngày</th>
                  <th scope="col">Nhiệm vụ</th>
                  <th scope="col">Số phút theo đồng hồ</th>
                  <th scope="col">Em đoán đã bao nhiêu phút</th>
                  <th scope="col">Em ghi: hoàn thành chưa</th>
                  <th scope="col">Số lần xao nhãng em ghi</th>
                  <th scope="col">Trong đó, lần muốn cầm điện thoại</th>
                  <th scope="col">Điểm tập trung em tự chấm</th>
                </tr>
              </thead>
              <tbody>
                {data.golden.map((g) => (
                  <tr key={g.id}>
                    <td>{day(g.date)}</td>
                    <td>{taskTitle(g.taskId)}</td>
                    <td>{g.focusedMinutes}{g.endedEarly ? " (dừng sớm)" : ""}</td>
                    <td>{g.feltMinutes ?? "—"}</td>
                    <td>{COMPLETIONS[g.completion]}</td>
                    <td>{g.distractions}</td>
                    <td>{g.phoneUrges ?? "—"}</td>
                    <td>{g.focusRating}/5</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">
            Chưa có phiên nào được lưu.{" "}
            <Link className="inline-link" to="/tap-trung-vang/nhiem-vu">Bắt đầu 20 phút vàng</Link>
          </p>
        )}
      </section>

      {data.consent.granted && <ActivitySummary data={data} />}

      <section className="card research-section">
        <h2>Tiến bộ của em</h2>
        <p className="muted">
          Biểu đồ Bộ chỉ số, nhật ký và các phiên 20 phút, kèm cách tính và bước tiếp theo gợi ý từ chính số liệu của em, nằm ở trang Tiến trình.
        </p>
        <Link className="button secondary" to="/hanh-trinh">
          Mở trang Tiến trình
        </Link>
      </section>

      {data.consent.granted && (
        <section className="card research-section research-export">
          <h2><Download size={18} /> Xuất dữ liệu ẩn danh</h2>
          <p className="muted">
            Tệp chỉ có mã tham gia, không có tên. Số điện thoại và email trong ghi chú được tự động ẩn. Hãy gửi tệp cho thầy cô phụ trách nghiên cứu, không đăng công khai.
          </p>
          <div className="button-row">
            <button
              type="button"
              className="button secondary"
              onClick={() =>
                setNotice(
                  downloadText(`focus-buddy-research-${data.participant}-${stamp}.csv`, exportResearchCSV(data), "text/csv;charset=utf-8")
                    ? "Đã tạo tệp CSV."
                    : "Trình duyệt chưa hỗ trợ tải tệp.",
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
                    ? "Đã tạo tệp JSON."
                    : "Trình duyệt chưa hỗ trợ tải tệp.",
                )
              }
            >
              <FileJson size={15} /> JSON
            </button>
          </div>
          <SummaryQR data={data} />
          <div className="research-delete">
            {!confirmDelete ? (
              <button type="button" className="text-link" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={14} /> Rút khỏi nghiên cứu và xóa dữ liệu
              </button>
            ) : (
              <div role="group" aria-label="Xác nhận xóa">
                <p>
                  Xóa vĩnh viễn mọi phiếu khảo sát, lần đánh giá, nhật ký, phiên, thử thách, phiếu đọc sâu, cam kết đã lưu và mã tham gia trên thiết bị này?
                </p>
                <div className="button-row">
                  <button type="button" className="button secondary" onClick={() => setConfirmDelete(false)}>
                    Giữ lại
                  </button>
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => {
                      deleteResearch();
                      setConfirmDelete(false);
                      setNotice("Đã xóa dữ liệu nghiên cứu.");
                    }}
                  >
                    Xóa vĩnh viễn
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
      {notice && <p className="form-success research-notice" role="status">{notice}</p>}
      <p className="muted research-teacher-link">
        Thầy cô phụ trách nghiên cứu? Mở trang <Link to={CLASS_SCAN_PATH}>Gộp mã QR của lớp</Link> trên máy của thầy cô để quét bản tóm tắt của từng em.
      </p>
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
      <h2>Chiến dịch Detox và Ba nhà đồng hành <span className="heading-meta">Giải pháp 1 và 4</span></h2>
      <ul className="research-activity">
        <li>
          <strong>Thử thách 24 giờ không Bỏng ngô</strong>
          <span>
            {open
              ? "Đang có một thử thách chưa ghi kết quả."
              : recorded
                ? `${done}/${recorded} lần hoàn thành trọn vẹn.`
                : "Chưa đăng ký."}
          </span>
          <Link className="inline-link" to="/popcorn-detox">Mở</Link>
        </li>
        <li>
          <strong>Phiếu đọc sâu (Deep Reading Journal)</strong>
          <span>
            {reading
              ? `${reading.sessions} lần đọc, trung bình ${reading.avgMinutes} phút liên tục.`
              : "Chưa có phiếu nào."}
          </span>
          <Link className="inline-link" to="/popcorn-detox#doc-sau">Mở</Link>
        </li>
        <li>
          <strong>Cam kết học tập tập trung</strong>
          <span>{f.pledgeSignedAt ? "Đã ký bản giấy." : "Chưa ghi nhận."}</span>
          <Link className="inline-link" to="/ba-nha-dong-hanh#cam-ket">Mở</Link>
        </li>
        <li>
          <strong>Quy tắc gia đình số 5 Không – 5 Có</strong>
          <span>{f.rulesSignedAt ? "Gia đình đã ký." : "Chưa ghi nhận."}</span>
          <Link className="inline-link" to="/ba-nha-dong-hanh#quy-tac">Mở</Link>
        </li>
      </ul>
    </section>
  );
}
