import { ArrowDownRight, ArrowUpRight, Award, BookOpen, Clock3, Flame, Leaf, Minus, Sprout, Star } from "lucide-react";
import { studyWeek } from "../focus3/model";
import { useFocusSettings } from "../focus3/settings";
import type { BetaFlags } from "../foundation/beta";
import { locale } from "../foundation/language";
import type { Buddy } from "../state";
import { Stat } from "./parts";

/** What the beta features add under "Tiến trình": the chart of the free timer, levels, moods and achievements. */
export default function ProgressExtras({
  buddy,
  now,
  beta,
}: {
  buddy: Buddy;
  now: number;
  beta: BetaFlags;
}) {
  const [settings] = useFocusSettings();
  const sessions = buddy.progress.focus_sessions.filter(
    (s) => s.status === "completed",
  );
  const { days, total, previousTotal, delta, trend, streak } = studyWeek(
    sessions,
    now,
  );
  const weekday = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  });
  const dayLabel = (date: string) =>
    weekday.format(new Date(date + "T12:00:00Z"));
  const max = Math.max(20, settings.dayGoal, ...days.map((d) => d.minutes));
  const goalLineBottom = Math.min(96, Math.round((settings.dayGoal / max) * 100));
  const avgMinutes = Math.round(total / 7);
  const trendShort =
    trend === "up"
      ? `+${delta} phút`
      : trend === "down"
        ? `−${Math.abs(delta)} phút`
        : "Ổn định";
  const trendNote =
    trend === "up"
      ? `Tăng ${delta} phút so với tuần trước (${previousTotal} phút)`
      : trend === "down"
        ? `Giảm ${Math.abs(delta)} phút so với tuần trước (${previousTotal} phút)`
        : `Bằng tuần trước (${previousTotal} phút)`;
  const recentMoods = buddy.progress.check_ins.slice(0, 7);
  const moodMap = {
    great: { emoji: "☺", label: "Rất vui" },
    okay: { emoji: "◡", label: "Bình thường" },
    tired: { emoji: "☾", label: "Hơi mệt" },
  } as const;
  const gamified = beta.gamifiedHome;
  return (
    <>
      {gamified && (
        <div className="stats-row">
          <Stat
            icon={<Leaf size={21} />}
            label="Cấp độ hiện tại"
            value={String(buddy.progress.profile.level)}
            unit="cấp"
            color="mint"
          />
          <Stat
            icon={<Clock3 size={21} />}
            label="Phiên đã hoàn thành"
            value={String(buddy.progress.counts?.focus ?? sessions.length)}
            unit="phiên"
            color="peach"
          />
          <Stat
            icon={<BookOpen size={21} />}
            label="Bài tập đã hoàn thành"
            value={String(
              buddy.progress.counts?.exercise ??
                buddy.progress.completed_exercises.length,
            )}
            unit="bài"
            color="lavender"
          />
        </div>
      )}
      {beta.focusTimer && (
        <section className="card chart-card">
          <div className="section-heading">
            <div>
              <h2>7 ngày vừa qua</h2>
            </div>
            <div className="chart-head-meta">
              <span className="muted">
                {total}{" "}
                {`phút · TB ${avgMinutes} phút/ngày · ${streak} ngày liên tiếp`}
              </span>
              <span
                className={`weekly-trend trend-${trend}`}
                data-trend={trend}
                title={trendNote}
                aria-label={trendNote}
              >
                {trend === "up" ? (
                  <ArrowUpRight size={13} strokeWidth={2.5} aria-hidden="true" />
                ) : trend === "down" ? (
                  <ArrowDownRight size={13} strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <Minus size={13} strokeWidth={2.5} aria-hidden="true" />
                )}
                <span>{trendShort}</span>
              </span>
            </div>
          </div>
          <div className="bar-chart-wrap">
            <div
              className="bar-chart"
              role="img"
              aria-label={days
                .map(
                  (d) =>
                    `${dayLabel(d.day)}: ${d.minutes} phút`,
                )
                .join(", ")}
            >
              {days.map((d) => {
                const metGoal = d.minutes >= settings.dayGoal;
                return (
                  <div
                    className={`bar-column${metGoal ? " goal-met" : ""}`}
                    key={d.day}
                  >
                    <strong>{d.minutes}</strong>
                    <div className="bar-track">
                      <span
                        className="bar-goal-mark"
                        style={{ bottom: `${goalLineBottom}%` }}
                        aria-hidden="true"
                      />
                      <span
                        className="bar-fill"
                        style={{ height: `${(d.minutes / max) * 100}%` }}
                      />
                    </div>
                    <span>{dayLabel(d.day)}</span>
                  </div>
                );
              })}
            </div>
            <div className="chart-goal-caption">
              <span className="chart-goal-swatch" aria-hidden="true" />
              <span>
                {`Mục tiêu ngày: ${settings.dayGoal} phút`}
              </span>
            </div>
          </div>
          {!sessions.length && (
            <p className="chart-empty">
              Hoàn thành phiên tập trung đầu tiên để ghi nhận biểu đồ tuần.
            </p>
          )}
        </section>
      )}
      {gamified && recentMoods.length > 0 && (
        <section className="card mood-history-card">
          <div className="section-heading">
            <div>
              <h2>Điểm danh gần đây</h2>
            </div>
            <span className="muted">{buddy.progress.check_ins.length} ngày</span>
          </div>
          <div className="mood-history-row">
            {recentMoods.map((entry) => (
              <div className="mood-history-chip" key={entry.day}>
                <span className={`mood-face ${entry.mood}`}>
                  {moodMap[entry.mood].emoji}
                </span>
                <div>
                  <strong>{moodMap[entry.mood].label}</strong>
                  <small>{entry.day.slice(5).replace("-", "/")}</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      {gamified && (
        <>
          <div className="section-heading standalone">
            <h2>Những dấu mốc đáng nhớ</h2>
            <Award size={22} />
          </div>
          <div className="achievement-grid">
            {buddy.progress.achievements.map((a, i) => (
              <div
                className={`card achievement ${a.earned ? "earned" : ""}`}
                key={a.id}
              >
                <span>
                  {i % 3 === 0 ? (
                    <Sprout size={29} />
                  ) : i % 3 === 1 ? (
                    <Flame size={29} />
                  ) : (
                    <Star size={29} />
                  )}
                </span>
                <h3>{a.title}</h3>
                <p>{a.description}</p>
                <small>{a.earned ? "Đã mở khóa" : "Đang chờ bạn khám phá"}</small>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
