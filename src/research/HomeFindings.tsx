import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { tr } from "../foundation/language";

/**
 * Headline results from the research team's report, shown on the homepage.
 * Every figure is copied from the report (the same values the project page
 * tabulates); none is computed from app data. The bar chart is a real table,
 * so screen readers and the "no colour" case read the same numbers.
 */
const fmt = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

const BARS = [
  {
    id: "focus",
    label: ["Tự đánh giá tập trung tốt và rất tốt", "Rate their focus as good or very good"],
    before: 39.5,
    after: 67.5,
  },
  {
    id: "under1h",
    label: ["Giải trí trên thiết bị số dưới 1 giờ/ngày", "Under 1 hour a day of screen entertainment"],
    before: 46.8,
    after: 59.83,
  },
  {
    id: "measures",
    label: ["Thường xuyên thực hiện biện pháp phòng tránh", "Regularly take preventive steps"],
    before: 29.7,
    after: 48.8,
  },
  {
    id: "over2h",
    label: ["Giải trí từ 2 giờ/ngày trở lên (càng thấp càng tốt)", "2 hours a day or more (lower is better)"],
    before: 13.5,
    after: 5.03,
  },
] as const;

export default function HomeFindings() {
  return (
    <section className="hf" aria-labelledby="hf-title">
      <header className="hf-head">
        <span className="section-kicker">{tr("Kết quả đã báo cáo", "Reported results")}</span>
        <h2 id="hf-title">{tr("Sau 7 tuần tác động, theo báo cáo của nhóm", "After seven weeks, according to the team's report")}</h2>
        <p>
          {tr(
            "Khảo sát học sinh ở 3 trường THCS, tháng 9 đến tháng 11 năm 2026: N = 1.338 trước và N = 1.332 sau tác động; 360 em được theo dõi chuyên sâu.",
            "Students at 3 lower-secondary schools, September to November 2026: N = 1,338 before and N = 1,332 after; 360 followed closely.",
          )}
        </p>
      </header>

      <dl className="hf-stats">
        <div>
          <dt>{tr("Điểm kiểm tra nhận thức (thang 10)", "Awareness test score (out of 10)")}</dt>
          <dd>
            <span className="hf-from">4,62</span>
            <ArrowRight size={18} aria-label={tr("lên", "to")} />
            <strong>8,72</strong>
          </dd>
          <dd className="hf-meta">t = 80,2; p &lt; 0,001</dd>
        </div>
        <div>
          <dt>{tr("Đạt từ 7 điểm trở lên sau tác động", "Scored 7 or more afterwards")}</dt>
          <dd>
            <strong>88,44%</strong>
          </dd>
          <dd className="hf-meta">N = 1.332</dd>
        </div>
        <div>
          <dt>{tr("Bộ chỉ số Popcorn Brain (thang 5)", "Popcorn Brain index (out of 5)")}</dt>
          <dd>
            <span className="hf-from">2,63</span>
            <ArrowRight size={18} aria-label={tr("lên", "to")} />
            <strong>3,86</strong>
          </dd>
          <dd className="hf-meta">n = 360; t = 42,8</dd>
        </div>
        <div>
          <dt>{tr("Lúc đầu chưa hiểu rõ Popcorn Brain", "Did not clearly understand Popcorn Brain at the start")}</dt>
          <dd>
            <strong>70,9%</strong>
          </dd>
          <dd className="hf-meta">N = 1.338</dd>
        </div>
      </dl>

      <figure className="hf-chart">
        <figcaption id="hf-chart-title">
          <strong>{tr("Tỷ lệ học sinh trước và sau tác động", "Share of students before and after")}</strong>
          <span className="hf-legend" aria-hidden="true">
            <span><i className="hf-key before" />{tr("Trước", "Before")}</span>
            <span><i className="hf-key after" />{tr("Sau", "After")}</span>
          </span>
        </figcaption>
        <table aria-labelledby="hf-chart-title">
          <thead className="hf-sr">
            <tr>
              <th scope="col">{tr("Chỉ số", "Measure")}</th>
              <th scope="col">{tr("Trước tác động", "Before")}</th>
              <th scope="col">{tr("Sau tác động", "After")}</th>
            </tr>
          </thead>
          <tbody>
            {BARS.map((bar) => (
              <tr key={bar.id}>
                <th scope="row">{tr(bar.label[0], bar.label[1])}</th>
                {(["before", "after"] as const).map((when) => (
                  <td key={when} className={`hf-bar ${when}`}>
                    <span className="hf-track">
                      <span className="hf-fill" style={{ width: `${bar[when]}%` }} />
                    </span>
                    <span className="hf-value">
                      <span className="hf-sr">{when === "before" ? tr("Trước: ", "Before: ") : tr("Sau: ", "After: ")}</span>
                      {fmt(bar[when])}%
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </figure>

      <p className="hf-note">
        {tr(
          "Số liệu lấy từ báo cáo của nhóm, không phải dữ liệu thu từ website. Thiết kế một nhóm trước – sau, chưa có nhóm đối chứng, nên thay đổi không thể quy riêng cho một giải pháp hay cho ứng dụng.",
          "Figures come from the team's report, not from data collected by this website. It is a one-group before/after design with no control group, so the change cannot be credited to one solution or to the app alone.",
        )}{" "}
        <Link className="inline-link" to="/gioi-thieu-du-an#pj-findings">
          {tr("Xem bảng số liệu và kiểm định", "See the tables and tests")}
        </Link>
      </p>
    </section>
  );
}
