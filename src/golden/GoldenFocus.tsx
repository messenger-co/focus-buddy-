import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  BellOff,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Gauge,
  Image as ImageIcon,
  ListChecks,
  Pause,
  Play,
  Printer,
  RotateCcw,
  ShieldCheck,
  Square,
  Timer,
  Wand2,
  X,
} from "lucide-react";
import { apiConfigured } from "../cloud";
import { useOnline } from "../foundation/useOnline";
import { vietnamDay, type FocusSession, type useBuddy } from "../state";
import { elapsedMs, MINUTE } from "../focus3/model";
import { useDialogFocus } from "../foundation/useDialogFocus";
import { useBeta } from "../foundation/beta";
import { campaignImgProps } from "../foundation/campaignMedia";
import { Answer } from "../ai3/Answer";
import { COMPLETIONS } from "../research/Journal7";
import { addGolden, readDraftScores, setGoldenFeedback, type Completion } from "../research/store";
import { useResearch } from "../research/useResearch";
import { askAi, feedbackPrompt, parsePick, recommendationPrompt } from "./aiCoach";
import { ruleFeedback, type Line, type Measured } from "./feedback";
import { CHECKLIST, GOLDEN_CURRENT_STEP_ID, GOLDEN_PREFIX, newFlow, readFlow, writeFlow, type CheckId, type Flow, type Stage } from "./flow";
import { ENERGY_NAMES, rankTasks, summarizeJournal, targetLevel, weakest, type Energy } from "./select";
import { SELF_TIMED_CAP_MINUTES, SUPPORT_IDS, supportsToday } from "./supports";
import SupportPanel from "./SupportPanel";
import PaperScreen from "./PaperScreen";
import FamilyRoomCard, { FamilyRoundResult } from "./FamilyRoomCard";
import { familyOutcome, parentsIn, type ChildStage } from "./familyRoom";
import { useFamilyRoom } from "./useFamilyRoom";
import { findTask, TASK_TYPE_ORDER, TASK_TYPES, textOf, type FocusTask, type TaskType } from "./taskBank";
import {
  detectDevicePlatform,
  DEVICE_DND_GUIDES,
  TASK_IDENTITIES,
  TaskCategoryIllustration,
  type DevicePlatform,
} from "./TaskVisual";
import "./golden.css";

type Buddy = ReturnType<typeof useBuddy>;
type SourceFilter = "all" | "approved" | "practice";
type TypeFilter = "all" | TaskType;

const STEPS: { id: Stage; vi: string; time: string }[] = [
  { id: "choose", vi: "Nhận nhiệm vụ", time: "1–2 phút" },
  { id: "prepare", vi: "Không làm phiền", time: "1 phút" },
  { id: "work", vi: "Làm việc ngoại tuyến", time: "20 phút" },
  { id: "evaluate", vi: "Tự đánh giá", time: "1 phút" },
  { id: "feedback", vi: "Phản hồi", time: "1 phút" },
];

const CHECK_TEXT: Record<CheckId, string> = {
  dnd: "Đã bật Không làm phiền hoặc tắt âm thông báo.",
  away: "Điện thoại, máy tính bảng để ngoài tầm mắt (úp xuống hoặc ở phòng khác).",
  materials: "Đã chuẩn bị đủ đồ dùng ghi ở trên.",
  copied: "Đã đọc kỹ các bước, hoặc chép/in ra giấy.",
};

const ENERGY_HINTS: Record<Energy, string> = {
  low: "Mức 1: Nhẹ nhàng",
  medium: "Mức 2: Vừa sức",
  high: "Mức 3: Thử thách",
};

const SUBJECT_PRESETS: string[] = [
  "Ngữ văn",
  "Toán",
  "Khoa học tự nhiên",
  "Tiếng Anh",
  "Lịch sử & Địa lí",
];

const BASIS: Record<Line["basis"], string> = {
  measured: "Đo được",
  "self-report": "Tự báo cáo",
  task: "Nhiệm vụ",
};

const round1 = (n: number) => Math.round(n * 10) / 10;


/** Every Golden session is planned as 20 minutes, also when the student times it. */
const GOLDEN_MINUTES = 20;

export function measure(session: FocusSession, now = Date.now()): Measured {
  // A self-timed session runs as a stopwatch: the plan is still 20 minutes, and
  // pressing "Em đã xong" before it counts as ending early.
  const selfTimed = session.mode === "stopwatch";
  const plannedMinutes = selfTimed ? GOLDEN_MINUTES : (session.minutes ?? GOLDEN_MINUTES);
  // It never counts past the cap, also when the app was closed until long after it.
  const elapsed = elapsedMs(session, now);
  const focusedMinutes = round1((selfTimed ? Math.min(elapsed, SELF_TIMED_CAP_MINUTES * MINUTE) : elapsed) / MINUTE);
  return {
    plannedMinutes,
    focusedMinutes,
    pausedMinutes: round1((session.paused_ms ?? 0) / MINUTE),
    endedEarly: session.status === "cancelled" || (selfTimed && focusedMinutes < plannedMinutes - 0.5),
  };
}

function EnergyIcon({ level }: { level: Energy }) {
  if (level === "low") return <BatteryLow size={17} aria-hidden="true" />;
  if (level === "medium") return <BatteryMedium size={17} aria-hidden="true" />;
  return <BatteryFull size={17} aria-hidden="true" />;
}

/** "20 phút tập trung vàng": task → Do Not Disturb → 20 min offline → self-assessment → feedback. */
// `now` ticks every second from the app shell; the session page itself shows no time.
export default function GoldenFocus({ buddy, now }: { buddy: Buddy; now: number }) {
  const [flow, setFlowState] = useState<Flow>(readFlow);
  const [research, updateResearch] = useResearch();
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState("");
  const [notice, setNotice] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [confirmStop, setConfirmStop] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const posterRef = useRef<HTMLDivElement>(null);
  useDialogFocus(posterRef, { open: posterOpen });
  const detectedPlatform = useMemo(() => detectDevicePlatform(), []);
  const [dndPlatform, setDndPlatform] = useState<DevicePlatform>(detectedPlatform);
  const request = useRef<AbortController | null>(null);
  const stageCardRef = useRef<HTMLElement | null>(null);

  const setFlow = (change: (old: Flow) => Flow) =>
    setFlowState((old) => {
      const next = change(old);
      writeFlow(next);
      return next;
    });

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (!posterOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPosterOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [posterOpen]);

  const sessions = buddy.progress.focus_sessions;
  const active = sessions.find((s) => s.status === "active");
  const golden = active?.task_id?.startsWith(GOLDEN_PREFIX) ? active : undefined;
  const otherActive = active && !golden ? active : undefined;
  const freeTimer = useBeta().focusTimer;
  const ended = flow.sessionId ? sessions.find((s) => s.id === flow.sessionId && s.status !== "active") : undefined;

  // Keep the stage in step with the timer, which lives in the app's progress.
  useEffect(() => {
    if (buddy.loading) return;
    if (golden) {
      const id = golden.task_id!.slice(GOLDEN_PREFIX.length);
      if (flow.stage !== "work" || flow.sessionId !== golden.id)
        setFlow((f) => ({ ...f, stage: "work", sessionId: golden.id, taskId: findTask(id)?.id ?? f.taskId }));
    } else if (flow.stage === "work") {
      setFlow((f) =>
        ended ? { ...f, stage: "evaluate" } : { ...f, stage: f.taskId ? "prepare" : "choose", sessionId: null },
      );
    } else if ((flow.stage === "evaluate" || flow.stage === "feedback") && !ended) {
      setFlow((f) => newFlow(f));
    }
  }, [buddy.loading, golden?.id, flow.stage, flow.sessionId, ended?.id]);

  useEffect(() => {
    if (!golden) return;
    document.documentElement.classList.add("gf-zen-open");
    return () => document.documentElement.classList.remove("gf-zen-open");
  }, [golden?.id]);

  const scores = research.assessments.at(-1)?.scores ?? readDraftScores();
  const scoreDate = research.assessments.at(-1)?.date;
  const weak = weakest(scores);
  const journalSummary = useMemo(
    () => (research.consent.granted ? summarizeJournal(research.usage, research.dayRatings) : null),
    [research.consent.granted, research.usage, research.dayRatings],
  );
  const ranked = useMemo(
    () => rankTasks({ grade: flow.grade, energy: flow.energy, scores, history: flow.history, journal: journalSummary }),
    [flow.grade, flow.energy, flow.history, JSON.stringify(scores), JSON.stringify(journalSummary)],
  );
  const level = targetLevel(flow.energy, flow.history);
  const aiTask = flow.ai && ranked.some((r) => r.task.id === flow.ai!.taskId) ? flow.ai : null;
  const recommendedId = aiTask?.taskId ?? ranked[0]?.task.id;
  const task = findTask(flow.taskId ?? recommendedId);
  const entry = ranked.find((r) => r.task.id === task?.id);
  const online = useOnline();
  const stage: Stage = golden ? "work" : flow.stage;

  // "Buddy rút lui": which supports are on in this week of the student's own schedule.
  const today = vietnamDay(now);
  const { since, week, supports } = supportsToday(
    flow.since,
    research.golden.map((g) => g.date),
    flow.supportOverrides,
    today,
  );
  const suggestionOpen = supports.suggestion || flow.suggestionShown;
  // With the suggestion support off, nothing is featured until the student picks a task.
  const featuredId = suggestionOpen || flow.taskId ? task?.id : undefined;

  // "Con canh giờ cho bố mẹ": the student's session is the clock of the family room.
  const [room, roomApi] = useFamilyRoom("child");
  const roomStage: ChildStage = golden ? "work" : ended && (stage === "evaluate" || stage === "feedback") ? "done" : "prepare";
  const roomEndedEarly = roomStage === "done" && !!ended && measure(ended).endedEarly;
  useEffect(() => {
    if (room.code) roomApi.setChild(roomStage, roomEndedEarly);
  }, [room.code, roomStage, roomEndedEarly]);

  // Move focus to each new stage so keyboard and screen-reader users follow along.
  const firstStage = useRef(true);
  useEffect(() => {
    if (firstStage.current) {
      firstStage.current = false;
      return;
    }
    document.getElementById(stage === "work" ? "gf-zen-title" : `gf-${stage}`)?.focus();
  }, [stage]);

  // Separate approved research scenarios from unreviewed practice tasks for transparent browsing.
  const approvedCount = useMemo(() => ranked.filter((r) => r.task.reviewed).length, [ranked]);
  const practiceCount = ranked.length - approvedCount;

  const filteredOthers = useMemo(() => {
    const rest = ranked.filter((r) => r.task.id !== featuredId);
    const bySource =
      sourceFilter === "approved"
        ? rest.filter((r) => r.task.reviewed)
        : sourceFilter === "practice"
          ? rest.filter((r) => !r.task.reviewed)
          : rest;
    const byType = typeFilter === "all" ? bySource : bySource.filter((r) => r.task.type === typeFilter);
    // No suggestion this week: list every task in a neutral order, not by rule score.
    if (!suggestionOpen)
      return [...byType].sort(
        (a, b) =>
          TASK_TYPE_ORDER.indexOf(a.task.type) - TASK_TYPE_ORDER.indexOf(b.task.type) ||
          textOf(a.task.title).localeCompare(textOf(b.task.title), "vi"),
      );
    if (showAll || sourceFilter !== "all" || typeFilter !== "all") return byType;
    const types = new Set<string>();
    return byType.filter((r) => !types.has(r.task.type) && types.add(r.task.type)).slice(0, 6);
  }, [ranked, featuredId, showAll, sourceFilter, typeFilter, suggestionOpen]);

  const approvedOthers = useMemo(() => filteredOthers.filter((r) => r.task.reviewed), [filteredOthers]);
  const practiceOthers = useMemo(() => filteredOthers.filter((r) => !r.task.reviewed), [filteredOthers]);

  const choose = (id: string) =>
    setFlow((f) => ({
      ...f,
      taskId: id,
      // Picking the suggested task without having seen the suggestion is the student's own choice.
      selectedBy: id === recommendedId && suggestionOpen ? "recommended" : "student",
    }));

  const jumpToStage = () => {
    stageCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    const target = document.getElementById(`gf-${stage}`);
    target?.focus({ preventScroll: true });
  };

  async function personalize() {
    if (aiBusy) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setAiBusy(true);
    setAiNote("");
    const candidates = ranked.slice(0, 6);
    try {
      const reply = await askAi(
        recommendationPrompt(
          {
            grade: flow.grade,
            energy: flow.energy,
            weakest: weak,
            subject: flow.subject,
            recentTypes: flow.history.slice(-3).map((h) => h.taskType),
            journalSummary: journalSummary
              ? {
                  entertainmentShare: journalSummary.entertainmentShare,
                  distractedStudyLogs: journalSummary.distractedStudyLogs,
                  avgDayRating: journalSummary.avgDayRating,
                }
              : null,
            candidates,
          },
        ),
        { mode: "planner" },
        { signal: controller.signal },
      );
      const result = parsePick(
        reply,
        candidates.map((c) => c.task.id),
      );
      if (!result) {
        setAiNote(
          "AI trả lời chưa đúng định dạng. Đang dùng gợi ý theo quy tắc.",
        );
        return;
      }
      setFlow((f) => ({ ...f, ai: result, taskId: result.taskId, selectedBy: "recommended" }));
    } catch (reason) {
      if (controller.signal.aborted && request.current !== controller) return;
      setAiNote(
        controller.signal.aborted
          ? "AI phản hồi quá lâu. Đang dùng gợi ý theo quy tắc."
          : `${reason instanceof Error ? reason.message : String(reason)} Đang dùng gợi ý theo quy tắc.`,
      );
    } finally {
      if (request.current === controller) {
        request.current = null;
        setAiBusy(false);
      }
    }
  }

  async function aiFeedback(t: FocusTask, m: Measured) {
    if (aiBusy) return;
    const controller = new AbortController();
    request.current = controller;
    setAiBusy(true);
    setAiNote("");
    try {
      const reply = (
        await askAi(
          feedbackPrompt({ task: t, ...m, ...flow.evaluation }),
          { mode: "coach" },
          { signal: controller.signal },
        )
      ).trim();
      if (!reply) throw new Error("AI chưa trả lời.");
      setFlow((f) => ({ ...f, aiFeedback: reply.slice(0, 4000) }));
      if (flow.recordId && research.consent.granted)
        updateResearch((old) => setGoldenFeedback(old, flow.recordId!, "ai"));
    } catch (reason) {
      if (controller.signal.aborted && request.current !== controller) return;
      setAiNote(
        controller.signal.aborted
          ? "AI phản hồi quá lâu. Phản hồi theo quy tắc ở trên vẫn đầy đủ."
          : reason instanceof Error
            ? reason.message
            : String(reason),
      );
    } finally {
      if (request.current === controller) {
        request.current = null;
        setAiBusy(false);
      }
    }
  }

  async function start(t: FocusTask) {
    setNotice("");
    try {
      const session = await buddy.startFocus({
        // Without the clock support the student times the 20 minutes; the app only counts up.
        mode: supports.clock ? "classic" : "stopwatch",
        minutes: GOLDEN_MINUTES,
        breakMinutes: 5,
        goal: textOf(t.title).slice(0, 180),
        taskId: GOLDEN_PREFIX + t.id,
      });
      setFlow((f) => ({
        ...f,
        stage: "work",
        sessionId: session.id,
        taskId: t.id,
        since: f.since ?? since ?? today,
        sessionWeek: week,
        sessionSupports: SUPPORT_IDS.filter((id) => supports[id]),
        // A family session needs a parent in the room during this round, before the start.
        familyRound:
          room.code && room.self?.role === "child" && room.parentSeenRound === room.self.round ? room.self.round : null,
        familyOutcome: null,
      }));
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : String(reason));
    }
  }

  function submitEvaluation(t: FocusTask, session: FocusSession) {
    const m = measure(session);
    const ev = flow.evaluation;
    const family =
      flow.familyRound === null
        ? null
        : familyOutcome(room.code ? parentsIn(room, flow.familyRound) : [], m.endedEarly);
    let recordId: string | null = null;
    if (research.consent.granted) {
      try {
        const before = new Set(research.golden.map((g) => g.id));
        const next = updateResearch((old) =>
          addGolden(old, {
            date: vietnamDay(Date.parse(session.started_at)),
            startedAt: session.started_at,
            taskId: t.id,
            taskType: t.type,
            selectedBy: flow.selectedBy,
            aiPersonalized: flow.ai !== null,
            ...m,
            completion: ev.completion,
            distractions: ev.distractions,
            phoneUrges: ev.phoneUrges,
            feltMinutes: ev.feltMinutes,
            focusRating: ev.focusRating,
            feedbackSource: "rules",
            supportWeek: flow.sessionWeek,
            supportsOn: flow.sessionSupports,
            family,
          }),
        );
        recordId = next.golden.find((g) => !before.has(g.id))?.id ?? null;
      } catch (reason) {
        setNotice(reason instanceof Error ? reason.message : String(reason));
      }
    }
    setFlow((f) => ({
      ...f,
      stage: "feedback",
      recordId,
      familyOutcome: family,
      history: [
        ...f.history,
        {
          taskId: t.id,
          taskType: t.type,
          completion: ev.completion,
          focusRating: ev.focusRating,
          endedEarly: m.endedEarly,
        },
      ].slice(-10),
    }));
  }

  const restart = () => {
    request.current?.abort();
    setAiNote("");
    setNotice("");
    setConfirmStop(false);
    setFlow((f) => newFlow(f));
  };

  const stepper = (
    <ol className="gf-steps" aria-label="Năm bước của phiên">
      {STEPS.map((s, i) => {
        const current = STEPS.findIndex((x) => x.id === stage);
        return (
          <li
            key={s.id}
            className={i === current ? "current" : i < current ? "done" : ""}
            aria-current={i === current ? "step" : undefined}
          >
            <span className="gf-step-no">{i < current ? <CheckCircle2 size={15} /> : i + 1}</span>
            <span>
              {/* Phones show only the current step, so it says where it sits and what comes next. */}
              <small className="gf-step-of">
                Bước {i + 1} trên {STEPS.length}
              </small>
              <strong>{s.vi}</strong>
              <small>{s.time}</small>
              {i === current && STEPS[i + 1] && <small className="gf-step-next">Tiếp theo: {STEPS[i + 1].vi}</small>}
            </span>
          </li>
        );
      })}
    </ol>
  );

  // Step 3: Minimal, distraction-free full-screen offline work mode.
  if (golden) {
    const zenTask = findTask(golden.task_id!.slice(GOLDEN_PREFIX.length));
    const zenIdentity = zenTask ? TASK_IDENTITIES[zenTask.type] : null;
    // Without the clock support the student times the 20 minutes and says when they are done.
    const selfTimed = golden.mode === "stopwatch";
    return (
      <div className="gf-zen" role="region" aria-label="Phiên 20 phút tập trung vàng">
        <div className="gf-zen-inner">
          {zenIdentity && (
            <span
              className="gf-zen-type"
              style={{ "--task-accent": zenIdentity.accent, "--task-tint": zenIdentity.tint } as CSSProperties}
            >
              {zenIdentity.tagVi}
            </span>
          )}
          {/* No countdown: the ring only says a session is running, never how long is left. */}
          <div className="gf-clock gf-clock-quiet">
            <svg className="gf-clock-svg" viewBox="0 0 240 240" aria-hidden="true">
              <circle className="gf-clock-halo" cx="120" cy="120" r="114" />
              <g className="gf-clock-ticks">
                {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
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
              <circle className="gf-clock-track" cx="120" cy="120" r="98" />
            </svg>
            <div className="gf-clock-face" role="status">
              <span>Giờ vàng</span>
              <small>
                {golden.paused_at ? "đang tạm dừng" : selfTimed ? "em tự canh giờ" : "đang chạy, không đếm ngược"}
              </small>
            </div>
          </div>
          <h1 id="gf-zen-title" tabIndex={-1}>
            {zenTask ? textOf(zenTask.title) : golden.goal || "Nhiệm vụ 20 phút"}
          </h1>
          {selfTimed ? (
            <p className="gf-zen-note">
              Phiên này em tự canh 20 phút bằng đồng hồ thật, không dùng điện thoại. App không đếm ngược và không báo hết giờ, chỉ ghi lại thời gian thật. Đủ 20 phút thì mở lại trang này và bấm “Em đã xong”; nếu quên, app tự dừng ở phút {SELF_TIMED_CAP_MINUTES}.
            </p>
          ) : (
            <p className="gf-zen-note">
              Màn hình không đếm ngược, để em không phải canh giờ. Đặt thiết bị xuống và làm trên giấy; app vẫn ghi thời gian thật và tự dừng ở phút 20. Mở lại trang này khi xong để tự đánh giá.
            </p>
          )}
          {flow.familyRound !== null && (
            <p className="gf-zen-note gf-zen-family">
              Phiên gia đình: bố mẹ cũng đang cất máy. Xong phiên, nhắc bố mẹ mở trang Giờ vàng cùng con và bấm xong.
            </p>
          )}
          {zenTask && (
            <details className="gf-zen-steps">
              <summary>
                <ListChecks size={16} /> Xem lại các bước
              </summary>
              <ol>
                {zenTask.steps.map((s, i) => (
                  <li key={i}>{textOf(s)}</li>
                ))}
              </ol>
            </details>
          )}
          {!confirmStop ? (
            <div className="button-row gf-zen-actions">
              {selfTimed && (
                <button
                  type="button"
                  className="button primary"
                  onClick={() => void buddy.completeFocus().catch(() => undefined)}
                >
                  <CheckCircle2 size={15} /> Em đã xong
                </button>
              )}
              <button
                type="button"
                className="button secondary"
                onClick={() =>
                  void buddy.changeFocus(golden.id, golden.paused_at ? "resume" : "pause").catch(() => undefined)
                }
              >
                {golden.paused_at ? <Play size={15} /> : <Pause size={15} />}
                {golden.paused_at ? "Tiếp tục" : "Tạm dừng"}
              </button>
              <button type="button" className="text-link" onClick={() => setConfirmStop(true)}>
                <Square size={14} /> Kết thúc sớm
              </button>
            </div>
          ) : (
            <div className="gf-confirm" role="group" aria-label="Xác nhận kết thúc sớm">
              <p>
                Kết thúc sớm? Em vẫn tự đánh giá được, và phiên được ghi là dừng sớm.
              </p>
              <div className="button-row">
                <button type="button" className="button secondary" onClick={() => setConfirmStop(false)}>
                  Làm tiếp
                </button>
                <button
                  type="button"
                  className="button primary"
                  onClick={() => {
                    setConfirmStop(false);
                    void buddy.cancelFocus().catch(() => undefined);
                  }}
                >
                  Kết thúc và tự đánh giá
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const activeDnd = DEVICE_DND_GUIDES.find((d) => d.id === dndPlatform) ?? DEVICE_DND_GUIDES[0];
  const taskIdentity = task ? TASK_IDENTITIES[task.type] : null;
  const coachOnline = apiConfigured && online;
  const dndGuide = (
    <div className="gf-dnd">
      <div className="gf-dnd-head">
        <h3>Bật Không làm phiền theo thiết bị của em</h3>
        <div className="gf-dnd-tabs" role="tablist" aria-label="Chọn thiết bị">
          {DEVICE_DND_GUIDES.map((guide) => (
            <button
              key={guide.id}
              type="button"
              role="tab"
              aria-selected={dndPlatform === guide.id}
              className={dndPlatform === guide.id ? "active" : ""}
              onClick={() => setDndPlatform(guide.id)}
            >
              {guide.label}
              {guide.id === detectedPlatform && (
                <span className="gf-device-here">Máy này</span>
              )}
            </button>
          ))}
        </div>
      </div>
      <ol className="gf-dnd-steps">
        {(activeDnd.stepsVi).map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      <p className="muted gf-dnd-tip">{activeDnd.tipVi}</p>
    </div>
  );

  return (
    <div className="gf-page">
      {/* Proper landscape editorial hero; original vertical poster preserved separately via lightbox */}
      <header className="gf-hero-banner">
        <img
          className="gf-hero-photo"
          {...campaignImgProps("popcorn-brain-keyvisual.webp", "(max-width: 1240px) 100vw, 1200px")}
          fetchPriority="high"
          style={{ objectPosition: "75% 50%" }}
          alt="Ba học sinh làm bài trên giấy, điện thoại úp vào khay"
          decoding="async"
        />
        <div className="gf-hero-scrim" aria-hidden="true" />
        <div className="gf-hero-content">
          <h1>20 phút tập trung vàng</h1>
          <p className="gf-hero-lead">
            Một nhiệm vụ vừa sức trên giấy, 20 phút cất thiết bị khỏi tầm mắt, tự đối chiếu trung thực sau khi xong.
          </p>
          <div className="gf-hero-actions">
            <button type="button" className="button primary gf-hero-cta" onClick={jumpToStage}>
              <Play size={15} aria-hidden="true" />
              {stage === "choose"
                ? "Bắt đầu phiên 20 phút"
                : "Tiếp tục bước hiện tại"}
              <ArrowDown size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="gf-poster-btn"
              onClick={() => setPosterOpen(true)}
            >
              <ImageIcon size={15} aria-hidden="true" />
              Xem áp phích gốc
            </button>
          </div>
        </div>
      </header>

      {stepper}

      {otherActive && (
        <p className="inline-notice" role="status">
          Em đang có một phiên tập trung khác.{" "}
          {freeTimer ? (
            <Link className="inline-link" to="/tap-trung">
              Mở Giờ tập trung
            </Link>
          ) : (
            // The free timer is a beta page that is switched off, so offer to end the session here.
            <button
              type="button"
              className="inline-link"
              disabled={buddy.loading}
              onClick={() => {
                void buddy.cancelFocus().catch((reason: unknown) =>
                  setNotice(reason instanceof Error ? reason.message : String(reason)),
                );
              }}
            >
              Kết thúc phiên đó
            </button>
          )}
        </p>
      )}
      {notice && (
        <p className="form-error" role="alert">
          {notice}
        </p>
      )}

      {stage === "choose" && (
        <section className="card gf-card" id={GOLDEN_CURRENT_STEP_ID} ref={stageCardRef} aria-labelledby="gf-choose">
          <div className="gf-step-head">
            <h2 id="gf-choose" tabIndex={-1}>
              <Gauge size={19} aria-hidden="true" /> Bước 1: Nhận nhiệm vụ
            </h2>
            <p className="gf-basis">
              {scoreDate
                ? `Dữ liệu Popcorn Brain (${scoreDate})`
                : weak.length
                  ? "Đang dùng bản nháp Popcorn Brain"
                  : "Chưa tự đánh giá Popcorn Brain"}
              {journalSummary && journalSummary.entries > 0 && (
                <>
                  {", "}
                  <span className="gf-journal-pill">
                    <BookOpen size={13} aria-hidden="true" />
                    {`Nhật ký 7 ngày: ${journalSummary.entries} lượt, ${journalSummary.entertainmentShare}% giải trí`}
                  </span>
                </>
              )}
              {", "}
              <Link className="inline-link" to="/nghien-cuu">
                Cập nhật hồ sơ
              </Link>
            </p>
          </div>

          {/* Intuitive Grade + Energy selection controls (no dry questionnaire feel) */}
          <div className="gf-controls">
            <div className="gf-control-group">
              <span className="gf-control-label" id="gf-grade-label">
                Khối lớp
              </span>
              <div className="gf-grade-pills" role="group" aria-labelledby="gf-grade-label">
                <button
                  type="button"
                  className={flow.grade === null ? "active" : ""}
                  aria-pressed={flow.grade === null}
                  onClick={() => setFlow((f) => ({ ...f, grade: null, taskId: null, ai: null }))}
                >
                  Tất cả
                </button>
                {[6, 7, 8, 9].map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={flow.grade === g ? "active" : ""}
                    aria-pressed={flow.grade === g}
                    onClick={() => setFlow((f) => ({ ...f, grade: g, taskId: null, ai: null }))}
                  >
                    {`Lớp ${g}`}
                  </button>
                ))}
              </div>
            </div>

            <fieldset className="gf-energy">
              <legend>Năng lượng lúc này</legend>
              <div className="gf-energy-cards">
                {(Object.keys(ENERGY_NAMES) as Energy[]).map((e) => (
                  <label key={e} className={`gf-energy-card${flow.energy === e ? " active" : ""}`}>
                    <input
                      type="radio"
                      name="gf-energy"
                      checked={flow.energy === e}
                      onChange={() => setFlow((f) => ({ ...f, energy: e, taskId: null, ai: null }))}
                    />
                    <EnergyIcon level={e} />
                    <span>
                      <strong>{ENERGY_NAMES[e].vi}</strong>
                      <small>{ENERGY_HINTS[e]}</small>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <SupportPanel
            week={week}
            started={since !== null}
            supports={supports}
            overrides={flow.supportOverrides}
            onChange={(supportOverrides) => setFlow((f) => ({ ...f, supportOverrides }))}
          />

          <PaperScreen sessions={sessions} now={now} />

          {!suggestionOpen && (
            <div className="gf-selfpick" role="note">
              <p>
                <strong>Tuần này em tự chọn bài.</strong> App không đề xuất trước; danh sách bên dưới xếp theo dạng bài, không theo điểm gợi ý.
              </p>
              <button
                type="button"
                className="text-link"
                onClick={() => setFlow((f) => ({ ...f, suggestionShown: true }))}
              >
                Xem gợi ý của app
              </button>
            </div>
          )}

          {/* Featured recommended / selected task card with distinct visual identity */}
          {featuredId && task && entry && taskIdentity && (
            <article
              className="gf-pick"
              aria-labelledby="gf-pick-title"
              style={
                {
                  "--task-accent": taskIdentity.accent,
                  "--task-tint": taskIdentity.tint,
                  "--task-ink": taskIdentity.ink,
                } as CSSProperties
              }
            >
              <div className="gf-pick-layout">
                <TaskCategoryIllustration type={task.type} />
                <div className="gf-pick-body">
                  <div className="gf-pick-head">
                    <span className={`gf-meta-origin${aiTask?.taskId === task.id ? " ai" : ""}`}>
                      {aiTask?.taskId === task.id ? <Bot size={13} aria-hidden="true" /> : <ShieldCheck size={13} aria-hidden="true" />}
                      <span>
                        {task.id !== recommendedId || !suggestionOpen
                          ? "Em tự chọn"
                          : aiTask
                            ? "AI gợi ý"
                            : "Gợi ý theo quy tắc"}
                      </span>
                    </span>
                    <span className="gf-meta-type">{taskIdentity.tagVi}</span>
                    <span className={`gf-meta-source ${task.reviewed ? "approved" : "practice"}`}>
                      {task.reviewed
                        ? "Bài của đề tài"
                        : "Bài luyện thêm, nhóm chưa duyệt"}
                    </span>
                  </div>

                  <h3 id="gf-pick-title">{textOf(task.title)}</h3>

                  <p className="gf-pick-meta">
                    <span className="gf-pick-diff">
                      <span className="gf-diff-bars" aria-hidden="true">
                        {[1, 2, 3].map((n) => (
                          <i key={n} className={n <= task.difficulty ? "filled" : ""} />
                        ))}
                      </span>
                      Độ khó{" "}
                      <strong>{task.difficulty}/3</strong>
                    </span>
                    <span>
                      Chuẩn bị: {textOf(task.materials)}
                    </span>
                  </p>

                  {/* Collapsed by default for students; full judge explanation on expand */}
                  {suggestionOpen && (
                  <details className="gf-why">
                    <summary>
                      <span>Vì sao gợi ý nhiệm vụ này?</span>
                    </summary>
                    <p className="gf-why-lead">
                      App cộng điểm cho bài hợp với em hôm nay và trừ điểm cho bài kém hợp. Bài nhiều điểm nhất được gợi ý.
                    </p>
                    <ul>
                      {level.reasons.map((r) => (
                        <li key={r.code}>
                          <span className="gf-points zero">·</span>
                          {r.vi}
                        </li>
                      ))}
                      {entry.reasons.map((r) => (
                        <li key={r.code}>
                          <span className={`gf-points${r.points < 0 ? " minus" : ""}`}>
                            {r.points > 0 ? `+${r.points}` : r.points}
                          </span>
                          {r.vi}
                        </li>
                      ))}
                    </ul>
                    <p className="gf-total">
                      Tổng điểm của bài này: <strong>{entry.score.toLocaleString("vi-VN")}</strong>
                      {flow.grade &&
                        `, ${`chỉ gồm nhiệm vụ cho lớp ${flow.grade}`}`}
                    </p>
                  </details>
                  )}

                  <div className="button-row gf-pick-actions">
                    <button
                      type="button"
                      className="button primary"
                      onClick={() => setFlow((f) => ({ ...f, taskId: task.id, stage: "prepare" }))}
                    >
                      Chọn nhiệm vụ này
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Compact, recognizable "Cứu trợ tập trung" AI Coach card */}
          {suggestionOpen && (
          <div className="gf-coach" aria-labelledby="gf-coach-title">
            <div className="gf-coach-head">
              <div className="gf-coach-id">
                <span className="gf-coach-avatar" aria-hidden="true">
                  <Bot size={19} />
                </span>
                <div>
                  <h3 id="gf-coach-title">Cứu trợ tập trung với Trợ lý AI</h3>
                  <p>
                    Nhập môn học em muốn luyện rồi nhờ AI chọn trong 6 nhiệm vụ phù hợp nhất.
                  </p>
                </div>
              </div>
              <span className={`gf-coach-status ${coachOnline ? "online" : "offline"}`}>
                {coachOnline ? "Sẵn sàng" : "Ngoại tuyến"}
              </span>
            </div>

            <div className="gf-coach-bar">
              <div className="gf-coach-input-wrap">
                <label className="sr-only" htmlFor="gf-subject-input">
                  Môn hoặc bài em định học (không bắt buộc)
                </label>
                <input
                  id="gf-subject-input"
                  maxLength={80}
                  value={flow.subject}
                  placeholder="Môn hoặc bài học (VD: Ngữ văn, Sang thu)…"
                  onChange={(e) => setFlow((f) => ({ ...f, subject: e.target.value }))}
                />
                <div className="gf-subject-chips" role="group" aria-label="Gợi ý môn nhanh">
                  {SUBJECT_PRESETS.map((label) => {
                    const activeChip = flow.subject.trim().toLowerCase() === label.toLowerCase();
                    return (
                      <button
                        key={label}
                        type="button"
                        className={activeChip ? "active" : ""}
                        aria-pressed={activeChip}
                        onClick={() => setFlow((f) => ({ ...f, subject: activeChip ? "" : label }))}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                className="button secondary gf-coach-btn"
                disabled={aiBusy || !coachOnline}
                onClick={() => void personalize()}
              >
                <Wand2 size={15} aria-hidden="true" />
                {aiBusy ? "AI đang chọn…" : "Cá nhân hóa bằng AI"}
              </button>
            </div>

            {aiTask && (
              <div className="gf-ai-note" role="status">
                <p>
                  <strong>Lý do của Cứu trợ tập trung:</strong> {aiTask.reason}
                </p>
                {aiTask.tip && (
                  <p>
                    <strong>Mẹo bắt đầu:</strong> {aiTask.tip}
                  </p>
                )}
                <small>
                  Do AI tạo, chỉ chọn trong các nhiệm vụ đã lọc bằng quy tắc. Có thể chưa chính xác.
                </small>
              </div>
            )}

            {!coachOnline && (
              <p className="muted gf-coach-offline">
                Ngoại tuyến: gợi ý theo quy tắc vẫn hoạt động đầy đủ không cần mạng.
              </p>
            )}
            {aiNote && (
              <p className="form-error" role="status">
                {aiNote}
              </p>
            )}

            <details className="gf-privacy">
              <summary>AI nhận những gì?</summary>
              <p>
                Chỉ lớp, mức năng lượng, tên hai tiêu chí Popcorn Brain thấp nhất, thống kê ẩn danh từ Nhật ký 7 ngày (nếu đã đồng ý tham gia), dạng nhiệm vụ gần đây, môn học em ghi (đã ẩn số điện thoại, email) và 6 nhiệm vụ ứng viên. Không gửi mã tham gia, biệt danh hay ghi chú cá nhân.
              </p>
            </details>
          </div>
          )}

          {/* Task browser separating approved research scenarios vs unreviewed practice tasks */}
          <div className="gf-others">
            <div className="gf-others-head">
              <h3>{featuredId ? "Hoặc chọn nhiệm vụ khác" : "Chọn một nhiệm vụ"}</h3>
              <div className="gf-source-tabs" role="tablist" aria-label="Lọc theo nguồn nhiệm vụ">
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceFilter === "all"}
                  className={sourceFilter === "all" ? "active" : ""}
                  onClick={() => setSourceFilter("all")}
                >
                  {`Tất cả (${ranked.length})`}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceFilter === "approved"}
                  className={sourceFilter === "approved" ? "active" : ""}
                  onClick={() => setSourceFilter("approved")}
                >
                  {`Bài của đề tài (${approvedCount})`}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceFilter === "practice"}
                  className={sourceFilter === "practice" ? "active" : ""}
                  onClick={() => setSourceFilter("practice")}
                >
                  {`Bài luyện thêm (${practiceCount})`}
                </button>
              </div>
            </div>

            <div className="gf-type-filters" role="group" aria-label="Lọc theo dạng nhiệm vụ">
              <button
                type="button"
                className={typeFilter === "all" ? "active" : ""}
                aria-pressed={typeFilter === "all"}
                onClick={() => setTypeFilter("all")}
              >
                Mọi dạng
              </button>
              {TASK_TYPE_ORDER.map((t) => {
                const id = TASK_IDENTITIES[t];
                return (
                  <button
                    key={t}
                    type="button"
                    className={typeFilter === t ? "active" : ""}
                    aria-pressed={typeFilter === t}
                    style={{ "--task-accent": id.accent } as CSSProperties}
                    onClick={() => setTypeFilter(t)}
                  >
                    <span className="gf-type-dot" aria-hidden="true" />
                    {textOf(TASK_TYPES[t])}
                  </button>
                );
              })}
            </div>

            {approvedOthers.length > 0 && (
              <div className="gf-task-group">
                <h4 className="gf-group-label approved">
                  <ShieldCheck size={14} aria-hidden="true" />
                  Bài của đề tài, nhóm nghiên cứu đã duyệt
                </h4>
                <ul>
                  {approvedOthers.map((r) => (
                    <TaskOptionCard key={r.task.id} ranked={r} onChoose={choose} />
                  ))}
                </ul>
              </div>
            )}

            {practiceOthers.length > 0 && (
              <div className="gf-task-group">
                <h4 className="gf-group-label practice">
                  Bài luyện thêm của ứng dụng, nhóm nghiên cứu chưa duyệt
                </h4>
                <ul>
                  {practiceOthers.map((r) => (
                    <TaskOptionCard key={r.task.id} ranked={r} onChoose={choose} />
                  ))}
                </ul>
              </div>
            )}

            {filteredOthers.length === 0 && (
              <p className="muted">Không còn nhiệm vụ khác trong bộ lọc này.</p>
            )}

            {suggestionOpen && sourceFilter === "all" && typeFilter === "all" && ranked.length > 7 && (
              <button
                type="button"
                className="text-link"
                onClick={() => setShowAll((v) => !v)}
                aria-expanded={showAll}
              >
                <ChevronDown size={14} />{" "}
                {showAll
                  ? "Thu gọn"
                  : `Xem tất cả ${ranked.length} nhiệm vụ`}
              </button>
            )}
          </div>
        </section>
      )}

      {stage === "prepare" && task && taskIdentity && (
        <section className="card gf-card" id={GOLDEN_CURRENT_STEP_ID} ref={stageCardRef} aria-labelledby="gf-prepare">
          <h2 id="gf-prepare" tabIndex={-1}>
            <BellOff size={19} aria-hidden="true" />{" "}
            Bước 2: Bật Không làm phiền
          </h2>

          <article
            className="gf-print"
            style={{ "--task-accent": taskIdentity.accent, "--task-tint": taskIdentity.tint } as CSSProperties}
          >
            <div className="gf-print-head">
              <TaskCategoryIllustration type={task.type} compact />
              <div>
                <span className="gf-meta">
                  {textOf(TASK_TYPES[task.type])}, độ khó {task.difficulty}/3, 20{" "}
                  phút
                </span>
                <h3>{textOf(task.title)}</h3>
              </div>
            </div>
            <p>
              <strong>Chuẩn bị:</strong> {textOf(task.materials)}
            </p>
            <ol>
              {task.steps.map((s, i) => (
                <li key={i}>{textOf(s)}</li>
              ))}
            </ol>
            <p>
              <strong>Tự kiểm tra:</strong> {textOf(task.check)}
            </p>
            <section className="gf-tally" aria-labelledby="gf-tally-title">
              <h4 id="gf-tally-title">Lề đếm vạch</h4>
              <p>Mỗi lần thấy muốn, gạch một vạch vào dòng tương ứng rồi quay lại bài ngay.</p>
              <dl>
                <div>
                  <dt>Muốn cầm điện thoại</dt>
                  <dd aria-hidden="true" />
                </div>
                <div>
                  <dt>Nghĩ sang việc khác</dt>
                  <dd aria-hidden="true" />
                </div>
              </dl>
              <p className="gf-tally-copy">Không in được? Kẻ hai dòng này ở lề tờ giấy em làm bài.</p>
            </section>
          </article>

          <div className="button-row">
            <button type="button" className="button secondary" onClick={() => window.print()}>
              <Printer size={15} /> In nhiệm vụ
            </button>
            <button
              type="button"
              className="text-link"
              onClick={() => setFlow((f) => ({ ...f, stage: "choose", checks: [] }))}
            >
              <RotateCcw size={14} /> Đổi nhiệm vụ
            </button>
          </div>

          {/* Device-specific Do Not Disturb guide; folded once Buddy stops reminding. */}
          {supports.reminder ? (
            dndGuide
          ) : (
            <details className="gf-dnd-fold">
              <summary>
                <BellOff size={15} aria-hidden="true" /> Xem hướng dẫn bật Không làm phiền
              </summary>
              {dndGuide}
            </details>
          )}

          <FamilyRoomCard online={online} />

          <fieldset className="gf-checks">
            <legend>Trước khi bắt đầu</legend>
            <div className={`gf-readiness${flow.checks.length === CHECKLIST.length ? " ready" : ""}`}>
              <div className="gf-readiness-row">
                <span>
                  {flow.checks.length === CHECKLIST.length
                    ? "Đã sẵn sàng cất thiết bị và bắt đầu!"
                    : "Hoàn thành đủ 4 bước ngắt nhiễu để mở khóa đồng hồ"}
                </span>
                <strong>
                  {flow.checks.length}/{CHECKLIST.length}
                </strong>
              </div>
              <div className="gf-readiness-track" aria-hidden="true">
                <span style={{ width: `${Math.round((flow.checks.length / CHECKLIST.length) * 100)}%` }} />
              </div>
            </div>
            {CHECKLIST.map((id) => (
              <label key={id} className={flow.checks.includes(id) ? "checked" : ""}>
                <input
                  type="checkbox"
                  checked={flow.checks.includes(id)}
                  onChange={(e) =>
                    setFlow((f) => ({
                      ...f,
                      checks: e.target.checked
                        ? [...new Set([...f.checks, id])]
                        : f.checks.filter((c) => c !== id),
                    }))
                  }
                />
                {CHECK_TEXT[id]}
              </label>
            ))}
          </fieldset>

          {!supports.clock && (
            <p className="gf-selftime-note" role="note">
              <Timer size={15} aria-hidden="true" />
              Tuần này em tự canh giờ: xem đồng hồ thật lúc bắt đầu, làm đủ 20 phút rồi bấm “Em đã xong”. App không báo hết giờ.
            </p>
          )}

          <button
            type="button"
            className="button primary gf-start"
            disabled={flow.checks.length < CHECKLIST.length || !!otherActive || buddy.loading}
            onClick={() => void start(task)}
          >
            <Timer size={16} /> Bắt đầu 20 phút
          </button>
        </section>
      )}

      {stage === "evaluate" && task && ended && (
        <Evaluate
          cardRef={stageCardRef}
          flow={flow}
          setFlow={setFlow}
          task={task}
          session={ended}
          onSubmit={() => submitEvaluation(task, ended)}
          onSkip={restart}
        />
      )}

      {stage === "feedback" && task && ended && (
        <section className="card gf-card" id={GOLDEN_CURRENT_STEP_ID} ref={stageCardRef} aria-labelledby="gf-feedback">
          <h2 id="gf-feedback" tabIndex={-1}>
            <ClipboardCheck size={19} aria-hidden="true" /> Bước 5: Phản hồi
          </h2>

          <Summary
            session={ended}
            completion={flow.evaluation.completion}
            distractions={flow.evaluation.distractions}
            phoneUrges={flow.evaluation.phoneUrges}
            feltMinutes={flow.evaluation.feltMinutes}
            focusRating={flow.evaluation.focusRating}
            family={flow.familyOutcome}
          />

          <PaperScreen sessions={sessions} now={now} />

          {flow.history.length >= 2 && <RecentTrend history={flow.history} />}

          {(() => {
            const m = measure(ended);
            const fb = ruleFeedback(task, flow.evaluation, m);
            return (
              <>
                <div className="gf-feedback">
                  <h3>
                    <span>Phản hồi theo quy tắc</span>{" "}
                    <small>không dùng AI</small>
                  </h3>
                  <div className="gf-feedback-cols">
                    <div>
                      <h4>Em đã làm tốt</h4>
                      <ul>
                        {fb.went.length ? (
                          fb.went.map((l, i) => <FeedbackLine key={i} line={l} />)
                        ) : (
                          <li>Em đã thử, và đó là bước đầu.</li>
                        )}
                      </ul>
                    </div>
                    <div>
                      <h4>Lần sau thử</h4>
                      <ul>
                        {fb.next.map((l, i) => (
                          <FeedbackLine key={i} line={l} />
                        ))}
                      </ul>
                    </div>
                  </div>
                  {task.challengeId && (
                    <p>
                      <Link className="inline-link" to="/thu-thach">
                        Tự chấm theo tiêu chí ở 20 phút thử thách
                      </Link>
                    </p>
                  )}
                </div>

                <div className="gf-feedback ai">
                  <div className="gf-coach-head">
                    <div className="gf-coach-id">
                      <span className="gf-coach-avatar" aria-hidden="true">
                        <Bot size={18} />
                      </span>
                      <div>
                        <h3>
                          Góp ý từ Cứu trợ tập trung{" "}
                          <small>không bắt buộc</small>
                        </h3>
                      </div>
                    </div>
                  </div>
                  {flow.aiFeedback ? (
                    <>
                      <Answer text={flow.aiFeedback} />
                      <small className="muted">
                        Do AI tạo, chỉ để tham khảo. Thầy cô và em mới là người đánh giá.
                      </small>
                    </>
                  ) : (
                    <>
                      <p className="muted">
                        AI chỉ nhận tên nhiệm vụ, số liệu của phiên và ghi chú ngắn của em (đã ẩn số điện thoại, email).
                      </p>
                      <button
                        type="button"
                        className="button secondary"
                        disabled={aiBusy || !coachOnline}
                        onClick={() => void aiFeedback(task, m)}
                      >
                        <Bot size={15} />{" "}
                        {aiBusy ? "AI đang viết…" : "Nhận góp ý từ AI"}
                      </button>
                    </>
                  )}
                  {aiNote && (
                    <p className="form-error" role="status">
                      {aiNote}
                    </p>
                  )}
                </div>
              </>
            );
          })()}

          <p className="gf-saved" role="status">
            {research.consent.granted ? (
              flow.recordId ? (
                <>
                  <ShieldCheck size={15} />{" "}
                  Đã lưu vào hồ sơ nghiên cứu với mã{" "}
                  <strong>{research.participant}</strong>.{" "}
                  <Link className="inline-link" to="/nghien-cuu">
                    Xem hồ sơ
                  </Link>
                </>
              ) : (
                "Phiên này chưa được lưu vào hồ sơ nghiên cứu."
              )
            ) : (
              <>
                Phiên này không được lưu vào hồ sơ nghiên cứu vì em chưa tham gia.{" "}
                <Link className="inline-link" to="/nghien-cuu">
                  Tìm hiểu
                </Link>
              </>
            )}
          </p>

          <button type="button" className="button primary" onClick={restart}>
            <RotateCcw size={15} /> Phiên mới
          </button>
        </section>
      )}

      {/* Uncropped original campaign poster modal */}
      {posterOpen && (
        <div
          ref={posterRef}
          className="gf-poster-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Áp phích gốc 20 phút tập trung vàng"
          onClick={() => setPosterOpen(false)}
        >
          <div className="gf-poster-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="gf-poster-dialog-head">
              <strong>Áp phích gốc: 20 phút tập trung vàng</strong>
              <button
                type="button"
                className="icon-button"
                aria-label="Đóng áp phích"
                onClick={() => setPosterOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <img
              {...campaignImgProps("poster-20min-golden.jpg", "(max-width: 640px) 80vw, 360px")}
              loading="lazy"
              alt="Áp phích gốc 20 phút tập trung vàng của Trường THCS Đồng Giao"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function TaskOptionCard({
  ranked,
  onChoose,
}: {
  ranked: ReturnType<typeof rankTasks>[number];
  onChoose: (id: string) => void;
}) {
  const identity = TASK_IDENTITIES[ranked.task.type];
  return (
    <li>
      <button
        type="button"
        className="gf-option-btn"
        style={{ "--task-accent": identity.accent, "--task-tint": identity.tint } as CSSProperties}
        onClick={() => onChoose(ranked.task.id)}
      >
        <TaskCategoryIllustration type={ranked.task.type} compact />
        <span className="gf-option-text">
          <strong>{textOf(ranked.task.title)}</strong>
          <small>
            {textOf(TASK_TYPES[ranked.task.type])}, độ khó {ranked.task.difficulty}/3
          </small>
        </span>
      </button>
    </li>
  );
}

function FeedbackLine({ line }: { line: Line }) {
  return (
    <li>
      <span className={`gf-basis-tag ${line.basis}`}>{BASIS[line.basis]}</span> {line.vi}
    </li>
  );
}

function Summary({
  session,
  completion,
  distractions,
  phoneUrges,
  feltMinutes,
  focusRating,
  family,
}: {
  session: FocusSession;
  completion: Completion;
  distractions: number;
  phoneUrges: number;
  feltMinutes: number | null;
  focusRating: number;
  family: Flow["familyOutcome"];
}) {
  const m = measure(session);
  const timerPct = Math.min(100, Math.round((m.focusedMinutes / Math.max(1, m.plannedMinutes)) * 100));
  const ratingPct = Math.round((focusRating / 5) * 100);
  return (
    <div className="gf-evidence">
      <div className="gf-evidence-group measured">
        <div className="gf-evidence-head">
          <span className="gf-basis-tag measured">Đo bằng đồng hồ</span>
          <small>
            Chỉ ghi nhận thời gian đồng hồ chạy, không chứng minh mức độ tập trung.
          </small>
        </div>
        <dl className="gf-summary">
          <div className="measured">
            <dt>Số phút theo đồng hồ</dt>
            <dd>
              {m.focusedMinutes}/{m.plannedMinutes}
              {m.endedEarly ? " (dừng sớm)" : ""}
            </dd>
            <div className="gf-meter" aria-hidden="true">
              <span style={{ width: `${timerPct}%` }} />
            </div>
          </div>
          <div className="measured">
            <dt>Số phút tạm dừng</dt>
            <dd>{m.pausedMinutes}</dd>
          </div>
        </dl>
      </div>

      <div className="gf-evidence-group self-report">
        <div className="gf-evidence-head">
          <span className="gf-basis-tag self-report">Học sinh tự báo cáo</span>
          <small>
            Đánh giá chủ quan của em sau khi làm bài trên giấy.
          </small>
        </div>
        <dl className="gf-summary">
          <div>
            <dt>Em ghi: hoàn thành chưa</dt>
            <dd>{COMPLETIONS[completion]}</dd>
          </div>
          <div>
            <dt>Số lần xao nhãng em ghi</dt>
            <dd>{distractions}</dd>
          </div>
          <div>
            <dt>Trong đó, lần muốn cầm điện thoại</dt>
            <dd>{phoneUrges}</dd>
          </div>
          {feltMinutes !== null && (
            <div>
              <dt>Em đoán đã bao nhiêu phút</dt>
              <dd>
                {feltMinutes} phút <small className="muted">(đồng hồ ghi {m.focusedMinutes} phút)</small>
              </dd>
            </div>
          )}
          <div>
            <dt>Điểm tập trung em tự chấm</dt>
            <dd>{focusRating}/5</dd>
            <div className="gf-meter self" aria-hidden="true">
              <span style={{ width: `${ratingPct}%` }} />
            </div>
          </div>
          {family && (
            <div>
              <dt>Phiên cùng gia đình (bố mẹ tự ghi)</dt>
              <dd>{family === "both-done" ? "Được tính: cả hai cùng xong" : "Chưa được tính"}</dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  );
}

function RecentTrend({ history }: { history: Flow["history"] }) {
  const recent = history.slice(-5);
  return (
    <div className="gf-trend" aria-label="Xu hướng các phiên gần đây trên thiết bị này">
      <div className="gf-trend-head">
        <strong>{`Nhịp ${recent.length} phiên gần nhất`}</strong>
        <small>
          So sánh mức tự chấm (1–5) và trạng thái hoàn thành
        </small>
      </div>
      <div className="gf-trend-bars">
        {recent.map((item, idx) => (
          <div key={`${item.taskId}-${idx}`} className="gf-trend-col">
            <div className="gf-trend-track" aria-hidden="true">
              <span style={{ height: `${(item.focusRating / 5) * 100}%` }} />
            </div>
            <strong>{item.focusRating}/5</strong>
            <small>
              #{idx + 1}: {item.endedEarly ? "dừng sớm" : COMPLETIONS[item.completion]}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A 0–99 counter with − and + buttons, used for the self-reported counts. */
function CountField({
  label,
  hint,
  value,
  less,
  more,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  less: string;
  more: string;
  onChange: (n: number) => void;
}) {
  const clamp = (n: number) => (Number.isFinite(n) ? Math.min(99, Math.max(0, Math.floor(n))) : 0);
  return (
    <label className="gf-count">
      {label}
      <small className="muted">{hint}</small>
      <span>
        <button type="button" className="icon-button" aria-label={less} onClick={() => onChange(clamp(value - 1))}>
          −
        </button>
        <input
          type="number"
          min={0}
          max={99}
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
        />
        <button type="button" className="icon-button" aria-label={more} onClick={() => onChange(clamp(value + 1))}>
          +
        </button>
      </span>
    </label>
  );
}

function Evaluate({
  cardRef,
  flow,
  setFlow,
  task,
  session,
  onSubmit,
  onSkip,
}: {
  cardRef: React.RefObject<HTMLElement | null>;
  flow: Flow;
  setFlow: (change: (old: Flow) => Flow) => void;
  task: FocusTask;
  session: FocusSession;
  onSubmit: () => void;
  onSkip: () => void;
}) {
  const ev = flow.evaluation;
  const m = measure(session);
  const set = (patch: Partial<Flow["evaluation"]>) =>
    setFlow((f) => ({ ...f, evaluation: { ...f.evaluation, ...patch } }));
  return (
    <section className="card gf-card" id={GOLDEN_CURRENT_STEP_ID} ref={cardRef} aria-labelledby="gf-evaluate">
      <h2 id="gf-evaluate" tabIndex={-1}>
        <ClipboardCheck size={19} aria-hidden="true" /> Bước 4: Tự đánh giá
      </h2>
      <p className="muted">{textOf(task.title)}</p>
      {!ev.timeRevealed ? (
        <FeltTime
          value={ev.feltMinutes}
          onChange={(n) => set({ feltMinutes: n })}
          onReveal={() => set({ timeRevealed: true })}
          onSkip={() => set({ feltMinutes: null, timeRevealed: true })}
        />
      ) : (
        <>
          <dl className="gf-summary">
            {ev.feltMinutes !== null && (
              <div>
                <dt>Em đoán đã bao nhiêu phút</dt>
                <dd>{ev.feltMinutes} phút</dd>
              </div>
            )}
            <div className="measured">
              <dt>Số phút theo đồng hồ</dt>
              <dd>
                {m.focusedMinutes}/{m.plannedMinutes}
                {m.endedEarly ? " (dừng sớm)" : ""}
              </dd>
            </div>
            <div className="measured">
              <dt>Số phút tạm dừng</dt>
              <dd>{m.pausedMinutes}</dd>
            </div>
          </dl>
          <p className="muted gf-honest-note">
            Thời gian trên chỉ cho biết đồng hồ đã chạy bao lâu. Câu trả lời dưới đây mới phản ánh trải nghiệm tập trung thực tế của em.
          </p>
          {session.mode === "stopwatch" && (
            <p className="muted gf-honest-note">
              {m.focusedMinutes >= SELF_TIMED_CAP_MINUTES
                ? `Phiên này em tự canh giờ. App đã tự dừng ở phút ${SELF_TIMED_CAP_MINUTES} vì chưa thấy em bấm “Em đã xong”, nên số phút ghi lại có thể dài hơn thời gian em thật sự làm.`
                : "Phiên này em tự canh giờ: số phút là từ lúc bắt đầu đến lúc em bấm “Em đã xong”, trừ lúc tạm dừng."}
            </p>
          )}
        </>
      )}
      {ev.timeRevealed && flow.familyRound !== null && (
        <FamilyRoundResult round={flow.familyRound} endedEarly={m.endedEarly} />
      )}
      {ev.timeRevealed && (
      <form
        className="gf-eval"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <fieldset>
          <legend>Em hoàn thành nhiệm vụ đến đâu?</legend>
          <div className="gf-choice">
            {(Object.keys(COMPLETIONS) as Completion[]).map((c) => (
              <label key={c} className={ev.completion === c ? "active" : ""}>
                <input
                  type="radio"
                  name="gf-completion"
                  checked={ev.completion === c}
                  onChange={() => set({ completion: c })}
                />
                {COMPLETIONS[c]}
              </label>
            ))}
          </div>
        </fieldset>
        <CountField
          label="Số lần em bị xao nhãng (nghĩ việc khác, muốn xem máy…)"
          hint="Nếu em đã gạch vạch ở lề phiếu: cộng số vạch của cả hai dòng."
          value={ev.distractions}
          less="Bớt một lần"
          more="Thêm một lần"
          // Lowering the total also lowers the phone urges it contains.
          onChange={(n) => set({ distractions: n, phoneUrges: Math.min(ev.phoneUrges, n) })}
        />
        <CountField
          label="Trong đó, mấy lần em muốn cầm điện thoại?"
          hint="Số vạch ở dòng “Muốn cầm điện thoại”. Nếu lớn hơn số lần xao nhãng, ô trên tăng theo."
          value={ev.phoneUrges}
          less="Bớt một lần muốn cầm điện thoại"
          more="Thêm một lần muốn cầm điện thoại"
          onChange={(n) => set({ phoneUrges: n, distractions: Math.max(ev.distractions, n) })}
        />
        <fieldset>
          <legend>
            Em tự chấm mức tập trung (1 = rất khó tập trung, 5 = rất tập trung)
          </legend>
          <div className="footprint-stars" role="group" aria-label="Mức tập trung từ 1 đến 5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={`footprint-star${n <= ev.focusRating ? " active" : ""}`}
                aria-pressed={ev.focusRating === n}
                aria-label={`${n}/5`}
                onClick={() => set({ focusRating: n })}
              >
                {n}
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          Em học được gì, còn vướng ở đâu? (không bắt buộc)
          <textarea
            maxLength={240}
            rows={3}
            value={ev.reflection}
            onChange={(e) => set({ reflection: e.target.value })}
          />
          <small className="muted">
            Chỉ dùng khi em nhờ AI góp ý. Không lưu vào hồ sơ nghiên cứu.
          </small>
        </label>
        <div className="button-row">
          <button type="submit" className="button primary">
            Xem phản hồi
          </button>
          <button type="button" className="text-link" onClick={onSkip}>
            Bỏ qua phiên này
          </button>
        </div>
      </form>
      )}
    </section>
  );
}

/**
 * Asked before the measured time is shown, so the answer is the student's own
 * sense of time. Once the real time is revealed the answer is kept as it was.
 */
function FeltTime({
  value,
  onChange,
  onReveal,
  onSkip,
}: {
  value: number | null;
  onChange: (n: number | null) => void;
  onReveal: () => void;
  onSkip: () => void;
}) {
  return (
    <div className="gf-felt" role="group" aria-labelledby="gf-felt-q">
      <p id="gf-felt-q" className="gf-felt-q">
        Trước khi xem giờ: em cảm thấy phiên vừa rồi dài khoảng bao nhiêu phút?
      </p>
      <p className="muted">Đoán theo cảm giác, không có đáp án đúng hay sai.</p>
      <label className="gf-felt-input">
        <input
          aria-label="Số phút em cảm thấy"
          type="number"
          min={1}
          max={180}
          inputMode="numeric"
          placeholder="?"
          value={value ?? ""}
          onChange={(e) => {
            const n = Math.round(Number(e.target.value));
            onChange(e.target.value === "" || !Number.isFinite(n) ? null : Math.min(180, Math.max(1, n)));
          }}
        />
        <span aria-hidden="true">phút</span>
      </label>
      <div className="button-row">
        <button type="button" className="button primary" disabled={value === null} onClick={onReveal}>
          Xem thời gian thật
        </button>
        <button type="button" className="text-link" onClick={onSkip}>
          Bỏ qua câu này
        </button>
      </div>
    </div>
  );
}
