import { locale } from "../foundation/language";
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { paletteLibrary } from "../foundation/themes";
import { NavLink } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  Coffee,
  Flame,
  Gamepad2,
  Headphones,
  Leaf,
  ListChecks,
  Lock,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  Sparkles,
  Sprout,
  Target,
  Trash2,
  Trophy,
  VolumeX,
  Wind,
  X,
} from "lucide-react";
import type { useBuddy } from "../state";
import { MISSION_PREFIX } from "../golden/prefix";
import { findTask, textOf } from "../golden/taskBank";
import { TASK_IDENTITIES, TaskCategoryIllustration } from "../golden/TaskVisual";
import MissionSelector from "./MissionSelector";
import { isMissionLocked, type LockedMission } from "./missionGate";
import {
  clockText,
  faceMs,
  plannedMs,
  planFor,
  focusModes,
  isPresetActive,
  presetPatchForMinutes,
  QUICK_DURATIONS,
  sessionMinutes,
  studyReward,
  studyWeek,
  elapsedMs,
  latestBreak,
  MINUTE,
  type FocusPlan,
} from "./model";
import {
  dress,
  studyTools,
  useWardrobe,
  type Wardrobe,
} from "../buddy3/wardrobe";
import {
  useFocusSettings,
  soundscapes,
  selectedPlan,
  type Soundscape,
} from "./settings";
import { useBeta } from "../foundation/beta";
import { useAmbience, playChime } from "./useAmbience";
import { enableNotifications, notificationsSupported } from "./alerts";
import "./focus.css";
const Companion = lazy(() => import("../components/Companion"));
const DIAL_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);
const formatDay = (d: string) =>
  new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  }).format(new Date(d + "T12:00:00Z"));
/** Day labels under the 7-day chart: "T2" … "CN", so each column reads as a day of the week. */
const WEEKDAY_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const WEEKDAY_NAME = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
const weekdayShort = (d: string) => WEEKDAY_SHORT[new Date(d + "T12:00:00Z").getUTCDay()];
const weekdayName = (d: string) => WEEKDAY_NAME[new Date(d + "T12:00:00Z").getUTCDay()];
function NumberField({
  name,
  value,
  onSave,
  min,
  max,
}: {
  name: string;
  value: number;
  onSave: (n: number) => void;
  min: number;
  max: number;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const save = (v: string) => {
    const n = Number(v);
    if (v && Number.isInteger(n) && n >= min && n <= max) onSave(n);
  };
  return (
    <label className="f3-field">
      {name}
      <input
        type="number"
        min={min}
        max={max}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          save(e.target.value);
        }}
        onBlur={() => setDraft(String(value))}
      />
    </label>
  );
}
function NoteEditor({
  note,
  onEdit,
}: {
  note: string;
  onEdit: (s: string) => void;
}) {
  const [draft, setDraft] = useState(note);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (document.activeElement !== input.current) setDraft(note);
  }, [note]);
  return (
    <textarea
      ref={input}
      value={draft}
      maxLength={1600}
      placeholder="Bạn đã hiểu thêm điều gì? Lần sau nên bắt đầu từ đâu?"
      onChange={(e) => {
        setDraft(e.target.value);
        onEdit(e.target.value);
      }}
    />
  );
}
export default function FocusPage({
  buddy,
  now,
  busy,
  start,
  cancel,
  finish,
  title = "Giờ tập trung",
  autoFullscreen = false,
  requireMission = false,
  intro,
  lead,
}: {
  buddy: ReturnType<typeof useBuddy>;
  now: number;
  busy: boolean;
  start: (p: FocusPlan) => Promise<void>;
  cancel: () => Promise<void>;
  finish: () => Promise<void>;
  /** Page heading; "20 phút tập trung vàng" reuses this timer. */
  title?: string;
  /** Enter full screen as the countdown starts (the start press is the required user gesture). */
  autoFullscreen?: boolean;
  /** Require choosing/locking a mission before the student can start the focus countdown. */
  requireMission?: boolean;
  /** Extra content under the heading, such as a link to the paper-task flow. */
  intro?: ReactNode;
  /** A section between the heading and the mission picker; hidden while a session runs. */
  lead?: ReactNode;
}) {
  const [settings, write] = useFocusSettings(),
    audio = useAmbience(settings.volume);
  const { look } = useWardrobe();
  // Points and the games link belong to beta features; without them the page
  // stays a plain study timer.
  const beta = useBeta();
  const [taskName, setTaskName] = useState(""),
    [confirm, setConfirm] = useState(false),
    [expanded, setExpanded] = useState(false),
    [breathing, setBreathing] = useState(false),
    [feedback, setFeedback] = useState(""),
    [lockedMission, setLockedMission] = useState<LockedMission | null>(null),
    [missionPrompted, setMissionPrompted] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const missionDeckRef = useRef<HTMLElement | null>(null);
  const clockSectionRef = useRef<HTMLElement | null>(null);
  const rows = buddy.progress.focus_sessions,
    p = buddy.progress.profile;
  const active = rows.find((s) => s.status === "active"),
    rest = latestBreak(rows);
  const plan = selectedPlan(settings);
  const phase = active ? "study" : rest ? "rest" : "ready";
  const missionRequired = requireMission && phase === "ready";
  const missionLocked = isMissionLocked(lockedMission);
  const startBlockedByMission = missionRequired && !missionLocked;
  const activeCuratedTask = active?.task_id?.startsWith(MISSION_PREFIX)
    ? findTask(active.task_id.slice(MISSION_PREFIX.length))
    : undefined;
  const mode = active?.mode ?? plan.mode,
    watch = mode === "stopwatch",
    paused = !!active?.paused_at;
  const breakLeft = rest
    ? Math.max(0, Date.parse(rest.break_ends_at!) - now)
    : 0;
  const ms = active
    ? faceMs(active, now)
    : rest
      ? breakLeft
      : plan.minutes * MINUTE;
  const duration = active
    ? plannedMs(active)
    : rest
      ? (rest.break_minutes ?? 5) * MINUTE
      : plan.minutes * MINUTE;
  const ratio =
    watch && active
      ? (ms % MINUTE) / MINUTE
      : Math.max(0, Math.min(1, duration ? ms / duration : 0));
  const name = focusModes.find((item) => item.id === mode)?.name ?? "Tập trung";
  const currentDay = new Date(now + 7 * 60 * MINUTE).toISOString().slice(0, 10);
  const stats = useMemo(
    () => studyWeek(rows, Date.parse(currentDay + "T06:00:00Z")),
    [rows, currentDay],
  );
  const recent = rows.filter((s) => s.status === "completed").slice(0, 8);
  const report = (work: Promise<unknown>) => {
    void work.catch((e) =>
      setFeedback(e instanceof Error ? e.message : "Chưa lưu được thay đổi."),
    );
  };
  const dismiss = () => {
    if (rest) report(buddy.changeFocus(rest.id, "endBreak"));
  };
  function promptMissionSelection() {
    setMissionPrompted(true);
    setFeedback("Hãy chọn và khóa 1 nhiệm vụ trước khi bắt đầu phiên 20 phút.");
    missionDeckRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function handleMissionSelect(mission: LockedMission) {
    setLockedMission(mission);
    setMissionPrompted(false);
    setFeedback("");
  }
  function toggle() {
    if (busy) return;
    if (active) {
      report(buddy.changeFocus(active.id, paused ? "resume" : "pause"));
    } else if (rest) dismiss();
    else {
      if (startBlockedByMission) {
        promptMissionSelection();
        return;
      }
      const launchPlan: FocusPlan =
        requireMission && lockedMission
          ? {
              ...plan,
              goal: lockedMission.title.slice(0, 180),
              taskId:
                lockedMission.kind === "curated"
                  ? MISSION_PREFIX + lockedMission.task.id
                  : plan.taskId,
            }
          : plan;
      // Request full screen before the session call awaits, while the press still counts as a gesture.
      if (autoFullscreen && !expanded) void full();
      void start(launchPlan);
    }
  }
  async function full() {
    if (!root.current) return;
    if (expanded) {
      if (document.fullscreenElement)
        await document.exitFullscreen().catch(() => {});
      setExpanded(false);
    } else {
      try {
        if (root.current.requestFullscreen)
          await root.current.requestFullscreen();
      } catch {
        /* Dùng chế độ phủ toàn khung trên thiết bị di động. */
      }
      setExpanded(true);
    }
  }
  useEffect(() => {
    const changed = () => setExpanded(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.repeat ||
        e.isComposing ||
        document.querySelector('[role="dialog"],dialog[open]') ||
        (e.target as HTMLElement)?.closest?.(
          "input,select,textarea,button,a,[contenteditable=true],summary",
        )
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        toggle();
      } else if (e.code === "KeyF") {
        e.preventDefault();
        void full();
      } else if (e.code === "Escape") {
        setExpanded(false);
        setConfirm(false);
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  useEffect(() => {
    if (paused || phase === "rest") audio.stop();
  }, [paused, phase, audio.stop]);
  useEffect(() => {
    // The end-of-session chime is played by the app shell, so it also rings
    // when the student is on another page when time runs out.
    if (phase !== "rest") setBreathing(false);
  }, [phase]);
  const breathCycle = Math.floor(now / 1000) % 12;
  const breathStage =
    breathCycle < 4
      ? { label: "Hít vào chậm rãi", step: 4 - breathCycle, cls: "inhale" }
      : breathCycle < 8
        ? { label: "Giữ nhẹ hơi thở", step: 8 - breathCycle, cls: "hold" }
        : { label: "Thở ra thật êm", step: 12 - breathCycle, cls: "exhale" };
  const noteRow = active ?? rest ?? recent[0];
  const night =
    typeof window !== "undefined" &&
    (new Date(now).getHours() >= 19 ||
      new Date(now).getHours() < 7 ||
      paletteLibrary.some(([id, , , dark]) => id === p.theme && dark));
  const todayPct = Math.min(
    100,
    Math.round((stats.days[6].minutes / Math.max(1, settings.dayGoal)) * 100),
  );
  const displayGoal =
    active?.goal ||
    rest?.goal ||
    (missionLocked && lockedMission ? lockedMission.title : "") ||
    (requireMission
      ? "Chọn 1 nhiệm vụ cụ thể trên giấy trước khi bắt đầu đồng hồ 20 phút."
      : "Chọn một việc vừa sức và dành thời gian cho nó.");
  return (
    <div
      ref={root}
      className={`focus3 ${expanded ? "f3-expanded" : ""}${requireMission ? " f3-mission-mode" : ""}`}
      data-look={settings.look}
    >
      <header className="f3-heading">
        <div className="f3-heading-main">
          <div className="f3-heading-copy">
            <h1>{title}</h1>
            <p className="f3-heading-sub">{displayGoal}</p>
            {intro && <div className="f3-intro-row">{intro}</div>}
          </div>
          <button
            className="button secondary f3-fs-btn"
            onClick={() => void full()}
            aria-pressed={expanded}
            aria-label={expanded ? "Thu nhỏ" : "Toàn màn hình"}
          >
            {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>{expanded ? "Thu nhỏ" : "Toàn màn hình"}</span>
          </button>
        </div>

        {!expanded && (
          <div className="f3-momentum" aria-label="Nhịp tập trung hôm nay">
            <div className="f3-stat">
              <span className="f3-stat-icon" aria-hidden="true">
                <Flame size={16} />
              </span>
              <div>
                <small>Chuỗi học</small>
                <strong>{stats.streak} ngày</strong>
              </div>
            </div>
            <div className="f3-stat f3-stat-progress">
              <span className="f3-stat-icon" aria-hidden="true">
                <Target size={16} />
              </span>
              <div className="f3-stat-grow">
                <div className="f3-stat-row">
                  <small>Mục tiêu hôm nay</small>
                  <strong>
                    {stats.days[6].minutes}/{settings.dayGoal} phút
                  </strong>
                </div>
                <div className="f3-stat-bar" aria-hidden="true">
                  <span style={{ width: `${todayPct}%` }} />
                </div>
              </div>
            </div>
            <div className="f3-stat">
              <span className="f3-stat-icon" aria-hidden="true">
                <Trophy size={16} />
              </span>
              <div>
                <small>Thưởng hoàn thành</small>
                <strong>
                  {watch ? "Theo thời gian" : `+${studyReward(plan.minutes * MINUTE)} điểm`}
                </strong>
              </div>
            </div>
          </div>
        )}
      </header>

      {lead && !expanded && !active && lead}

      {missionRequired && !expanded && (
        <MissionSelector
          selected={lockedMission}
          onSelect={handleMissionSelect}
          onLaunch={toggle}
          busy={busy}
          highlight={missionPrompted}
          deckRef={missionDeckRef}
        />
      )}

      <div className="f3-grid">
        <section
          ref={clockSectionRef}
          className={`card f3-clock${startBlockedByMission ? " is-locked-out" : ""}${missionRequired && missionLocked ? " is-ready" : ""}`}
          data-phase={phase}
        >
          <div className="f3-clock-head">
            {rest ? <Coffee size={17} /> : <BookOpen size={17} />}
            <strong>
              {rest
                ? "Giờ nghỉ"
                : requireMission
                  ? "Bước 2: phiên tập trung"
                  : name}
            </strong>
            <span className="f3-phase-text">
              {active
                ? paused
                  ? "Đã tạm dừng"
                  : "Đang tập trung"
                : rest
                  ? breakLeft
                    ? "Đang nghỉ"
                    : "Đã nghỉ xong"
                  : startBlockedByMission
                    ? "Chờ chọn nhiệm vụ"
                    : "Sẵn sàng bấm giờ"}
            </span>
          </div>

          {missionRequired &&
            (missionLocked && lockedMission ? (
              <div
                className="f3-locked-brief"
                style={
                  lockedMission.kind === "curated"
                    ? ({
                        "--task-accent": TASK_IDENTITIES[lockedMission.task.type].accent,
                        "--task-tint": TASK_IDENTITIES[lockedMission.task.type].tint,
                      } as CSSProperties)
                    : undefined
                }
              >
                <div className="f3-locked-brief-main">
                  {lockedMission.kind === "curated" ? (
                    <TaskCategoryIllustration type={lockedMission.task.type} compact />
                  ) : (
                    <span className="f3-custom-art" aria-hidden="true">
                      <Target size={20} />
                    </span>
                  )}
                  <div className="f3-locked-brief-text">
                    <small>Nhiệm vụ đã khóa cho phiên này</small>
                    <strong>{lockedMission.title}</strong>
                    {lockedMission.kind === "curated" && (
                      <span>Chuẩn bị: {textOf(lockedMission.task.materials)}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="f3-change-mission"
                    onClick={() => {
                      missionDeckRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }}
                  >
                    Đổi nhiệm vụ
                  </button>
                </div>
                {lockedMission.kind === "curated" && (
                  <details className="f3-brief-steps">
                    <summary>
                      <ListChecks size={15} aria-hidden="true" />
                      <span>Xem nhanh {lockedMission.task.steps.length} bước làm trên giấy</span>
                    </summary>
                    <ol>
                      {lockedMission.task.steps.map((step, idx) => (
                        <li key={idx}>{textOf(step)}</li>
                      ))}
                    </ol>
                  </details>
                )}
              </div>
            ) : (
              <div className="f3-lock-banner" role="status">
                <Lock size={17} aria-hidden="true" />
                <div>
                  <strong>Cần chọn nhiệm vụ trước khi bấm giờ</strong>
                  <p>
                    Hãy chọn 1 nhiệm vụ trên giấy ở Bước 1 phía trên (hoặc tự đặt nhiệm vụ) để mở khóa đồng hồ 20 phút.
                  </p>
                </div>
              </div>
            ))}

          {active && (activeCuratedTask || active.goal) && (
            <div className="f3-active-mission">
              <small>Nhiệm vụ đang thực hiện</small>
              <strong>{active.goal || (activeCuratedTask ? textOf(activeCuratedTask.title) : "")}</strong>
              {activeCuratedTask && (
                <details className="f3-brief-steps">
                  <summary>
                    <ListChecks size={15} aria-hidden="true" />
                    <span>Xem lại các bước trên giấy</span>
                  </summary>
                  <ol>
                    {activeCuratedTask.steps.map((step, idx) => (
                      <li key={idx}>{textOf(step)}</li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
          )}

          <div className="f3-dial">
            <svg viewBox="0 0 240 240" aria-hidden="true">
              <circle className="f3-outer-halo" cx="120" cy="120" r="114" />
              <g className="f3-ticks">
                {DIAL_TICKS.map((deg) => (
                  <line
                    key={deg}
                    x1="120"
                    y1="14"
                    x2="120"
                    y2={deg % 90 === 0 ? "22" : "18"}
                    transform={`rotate(${deg} 120 120)`}
                  />
                ))}
              </g>
              <circle className="f3-track" cx="120" cy="120" r="98" />
              <circle
                className="f3-fill"
                cx="120"
                cy="120"
                r="98"
                pathLength="100"
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - ratio)}
                transform="rotate(-90 120 120)"
              />
            </svg>
            <div>
              <span
                role="timer"
                className="f3-time"
                aria-label={`${watch && active ? "Thời gian đã học" : "Thời gian còn lại"} ${clockText(ms, watch && !!active)}`}
              >
                {clockText(ms, watch && !!active)}
              </span>
              <span className="f3-time-caption">
                {rest
                  ? "Nghỉ giữa phiên"
                  : watch
                    ? "Thời gian đã học"
                    : startBlockedByMission
                      ? "Đang khóa: chọn nhiệm vụ trước"
                      : "Phút và giây"}
              </span>
            </div>
          </div>
          <div className="f3-actions">
            {rest ? (
              <button className="button primary" onClick={dismiss}>
                <ArrowRight size={16} />
                {breakLeft > 0 ? "Trở lại bàn học" : "Chuẩn bị phiên tiếp"}
              </button>
            ) : (
              <>
                <button
                  className="button primary f3-start-btn"
                  disabled={busy || startBlockedByMission}
                  onClick={toggle}
                >
                  {startBlockedByMission ? (
                    <Lock size={16} aria-hidden="true" />
                  ) : active && !paused ? (
                    <Pause size={16} aria-hidden="true" />
                  ) : (
                    <Play size={16} aria-hidden="true" />
                  )}{" "}
                  {active
                    ? paused
                      ? "Tiếp tục phiên học"
                      : "Tạm dừng phiên học"
                    : startBlockedByMission
                      ? "Chọn nhiệm vụ để mở khóa"
                      : "Bắt đầu phiên tập trung"}
                </button>
                {startBlockedByMission && (
                  <button
                    type="button"
                    className="button secondary"
                    onClick={promptMissionSelection}
                  >
                    <ArrowUp size={15} aria-hidden="true" />
                    Chọn nhiệm vụ ngay
                  </button>
                )}
              </>
            )}
            {active && (
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => (watch ? void finish() : setConfirm(true))}
              >
                {watch ? "Lưu thời gian học" : "Kết thúc sớm"}
              </button>
            )}
          </div>
          {confirm && active && (
            <div className="f3-confirm">
              <p>
                {beta.gamifiedHome
                  ? "Kết thúc phiên sớm sẽ không cộng điểm. Ghi chú của bạn vẫn được lưu."
                  : "Kết thúc phiên sớm? Ghi chú của bạn vẫn được lưu."}
              </p>
              <button
                className="button secondary"
                onClick={() => setConfirm(false)}
              >
                Tiếp tục tập trung
              </button>{" "}
              <button
                className="button primary"
                onClick={() => {
                  setConfirm(false);
                  void cancel();
                }}
              >
                Kết thúc phiên
              </button>
            </div>
          )}
          {rest ? (
            <div className="f3-recess">
              <p>
                {breakLeft
                  ? "Bạn có thể đứng dậy, nhìn ra xa, hít thở sâu hoặc chơi một ván ngắn."
                  : "Đã tới giờ học tiếp. Bạn có thể bắt đầu khi sẵn sàng."}
              </p>
              {breakLeft > 0 && (
                <div className="f3-breath-wrap">
                  <button
                    type="button"
                    className="button secondary f3-breath-btn"
                    aria-pressed={breathing}
                    onClick={() => setBreathing((v) => !v)}
                  >
                    <Wind size={15} />
                    {breathing ? "Dừng bài tập thở" : "Thở thư giãn 4-4-4"}
                  </button>
                  {breathing && (
                    <div className={`f3-breath-box ${breathStage.cls}`} role="status">
                      <span className="f3-breath-orb" aria-hidden="true" />
                      <div>
                        <strong>{breathStage.label}</strong>
                        <small>{breathStage.step} giây</small>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <NavLink to="/tro-choi?ghim=1">
                <Bookmark size={15} />
                Trò chơi đã ghim
              </NavLink>
              {breakLeft > 0 && (
                <div>
                  <NavLink to="/tro-choi/noi-so">
                    <Gamepad2 size={15} />
                    Bước chân con số · 1 phút
                  </NavLink>
                  <NavLink to="/tro-choi/lat-the">
                    <Leaf size={15} />
                    Lật lá · 2 phút
                  </NavLink>
                </div>
              )}
            </div>
          ) : (
            <p className="f3-tip">
              {paused
                ? "Đồng hồ đứng yên cho tới khi bạn tiếp tục."
                : active
                  ? watch
                    ? "Lưu phiên khi học xong."
                    : "Đặt thiết bị ngoài tầm mắt và làm nhiệm vụ trên giấy. Phiên tự khôi phục khi mở lại."
                  : startBlockedByMission
                    ? "Bật Không làm phiền sau khi chọn nhiệm vụ để giữ trọn 20 phút sâu."
                    : watch
                      ? "Bấm giờ và tự kết thúc khi hoàn thành."
                      : beta.gamifiedHome
                        ? `Hoàn thành phiên này nhận ${studyReward(plan.minutes * MINUTE)} điểm.`
                        : "Cất điện thoại ra xa tầm mắt trước khi bắt đầu."}
            </p>
          )}
          {!rest && !requireMission && beta.games && (
            <NavLink className="focus-games-link" to="/tro-choi">
              <Gamepad2 size={16} />
              Chơi một ván tập trung
            </NavLink>
          )}
        </section>
        <aside className="card f3-friend">
          <div className="f3-companion-stage">
            <Suspense fallback={<Sprout size={40} />}>
              <Companion
                kind={p.companion}
                color={p.color}
                accessory={p.accessory}
                size={180}
                paused={!!active}
                activity={
                  rest
                    ? breakLeft > 0 && now - Date.parse(rest.completed_at!) < 6500
                      ? "celebrate"
                      : "stretch"
                    : "study"
                }
                night={night}
              />
            </Suspense>
          </div>
          <h2>
            {rest
              ? "Giãn vai cùng mình nhé"
              : active
                ? "Mình đang giữ nhịp cùng bạn"
                : startBlockedByMission
                  ? "Chọn nhiệm vụ rồi mình cùng bắt đầu"
                  : missionLocked
                    ? "Khóa mục tiêu rồi, triển thôi!"
                    : "Bàn học đã sẵn sàng"}
          </h2>
          <p>
            {active && elapsedMs(active, now) >= 45 * MINUTE
              ? "Đã học được một lúc rồi. Hãy thả lỏng vai và nhìn xa một chút."
              : rest
                ? "Uống một ngụm nước và nghỉ mắt trước khi bắt đầu việc tiếp theo."
                : active?.goal ||
                  (missionLocked && lockedMission
                    ? `Cùng hoàn thành: “${lockedMission.title}”.`
                    : "Mỗi phiên chỉ cần một nhiệm vụ rõ ràng trên giấy.")}
          </p>
          <label className="f3-field f3-study-tool">
            Dụng cụ khi học
            <select
              aria-label="Dụng cụ khi học"
              value={look.studyTool}
              onChange={(e) =>
                dress({ studyTool: e.target.value as Wardrobe["studyTool"] })
              }
            >
              {Object.entries(studyTools).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div className="f3-sound">
            <label className="f3-field">
              Âm thanh nền
              <select
                aria-label="Âm thanh nền"
                value={settings.sound}
                onChange={(e) => {
                  const sound = e.target.value as Soundscape;
                  write({ sound });
                  void audio.play(sound);
                }}
              >
                {Object.entries(soundscapes).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {settings.sound !== "off" && (
              <button
                aria-label={
                  audio.playing ? "Tắt âm thanh nền" : "Phát âm thanh nền"
                }
                className="f3-icon"
                onClick={() =>
                  audio.playing ? audio.stop() : void audio.play(settings.sound)
                }
              >
                {audio.playing ? (
                  <VolumeX size={18} />
                ) : (
                  <Headphones size={18} />
                )}
              </button>
            )}
          </div>
          {settings.sound !== "off" && (
            <label className="f3-volume">
              <span>Âm lượng</span>
              <output aria-hidden="true">{settings.volume}%</output>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={settings.volume}
                aria-label="Âm lượng nền"
                aria-valuetext={settings.volume + "%"}
                onChange={(e) => write({ volume: Number(e.target.value) })}
              />
            </label>
          )}
          {audio.error && <p role="status">{audio.error}</p>}
        </aside>
      </div>
      {!expanded && (
        <>
          <section className="card f3-plan">
            <div className="f3-plan-head">
              <h2>Thiết lập phiên học</h2>
              <div className="f3-alert-toggles">
                <button
                  type="button"
                  className="f3-chime-toggle"
                  aria-pressed={settings.chime}
                  onClick={() => {
                    const next = !settings.chime;
                    write({ chime: next });
                    if (next) playChime(settings.volume);
                  }}
                >
                  {settings.chime ? <Bell size={15} /> : <BellOff size={15} />}
                  <span>{settings.chime ? "Chuông báo: Bật" : "Chuông báo: Tắt"}</span>
                </button>
                {notificationsSupported() && (
                  <button
                    type="button"
                    className="f3-chime-toggle"
                    aria-pressed={settings.notify}
                    title="Báo trên màn hình khi hết giờ, kể cả khi bạn đang ở thẻ khác"
                    onClick={async () => {
                      if (settings.notify) {
                        write({ notify: false });
                        return;
                      }
                      const allowed = await enableNotifications();
                      write({ notify: allowed });
                      setFeedback(
                        allowed
                          ? "Sẽ báo trên màn hình khi hết giờ học hoặc giờ nghỉ."
                          : "Trình duyệt chưa cho phép thông báo. Bạn có thể bật trong cài đặt trang web.",
                      );
                    }}
                  >
                    {settings.notify ? <BellRing size={15} /> : <BellOff size={15} />}
                    <span>
                      {settings.notify ? "Thông báo: Bật" : "Thông báo: Tắt"}
                    </span>
                  </button>
                )}
              </div>
            </div>
            <fieldset disabled={!!active || !!rest}>
              <div className="f3-presets" role="group" aria-label="Chọn nhanh thời lượng">
                {QUICK_DURATIONS.map((mins) => {
                  const activePreset = isPresetActive(
                    settings.mode,
                    settings.custom,
                    mins,
                  );
                  return (
                    <button
                      key={mins}
                      type="button"
                      className={`f3-preset-btn${activePreset ? " active" : ""}`}
                      aria-pressed={activePreset}
                      onClick={() => write(presetPatchForMinutes(mins))}
                    >
                      {mins} phút
                    </button>
                  );
                })}
              </div>
              <div className="f3-fields">
                <label className="f3-field">
                  Chế độ học
                  <select
                    value={settings.mode}
                    onChange={(e) =>
                      write({ mode: planFor(e.target.value).mode })
                    }
                  >
                    {focusModes.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                        {m.minutes > 0 && m.id !== "custom"
                          ? ` · ${m.minutes} phút`
                          : ""}
                      </option>
                    ))}
                  </select>
                </label>
                {settings.mode === "custom" && (
                  <NumberField
                    name="Thời lượng (phút)"
                    value={settings.custom}
                    min={1}
                    max={180}
                    onSave={(custom) => write({ custom })}
                  />
                )}
                <NumberField
                  name="Thời gian nghỉ (phút)"
                  value={settings.breakMinutes}
                  min={0}
                  max={60}
                  onSave={(breakMinutes) => write({ breakMinutes })}
                />
                <label className="f3-field">
                  Gắn việc học
                  <select
                    value={settings.task}
                    onChange={(e) => write({ task: e.target.value })}
                  >
                    <option value="">Tự đặt mục tiêu</option>
                    {settings.tasks
                      .filter((t) => !t.done || t.id === settings.task)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="f3-field f3-wide">
                  Mục tiêu của phiên
                  <input
                    maxLength={180}
                    value={settings.goal}
                    placeholder={
                      plan.goal || "Ví dụ: đọc chương 2 và ghi ba ý chính"
                    }
                    onChange={(e) => write({ goal: e.target.value })}
                  />
                </label>
              </div>
            </fieldset>
            <div className="f3-looks" aria-label="Màu mặt đồng hồ">
              <span>Viền đồng hồ</span>
              {(
                [
                  ["leaf", "Lá non"],
                  ["ocean", "Nước biển"],
                  ["dusk", "Hoàng hôn"],
                  ["sunlit", "Nắng mai"],
                  ["lavender", "Hoa oải hương"],
                ] as const
              ).map(([id, n]) => (
                <button
                  key={id}
                  type="button"
                  className="f3-swatch"
                  data-color={id}
                  aria-label={n}
                  aria-pressed={settings.look === id}
                  onClick={() => write({ look: id })}
                >
                  {settings.look === id && <Check size={14} />}
                </button>
              ))}
            </div>
          </section>
          <div className="f3-lower">
            <section className="card f3-week">
              <div className="f3-week-head">
                <h2>Bảy ngày học tập</h2>
                <span
                  className={`weekly-trend trend-${stats.trend}`}
                  data-trend={stats.trend}
                  title={
                    stats.trend === "up"
                      ? `Tăng ${stats.delta} phút so với tuần trước (${stats.previousTotal} phút)`
                      : stats.trend === "down"
                        ? `Giảm ${Math.abs(stats.delta)} phút so với tuần trước (${stats.previousTotal} phút)`
                        : `Bằng tuần trước (${stats.previousTotal} phút)`
                  }
                >
                  {stats.trend === "up" ? (
                    <ArrowUpRight size={13} strokeWidth={2.5} aria-hidden="true" />
                  ) : stats.trend === "down" ? (
                    <ArrowDownRight size={13} strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    <Minus size={13} strokeWidth={2.5} aria-hidden="true" />
                  )}
                  <span>
                    {stats.trend === "up"
                      ? `Hơn tuần trước ${stats.delta} phút`
                      : stats.trend === "down"
                        ? `Ít hơn tuần trước ${Math.abs(stats.delta)} phút`
                        : "Bằng tuần trước"}
                  </span>
                </span>
              </div>
              <p>
                {stats.total} phút trong 7 ngày qua · {stats.streak} ngày học
                liên tiếp
              </p>
              <p className="f3-bars-cap" id="f3-bars-cap">
                Số phút học mỗi ngày
              </p>
              <div className="f3-bars" role="group" aria-labelledby="f3-bars-cap">
                {stats.days.map((d, i) => (
                  <div
                    key={d.day}
                    className={i === stats.days.length - 1 ? "is-today" : undefined}
                    title={`${formatDay(d.day)} · ${d.minutes} phút`}
                    aria-label={`${i === stats.days.length - 1 ? "Hôm nay" : weekdayName(d.day)} ${formatDay(d.day)}: ${d.minutes} phút`}
                  >
                    <b aria-hidden="true">{d.minutes}</b>
                    <i
                      aria-hidden="true"
                      style={
                        {
                          "--bar": `${Math.min(100, (100 * d.minutes) / Math.max(settings.dayGoal, ...stats.days.map((x) => x.minutes)))}%`,
                        } as CSSProperties
                      }
                    />
                    <small aria-hidden="true">
                      {i === stats.days.length - 1 ? "Nay" : weekdayShort(d.day)}
                    </small>
                  </div>
                ))}
              </div>
              <div className="f3-target">
                <span>
                  Hôm nay{" "}
                  <strong>
                    {stats.days[6].minutes}/{settings.dayGoal} phút
                  </strong>
                </span>
                <progress
                  value={stats.days[6].minutes}
                  max={settings.dayGoal}
                />
                <span>
                  Bảy ngày{" "}
                  <strong>
                    {stats.total}/{settings.weekGoal} phút
                  </strong>
                </span>
                <progress value={stats.total} max={settings.weekGoal} />
              </div>
              <details>
                <summary>Điều chỉnh mục tiêu</summary>
                <div className="f3-fields">
                  <NumberField
                    name="Phút mỗi ngày"
                    value={settings.dayGoal}
                    min={1}
                    max={480}
                    onSave={(dayGoal) => write({ dayGoal })}
                  />
                  <NumberField
                    name="Phút mỗi tuần"
                    value={settings.weekGoal}
                    min={1}
                    max={3360}
                    onSave={(weekGoal) => write({ weekGoal })}
                  />
                </div>
              </details>
            </section>
            <section className="card f3-tasks">
              <div className="f3-tasks-head">
                <h2>
                  Việc học của bạn
                  {settings.tasks.length > 0 && (
                    <small className="f3-tasks-count">
                      {settings.tasks.filter((t) => t.done).length}/
                      {settings.tasks.length}
                    </small>
                  )}
                </h2>
                {settings.tasks.some((t) => t.done) && (
                  <button
                    type="button"
                    className="f3-clear-done"
                    onClick={() =>
                      write({
                        tasks: settings.tasks.filter((t) => !t.done),
                      })
                    }
                  >
                    <Trash2 size={14} /> Xóa việc đã xong
                  </button>
                )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const title = taskName.trim();
                  if (!title || settings.tasks.length >= 80) return;
                  const id = crypto.randomUUID();
                  write({
                    tasks: [...settings.tasks, { id, title, done: false }],
                    ...(!active && !rest ? { task: id } : {}),
                  });
                  setTaskName("");
                }}
              >
                <input
                  aria-label="Việc học mới"
                  maxLength={100}
                  placeholder="Thêm việc cho phiên sau"
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                />
                <button
                  className="f3-icon"
                  aria-label="Thêm việc học"
                  disabled={!taskName.trim() || settings.tasks.length >= 80}
                >
                  <Plus size={18} />
                </button>
              </form>
              <ul>
                {settings.tasks.map((t) => (
                  <li key={t.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() =>
                          write({
                            tasks: settings.tasks.map((item) =>
                              item.id === t.id
                                ? { ...item, done: !item.done }
                                : item,
                            ),
                            ...(settings.task === t.id && !t.done
                              ? { task: "" }
                              : {}),
                          })
                        }
                      />
                      {t.title}
                    </label>
                    <button
                      className="f3-icon"
                      aria-label={`Xóa việc ${t.title}`}
                      onClick={() =>
                        write({
                          tasks: settings.tasks.filter((x) => x.id !== t.id),
                          ...(settings.task === t.id ? { task: "" } : {}),
                        })
                      }
                    >
                      <X size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          {noteRow && (
            <section className="card f3-notes">
              <h2>Nhật ký phiên học</h2>
              <label className="f3-field">
                {active
                  ? "Ghi chú cho phiên đang học"
                  : "Ghi chú cho phiên vừa xong"}
                <NoteEditor
                  key={noteRow.id}
                  note={noteRow.note ?? ""}
                  onEdit={(text) =>
                    report(buddy.saveSessionNote(noteRow.id, text))
                  }
                />
              </label>
              {recent.length > 0 && (
                <details>
                  <summary>Các phiên gần đây</summary>
                  <ul>
                    {recent.map((s) => (
                      <li key={s.id}>
                        <CheckCircle2 size={16} />
                        <div>
                          <strong>
                            {s.goal ||
                              focusModes.find(
                                (m) => m.id === (s.mode ?? "classic"),
                              )?.name}
                          </strong>
                          <small>
                            {new Date(
                              s.completed_at ?? s.ends_at,
                            ).toLocaleDateString(locale)}{" "}
                            · {sessionMinutes(s)} phút
                          </small>
                          {s.note && <p>{s.note}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </section>
          )}
          <p className="f3-shortcuts">
            <Sparkles size={14} />
            Phím cách để bắt đầu hoặc tạm dừng · F để toàn màn hình
          </p>
        </>
      )}
      {feedback && <p role="status">{feedback}</p>}
    </div>
  );
}
