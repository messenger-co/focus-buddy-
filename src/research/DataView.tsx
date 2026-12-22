import { useState } from "react";
import { Download, FileJson, FileSpreadsheet, ShieldCheck, Trash2 } from "lucide-react";
import { downloadText } from "../foundation/download";
import { locale } from "../foundation/language";
import { CodeTiles } from "./Hub";
import { deleteResearch, exportResearchCSV, exportResearchJSON, type ResearchData } from "./store";

const when = (iso: string) => new Date(iso).toLocaleDateString(locale, { dateStyle: "long" });

/** The student's own file, for the teacher in charge when a QR code will not do. */
export function Files({ data }: { data: ResearchData }) {
  const [notice, setNotice] = useState("");
  const stamp = new Date().toISOString().slice(0, 10);
  const save = (kind: "csv" | "json") => {
    const done = downloadText(
      `focus-buddy-research-${data.participant}-${stamp}.${kind}`,
      kind === "csv" ? exportResearchCSV(data) : exportResearchJSON(data),
      kind === "csv" ? "text/csv;charset=utf-8" : "application/json",
    );
    setNotice(done ? `Đã tạo tệp ${kind.toUpperCase()}.` : "Trình duyệt chưa hỗ trợ tải tệp.");
  };
  return (
    <div className="dv-files">
      <ul className="ui-rows">
        {(
          [
            ["csv", FileSpreadsheet, "Tệp bảng tính (CSV)", "Mở được bằng Excel hoặc Google Trang tính"],
            ["json", FileJson, "Tệp đầy đủ (JSON)", "Dành cho nhóm nghiên cứu"],
          ] as const
        ).map(([kind, Icon, title, note]) => (
          <li key={kind}>
            <button type="button" className="ui-row" onClick={() => save(kind)}>
              <span className="ui-row-icon" aria-hidden="true">
                <Icon size={23} />
              </span>
              <span className="ui-row-text">
                <strong>{title}</strong>
                <small>{note}</small>
              </span>
              <Download size={20} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <p className="ui-small">
        Tệp chỉ có mã tham gia, không có tên. Số điện thoại và email trong ghi chú được tự động ẩn. Hãy gửi tệp cho thầy cô
        phụ trách nghiên cứu, không đăng công khai.
      </p>
      <p className="dv-notice" role="status">
        {notice}
      </p>
    </div>
  );
}

/** What is kept about the student, how to take it along, and how to erase all of it. */
export default function DataView({ data, onDeleted }: { data: ResearchData; onDeleted: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <>
      <section className="dv-code" data-ground="deep" aria-labelledby="dv-code">
        <h2 id="dv-code" className="ui-h2">
          Mã ẩn danh của em
        </h2>
        {data.participant && <CodeTiles code={data.participant} />}
        <p className="ui-lead">Mã này thay cho tên thật. Khi em nộp dữ liệu, thầy cô chỉ thấy mã này.</p>
        <ul>
          {data.consent.at && (
            <li>
              <ShieldCheck size={20} aria-hidden="true" />
              Em đồng ý tham gia ngày {when(data.consent.at)}.
            </li>
          )}
          {data.consent.guardianFormAt && (
            <li>
              <ShieldCheck size={20} aria-hidden="true" />
              Em xác nhận cha mẹ đã ký Phiếu đồng ý (Phiếu IVd) ngày {when(data.consent.guardianFormAt)}.
            </li>
          )}
        </ul>
      </section>
      <section className="dv-half" aria-labelledby="dv-files">
        <h2 id="dv-files" className="ui-h2">
          Tải dữ liệu về máy
        </h2>
        <Files data={data} />
      </section>
      <section className="dv-half" aria-labelledby="dv-leave">
        <h2 id="dv-leave" className="ui-h2">
          Dừng tham gia
        </h2>
        <div className="dv-leave">
          {sure ? (
            <div role="group" aria-label="Xác nhận xóa">
              <p className="ui-p">
                Xóa vĩnh viễn mọi phiếu khảo sát, lần đánh giá, nhật ký, phiên, thử thách, phiếu đọc sâu, cam kết đã lưu và mã
                tham gia trên thiết bị này?
              </p>
              <div className="ui-actions">
                <button type="button" className="ui-btn" data-kind="line" onClick={() => setSure(false)}>
                  Giữ lại
                </button>
                <button
                  type="button"
                  className="ui-btn ui-erase"
                  onClick={() => {
                    deleteResearch();
                    onDeleted();
                  }}
                >
                  Xóa vĩnh viễn
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="ui-p">Em có thể dừng bất cứ lúc nào, không cần nêu lý do. Dữ liệu trên máy này sẽ được xóa hết.</p>
              <button type="button" className="ui-btn" data-kind="line" onClick={() => setSure(true)}>
                <Trash2 size={19} aria-hidden="true" />
                Rút khỏi nghiên cứu và xóa dữ liệu
              </button>
            </>
          )}
        </div>
      </section>
    </>
  );
}
