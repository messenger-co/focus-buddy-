import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { decimal, locale, tr } from "../foundation/language";
import { isFullSession } from "./analysis";
import { dayInVietnam, indexTrend, nextStep } from "./nextStep";
import ResearchProgress from "./ResearchProgress";
import { journalDays } from "./store";
import { useResearch } from "./useResearch";
import "./research.css";
import "./progress-page.css";

const fmt = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });

/**
 * "Tiến trình": the student's own record read back to them. A week at a
 * glance, one next step chosen from what they have recorded, then the charts
 * with their formulas. Every number comes from data saved on this device.
 */
export default function ProgressReflection({ now }: { now: number }) {
  const [data] = useResearch();
  const step = nextStep(data, now);
  const pair = (p: [string, string]) => tr(p[0], p[1]);
  const today = dayInVietnam(now);
  const weekAgo = dayInVietnam(now - 6 * 86_400_000);
  const week = data.golden.filter((g) => g.date >= weekAgo && g.date <= today);
  const weekMinutes = Math.round(
    week.reduce((s, g) => s + g.focusedMinutes, 0),
  );
  const recent = [...data.golden]
    .sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt))
    .slice(-5);
  const recentRating = recent.length
    ? recent.reduce((s, g) => s + g.focusRating, 0) / recent.length
    : null;
  const full = data.golden.filter(isFullSession).length;
  const index = indexTrend(data);
  const journalLogged = data.journalStart
    ? journalDays(data.journalStart).filter(
        (d) => data.usage.some((u) => u.date === d) || data.dayRatings[d],
      ).length
    : null;

  return (
    <div className="pr-page">
      <header className="pr-head">
        <span className="section-kicker">
          {tr("Tiến trình của em", "Your progress")}
        </span>
        <h1>
          {tr("Nhìn lại để bước tiếp", "Look back, then take the next step")}
        </h1>
        <p>
          {tr(
            "Số liệu tính từ những gì em đã ghi trên thiết bị này: các phiên 20 phút, Bộ chỉ số và Nhật ký 7 ngày. Không xếp hạng, không so sánh với bạn khác.",
            "Everything here is computed from what you saved on this device: Golden 20 sessions, the index and the 7-day journal. No ranking, no comparison with others.",
          )}
        </p>
      </header>

      <section className="pr-next" aria-labelledby="pr-next-title">
        <span className="pr-next-label">
          {tr("Bước tiếp theo", "Next step")}
        </span>
        <div className="pr-next-body">
          <h2 id="pr-next-title">{pair(step.title)}</h2>
          <p>{pair(step.why)}</p>
        </div>
        <Link className="button primary pr-next-action" to={step.to}>
          {pair(step.action)} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>

      {data.consent.granted && (
        <dl
          className="pr-strip"
          aria-label={tr("Tóm tắt tuần này", "This week at a glance")}
        >
          <div>
            <dt>
              {tr(
                "Phiên 20 phút · 7 ngày qua",
                "Golden 20 sessions · last 7 days",
              )}
            </dt>
            <dd className="pr-value">{week.length}</dd>
            <dd className="pr-meta">
              {week.length
                ? tr(
                    `${weekMinutes} phút đồng hồ đã chạy`,
                    `${weekMinutes} timer minutes`,
                  )
                : tr("Chưa có phiên nào trong tuần", "None this week")}
            </dd>
          </div>
          <div>
            <dt>{tr("Hoàn thành trọn vẹn", "Full sessions")}</dt>
            <dd className="pr-value">
              {data.golden.length ? `${full}/${data.golden.length}` : "—"}
            </dd>
            <dd className="pr-meta">
              {tr(
                "Đủ giờ, không dừng sớm, không xao nhãng",
                "Full time, not ended early, no distraction",
              )}
            </dd>
          </div>
          <div>
            <dt>{tr("Tự đánh giá mức tập trung", "Self-rated focus")}</dt>
            <dd className="pr-value">
              {recentRating === null ? "—" : `${fmt(recentRating)}/5`}
            </dd>
            <dd className="pr-meta">
              {recent.length
                ? tr(
                    `Trung bình ${recent.length} phiên gần nhất`,
                    `Average of the last ${recent.length} sessions`,
                  )
                : tr("Sau phiên đầu tiên", "After your first session")}
            </dd>
          </div>
          <div>
            <dt>
              {tr("Chỉ số Popcorn Brain (1–5)", "Popcorn Brain index (1–5)")}
            </dt>
            <dd className="pr-value">
              {index ? (
                index.count > 1 ? (
                  <>
                    <span className="pr-from">{decimal(index.first, 2)}</span>
                    <ArrowRight size={16} aria-label={tr("lên", "to")} />
                    {decimal(index.latest, 2)}
                  </>
                ) : (
                  decimal(index.latest, 2)
                )
              ) : (
                "—"
              )}
            </dd>
            <dd className="pr-meta">
              {index
                ? tr(
                    `${index.count} lần tự đánh giá`,
                    `${index.count} self-assessments`,
                  )
                : tr("Chưa tự đánh giá", "Not rated yet")}
            </dd>
          </div>
          <div>
            <dt>{tr("Nhật ký Dấu chân số", "Digital Footprint journal")}</dt>
            <dd className="pr-value">
              {journalLogged === null ? "—" : `${journalLogged}/7`}
            </dd>
            <dd className="pr-meta">
              {journalLogged === null
                ? tr("Chưa bắt đầu", "Not started")
                : tr("ngày đã ghi", "days logged")}
            </dd>
          </div>
        </dl>
      )}

      {data.consent.granted && (
        <section className="pr-charts" aria-labelledby="pr-charts-title">
          <span className="section-kicker">
            {tr("Biểu đồ và cách tính", "Charts and how they are computed")}
          </span>
          <h2 id="pr-charts-title">
            {tr(
              "Tiến bộ của em qua từng lần ghi",
              "Your progress, entry by entry",
            )}
          </h2>
          <ResearchProgress data={data} />
        </section>
      )}
    </div>
  );
}
