import { Link } from "react-router-dom";
import { Info } from "lucide-react";
import { decimal, locale } from "../foundation/language";
import {
  changes,
  goldenSeries,
  goldenStats,
  goldenWeekly,
  indexSeries,
  journalVsTool,
  PURPOSE_ORDER,
  usageByDay,
  usageTotals,
  type GoldenWeek,
  type ToolDay,
} from "./analysis";
import { Dumbbell, LineChart, StackedColumns, StatTile } from "./charts";
import { PURPOSES } from "./Journal7";
import { CRITERIA, type ResearchData } from "./store";
import { URGE_CURVE_ID } from "./paths";

const dm = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
const signed = (n: number, digits = 0) => (n > 0 ? "+" : n < 0 ? "−" : "±") + decimal(Math.abs(n), digits);
const num = (n: number) => n.toLocaleString(locale);

/** Stage 5 · progress from this student's own records, with formulas. */
export default function ResearchProgress({ data }: { data: ResearchData }) {
  const series = indexSeries(data);
  const diff = changes(data);
  const days = usageByDay(data);
  const totals = usageTotals(days);
  const golden = goldenStats(data);
  const sessions = goldenSeries(data);
  const weeks = goldenWeekly(data);
  const toolDays = journalVsTool(data).filter((d) => d.tool !== null);
  const distractionTicks = ticksTo(Math.max(5, ...sessions.map((s) => s.distractions)));
  if (!series.length && !totals.total && !golden && !toolDays.length)
    return (
      <p className="muted">
        Chưa có dữ liệu để vẽ biểu đồ. Hãy lưu một lần tự đánh giá, ghi nhật ký hoặc hoàn thành một phiên 20 phút vàng.
      </p>
    );
  return (
    <div className="pb-progress">
      <p className="pb-caveat">
        <Info size={15} aria-hidden="true" />
        <span>
          Số liệu dưới đây do chính em ghi trên thiết bị này. Chúng giúp em tự theo dõi, không dùng để chẩn đoán hay để kết luận Focus Buddy có hiệu quả. Kết quả nghiên cứu trước đây của nhóm được trình bày riêng ở{" "}
          <Link className="inline-link" to="/gioi-thieu-du-an">trang Giới thiệu dự án</Link>.
        </span>
      </p>

      {series.length > 0 && (
        <div className="pb-block">
          <h3>Chỉ số Popcorn Brain qua các lần tự đánh giá</h3>
          <p className="pb-formula">
            Chỉ số = (Duy trì chú ý + Kiểm soát sao nhãng + Đọc sâu và ghi nhớ + Kiên trì hoàn thành nhiệm vụ + Tự kiểm soát thiết bị số) ÷ 5, thang 1–5.
          </p>
          {series.length === 1 ? (
            <div className="pb-tiles">
              <StatTile
                label="Chỉ số ban đầu"
                value={decimal(series[0].index, 2)}
                formula={`Lần đánh giá ngày ${series[0].date}. Cần thêm ít nhất một lần nữa để so sánh.`}
              />
            </div>
          ) : (
            <LineChart
              label={`Chỉ số Popcorn Brain từ ${decimal(series[0].index, 2)} (ban đầu) đến ${decimal(series[series.length - 1].index, 2)} (gần nhất), ${series.length} lần đánh giá`}
              min={1}
              max={5}
              ticks={[1, 2, 3, 4, 5]}
              format={(v) => decimal(v, 2)}
              points={series.map((p, i) => ({
                key: p.id,
                x: dm(p.date),
                value: p.index,
                detail: `${p.date}${p.baseline ? " · ban đầu" : i === series.length - 1 ? " · gần nhất" : ""}`,
              }))}
            />
          )}
          {diff && (
            <>
              <h4>
                Từng tiêu chí: lần đầu so với lần gần nhất{" "}
                <span className="pb-change">
                  Chỉ số {decimal(diff.index.baseline, 2)} → {decimal(diff.index.latest, 2)} ({signed(diff.index.change, 2)})
                </span>
              </h4>
              <p className="pb-formula">Thay đổi = điểm lần gần nhất − điểm lần đầu.</p>
              <Dumbbell
                label="Điểm từng tiêu chí lần đầu và lần gần nhất"
                min={1}
                max={5}
                fromName="Lần đầu"
                toName="Gần nhất"
                rows={diff.criteria.map((c) => {
                  const meta = CRITERIA.find((x) => x.id === c.id)!;
                  return { key: c.id, name: meta.vi, from: c.baseline, to: c.latest, change: signed(c.change) };
                })}
              />
            </>
          )}
        </div>
      )}

      {totals.total > 0 && (
        <div className="pb-block">
          <h3>Thời gian dùng thiết bị theo mục đích (Nhật ký 7 ngày)</h3>
          <p className="pb-formula">
            Phút = giờ kết thúc − giờ bắt đầu (qua nửa đêm thì cộng 24 giờ). Tỷ lệ = phút của mục đích ÷ tổng phút đã ghi × 100%.
          </p>
          <div className="pb-tiles">
            <StatTile
              label="Tổng thời gian đã ghi"
              value={`${num(totals.total)} phút`}
              formula={`${totals.loggedDays}/7 ngày có ghi chép`}
            />
            {PURPOSE_ORDER.map((p) => (
              <StatTile
                key={p}
                label={PURPOSES[p]}
                value={`${totals.share[p]}%`}
                formula={`${num(totals.minutes[p])} ÷ ${num(totals.total)} phút`}
              />
            ))}
          </div>
          <StackedColumns
            label={`Phút dùng thiết bị mỗi ngày theo mục đích, tổng ${totals.total} phút trong 7 ngày`}
            unit="phút"
            series={PURPOSE_ORDER.map((p) => ({ name: PURPOSES[p], className: p }))}
            rows={days.map((d, i) => ({
              key: d.day,
              name: dm(d.day),
              detail: `Ngày ${i + 1} (${d.day})`,
              values: PURPOSE_ORDER.map((p) => d.minutes[p]),
            }))}
          />
          <details className="pb-table">
            <summary>Xem bảng số liệu</summary>
            <div className="dcs-table-wrap" tabIndex={0}>
              <table className="dcs-table">
                <caption className="sr-only">Phút theo mục đích mỗi ngày</caption>
                <thead>
                  <tr>
                    <th scope="col">Ngày</th>
                    {PURPOSE_ORDER.map((p) => (
                      <th scope="col" key={p}>{PURPOSES[p]}</th>
                    ))}
                    <th scope="col">Tổng</th>
                  </tr>
                </thead>
                <tbody>
                  {days.map((d) => (
                    <tr key={d.day}>
                      <td>{d.day}</td>
                      {PURPOSE_ORDER.map((p) => (
                        <td key={p}>{d.minutes[p]}</td>
                      ))}
                      <td><strong>{d.total}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      )}

      {golden && (
        <div className="pb-block">
          <h3>Các phiên 20 phút tập trung vàng</h3>
          <p className="pb-formula">
            Phút làm việc chỉ ghi nhận thời gian đồng hồ chạy, không chứng minh mức độ tập trung; hoàn thành, xao nhãng và điểm 1–5 là do học sinh tự báo cáo.
          </p>
          <div className="pb-tiles">
            <StatTile
              label="Số phiên đã lưu"
              value={golden.sessions}
              formula={`${golden.endedEarly} phiên dừng sớm`}
            />
            <StatTile
              label="Tự báo cáo hoàn thành"
              value={`${golden.completionRate}%`}
              formula={`${golden.completed} phiên “Hoàn thành” ÷ ${golden.sessions} phiên`}
            />
            <StatTile
              label="Đo được: phút làm việc trung bình"
              value={num(golden.avgFocusedMinutes)}
              formula="Tổng phút đồng hồ chạy ÷ số phiên"
            />
            <StatTile
              label="Tự báo cáo: xao nhãng trung bình"
              value={num(golden.avgDistractions)}
              formula="Tổng số lần xao nhãng ÷ số phiên"
            />
            {golden.avgPhoneUrges !== null && (
              <StatTile
                label="Tự báo cáo: muốn cầm điện thoại trung bình"
                value={num(golden.avgPhoneUrges)}
                formula={`Tổng số vạch “Muốn cầm điện thoại” ÷ ${golden.urgeSessions} phiên có đếm`}
              />
            )}
            <StatTile
              label="Tự đánh giá tập trung trung bình"
              value={`${num(golden.avgFocusRating)}/5`}
              formula="Tổng điểm tự chấm ÷ số phiên"
            />
          </div>
          <WeeklyTable weeks={weeks} />
          <UrgeCurve weeks={weeks} />
          {sessions.length >= 2 && (
            <>
              <h4>Số lần xao nhãng mỗi phiên (tự báo cáo)</h4>
              <LineChart
                label={`Số lần xao nhãng qua ${sessions.length} phiên, từ ${sessions[0].distractions} đến ${sessions[sessions.length - 1].distractions}`}
                min={0}
                max={distractionTicks[distractionTicks.length - 1]}
                ticks={distractionTicks}
                height={180}
                points={sessions.map((s) => ({
                  key: s.id,
                  x: `#${s.n}`,
                  value: s.distractions,
                  detail: `Phiên ${s.n} · ${s.date}`,
                }))}
              />
            </>
          )}
        </div>
      )}

      {toolDays.length > 0 && <ToolCompare days={toolDays} />}
    </div>
  );
}

/** The report's Table 2 indicators, computed week by week for this student. */
function WeeklyTable({ weeks }: { weeks: GoldenWeek[] }) {
  if (!weeks.length) return null;
  const rated = weeks.filter((w) => w.distractionRate !== null);
  return (
    <>
      <h4>Theo tuần: chỉ số vận hành của Chatbot</h4>
      <p className="pb-formula">
        Tuần 1 bắt đầu từ ngày của phiên đầu tiên. Phiên trọn vẹn = đủ 20 phút đồng hồ, không dừng sớm và báo 0 lần xao nhãng. Tỷ lệ xao nhãng = số phiên báo ít nhất 1 lần xao nhãng ÷ số phiên trong tuần × 100%. Phút trung bình = tổng phút đồng hồ chạy ÷ số phiên.
      </p>
      <div className="dcs-table-wrap" tabIndex={0}>
        <table className="dcs-table">
          <caption className="sr-only">Chỉ số các phiên theo tuần</caption>
          <thead>
            <tr>
              <th scope="col">Tuần</th>
              <th scope="col">Số phiên</th>
              <th scope="col">Trọn vẹn</th>
              <th scope="col">Có xao nhãng</th>
              <th scope="col">Tỷ lệ xao nhãng</th>
              <th scope="col">Phút trung bình</th>
              <th scope="col">Muốn cầm máy (TB)</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.week}>
                <td>
                  {`Tuần ${w.week}`} <small className="muted">({dm(w.from)}–{dm(w.to)})</small>
                </td>
                <td>{w.sessions}</td>
                <td>{w.full}</td>
                <td>{w.distracted}</td>
                <td>{w.distractionRate === null ? "—" : `${num(w.distractionRate)}%`}</td>
                <td>{w.avgFocusedMinutes === null ? "—" : num(w.avgFocusedMinutes)}</td>
                <td>{w.avgPhoneUrges === null ? "—" : num(w.avgPhoneUrges)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rated.length >= 2 && (
        <LineChart
          label={`Tỷ lệ xao nhãng theo tuần, từ ${num(rated[0].distractionRate!)}% (tuần ${rated[0].week}) đến ${num(rated[rated.length - 1].distractionRate!)}% (tuần ${rated[rated.length - 1].week})`}
          min={0}
          max={100}
          ticks={[0, 25, 50, 75, 100]}
          height={180}
          format={(v) => `${num(v)}%`}
          points={rated.map((w) => ({
            key: `w${w.week}`,
            x: `T${w.week}`,
            value: w.distractionRate!,
            detail: `Tuần ${w.week} · ${w.sessions} phiên`,
          }))}
        />
      )}
    </>
  );
}

/**
 * The phone-urge tally from the sheet margin, averaged per week of this
 * student's own sessions, so the student can see their own curve over the weeks.
 */
function UrgeCurve({ weeks }: { weeks: GoldenWeek[] }) {
  const counted = weeks.filter((w) => w.avgPhoneUrges !== null);
  if (!counted.length) return null;
  const ticks = ticksTo(Math.max(3, ...counted.map((w) => Math.ceil(w.avgPhoneUrges!))));
  return (
    <>
      <h4 id={URGE_CURVE_ID}>Đường cong cơn thèm điện thoại theo tuần</h4>
      <p className="pb-formula">
        Mỗi điểm = tổng số vạch “Muốn cầm điện thoại” ở lề phiếu ÷ số phiên có đếm trong tuần đó. Tuần 1 bắt đầu từ ngày của phiên đầu tiên. Đây là số em tự đếm, không phải phép đo hay chẩn đoán.
      </p>
      {counted.length >= 2 ? (
        <LineChart
          label={`Số lần muốn cầm điện thoại trung bình mỗi phiên theo tuần, từ ${num(counted[0].avgPhoneUrges!)} (tuần ${counted[0].week}) đến ${num(counted[counted.length - 1].avgPhoneUrges!)} (tuần ${counted[counted.length - 1].week})`}
          min={0}
          max={ticks[ticks.length - 1]}
          ticks={ticks}
          height={180}
          format={(v) => num(v)}
          points={counted.map((w) => ({
            key: `u${w.week}`,
            x: `T${w.week}`,
            value: w.avgPhoneUrges!,
            detail: `Tuần ${w.week} · ${w.urgeSessions} phiên có đếm`,
          }))}
        />
      ) : (
        <p className="muted">
          Đã có số đếm của tuần {counted[0].week}. Đường cong hiện ra khi có thêm ít nhất một tuần nữa.
        </p>
      )}
    </>
  );
}

/** Solution 4, step 5: journal minutes checked against a screen-time tool. */
function ToolCompare({ days }: { days: ToolDay[] }) {
  return (
    <div className="pb-block">
      <h3>Đối chiếu nhật ký với công cụ quản lý thời gian màn hình</h3>
      <p className="pb-formula">
        Chênh lệch = phút công cụ ghi nhận − phút em tự ghi trong nhật ký. Chênh lệch lớn cho thấy còn những lần dùng thiết bị chưa được ghi lại.
      </p>
      <div className="dcs-table-wrap" tabIndex={0}>
        <table className="dcs-table">
          <caption className="sr-only">Phút theo nhật ký và theo công cụ</caption>
          <thead>
            <tr>
              <th scope="col">Ngày</th>
              <th scope="col">Nhật ký (phút)</th>
              <th scope="col">Công cụ (phút)</th>
              <th scope="col">Chênh lệch</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <td>{d.day}</td>
                <td>{d.logged}</td>
                <td>{d.tool}</td>
                <td>{signed(d.tool! - d.logged)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ticksTo(max: number) {
  const step = max <= 5 ? 1 : max <= 10 ? 2 : 5;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: top / step + 1 }, (_, i) => i * step);
}
