import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { REPORTED_SHARES } from "./findings";

/**
 * Headline results from the research team's report, shown on the homepage.
 * Every figure is copied from the report (the same values the project page
 * tabulates); none is computed from app data. Screen readers get the figures
 * as a table; the visible chart lets a visitor switch between the two survey
 * rounds, and shows the change in percentage points (after minus before).
 */
const fmt = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
const change = (before: number, after: number) => Math.round((after - before) * 100) / 100;
/** A change in percentage points, said as students out of every 100. */
function perHundred(diff: number) {
  const size = Math.abs(diff);
  const whole = Math.round(size);
  const about = size !== whole ? "khoảng " : "";
  return `Cứ 100 em thì ${diff > 0 ? "thêm" : "bớt"} ${about}${whole} em so với trước.`;
}

type Round = "before" | "after";
const ROUND_LABEL: Record<Round, string> = { before: "Trước tác động", after: "Sau 7 tuần" };

const BARS = REPORTED_SHARES;

export default function HomeFindings() {
  const [round, setRound] = useState<Round>("after");
  const other: Round = round === "after" ? "before" : "after";
  return (
    <section className="hf" aria-labelledby="hf-title">
      <header className="hf-head">
        <h2 id="hf-title">Sau 7 tuần tác động, theo báo cáo của nhóm</h2>
        <p>
          Khảo sát học sinh ở 3 trường THCS, từ tháng 9 đến tháng 11 năm 2026: 1.338 em trả lời trước và 1.332 em trả lời sau tác động. Trong đó, 360 em được theo dõi kỹ hơn.
        </p>
      </header>

      <dl className="hf-stats">
        <div>
          <dt>Điểm kiểm tra nhận thức (thang 10)</dt>
          <dd>
            <span className="hf-from">4,62</span>
            <ArrowRight size={18} aria-label="lên" />
            <strong>8,72</strong>
          </dd>
          <dd className="hf-meta">Điểm trung bình trước và sau. Mức tăng này rất khó xảy ra do ngẫu nhiên.</dd>
        </div>
        <div>
          <dt>Đạt từ 7 điểm trở lên sau tác động</dt>
          <dd>
            <strong>88,44%</strong>
          </dd>
          <dd className="hf-meta">Trong 1.332 em làm bài sau 7 tuần.</dd>
        </div>
        <div>
          <dt>Bộ chỉ số Popcorn Brain (5 tiêu chí, thang 5)</dt>
          <dd>
            <span className="hf-from">2,63</span>
            <ArrowRight size={18} aria-label="lên" />
            <strong>3,86</strong>
          </dd>
          <dd className="hf-meta">Trung bình của 360 em được theo dõi kỹ. Càng cao càng tốt.</dd>
        </div>
        <div>
          <dt>Lúc đầu chưa hiểu rõ Popcorn Brain</dt>
          <dd>
            <strong>70,9%</strong>
          </dd>
          <dd className="hf-meta">Trong 1.338 em trả lời lúc đầu.</dd>
        </div>
      </dl>

      <figure className="hf-chart">
        <figcaption>
          <strong id="hf-chart-title">Tỷ lệ học sinh trước và sau tác động</strong>
          <span className="hf-switch" role="group" aria-label="Thời điểm hiển thị trên biểu đồ">
            {(["before", "after"] as const).map((r) => (
              <button
                key={r}
                type="button"
                className="hf-switch-btn"
                aria-pressed={round === r}
                onClick={() => setRound(r)}
              >
                <i className={`hf-key ${r}`} aria-hidden="true" />
                {ROUND_LABEL[r]}
              </button>
            ))}
          </span>
        </figcaption>
        <p className="hf-hint" aria-hidden="true">
          <i className={`hf-hint-tick ${other}`} />
          Vạch nhỏ là mức {other === "before" ? "trước tác động" : "sau 7 tuần"}.
        </p>
        <table className="hf-sr" aria-labelledby="hf-chart-title">
          <thead>
            <tr>
              <th scope="col">Chỉ số</th>
              <th scope="col">Trước tác động</th>
              <th scope="col">Sau tác động</th>
            </tr>
          </thead>
          <tbody>
            {BARS.map((bar) => (
              <tr key={bar.id}>
                <th scope="row">{bar.label}</th>
                <td>{fmt(bar.before)}%</td>
                <td>{fmt(bar.after)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="hf-viz" data-round={round} aria-hidden="true">
          {BARS.map((bar) => {
            const diff = change(bar.before, bar.after);
            return (
              <div key={bar.id} className="hf-row">
                <span className="hf-label">{bar.label}</span>
                <span className="hf-bar">
                  <span className="hf-track">
                    <span className={`hf-fill ${round}`} style={{ width: `${bar[round]}%` }} />
                    <span className={`hf-tick ${other}`} style={{ left: `${bar[other]}%` }} />
                  </span>
                  <span key={round} className="hf-value">
                    {fmt(bar[round])}%
                  </span>
                </span>
                <span className="hf-change">{perHundred(diff)}</span>
              </div>
            );
          })}
        </div>
      </figure>

      <p className="hf-note">
        Số liệu lấy từ báo cáo của nhóm, không phải từ website này. Nhóm so sánh học sinh trước và sau 7 tuần, chưa có
        nhóm không tham gia để đối chiếu, nên chưa thể nói thay đổi là nhờ riêng một giải pháp hay nhờ ứng dụng.{" "}
        <Link className="inline-link" to="/gioi-thieu-du-an#pj-findings">
          Xem bảng số liệu đầy đủ
        </Link>
      </p>
    </section>
  );
}
