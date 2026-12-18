import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { decimal, locale } from "../foundation/language";
import { useHashTarget } from "../foundation/useHashTarget";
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
  useHashTarget();
  const step = nextStep(data, now);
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
        <h1>
          Nhìn lại để bước tiếp
        </h1>
        <p>
          Số liệu tính từ những gì em đã ghi trên thiết bị này: các phiên 20 phút, Bộ chỉ số và Nhật ký 7 ngày. Không xếp hạng, không so sánh với bạn khác.
        </p>
      </header>

      <section className="pr-next" aria-labelledby="pr-next-title">
        <span className="pr-next-label">
          Bước tiếp theo
        </span>
        <div className="pr-next-body">
          <h2 id="pr-next-title">{step.title}</h2>
          <p>{step.why}</p>
        </div>
        <Link className="button primary pr-next-action" to={step.to}>
          {step.action}
        </Link>
      </section>

      {data.consent.granted && (
        <dl
          className="pr-strip"
          aria-label="Tóm tắt tuần này"
        >
          <div>
            <dt>
              Phiên 20 phút trong 7 ngày qua
            </dt>
            <dd className="pr-value">{week.length}</dd>
            <dd className="pr-meta">
              {week.length
                ? `${weekMinutes} phút đồng hồ đã chạy`
                : "Chưa có phiên nào trong tuần"}
            </dd>
          </div>
          <div>
            <dt>Hoàn thành trọn vẹn</dt>
            <dd className="pr-value">
              {data.golden.length ? `${full}/${data.golden.length}` : "—"}
            </dd>
            <dd className="pr-meta">
              Đủ giờ, không dừng sớm, không xao nhãng
            </dd>
          </div>
          <div>
            <dt>Tự đánh giá mức tập trung</dt>
            <dd className="pr-value">
              {recentRating === null ? "—" : `${fmt(recentRating)}/5`}
            </dd>
            <dd className="pr-meta">
              {recent.length
                ? `Trung bình ${recent.length} phiên gần nhất`
                : "Sau phiên đầu tiên"}
            </dd>
          </div>
          <div>
            <dt>
              Chỉ số Popcorn Brain (1–5)
            </dt>
            <dd className="pr-value">
              {index ? (
                index.count > 1 ? (
                  <>
                    <span className="pr-from">{decimal(index.first, 2)}</span>
                    <ArrowRight size={16} aria-label="lên" />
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
                ? `${index.count} lần tự đánh giá`
                : "Chưa tự đánh giá"}
            </dd>
          </div>
          <div>
            <dt>Nhật ký Dấu chân số</dt>
            <dd className="pr-value">
              {journalLogged === null ? "—" : `${journalLogged}/7`}
            </dd>
            <dd className="pr-meta">
              {journalLogged === null
                ? "Chưa bắt đầu"
                : "ngày đã ghi"}
            </dd>
          </div>
        </dl>
      )}

      {data.consent.granted && (
        <section className="pr-charts" aria-labelledby="pr-charts-title">
          <h2 id="pr-charts-title">
            Tiến bộ của em qua từng lần ghi
          </h2>
          <ResearchProgress data={data} />
        </section>
      )}
    </div>
  );
}
