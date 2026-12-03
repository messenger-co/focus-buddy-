import { Link } from "react-router-dom";
import { Info } from "lucide-react";
import { decimal, locale, tr } from "../foundation/language";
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
        {tr(
          "Chưa có dữ liệu để vẽ biểu đồ. Hãy lưu một lần tự đánh giá, ghi nhật ký hoặc hoàn thành một phiên 20 phút vàng.",
          "No data to chart yet. Save a self-assessment, log your journal or finish a Golden 20 session.",
        )}
      </p>
    );
  return (
    <div className="pb-progress">
      <p className="pb-caveat">
        <Info size={15} aria-hidden="true" />
        <span>
          {tr(
            "Số liệu dưới đây do chính em ghi trên thiết bị này. Chúng giúp em tự theo dõi, không dùng để chẩn đoán hay để kết luận Focus Buddy có hiệu quả. Kết quả nghiên cứu trước đây của nhóm được trình bày riêng ở",
            "These figures are what you recorded on this device. They help you track yourself; they are not a diagnosis and do not show whether Focus Buddy works. The team's earlier study results are shown separately on",
          )}{" "}
          <Link className="inline-link" to="/gioi-thieu-du-an">{tr("trang Giới thiệu dự án", "the About the project page")}</Link>.
        </span>
      </p>

      {series.length > 0 && (
        <div className="pb-block">
          <h3>{tr("Chỉ số Popcorn Brain qua các lần tự đánh giá", "Popcorn Brain index across self-assessments")}</h3>
          <p className="pb-formula">
            {tr(
              "Chỉ số = (Duy trì chú ý + Kiểm soát sao nhãng + Đọc sâu và ghi nhớ + Kiên trì hoàn thành nhiệm vụ + Tự kiểm soát thiết bị số) ÷ 5, thang 1–5.",
              "Index = (Sustained attention + Distraction control + Deep reading and memory + Task persistence + Digital self-control) ÷ 5, on a 1–5 scale.",
            )}
          </p>
          {series.length === 1 ? (
            <div className="pb-tiles">
              <StatTile
                label={tr("Chỉ số ban đầu", "Baseline index")}
                value={decimal(series[0].index, 2)}
                formula={tr(`Lần đánh giá ngày ${series[0].date}. Cần thêm ít nhất một lần nữa để so sánh.`, `Assessment on ${series[0].date}. Save at least one more to compare.`)}
              />
            </div>
          ) : (
            <LineChart
              label={tr(
                `Chỉ số Popcorn Brain từ ${decimal(series[0].index, 2)} (ban đầu) đến ${decimal(series[series.length - 1].index, 2)} (gần nhất), ${series.length} lần đánh giá`,
                `Popcorn Brain index from ${decimal(series[0].index, 2)} (baseline) to ${decimal(series[series.length - 1].index, 2)} (latest), ${series.length} assessments`,
              )}
              min={1}
              max={5}
              ticks={[1, 2, 3, 4, 5]}
              format={(v) => decimal(v, 2)}
              points={series.map((p, i) => ({
                key: p.id,
                x: dm(p.date),
                value: p.index,
                detail: `${p.date}${p.baseline ? tr(" · ban đầu", " · baseline") : i === series.length - 1 ? tr(" · gần nhất", " · latest") : ""}`,
              }))}
            />
          )}
          {diff && (
            <>
              <h4>
                {tr("Từng tiêu chí: lần đầu so với lần gần nhất", "Each criterion: first vs latest")}{" "}
                <span className="pb-change">
                  {tr("Chỉ số", "Index")} {decimal(diff.index.baseline, 2)} → {decimal(diff.index.latest, 2)} ({signed(diff.index.change, 2)})
                </span>
              </h4>
              <p className="pb-formula">{tr("Thay đổi = điểm lần gần nhất − điểm lần đầu.", "Change = latest score − first score.")}</p>
              <Dumbbell
                label={tr("Điểm từng tiêu chí lần đầu và lần gần nhất", "Each criterion's first and latest score")}
                min={1}
                max={5}
                fromName={tr("Lần đầu", "First")}
                toName={tr("Gần nhất", "Latest")}
                rows={diff.criteria.map((c) => {
                  const meta = CRITERIA.find((x) => x.id === c.id)!;
                  return { key: c.id, name: tr(meta.vi, meta.en), from: c.baseline, to: c.latest, change: signed(c.change) };
                })}
              />
            </>
          )}
        </div>
      )}

      {totals.total > 0 && (
        <div className="pb-block">
          <h3>{tr("Thời gian dùng thiết bị theo mục đích (Nhật ký 7 ngày)", "Device time by purpose (7-day journal)")}</h3>
          <p className="pb-formula">
            {tr(
              "Phút = giờ kết thúc − giờ bắt đầu (qua nửa đêm thì cộng 24 giờ). Tỷ lệ = phút của mục đích ÷ tổng phút đã ghi × 100%.",
              "Minutes = end time − start time (add 24 h across midnight). Share = minutes for the purpose ÷ all logged minutes × 100%.",
            )}
          </p>
          <div className="pb-tiles">
            <StatTile
              label={tr("Tổng thời gian đã ghi", "Total time logged")}
              value={`${num(totals.total)} ${tr("phút", "min")}`}
              formula={tr(`${totals.loggedDays}/7 ngày có ghi chép`, `${totals.loggedDays}/7 days with entries`)}
            />
            {PURPOSE_ORDER.map((p) => (
              <StatTile
                key={p}
                label={tr(...PURPOSES[p])}
                value={`${totals.share[p]}%`}
                formula={`${num(totals.minutes[p])} ÷ ${num(totals.total)} ${tr("phút", "min")}`}
              />
            ))}
          </div>
          <StackedColumns
            label={tr(
              `Phút dùng thiết bị mỗi ngày theo mục đích, tổng ${totals.total} phút trong 7 ngày`,
              `Device minutes per day by purpose, ${totals.total} minutes over 7 days`,
            )}
            unit={tr("phút", "min")}
            series={PURPOSE_ORDER.map((p) => ({ name: tr(...PURPOSES[p]), className: p }))}
            rows={days.map((d, i) => ({
              key: d.day,
              name: dm(d.day),
              detail: `${tr("Ngày", "Day")} ${i + 1} (${d.day})`,
              values: PURPOSE_ORDER.map((p) => d.minutes[p]),
            }))}
          />
          <details className="pb-table">
            <summary>{tr("Xem bảng số liệu", "Show the data table")}</summary>
            <div className="dcs-table-wrap" tabIndex={0}>
              <table className="dcs-table">
                <caption className="sr-only">{tr("Phút theo mục đích mỗi ngày", "Minutes by purpose per day")}</caption>
                <thead>
                  <tr>
                    <th scope="col">{tr("Ngày", "Day")}</th>
                    {PURPOSE_ORDER.map((p) => (
                      <th scope="col" key={p}>{tr(...PURPOSES[p])}</th>
                    ))}
                    <th scope="col">{tr("Tổng", "Total")}</th>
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
          <h3>{tr("Các phiên 20 phút tập trung vàng", "Golden 20-minute sessions")}</h3>
          <p className="pb-formula">
            {tr(
              "Phút làm việc chỉ ghi nhận thời gian đồng hồ chạy, không chứng minh mức độ tập trung; hoàn thành, xao nhãng và điểm 1–5 là do học sinh tự báo cáo.",
              "Minutes worked records elapsed timer duration only and does not prove concentration; completion, distractions and 1–5 ratings are self-reported.",
            )}
          </p>
          <div className="pb-tiles">
            <StatTile
              label={tr("Số phiên đã lưu", "Sessions saved")}
              value={golden.sessions}
              formula={tr(`${golden.endedEarly} phiên dừng sớm`, `${golden.endedEarly} ended early`)}
            />
            <StatTile
              label={tr("Tự báo cáo hoàn thành", "Self-reported completion")}
              value={`${golden.completionRate}%`}
              formula={tr(`${golden.completed} phiên “Hoàn thành” ÷ ${golden.sessions} phiên`, `${golden.completed} “Completed” ÷ ${golden.sessions} sessions`)}
            />
            <StatTile
              label={tr("Đo được: phút làm việc trung bình", "Measured: average minutes worked")}
              value={num(golden.avgFocusedMinutes)}
              formula={tr("Tổng phút đồng hồ chạy ÷ số phiên", "Total elapsed timer minutes ÷ sessions")}
            />
            <StatTile
              label={tr("Tự báo cáo: xao nhãng trung bình", "Self-report: average distractions")}
              value={num(golden.avgDistractions)}
              formula={tr("Tổng số lần xao nhãng ÷ số phiên", "Total distractions ÷ sessions")}
            />
            <StatTile
              label={tr("Tự đánh giá tập trung trung bình", "Average self-rated focus")}
              value={`${num(golden.avgFocusRating)}/5`}
              formula={tr("Tổng điểm tự chấm ÷ số phiên", "Sum of ratings ÷ sessions")}
            />
          </div>
          <WeeklyTable weeks={weeks} />
          {sessions.length >= 2 && (
            <>
              <h4>{tr("Số lần xao nhãng mỗi phiên (tự báo cáo)", "Distractions per session (self-report)")}</h4>
              <LineChart
                label={tr(
                  `Số lần xao nhãng qua ${sessions.length} phiên, từ ${sessions[0].distractions} đến ${sessions[sessions.length - 1].distractions}`,
                  `Distractions over ${sessions.length} sessions, from ${sessions[0].distractions} to ${sessions[sessions.length - 1].distractions}`,
                )}
                min={0}
                max={distractionTicks[distractionTicks.length - 1]}
                ticks={distractionTicks}
                height={180}
                points={sessions.map((s) => ({
                  key: s.id,
                  x: `#${s.n}`,
                  value: s.distractions,
                  detail: tr(`Phiên ${s.n} · ${s.date}`, `Session ${s.n} · ${s.date}`),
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
      <h4>{tr("Theo tuần: chỉ số vận hành của Chatbot", "By week: chatbot indicators")}</h4>
      <p className="pb-formula">
        {tr(
          "Tuần 1 bắt đầu từ ngày của phiên đầu tiên. Phiên trọn vẹn = đủ 20 phút đồng hồ, không dừng sớm và báo 0 lần xao nhãng. Tỷ lệ xao nhãng = số phiên báo ít nhất 1 lần xao nhãng ÷ số phiên trong tuần × 100%. Phút trung bình = tổng phút đồng hồ chạy ÷ số phiên.",
          "Week 1 starts on the day of the first session. Full session = the whole 20 timer minutes, not ended early, 0 distractions reported. Distraction rate = sessions reporting at least 1 distraction ÷ sessions that week × 100%. Average minutes = total timer minutes ÷ sessions.",
        )}
      </p>
      <div className="dcs-table-wrap" tabIndex={0}>
        <table className="dcs-table">
          <caption className="sr-only">{tr("Chỉ số các phiên theo tuần", "Session indicators by week")}</caption>
          <thead>
            <tr>
              <th scope="col">{tr("Tuần", "Week")}</th>
              <th scope="col">{tr("Số phiên", "Sessions")}</th>
              <th scope="col">{tr("Trọn vẹn", "Full")}</th>
              <th scope="col">{tr("Có xao nhãng", "With distractions")}</th>
              <th scope="col">{tr("Tỷ lệ xao nhãng", "Distraction rate")}</th>
              <th scope="col">{tr("Phút trung bình", "Average minutes")}</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.week}>
                <td>
                  {tr(`Tuần ${w.week}`, `Week ${w.week}`)} <small className="muted">({dm(w.from)}–{dm(w.to)})</small>
                </td>
                <td>{w.sessions}</td>
                <td>{w.full}</td>
                <td>{w.distracted}</td>
                <td>{w.distractionRate === null ? "—" : `${num(w.distractionRate)}%`}</td>
                <td>{w.avgFocusedMinutes === null ? "—" : num(w.avgFocusedMinutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rated.length >= 2 && (
        <LineChart
          label={tr(
            `Tỷ lệ xao nhãng theo tuần, từ ${num(rated[0].distractionRate!)}% (tuần ${rated[0].week}) đến ${num(rated[rated.length - 1].distractionRate!)}% (tuần ${rated[rated.length - 1].week})`,
            `Weekly distraction rate, from ${num(rated[0].distractionRate!)}% (week ${rated[0].week}) to ${num(rated[rated.length - 1].distractionRate!)}% (week ${rated[rated.length - 1].week})`,
          )}
          min={0}
          max={100}
          ticks={[0, 25, 50, 75, 100]}
          height={180}
          format={(v) => `${num(v)}%`}
          points={rated.map((w) => ({
            key: `w${w.week}`,
            x: tr(`T${w.week}`, `W${w.week}`),
            value: w.distractionRate!,
            detail: tr(`Tuần ${w.week} · ${w.sessions} phiên`, `Week ${w.week} · ${w.sessions} sessions`),
          }))}
        />
      )}
    </>
  );
}

/** Solution 4, step 5: journal minutes checked against a screen-time tool. */
function ToolCompare({ days }: { days: ToolDay[] }) {
  return (
    <div className="pb-block">
      <h3>{tr("Đối chiếu nhật ký với công cụ quản lý thời gian màn hình", "Journal vs screen-time tool")}</h3>
      <p className="pb-formula">
        {tr(
          "Chênh lệch = phút công cụ ghi nhận − phút em tự ghi trong nhật ký. Chênh lệch lớn cho thấy còn những lần dùng thiết bị chưa được ghi lại.",
          "Gap = tool minutes − minutes you logged in the journal. A large gap means some device use was not logged.",
        )}
      </p>
      <div className="dcs-table-wrap" tabIndex={0}>
        <table className="dcs-table">
          <caption className="sr-only">{tr("Phút theo nhật ký và theo công cụ", "Journal and tool minutes")}</caption>
          <thead>
            <tr>
              <th scope="col">{tr("Ngày", "Day")}</th>
              <th scope="col">{tr("Nhật ký (phút)", "Journal (min)")}</th>
              <th scope="col">{tr("Công cụ (phút)", "Tool (min)")}</th>
              <th scope="col">{tr("Chênh lệch", "Gap")}</th>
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
