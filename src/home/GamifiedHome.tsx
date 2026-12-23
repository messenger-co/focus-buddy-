import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock3,
  Droplets,
  Eye,
  Flame,
  Leaf,
  Minus,
  Moon,
  Play,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Sun,
  Target,
  TrendingUp,
  Wind,
} from "lucide-react";
import { selectedPlan, useFocusSettings } from "../focus3/settings";
import {
  MINUTE,
  QUICK_DURATIONS,
  clockText,
  elapsedMs,
  isPresetActive,
  latestBreak,
  plannedMs,
  presetPatchForMinutes,
  studyReward,
  studyWeek,
  type FocusPlan,
} from "../focus3/model";
import { COMPANIONS, DAILY_HABITS, DAILY_QUOTES, EXERCISES, type HabitIcon, type Mood } from "../data";
import { useAppearance } from "../foundation/appearance";
import { dailySpotlight, firstStepHint, studyHeatmap, timeOfDayContext } from "../foundation/engagement";
import { greeting, locale } from "../foundation/language";
import StudyNook from "../foundation/StudyNook";
import CampaignShowcase, { TopCampaignBanner } from "../foundation/CampaignShowcase";
import RecommendationsSection from "../foundation/RecommendationsSection";
import GoldenHomeFeature from "../golden/GoldenHomeFeature";
import { GOLDEN_PREFIX } from "../golden/prefix";
import type { StudyRecommendation } from "../foundation/recommendations";
import { vietnamDay, type Buddy } from "../state";
import { BuddyArt, MissionRows, PageTitle, Stat } from "./parts";

type Props = {
  buddy: Buddy;
  now: number;
  sleepy: boolean;
  setSleepy: (v: boolean) => void;
  busy: boolean;
  start: (plan: FocusPlan) => void;
  checkIn: (m: Mood) => void;
  remaining: number;
  openChat: () => void;
  focusTimer: boolean;
};
const number = (n: number) => n.toLocaleString(locale);
const today = () => vietnamDay();

/** The earlier home page with points, moods and habits: a beta feature, switched on in Settings. */
export default function GamifiedHome({
  buddy,
  now,
  sleepy,
  setSleepy,
  busy,
  start,
  checkIn,
  remaining,
  openChat,
  focusTimer,
}: Props) {
  const navigate = useNavigate();
  const active = buddy.progress.focus_sessions.find(
    (s) => s.status === "active",
  );
  const sessions = buddy.progress.focus_sessions.filter(
    (s) => s.status === "completed",
  );
  const mood = buddy.progress.check_ins.find((c) => c.day === today());
  const appearance = useAppearance();
  const visibleWidgets = appearance.widgets.join(" ");
  const reducedMotion =
    appearance.motion === "off" || appearance.motion === "minimal";
  const [settings, writeSettings] = useFocusSettings();
  const [editingGoals, setEditingGoals] = useState(false);
  const [dayGoalDraft, setDayGoalDraft] = useState(String(settings.dayGoal));
  const [weekGoalDraft, setWeekGoalDraft] = useState(String(settings.weekGoal));
  const [moodBurst, setMoodBurst] = useState(0);
  useEffect(() => {
    setDayGoalDraft(String(settings.dayGoal));
    setWeekGoalDraft(String(settings.weekGoal));
  }, [settings.dayGoal, settings.weekGoal]);
  const plan = selectedPlan(settings);
  const stopwatch = (active?.mode ?? plan.mode) === "stopwatch";
  const plannedReward = studyReward(
    active ? plannedMs(active) : plan.minutes * MINUTE,
  );
  const rest = active ? undefined : latestBreak(buddy.progress.focus_sessions);
  const restMs = rest ? Math.max(0, Date.parse(rest.break_ends_at!) - now) : 0;
  const minutes = Math.floor(
    sessions.reduce((sum, s) => sum + elapsedMs(s), 0) / MINUTE,
  );
  const [quoteIdx, setQuoteIdx] = useState(0);
  const weekStats = studyWeek(sessions, now);
  const todayMinutes = weekStats.days[6]?.minutes ?? 0;
  const dailyPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, settings.dayGoal)) * 100),
  );
  const weeklyPct = Math.min(
    100,
    Math.round((weekStats.total / Math.max(1, settings.weekGoal)) * 100),
  );
  const todayKey = today();
  const habitsDoneToday = (buddy.progress.daily_habits?.[todayKey] ?? []).length;
  const timeCtx = timeOfDayContext(now);
  const heatmap = studyHeatmap(sessions, buddy.progress.check_ins, now, 21);
  const spotlight = dailySpotlight({
    dayKey: todayKey,
    todayMinutes,
    dayGoal: settings.dayGoal,
    habitsDone: habitsDoneToday,
    exercisesDone: buddy.progress.completed_exercises.length,
    hasMoodToday: !!mood,
  });
  const stepHint = firstStepHint({
    todayMinutes,
    dayGoal: settings.dayGoal,
    streak: weekStats.streak,
    habitsDone: habitsDoneToday,
  });
  const checkInCount =
    buddy.progress.counts?.checkin ?? buddy.progress.check_ins.length;
  const animCheckIns = useAnimatedNumber(checkInCount, reducedMotion);
  const animMinutes = useAnimatedNumber(minutes, reducedMotion);
  const animXp = useAnimatedNumber(buddy.progress.profile.total_xp, reducedMotion);
  const xpToNext = 100 - (buddy.progress.profile.total_xp % 100);
  const weeklyTrendShort =
    weekStats.trend === "up"
      ? `+${weekStats.delta} phút`
      : weekStats.trend === "down"
        ? `−${Math.abs(weekStats.delta)} phút`
        : "Ổn định";
  const weeklyTrendNote =
    weekStats.trend === "up"
      ? `Tăng ${weekStats.delta} phút so với tuần trước (${weekStats.previousTotal} phút)`
      : weekStats.trend === "down"
        ? `Giảm ${Math.abs(weekStats.delta)} phút so với tuần trước (${weekStats.previousTotal} phút)`
        : `Bằng tuần trước (${weekStats.previousTotal} phút)`;
  const companionName =
    buddy.progress.profile.buddy_name ||
    COMPANIONS.find((c) => c.id === buddy.progress.profile.companion)?.name ||
    "Cáo Mây";
  const handleSpotlightAction = () => {
    if (spotlight.actionType === "focus") {
      if (active || rest) navigate(focusTimer ? "/tap-trung" : "/tap-trung-vang");
      else start(plan);
    } else if (spotlight.actionType === "missions") {
      navigate("/nhiem-vu");
    } else if (spotlight.actionType === "habits") {
      document.getElementById("daily-habits-card")?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "center",
      });
    } else if (spotlight.actionType === "mood") {
      document.getElementById("mood-checkin-card")?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "center",
      });
    }
  };
  return (
    <>
      <PageTitle
        title={greeting(buddy.progress.profile.display_name)}
        description={timeCtx.subtitle}
      >
        <div className="date-chip">
          <Sun size={17} />
          {new Intl.DateTimeFormat(locale, {
            weekday: "long",
            day: "numeric",
            month: "numeric",
            timeZone: "Asia/Ho_Chi_Minh",
          }).format(new Date(now))}
        </div>
      </PageTitle>
      <GoldenHomeFeature
        running={!!active?.task_id?.startsWith(GOLDEN_PREFIX)}
      />
      <TopCampaignBanner />
      <div className="stats-row stats-ribbon">
        <Stat
          icon={<Flame size={20} />}
          label="Ngày đã điểm danh"
          value={number(animCheckIns.display)}
          unit="ngày"
          hint={
            weekStats.streak > 0
              ? `Chuỗi ${weekStats.streak} ngày tập trung`
              : "Điểm danh ngay để nhận +10 điểm"
          }
          pulsing={animCheckIns.pulsing}
          color="peach"
        />
        <Stat
          icon={<Clock3 size={20} />}
          label="Thời gian đã tập trung"
          value={number(animMinutes.display)}
          unit="phút"
          hint={
            todayMinutes > 0
              ? `Hôm nay đã học ${todayMinutes} phút`
              : "Khởi động bằng phiên 15 phút"
          }
          pulsing={animMinutes.pulsing}
          color="mint"
        />
        <Stat
          icon={<Sparkles size={20} />}
          label="Điểm kinh nghiệm"
          value={number(animXp.display)}
          unit="điểm"
          hint={
            `Cấp ${buddy.progress.profile.level} · còn ${xpToNext} điểm lên cấp`
          }
          pulsing={animXp.pulsing}
          color="lavender"
        />
      </div>
      <section
        className="daily-goal-strip card"
        aria-label="Mục tiêu tập trung hôm nay và trong tuần"
      >
        <div className="goal-strip-grid">
          <div className={`goal-item${dailyPct >= 100 ? " goal-met" : ""}`}>
            <div className="daily-goal-head">
              <span className="daily-goal-title">
                <Target size={16} />
                <strong>Mục tiêu hôm nay</strong>
              </span>
              <span className="daily-goal-nums">
                <strong>{todayMinutes}</strong>/{settings.dayGoal} phút ·{" "}
                {weekStats.streak} ngày liên tiếp
              </span>
            </div>
            <div className="progress-track">
              <span style={{ width: `${dailyPct}%` }} />
            </div>
          </div>
          <div className={`goal-item${weeklyPct >= 100 ? " goal-met" : ""}`}>
            <div className="daily-goal-head">
              <span className="daily-goal-title">
                <TrendingUp size={16} />
                <strong>Mục tiêu tuần</strong>
              </span>
              <span className="daily-goal-nums weekly-goal-meta">
                <span>
                  <strong>{weekStats.total}</strong>/{settings.weekGoal} phút
                </span>
                <span
                  className={`weekly-trend trend-${weekStats.trend}`}
                  data-trend={weekStats.trend}
                  title={weeklyTrendNote}
                  aria-label={weeklyTrendNote}
                >
                  {weekStats.trend === "up" ? (
                    <ArrowUpRight size={13} strokeWidth={2.5} aria-hidden="true" />
                  ) : weekStats.trend === "down" ? (
                    <ArrowDownRight size={13} strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    <Minus size={13} strokeWidth={2.5} aria-hidden="true" />
                  )}
                  <span>{weeklyTrendShort}</span>
                </span>
                <button
                  type="button"
                  className={`goal-edit-btn${editingGoals ? " active" : ""}`}
                  aria-expanded={editingGoals}
                  aria-label="Điều chỉnh mục tiêu tập trung"
                  title="Điều chỉnh mục tiêu"
                  onClick={() => setEditingGoals((v) => !v)}
                >
                  <SlidersHorizontal size={13} />
                </button>
              </span>
            </div>
            <div className="progress-track">
              <span style={{ width: `${weeklyPct}%` }} />
            </div>
          </div>
        </div>
        <div className="study-heatmap-row">
          <div className="study-heatmap-meta">
            <span className="study-heatmap-title">
              <strong>Nhịp học 21 ngày</strong>
              <span className="study-heatmap-count">
                {heatmap.activeDays}/{heatmap.totalDays}{" "}
                ngày có hoạt động
              </span>
            </span>
            <span className="study-heatmap-nudge">{stepHint}</span>
          </div>
          <div className="study-heatmap-bar">
            <div
              className="study-heatmap-cells"
              role="img"
              aria-label={
                `Nhịp học 21 ngày: ${heatmap.activeDays} ngày có hoạt động`
              }
            >
              {heatmap.cells.map((cell) => {
                const label =
                  cell.minutes > 0
                    ? `${cell.shortLabel}: ${cell.minutes} phút tập trung`
                    : cell.checkedIn
                      ? `${cell.shortLabel}: Đã điểm danh`
                      : `${cell.shortLabel}: Chưa có hoạt động`;
                return (
                  <span
                    key={cell.day}
                    className={`heat-cell lvl-${cell.intensity}${cell.isToday ? " is-today" : ""}`}
                    title={label}
                  />
                );
              })}
            </div>
            <div className="study-heatmap-legend" aria-hidden="true">
              <span>Ít</span>
              <i className="heat-cell lvl-0" />
              <i className="heat-cell lvl-1" />
              <i className="heat-cell lvl-2" />
              <i className="heat-cell lvl-3" />
              <i className="heat-cell lvl-4" />
              <span>Nhiều</span>
            </div>
          </div>
        </div>
        {editingGoals && (
          <form
            className="goal-editor-row"
            onSubmit={(e) => {
              e.preventDefault();
              const nextDay = Math.max(1, Math.min(480, Math.round(Number(dayGoalDraft) || settings.dayGoal)));
              const nextWeek = Math.max(1, Math.min(3360, Math.round(Number(weekGoalDraft) || settings.weekGoal)));
              writeSettings({ dayGoal: nextDay, weekGoal: nextWeek });
              setEditingGoals(false);
            }}
          >
            <label>
              <span>Phút mỗi ngày</span>
              <input
                type="number"
                min={1}
                max={480}
                value={dayGoalDraft}
                onChange={(e) => setDayGoalDraft(e.target.value)}
              />
            </label>
            <label>
              <span>Phút mỗi tuần</span>
              <input
                type="number"
                min={1}
                max={3360}
                value={weekGoalDraft}
                onChange={(e) => setWeekGoalDraft(e.target.value)}
              />
            </label>
            <button type="submit" className="button primary goal-save-btn">
              <Check size={14} /> Xong
            </button>
          </form>
        )}
      </section>
      <RecommendationsSection
        context={{
          todayMinutes,
          dayGoal: settings.dayGoal,
          weekMinutes: weekStats.total,
          weekGoal: settings.weekGoal,
          weekTrend: weekStats.trend,
          completedExercises: buddy.progress.completed_exercises.length,
          totalExercises: EXERCISES.length,
          habitsDone: habitsDoneToday,
          totalHabits: DAILY_HABITS.length,
          mood: mood?.mood,
          hasActiveSession: Boolean(active),
          hour: Number(
            new Intl.DateTimeFormat("en-GB", {
              hour: "numeric",
              hour12: false,
              timeZone: "Asia/Ho_Chi_Minh",
            }).format(new Date(now)),
          ),
        }}
        onSelect={(rec: StudyRecommendation) => {
          if (rec.action.type === "focus") {
            start({
              ...plan,
              mode: "custom",
              minutes: rec.action.minutes,
              goal: rec.action.goal,
            });
          } else if (rec.action.type === "route") {
            navigate(rec.action.to);
          } else {
            openChat();
          }
        }}
      />
      <div className="dashboard-grid" data-widgets={visibleWidgets}>
        <div className="dashboard-main">
          {focusTimer && (
          <section className="focus-hero">
            <div className="hero-copy">
              <span className="hero-label">
                {active && !active.paused_at && (
                  <span className="live-dot live-active" aria-hidden="true" />
                )}
                {active
                  ? active.paused_at
                    ? "Phiên học tạm dừng"
                    : "Đang tập trung"
                  : rest
                    ? "Giờ nghỉ"
                    : "Phiên học tiếp theo"}
              </span>
              <h2>
                {active
                  ? active.goal || "Học cùng Buddy"
                  : rest
                    ? restMs
                      ? "Đến giờ nghỉ rồi"
                      : "Sẵn sàng học tiếp?"
                    : plan.goal ||
                      (stopwatch
                        ? "Bấm giờ cùng Buddy"
                        : `Tập trung ${plan.minutes} phút`)}
              </h2>
              <p>
                {active
                  ? stopwatch
                    ? "Thời gian đã học"
                    : "Thời gian còn lại"
                  : rest
                    ? restMs
                      ? "Thời gian nghỉ còn lại"
                      : "Bắt đầu khi bạn sẵn sàng."
                    : "Đồng hồ sẽ dùng chế độ và mục tiêu bạn đã chọn."}
                {(active || (rest && restMs > 0)) && (
                  <>
                    {" "}
                    ·{" "}
                    <strong>
                      {clockText(
                        active ? remaining : restMs,
                        !!active && stopwatch,
                      )}
                    </strong>
                  </>
                )}
              </p>
              {!active && !rest && (
                <div
                  className="hero-durations"
                  role="group"
                  aria-label="Chọn nhanh thời lượng tập trung"
                >
                  {QUICK_DURATIONS.map((mins) => {
                    const chosen = isPresetActive(
                      settings.mode,
                      settings.custom,
                      mins,
                    );
                    return (
                      <button
                        key={mins}
                        type="button"
                        className={`hero-dur-btn${chosen ? " active" : ""}`}
                        aria-pressed={chosen}
                        onClick={() =>
                          writeSettings(presetPatchForMinutes(mins))
                        }
                      >
                        {mins}
                        p
                      </button>
                    );
                  })}
                </div>
              )}
              <button
                disabled={busy}
                className="button primary"
                onClick={
                  active || rest
                    ? () => navigate("/tap-trung")
                    : () => start(plan)
                }
              >
                <Play size={16} fill="currentColor" />
                {active
                  ? "Trở lại phiên tập trung"
                  : rest
                    ? "Về đồng hồ"
                    : "Bắt đầu tập trung"}
                <ArrowRight size={17} />
              </button>
              {!rest && (
                <span className="hero-reward">
                  <Sparkles size={13} />
                  {stopwatch
                    ? "Tính điểm theo thời gian đã học"
                    : `Hoàn thành phiên · +${plannedReward} điểm`}
                </span>
              )}
            </div>
            <StudyNook>
              <BuddyArt buddy={buddy} sleepy={sleepy} size={190} />
            </StudyNook>
          </section>
          )}
          <section
            className={`card spotlight-card${spotlight.completed ? " done" : ""}`}
            aria-label="Thử thách hôm nay"
          >
            <div className="spotlight-top">
              <div className="spotlight-copy">
                <h2>{spotlight.title}</h2>
                <p>{spotlight.summary}</p>
              </div>
              {spotlight.completed ? (
                <span className="spotlight-done-tag">
                  <Check size={14} strokeWidth={2.5} />
                  Đã hoàn thành
                </span>
              ) : (
                <button
                  type="button"
                  className="button spotlight-cta"
                  disabled={busy}
                  onClick={handleSpotlightAction}
                >
                  {spotlight.actionLabel}
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
            <div className="spotlight-foot">
              <div className="progress-track spotlight-track">
                <span style={{ width: `${spotlight.pct}%` }} />
              </div>
              <span className="spotlight-nums">
                <strong>
                  {spotlight.current}/{spotlight.target}
                </strong>{" "}
                {spotlight.unit}
              </span>
            </div>
          </section>
          <DailyHabitsCard buddy={buddy} busy={busy} />
          <section className="card missions-card">
            <div className="section-heading">
              <div>
                <h2>Nhiệm vụ khởi đầu</h2>
              </div>
              <NavLink className="text-link" to="/nhiem-vu">
                Xem tất cả <ArrowRight size={15} />
              </NavLink>
            </div>
            <MissionRows buddy={buddy} />
          </section>
          <section className="daily-thought">
            <span className="quote-mark">“</span>
            <div>
              <span>Một lời nhắn nhỏ</span>
              <p>{DAILY_QUOTES[quoteIdx % DAILY_QUOTES.length]}</p>
            </div>
            <button
              type="button"
              className="quote-next"
              aria-label="Lời nhắn khác"
              title="Đổi lời nhắn khác"
              onClick={() => setQuoteIdx((n) => (n + 1) % DAILY_QUOTES.length)}
            >
              <RefreshCw size={15} />
            </button>
          </section>
        </div>
        <div className="dashboard-side">
          <section className="card friend-card">
            <div className="section-heading">
              <h2>Bạn đồng hành</h2>
              <NavLink
                to="/ban-dong-hanh"
                className="icon-button"
                aria-label="Tùy chỉnh bạn đồng hành"
              >
                <Settings size={17} />
              </NavLink>
            </div>
            <div className="friend-scene">
              <div className="friend-halo" />
              <BuddyArt buddy={buddy} sleepy={sleepy} size={210} />
              <span className="friend-plant">
                <Sprout size={27} />
              </span>
            </div>
            <h3>
              {companionName}
              <span className="tiny-tag">
                Cấp {buddy.progress.profile.level}
              </span>
            </h3>
            <p>
              {sleepy
                ? "Chế độ nghỉ ngơi đang bật."
                : active
                  ? "Đang đồng hành yên lặng trong phiên học."
                  : timeCtx.buddyLine}
            </p>
            <div className="xp-label">
              <span>
                <Leaf size={12} /> Tiến độ cấp bậc
              </span>
              <strong>{buddy.progress.profile.total_xp % 100}/100 điểm</strong>
            </div>
            <div className="progress-track">
              <span
                style={{ width: `${buddy.progress.profile.total_xp % 100}%` }}
              />
            </div>
            <button className="friend-rest" onClick={() => setSleepy(!sleepy)}>
              {sleepy ? <Sun size={15} /> : <Moon size={15} />}
              {sleepy ? "Tiếp tục học" : "Chế độ nghỉ ngơi"}
            </button>
          </section>
          <section id="mood-checkin-card" className="card mood-card">
            <h2>Hôm nay bạn thấy sao?</h2>
            <p>
              {mood
                ? "Cảm xúc của bạn đã được ghi nhận hôm nay."
                : "Cảm xúc nào cũng xứng đáng được lắng nghe."}
            </p>
            <div className="mood-options">
              {(
                [
                  { id: "great", emoji: "☺", label: "Rất vui" },
                  { id: "okay", emoji: "◡", label: "Bình thường" },
                  { id: "tired", emoji: "☾", label: "Hơi mệt" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  className={`mood-option ${mood?.mood === m.id ? "chosen" : ""}`}
                  disabled={!!mood || busy}
                  onClick={() => {
                    setMoodBurst((n) => n + 1);
                    checkIn(m.id);
                  }}
                >
                  <span className={`mood-face ${m.id}`}>{m.emoji}</span>
                  {m.label}
                  {mood?.mood === m.id && <Check size={12} />}
                </button>
              ))}
            </div>
            {moodBurst > 0 && (
              <span key={moodBurst} className="spark-burst mood-burst" aria-hidden="true">
                <i /><i /><i /><i /><i /><i />
              </span>
            )}
          </section>
          <button className="assistant-card" onClick={openChat}>
            <span>
              <Sparkles size={21} />
            </span>
            <div>
              <strong>Cần một chút gợi ý?</strong>
              <small>Cùng trò chuyện, cùng gỡ rối.</small>
            </div>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
      <CampaignShowcase />
    </>
  );
}
function habitIcon(kind: HabitIcon) {
  switch (kind) {
    case "water":
      return <Droplets size={17} />;
    case "stretch":
      return <Activity size={17} />;
    case "eyes":
      return <Eye size={17} />;
    case "desk":
      return <CheckCircle2 size={17} />;
    case "breathe":
      return <Wind size={17} />;
  }
}
function DailyHabitsCard({ buddy, busy }: { buddy: Buddy; busy: boolean }) {
  const day = today();
  const checked = new Set(buddy.progress.daily_habits?.[day] ?? []);
  const rewarded = new Set(buddy.progress.daily_habit_rewards?.[day] ?? []);
  const [xpPop, setXpPop] = useState<{ id: string; amount: number; seq: number } | null>(null);
  const popTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (popTimer.current !== null) window.clearTimeout(popTimer.current);
    },
    [],
  );
  const doneCount = DAILY_HABITS.filter((h) => checked.has(h.id)).length;
  const pct = Math.round((doneCount / DAILY_HABITS.length) * 100);
  const allDone = doneCount === DAILY_HABITS.length;

  async function onToggle(id: string) {
    if (busy) return;
    try {
      const res = await buddy.toggleHabit(id);
      if (res.awarded_xp > 0) {
        if (popTimer.current !== null) window.clearTimeout(popTimer.current);
        setXpPop((prev) => ({
          id,
          amount: res.awarded_xp,
          seq: (prev?.seq ?? 0) + 1,
        }));
        // The chip clears itself when its float animation ends, so it never
        // vanishes mid-fade on a busy frame; the timer covers reduced motion,
        // where the animation does not run.
        popTimer.current = window.setTimeout(() => setXpPop(null), 1400);
      }
    } catch {
      /* Lỗi đã được hiển thị qua trạng thái buddy.error. */
    }
  }

  return (
    <section
      id="daily-habits-card"
      className={`card habits-card ${allDone ? "habits-all-done" : ""}`}
      aria-label="Thói quen hằng ngày"
    >
      <div className="section-heading habits-head">
        <div>
          <h2>Thói quen hôm nay</h2>
        </div>
        <span className={`habits-counter ${allDone ? "complete" : ""}`}>
          {allDone ? (
            <>
              <Sparkles size={13} /> Đủ {doneCount}/{DAILY_HABITS.length}
            </>
          ) : (
            `${doneCount}/${DAILY_HABITS.length}`
          )}
        </span>
      </div>
      <div className="progress-track habits-progress">
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="habit-list" role="group" aria-label="Danh sách thói quen hôm nay">
        {DAILY_HABITS.map((habit) => {
          const isDone = checked.has(habit.id);
          const gotReward = rewarded.has(habit.id);
          const showPop = xpPop?.id === habit.id;
          return (
            <button
              key={habit.id}
              type="button"
              role="checkbox"
              aria-checked={isDone}
              disabled={busy}
              className={`habit-item ${isDone ? "done" : ""}`}
              onClick={() => void onToggle(habit.id)}
            >
              <span className="habit-box" aria-hidden="true">
                {isDone && <Check size={14} strokeWidth={2.8} />}
              </span>
              <span className={`habit-icon icon-${habit.icon}`} aria-hidden="true">
                {habitIcon(habit.icon)}
              </span>
              <span className="habit-copy">
                <strong>{habit.label}</strong>
                <small>{habit.hint}</small>
              </span>
              <span className={`habit-reward ${gotReward ? "earned" : ""}`}>
                {gotReward ? (
                  <>
                    <Check size={12} /> +{habit.reward} điểm
                  </>
                ) : (
                  `+${habit.reward} điểm`
                )}
              </span>
              {showPop && (
                <>
                  <span
                    key={xpPop.seq}
                    className="habit-xp-pop"
                    aria-hidden="true"
                    onAnimationEnd={() => {
                      if (popTimer.current !== null) window.clearTimeout(popTimer.current);
                      popTimer.current = null;
                      setXpPop(null);
                    }}
                  >
                    +{xpPop.amount} điểm
                  </span>
                  <span key={`b-${xpPop.seq}`} className="spark-burst" aria-hidden="true">
                    <i /><i /><i /><i /><i /><i />
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
function useAnimatedNumber(target: number, disabled: boolean) {
  const [display, setDisplay] = useState(target);
  const [pulsing, setPulsing] = useState(false);
  const prevRef = useRef(target);
  useEffect(() => {
    const start = prevRef.current;
    prevRef.current = target;
    if (disabled || target <= start) {
      setDisplay(target);
      return;
    }
    setPulsing(true);
    let raf = 0;
    const t0 = performance.now();
    const duration = 380;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + (target - start) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const pulseTimer = window.setTimeout(() => setPulsing(false), 620);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(pulseTimer);
    };
  }, [target, disabled]);
  return { display, pulsing };
}
