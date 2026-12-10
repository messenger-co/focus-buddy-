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
  Sparkles,
  Square,
  Timer,
  Wand2,
  X,
} from "lucide-react";
import { apiConfigured } from "../cloud";
import { vietnamDay, type FocusSession, type useBuddy } from "../state";
import { clockText, elapsedMs, faceMs, MINUTE } from "../focus3/model";
import { english, tr } from "../foundation/language";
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

const STEPS: { id: Stage; vi: string; en: string; time: [string, string] }[] = [
  { id: "choose", vi: "Nhận nhiệm vụ", en: "Get a task", time: ["1–2 phút", "1–2 min"] },
  { id: "prepare", vi: "Không làm phiền", en: "Do Not Disturb", time: ["1 phút", "1 min"] },
  { id: "work", vi: "Làm việc ngoại tuyến", en: "Offline work", time: ["20 phút", "20 min"] },
  { id: "evaluate", vi: "Tự đánh giá", en: "Self-assessment", time: ["1 phút", "1 min"] },
  { id: "feedback", vi: "Phản hồi", en: "Feedback", time: ["1 phút", "1 min"] },
];

const CHECK_TEXT: Record<CheckId, [string, string]> = {
  dnd: ["Đã bật Không làm phiền hoặc tắt âm thông báo.", "Do Not Disturb is on, or notifications are muted."],
  away: [
    "Điện thoại, máy tính bảng để ngoài tầm mắt (úp xuống hoặc ở phòng khác).",
    "Phone and tablet are out of sight (face down or in another room).",
  ],
  materials: ["Đã chuẩn bị đủ đồ dùng ghi ở trên.", "The materials listed above are ready."],
  copied: [
    "Đã đọc kỹ các bước, hoặc chép/in ra giấy.",
    "I have read the steps carefully, or copied/printed them.",
  ],
};

const ENERGY_HINTS: Record<Energy, [string, string]> = {
  low: ["Mức 1 · Nhẹ nhàng", "Level 1 · Gentle"],
  medium: ["Mức 2 · Vừa sức", "Level 2 · Balanced"],
  high: ["Mức 3 · Thử thách", "Level 3 · Deeper"],
};

const SUBJECT_PRESETS: [string, string][] = [
  ["Ngữ văn", "Literature"],
  ["Toán", "Maths"],
  ["Khoa học tự nhiên", "Natural Science"],
  ["Tiếng Anh", "English"],
  ["Lịch sử & Địa lí", "History & Geography"],
];

const BASIS: Record<Line["basis"], [string, string]> = {
  measured: ["Đo được", "Measured"],
  "self-report": ["Tự báo cáo", "Self-report"],
  task: ["Nhiệm vụ", "Task"],
};

const pair = (p: [string, string]) => tr(p[0], p[1]);
const round1 = (n: number) => Math.round(n * 10) / 10;

function useOnline() {
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine !== false);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine !== false);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

export function measure(session: FocusSession, now = Date.now()): Measured {
  return {
    plannedMinutes: session.minutes ?? 20,
    focusedMinutes: round1(elapsedMs(session, now) / MINUTE),
    pausedMinutes: round1((session.paused_ms ?? 0) / MINUTE),
    endedEarly: session.status === "cancelled",
  };
}

function EnergyIcon({ level }: { level: Energy }) {
  if (level === "low") return <BatteryLow size={17} aria-hidden="true" />;
  if (level === "medium") return <BatteryMedium size={17} aria-hidden="true" />;
  return <BatteryFull size={17} aria-hidden="true" />;
}

/** "20 phút tập trung vàng": task → Do Not Disturb → 20 min offline → self-assessment → feedback. */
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
    const rest = ranked.filter((r) => r.task.id !== task?.id);
    const bySource =
      sourceFilter === "approved"
        ? rest.filter((r) => r.task.reviewed)
        : sourceFilter === "practice"
          ? rest.filter((r) => !r.task.reviewed)
          : rest;
    const byType = typeFilter === "all" ? bySource : bySource.filter((r) => r.task.type === typeFilter);
    if (showAll || sourceFilter !== "all" || typeFilter !== "all") return byType;
    const types = new Set<string>();
    return byType.filter((r) => !types.has(r.task.type) && types.add(r.task.type)).slice(0, 6);
  }, [ranked, task?.id, showAll, sourceFilter, typeFilter]);

  const approvedOthers = useMemo(() => filteredOthers.filter((r) => r.task.reviewed), [filteredOthers]);
  const practiceOthers = useMemo(() => filteredOthers.filter((r) => !r.task.reviewed), [filteredOthers]);

  const choose = (id: string) =>
    setFlow((f) => ({ ...f, taskId: id, selectedBy: id === recommendedId ? "recommended" : "student" }));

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
          english,
        ),
        { mode: "planner", language: english ? "en" : "vi" },
        { signal: controller.signal },
      );
      const result = parsePick(
        reply,
        candidates.map((c) => c.task.id),
      );
      if (!result) {
        setAiNote(
          tr(
            "AI trả lời chưa đúng định dạng. Đang dùng gợi ý theo quy tắc.",
            "The AI reply was not usable. Using the rule-based suggestion.",
          ),
        );
        return;
      }
      setFlow((f) => ({ ...f, ai: result, taskId: result.taskId, selectedBy: "recommended" }));
    } catch (reason) {
      if (controller.signal.aborted && request.current !== controller) return;
      setAiNote(
        controller.signal.aborted
          ? tr(
              "AI phản hồi quá lâu. Đang dùng gợi ý theo quy tắc.",
              "The AI took too long. Using the rule-based suggestion.",
            )
          : `${reason instanceof Error ? reason.message : String(reason)} ${tr("Đang dùng gợi ý theo quy tắc.", "Using the rule-based suggestion.")}`,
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
          feedbackPrompt({ task: t, ...m, ...flow.evaluation }, english),
          { mode: "coach", language: english ? "en" : "vi" },
          { signal: controller.signal },
        )
      ).trim();
      if (!reply) throw new Error(tr("AI chưa trả lời.", "The AI did not answer."));
      setFlow((f) => ({ ...f, aiFeedback: reply.slice(0, 4000) }));
      if (flow.recordId && research.consent.granted)
        updateResearch((old) => setGoldenFeedback(old, flow.recordId!, "ai"));
    } catch (reason) {
      if (controller.signal.aborted && request.current !== controller) return;
      setAiNote(
        controller.signal.aborted
          ? tr(
              "AI phản hồi quá lâu. Phản hồi theo quy tắc ở trên vẫn đầy đủ.",
              "The AI took too long. The rule-based feedback above is complete.",
            )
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
        mode: "classic",
        minutes: 20,
        breakMinutes: 5,
        goal: textOf(t.title).slice(0, 180),
        taskId: GOLDEN_PREFIX + t.id,
      });
      setFlow((f) => ({ ...f, stage: "work", sessionId: session.id, taskId: t.id }));
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : String(reason));
    }
  }

  function submitEvaluation(t: FocusTask, session: FocusSession) {
    const m = measure(session);
    const ev = flow.evaluation;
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
            focusRating: ev.focusRating,
            feedbackSource: "rules",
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
    <ol className="gf-steps" aria-label={tr("Năm bước của phiên", "The five steps")}>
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
              <strong>{tr(s.vi, s.en)}</strong>
              <small>{pair(s.time)}</small>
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
    const left = faceMs(golden, now);
    const total = (golden.minutes ?? 20) * MINUTE;
    const done = Math.min(1, Math.max(0, 1 - left / total));
    return (
      <div className="gf-zen" role="region" aria-label={tr("Phiên 20 phút tập trung vàng", "Golden 20-minute session")}>
        <div className="gf-zen-inner">
          <span className="section-kicker">{tr("BƯỚC 3 · 20 PHÚT NGOẠI TUYẾN", "STEP 3 · 20 MINUTES OFFLINE")}</span>
          {zenIdentity && (
            <span
              className="gf-zen-type"
              style={{ "--task-accent": zenIdentity.accent, "--task-tint": zenIdentity.tint } as CSSProperties}
            >
              {tr(zenIdentity.tagVi, zenIdentity.tagEn)}
            </span>
          )}
          <div
            className="gf-clock"
            role="timer"
            aria-label={tr(`Còn ${clockText(left)}`, `${clockText(left)} left`)}
          >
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
              <circle
                className="gf-clock-arc"
                cx="120"
                cy="120"
                r="98"
                pathLength="100"
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - done)}
                transform="rotate(-90 120 120)"
              />
            </svg>
            <div className="gf-clock-face">
              <span>{clockText(left)}</span>
              <small>{golden.paused_at ? tr("Đang tạm dừng", "Paused") : tr("còn lại", "left")}</small>
            </div>
          </div>
          <h1 id="gf-zen-title" tabIndex={-1}>
            {zenTask ? textOf(zenTask.title) : golden.goal || tr("Nhiệm vụ 20 phút", "20-minute task")}
          </h1>
          <p className="gf-zen-note">
            {tr(
              "Đặt thiết bị xuống và làm trên giấy. Đồng hồ chỉ ghi nhận thời gian trôi qua; mở lại trang này khi hết giờ để tự đánh giá.",
              "Put the device down and work on paper. The timer tracks elapsed time only; return when time is up to self-assess.",
            )}
          </p>
          {zenTask && (
            <details className="gf-zen-steps">
              <summary>
                <ListChecks size={16} /> {tr("Xem lại các bước", "Review the steps")}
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
              <button
                type="button"
                className="button secondary"
                onClick={() =>
                  void buddy.changeFocus(golden.id, golden.paused_at ? "resume" : "pause").catch(() => undefined)
                }
              >
                {golden.paused_at ? <Play size={15} /> : <Pause size={15} />}
                {golden.paused_at ? tr("Tiếp tục", "Resume") : tr("Tạm dừng", "Pause")}
              </button>
              <button type="button" className="text-link" onClick={() => setConfirmStop(true)}>
                <Square size={14} /> {tr("Kết thúc sớm", "End early")}
              </button>
            </div>
          ) : (
            <div className="gf-confirm" role="group" aria-label={tr("Xác nhận kết thúc sớm", "Confirm ending early")}>
              <p>
                {tr(
                  "Kết thúc sớm? Em vẫn tự đánh giá được, và phiên được ghi là dừng sớm.",
                  "End early? You can still assess yourself; the session is recorded as ended early.",
                )}
              </p>
              <div className="button-row">
                <button type="button" className="button secondary" onClick={() => setConfirmStop(false)}>
                  {tr("Làm tiếp", "Keep going")}
                </button>
                <button
                  type="button"
                  className="button primary"
                  onClick={() => {
                    setConfirmStop(false);
                    void buddy.cancelFocus().catch(() => undefined);
                  }}
                >
                  {tr("Kết thúc và tự đánh giá", "End and assess")}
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

  return (
    <div className="gf-page">
      {/* Proper landscape editorial hero; original vertical poster preserved separately via lightbox */}
      <header className="gf-hero-banner">
        <img
          className="gf-hero-photo"
          {...campaignImgProps("popcorn-brain-keyvisual.webp", "(max-width: 1240px) 100vw, 1200px")}
          fetchPriority="high"
          style={{ objectPosition: "75% 50%" }}
          alt={tr(
            "Ba học sinh làm bài trên giấy, điện thoại úp vào khay",
            "Three students working on paper, their phones face-down in a tray",
          )}
          decoding="async"
        />
        <div className="gf-hero-scrim" aria-hidden="true" />
        <div className="gf-hero-content">
          <span className="gf-hero-kicker">
            <Sparkles size={14} aria-hidden="true" />
            {tr("CAN THIỆP CHÍNH · POPCORN BRAIN RESET", "CORE INTERVENTION · POPCORN BRAIN RESET")}
          </span>
          <h1>{tr("20 phút tập trung vàng", "Golden 20-minute focus")}</h1>
          <p className="gf-hero-lead">
            {tr(
              "Một nhiệm vụ vừa sức trên giấy, 20 phút cất thiết bị khỏi tầm mắt, tự đối chiếu trung thực sau khi xong.",
              "One right-sized paper task, 20 device-free minutes, and an honest self-check afterwards.",
            )}
          </p>
          <div className="gf-hero-actions">
            <button type="button" className="button primary gf-hero-cta" onClick={jumpToStage}>
              <Play size={15} aria-hidden="true" />
              {stage === "choose"
                ? tr("Bắt đầu phiên 20 phút", "Start 20-minute session")
                : tr("Tiếp tục bước hiện tại", "Continue current step")}
              <ArrowDown size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="gf-poster-btn"
              onClick={() => setPosterOpen(true)}
            >
              <ImageIcon size={15} aria-hidden="true" />
              {tr("Xem áp phích gốc", "View original poster")}
            </button>
          </div>
        </div>
      </header>

      {stepper}

      {otherActive && (
        <p className="inline-notice" role="status">
          {tr("Em đang có một phiên tập trung khác.", "You already have another focus session running.")}{" "}
          {freeTimer ? (
            <Link className="inline-link" to="/tap-trung">
              {tr("Mở Giờ tập trung", "Open the focus timer")}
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
              {tr("Kết thúc phiên đó", "End that session")}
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
              <Gauge size={19} aria-hidden="true" /> {tr("Bước 1 · Nhận nhiệm vụ", "Step 1 · Get a task")}
            </h2>
            <p className="gf-basis">
              {scoreDate
                ? tr(`Dữ liệu Popcorn Brain (${scoreDate})`, `Popcorn Brain (${scoreDate})`)
                : weak.length
                  ? tr("Đang dùng bản nháp Popcorn Brain", "Using Popcorn Brain draft")
                  : tr("Chưa tự đánh giá Popcorn Brain", "No Popcorn Brain self-check yet")}
              {journalSummary && journalSummary.entries > 0 && (
                <>
                  {" · "}
                  <span className="gf-journal-pill">
                    <BookOpen size={13} aria-hidden="true" />
                    {tr(
                      `Nhật ký 7 ngày: ${journalSummary.entries} lượt · ${journalSummary.entertainmentShare}% giải trí`,
                      `7-day journal: ${journalSummary.entries} logs · ${journalSummary.entertainmentShare}% entertainment`,
                    )}
                  </span>
                </>
              )}
              {" · "}
              <Link className="inline-link" to="/nghien-cuu">
                {tr("Cập nhật hồ sơ", "Update profile")}
              </Link>
            </p>
          </div>

          {/* Intuitive Grade + Energy selection controls (no dry questionnaire feel) */}
          <div className="gf-controls">
            <div className="gf-control-group">
              <span className="gf-control-label" id="gf-grade-label">
                {tr("Khối lớp", "Grade")}
              </span>
              <div className="gf-grade-pills" role="group" aria-labelledby="gf-grade-label">
                <button
                  type="button"
                  className={flow.grade === null ? "active" : ""}
                  aria-pressed={flow.grade === null}
                  onClick={() => setFlow((f) => ({ ...f, grade: null, taskId: null, ai: null }))}
                >
                  {tr("Tất cả", "All")}
                </button>
                {[6, 7, 8, 9].map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={flow.grade === g ? "active" : ""}
                    aria-pressed={flow.grade === g}
                    onClick={() => setFlow((f) => ({ ...f, grade: g, taskId: null, ai: null }))}
                  >
                    {tr(`Lớp ${g}`, `Grade ${g}`)}
                  </button>
                ))}
              </div>
            </div>

            <fieldset className="gf-energy">
              <legend>{tr("Năng lượng lúc này", "Energy right now")}</legend>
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
                      <strong>{tr(ENERGY_NAMES[e].vi, ENERGY_NAMES[e].en)}</strong>
                      <small>{pair(ENERGY_HINTS[e])}</small>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          {/* Featured recommended / selected task card with distinct visual identity */}
          {task && entry && taskIdentity && (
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
                        {task.id !== recommendedId
                          ? tr("Em tự chọn", "Your choice")
                          : aiTask
                            ? tr("AI gợi ý", "AI suggestion")
                            : tr("Gợi ý theo quy tắc", "Rule-based suggestion")}
                      </span>
                    </span>
                    <span className="gf-meta-sep" aria-hidden="true">·</span>
                    <span className="gf-meta-type">{tr(taskIdentity.tagVi, taskIdentity.tagEn)}</span>
                    <span className="gf-meta-sep" aria-hidden="true">·</span>
                    <span className={`gf-meta-source ${task.reviewed ? "approved" : "practice"}`}>
                      {task.reviewed
                        ? tr("Nghiên cứu đã duyệt", "Approved research task")
                        : tr("Luyện tập bổ trợ · chờ duyệt", "Practice task · unreviewed")}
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
                      {tr("Độ khó", "Difficulty")}{" "}
                      <strong>{task.difficulty}/3</strong>
                    </span>
                    {" · "}
                    <span>
                      {tr("Chuẩn bị", "You need")}: {textOf(task.materials)}
                    </span>
                  </p>

                  {/* Collapsed by default for students; full judge explanation on expand */}
                  <details className="gf-why">
                    <summary>
                      <span>{tr("Vì sao gợi ý nhiệm vụ này?", "Why this task?")}</span>
                      <span className="gf-score-chip">
                        {tr("Điểm quy tắc", "Rule score")}: {entry.score}
                      </span>
                    </summary>
                    <ul>
                      {level.reasons.map((r) => (
                        <li key={r.code}>
                          <span className="gf-points zero">·</span>
                          {tr(r.vi, r.en)}
                        </li>
                      ))}
                      {entry.reasons.map((r) => (
                        <li key={r.code}>
                          <span className={`gf-points${r.points < 0 ? " minus" : ""}`}>
                            {r.points > 0 ? `+${r.points}` : r.points}
                          </span>
                          {tr(r.vi, r.en)}
                        </li>
                      ))}
                    </ul>
                    <p className="gf-total">
                      {tr("Tổng điểm theo quy tắc", "Rule score")}: <strong>{entry.score}</strong>
                      {flow.grade &&
                        ` · ${tr(`chỉ gồm nhiệm vụ cho lớp ${flow.grade}`, `grade ${flow.grade} tasks only`)}`}
                    </p>
                  </details>

                  <div className="button-row gf-pick-actions">
                    <button
                      type="button"
                      className="button primary"
                      onClick={() => setFlow((f) => ({ ...f, taskId: task.id, stage: "prepare" }))}
                    >
                      {tr("Chọn nhiệm vụ này", "Choose this task")}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Compact, recognizable "Cứu trợ tập trung" AI Coach card */}
          <div className="gf-coach" aria-labelledby="gf-coach-title">
            <div className="gf-coach-head">
              <div className="gf-coach-id">
                <span className="gf-coach-avatar" aria-hidden="true">
                  <Bot size={19} />
                </span>
                <div>
                  <h3 id="gf-coach-title">{tr("Cứu trợ tập trung · Trợ lý AI", "Focus Rescue · AI Coach")}</h3>
                  <p>
                    {tr(
                      "Nhập môn học em muốn luyện rồi nhờ AI chọn trong 6 nhiệm vụ phù hợp nhất.",
                      "Add a subject you want to study and let the coach pick among the top 6 rule-matched tasks.",
                    )}
                  </p>
                </div>
              </div>
              <span className={`gf-coach-status ${coachOnline ? "online" : "offline"}`}>
                {coachOnline ? tr("Sẵn sàng", "Ready") : tr("Ngoại tuyến", "Offline")}
              </span>
            </div>

            <div className="gf-coach-bar">
              <div className="gf-coach-input-wrap">
                <label className="sr-only" htmlFor="gf-subject-input">
                  {tr("Môn hoặc bài em định học (không bắt buộc)", "Subject or lesson you plan to study (optional)")}
                </label>
                <input
                  id="gf-subject-input"
                  maxLength={80}
                  value={flow.subject}
                  placeholder={tr("Môn hoặc bài học (VD: Ngữ văn, Sang thu)…", "Subject or lesson (e.g. Literature)…")}
                  onChange={(e) => setFlow((f) => ({ ...f, subject: e.target.value }))}
                />
                <div className="gf-subject-chips" role="group" aria-label={tr("Gợi ý môn nhanh", "Quick subject picks")}>
                  {SUBJECT_PRESETS.map(([vi, en]) => {
                    const label = tr(vi, en);
                    const activeChip = flow.subject.trim().toLowerCase() === label.toLowerCase();
                    return (
                      <button
                        key={vi}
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
                {aiBusy ? tr("AI đang chọn…", "AI is choosing…") : tr("Cá nhân hóa bằng AI", "Personalise with AI")}
              </button>
            </div>

            {aiTask && (
              <div className="gf-ai-note" role="status">
                <p>
                  <strong>{tr("Lý do của Cứu trợ tập trung", "Coach's reason")}:</strong> {aiTask.reason}
                </p>
                {aiTask.tip && (
                  <p>
                    <strong>{tr("Mẹo bắt đầu", "Starting tip")}:</strong> {aiTask.tip}
                  </p>
                )}
                <small>
                  {tr(
                    "Do AI tạo, chỉ chọn trong các nhiệm vụ đã lọc bằng quy tắc. Có thể chưa chính xác.",
                    "AI-generated; chooses only among rule-filtered tasks. May be imperfect.",
                  )}
                </small>
              </div>
            )}

            {!coachOnline && (
              <p className="muted gf-coach-offline">
                {tr(
                  "Ngoại tuyến: gợi ý theo quy tắc vẫn hoạt động đầy đủ không cần mạng.",
                  "Offline: rule-based suggestions work fully without a connection.",
                )}
              </p>
            )}
            {aiNote && (
              <p className="form-error" role="status">
                {aiNote}
              </p>
            )}

            <details className="gf-privacy">
              <summary>{tr("AI nhận những gì?", "What does the AI receive?")}</summary>
              <p>
                {tr(
                  "Chỉ lớp, mức năng lượng, tên hai tiêu chí Popcorn Brain thấp nhất, thống kê ẩn danh từ Nhật ký 7 ngày (nếu đã đồng ý tham gia), dạng nhiệm vụ gần đây, môn học em ghi (đã ẩn số điện thoại, email) và 6 nhiệm vụ ứng viên. Không gửi mã tham gia, biệt danh hay ghi chú cá nhân.",
                  "Only your grade, energy level, your two lowest Popcorn Brain criteria, anonymous 7-day journal counts (if consented), recent task types, the subject you typed (phone numbers and emails hidden) and 6 candidate tasks. Never your participant code, nickname or personal notes.",
                )}
              </p>
            </details>
          </div>

          {/* Task browser separating approved research scenarios vs unreviewed practice tasks */}
          <div className="gf-others">
            <div className="gf-others-head">
              <h3>{tr("Hoặc chọn nhiệm vụ khác", "Or pick another task")}</h3>
              <div className="gf-source-tabs" role="tablist" aria-label={tr("Lọc theo nguồn nhiệm vụ", "Filter by task source")}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceFilter === "all"}
                  className={sourceFilter === "all" ? "active" : ""}
                  onClick={() => setSourceFilter("all")}
                >
                  {tr(`Tất cả (${ranked.length})`, `All (${ranked.length})`)}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceFilter === "approved"}
                  className={sourceFilter === "approved" ? "active" : ""}
                  onClick={() => setSourceFilter("approved")}
                >
                  {tr(`Nghiên cứu đã duyệt (${approvedCount})`, `Approved research (${approvedCount})`)}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceFilter === "practice"}
                  className={sourceFilter === "practice" ? "active" : ""}
                  onClick={() => setSourceFilter("practice")}
                >
                  {tr(`Luyện tập bổ trợ (${practiceCount})`, `Practice bank (${practiceCount})`)}
                </button>
              </div>
            </div>

            <div className="gf-type-filters" role="group" aria-label={tr("Lọc theo dạng nhiệm vụ", "Filter by task category")}>
              <button
                type="button"
                className={typeFilter === "all" ? "active" : ""}
                aria-pressed={typeFilter === "all"}
                onClick={() => setTypeFilter("all")}
              >
                {tr("Mọi dạng", "All types")}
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
                  {tr("Bộ nhiệm vụ nghiên cứu đã duyệt", "Approved research-team tasks")}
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
                  {tr("Kho bài luyện tập bổ trợ · chờ nhóm nghiên cứu duyệt", "Supplementary practice tasks · awaiting review")}
                </h4>
                <ul>
                  {practiceOthers.map((r) => (
                    <TaskOptionCard key={r.task.id} ranked={r} onChoose={choose} />
                  ))}
                </ul>
              </div>
            )}

            {filteredOthers.length === 0 && (
              <p className="muted">{tr("Không còn nhiệm vụ khác trong bộ lọc này.", "No other tasks match this filter.")}</p>
            )}

            {sourceFilter === "all" && typeFilter === "all" && ranked.length > 7 && (
              <button
                type="button"
                className="text-link"
                onClick={() => setShowAll((v) => !v)}
                aria-expanded={showAll}
              >
                <ChevronDown size={14} />{" "}
                {showAll
                  ? tr("Thu gọn", "Show fewer")
                  : tr(`Xem tất cả ${ranked.length} nhiệm vụ`, `Show all ${ranked.length} tasks`)}
              </button>
            )}
          </div>
        </section>
      )}

      {stage === "prepare" && task && taskIdentity && (
        <section className="card gf-card" id={GOLDEN_CURRENT_STEP_ID} ref={stageCardRef} aria-labelledby="gf-prepare">
          <h2 id="gf-prepare" tabIndex={-1}>
            <BellOff size={19} aria-hidden="true" />{" "}
            {tr("Bước 2 · Bật Không làm phiền", "Step 2 · Turn on Do Not Disturb")}
          </h2>

          <article
            className="gf-print"
            style={{ "--task-accent": taskIdentity.accent, "--task-tint": taskIdentity.tint } as CSSProperties}
          >
            <div className="gf-print-head">
              <TaskCategoryIllustration type={task.type} compact />
              <div>
                <span className="gf-meta">
                  {textOf(TASK_TYPES[task.type])} · {tr("độ khó", "difficulty")} {task.difficulty}/3 · 20{" "}
                  {tr("phút", "min")}
                </span>
                <h3>{textOf(task.title)}</h3>
              </div>
            </div>
            <p>
              <strong>{tr("Chuẩn bị", "You need")}:</strong> {textOf(task.materials)}
            </p>
            <ol>
              {task.steps.map((s, i) => (
                <li key={i}>{textOf(s)}</li>
              ))}
            </ol>
            <p>
              <strong>{tr("Tự kiểm tra", "Check yourself")}:</strong> {textOf(task.check)}
            </p>
          </article>

          <div className="button-row">
            <button type="button" className="button secondary" onClick={() => window.print()}>
              <Printer size={15} /> {tr("In nhiệm vụ", "Print the task")}
            </button>
            <button
              type="button"
              className="text-link"
              onClick={() => setFlow((f) => ({ ...f, stage: "choose", checks: [] }))}
            >
              <RotateCcw size={14} /> {tr("Đổi nhiệm vụ", "Change task")}
            </button>
          </div>

          {/* Device-specific Do Not Disturb guide */}
          <div className="gf-dnd">
            <div className="gf-dnd-head">
              <h3>{tr("Bật Không làm phiền theo thiết bị của em", "Turn on Do Not Disturb on your device")}</h3>
              <div className="gf-dnd-tabs" role="tablist" aria-label={tr("Chọn thiết bị", "Choose your device")}>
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
                      <span className="gf-device-here">{tr("Máy này", "This device")}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
            <ol className="gf-dnd-steps">
              {(english ? activeDnd.stepsEn : activeDnd.stepsVi).map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            <p className="muted gf-dnd-tip">{english ? activeDnd.tipEn : activeDnd.tipVi}</p>
          </div>

          <fieldset className="gf-checks">
            <legend>{tr("Trước khi bắt đầu", "Before you start")}</legend>
            <div className={`gf-readiness${flow.checks.length === CHECKLIST.length ? " ready" : ""}`}>
              <div className="gf-readiness-row">
                <span>
                  {flow.checks.length === CHECKLIST.length
                    ? tr("Đã sẵn sàng cất thiết bị và bắt đầu!", "Ready to put devices away and begin!")
                    : tr("Hoàn thành đủ 4 bước ngắt nhiễu để mở khóa đồng hồ", "Complete all 4 disconnect steps to unlock the timer")}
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
                {pair(CHECK_TEXT[id])}
              </label>
            ))}
          </fieldset>

          <button
            type="button"
            className="button primary gf-start"
            disabled={flow.checks.length < CHECKLIST.length || !!otherActive || buddy.loading}
            onClick={() => void start(task)}
          >
            <Timer size={16} /> {tr("Bắt đầu 20 phút", "Start 20 minutes")}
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
            <ClipboardCheck size={19} aria-hidden="true" /> {tr("Bước 5 · Phản hồi", "Step 5 · Feedback")}
          </h2>

          <Summary
            session={ended}
            completion={flow.evaluation.completion}
            distractions={flow.evaluation.distractions}
            focusRating={flow.evaluation.focusRating}
          />

          {flow.history.length >= 2 && <RecentTrend history={flow.history} />}

          {(() => {
            const m = measure(ended);
            const fb = ruleFeedback(task, flow.evaluation, m);
            return (
              <>
                <div className="gf-feedback">
                  <h3>
                    <span>{tr("Phản hồi theo quy tắc", "Rule-based feedback")}</span>{" "}
                    <small>{tr("không dùng AI", "no AI")}</small>
                  </h3>
                  <div className="gf-feedback-cols">
                    <div>
                      <h4>{tr("Em đã làm tốt", "What went well")}</h4>
                      <ul>
                        {fb.went.length ? (
                          fb.went.map((l, i) => <FeedbackLine key={i} line={l} />)
                        ) : (
                          <li>{tr("Em đã thử, và đó là bước đầu.", "You tried, and that is the first step.")}</li>
                        )}
                      </ul>
                    </div>
                    <div>
                      <h4>{tr("Lần sau thử", "Next time")}</h4>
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
                        {tr(
                          "Tự chấm theo tiêu chí ở 20 phút thử thách",
                          "Score yourself with the criteria in 20-minute challenges",
                        )}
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
                          {tr("Góp ý từ Cứu trợ tập trung", "Feedback from Focus Rescue")}{" "}
                          <small>{tr("không bắt buộc", "optional")}</small>
                        </h3>
                      </div>
                    </div>
                  </div>
                  {flow.aiFeedback ? (
                    <>
                      <Answer text={flow.aiFeedback} lang={english ? "en" : "vi"} />
                      <small className="muted">
                        {tr(
                          "Do AI tạo, chỉ để tham khảo. Thầy cô và em mới là người đánh giá.",
                          "AI-generated, for reference only. You and your teacher do the assessing.",
                        )}
                      </small>
                    </>
                  ) : (
                    <>
                      <p className="muted">
                        {tr(
                          "AI chỉ nhận tên nhiệm vụ, số liệu của phiên và ghi chú ngắn của em (đã ẩn số điện thoại, email).",
                          "The AI receives only the task name, the session numbers and your short note (phone numbers and emails hidden).",
                        )}
                      </p>
                      <button
                        type="button"
                        className="button secondary"
                        disabled={aiBusy || !coachOnline}
                        onClick={() => void aiFeedback(task, m)}
                      >
                        <Bot size={15} />{" "}
                        {aiBusy ? tr("AI đang viết…", "AI is writing…") : tr("Nhận góp ý từ AI", "Get AI feedback")}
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
                  {tr("Đã lưu vào hồ sơ nghiên cứu với mã", "Saved to your research record under code")}{" "}
                  <strong>{research.participant}</strong>.{" "}
                  <Link className="inline-link" to="/nghien-cuu">
                    {tr("Xem hồ sơ", "View record")}
                  </Link>
                </>
              ) : (
                tr("Phiên này chưa được lưu vào hồ sơ nghiên cứu.", "This session was not saved to the research record.")
              )
            ) : (
              <>
                {tr(
                  "Phiên này không được lưu vào hồ sơ nghiên cứu vì em chưa tham gia.",
                  "This session is not in the research record because you have not joined.",
                )}{" "}
                <Link className="inline-link" to="/nghien-cuu">
                  {tr("Tìm hiểu", "Learn more")}
                </Link>
              </>
            )}
          </p>

          <button type="button" className="button primary" onClick={restart}>
            <RotateCcw size={15} /> {tr("Phiên mới", "New session")}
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
          aria-label={tr("Áp phích gốc 20 phút tập trung vàng", "Original Golden 20-minute focus poster")}
          onClick={() => setPosterOpen(false)}
        >
          <div className="gf-poster-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="gf-poster-dialog-head">
              <strong>{tr("Áp phích gốc · 20 phút tập trung vàng", "Original poster · Golden 20-minute focus")}</strong>
              <button
                type="button"
                className="icon-button"
                aria-label={tr("Đóng áp phích", "Close poster")}
                onClick={() => setPosterOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <img
              {...campaignImgProps("poster-20min-golden.jpg", "(max-width: 640px) 80vw, 360px")}
              loading="lazy"
              alt={tr(
                "Áp phích gốc 20 phút tập trung vàng của Trường THCS Đồng Giao",
                "Original Golden 20-minute focus poster from Dong Giao Secondary School",
              )}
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
            {textOf(TASK_TYPES[ranked.task.type])} · {tr("độ khó", "difficulty")} {ranked.task.difficulty}/3
          </small>
        </span>
      </button>
    </li>
  );
}

function FeedbackLine({ line }: { line: Line }) {
  return (
    <li>
      <span className={`gf-basis-tag ${line.basis}`}>{pair(BASIS[line.basis])}</span> {tr(line.vi, line.en)}
    </li>
  );
}

function Summary({
  session,
  completion,
  distractions,
  focusRating,
}: {
  session: FocusSession;
  completion: Completion;
  distractions: number;
  focusRating: number;
}) {
  const m = measure(session);
  const timerPct = Math.min(100, Math.round((m.focusedMinutes / Math.max(1, m.plannedMinutes)) * 100));
  const ratingPct = Math.round((focusRating / 5) * 100);
  return (
    <div className="gf-evidence">
      <div className="gf-evidence-group measured">
        <div className="gf-evidence-head">
          <span className="gf-basis-tag measured">{tr("Đo bằng đồng hồ", "Timer measured")}</span>
          <small>
            {tr(
              "Chỉ ghi nhận thời gian đồng hồ chạy, không chứng minh mức độ tập trung.",
              "Records elapsed timer duration only — does not prove concentration.",
            )}
          </small>
        </div>
        <dl className="gf-summary">
          <div className="measured">
            <dt>{tr("Đo được · phút đồng hồ chạy", "Measured · timer minutes")}</dt>
            <dd>
              {m.focusedMinutes}/{m.plannedMinutes}
              {m.endedEarly ? tr(" (dừng sớm)", " (ended early)") : ""}
            </dd>
            <div className="gf-meter" aria-hidden="true">
              <span style={{ width: `${timerPct}%` }} />
            </div>
          </div>
          <div className="measured">
            <dt>{tr("Đo được · phút tạm dừng", "Measured · paused minutes")}</dt>
            <dd>{m.pausedMinutes}</dd>
          </div>
        </dl>
      </div>

      <div className="gf-evidence-group self-report">
        <div className="gf-evidence-head">
          <span className="gf-basis-tag self-report">{tr("Học sinh tự báo cáo", "Student self-report")}</span>
          <small>
            {tr(
              "Đánh giá chủ quan của em sau khi làm bài trên giấy.",
              "Your own reflection after working on paper.",
            )}
          </small>
        </div>
        <dl className="gf-summary">
          <div>
            <dt>{tr("Tự báo cáo · hoàn thành", "Self-report · completion")}</dt>
            <dd>{pair(COMPLETIONS[completion])}</dd>
          </div>
          <div>
            <dt>{tr("Tự báo cáo · lần xao nhãng", "Self-report · distractions")}</dt>
            <dd>{distractions}</dd>
          </div>
          <div>
            <dt>{tr("Tự báo cáo · mức tập trung", "Self-report · focus")}</dt>
            <dd>{focusRating}/5</dd>
            <div className="gf-meter self" aria-hidden="true">
              <span style={{ width: `${ratingPct}%` }} />
            </div>
          </div>
        </dl>
      </div>
    </div>
  );
}

function RecentTrend({ history }: { history: Flow["history"] }) {
  const recent = history.slice(-5);
  return (
    <div className="gf-trend" aria-label={tr("Xu hướng các phiên gần đây trên thiết bị này", "Recent sessions on this device")}>
      <div className="gf-trend-head">
        <strong>{tr(`Nhịp ${recent.length} phiên gần nhất`, `Last ${recent.length} sessions`)}</strong>
        <small>
          {tr("So sánh mức tự chấm (1–5) và trạng thái hoàn thành", "Self-rated focus (1–5) alongside completion status")}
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
              #{idx + 1} · {item.endedEarly ? tr("dừng sớm", "early") : pair(COMPLETIONS[item.completion])}
            </small>
          </div>
        ))}
      </div>
    </div>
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
        <ClipboardCheck size={19} aria-hidden="true" /> {tr("Bước 4 · Tự đánh giá", "Step 4 · Self-assessment")}
      </h2>
      <p className="muted">{textOf(task.title)}</p>
      <dl className="gf-summary">
        <div className="measured">
          <dt>{tr("Đo được · phút đồng hồ chạy", "Measured · timer minutes")}</dt>
          <dd>
            {m.focusedMinutes}/{m.plannedMinutes}
            {m.endedEarly ? tr(" (dừng sớm)", " (ended early)") : ""}
          </dd>
        </div>
        <div className="measured">
          <dt>{tr("Đo được · phút tạm dừng", "Measured · paused minutes")}</dt>
          <dd>{m.pausedMinutes}</dd>
        </div>
      </dl>
      <p className="muted gf-honest-note">
        {tr(
          "Thời gian trên chỉ cho biết đồng hồ đã chạy bao lâu. Câu trả lời dưới đây mới phản ánh trải nghiệm tập trung thực tế của em.",
          "The timer only shows how long the clock ran. Your answers below reflect your actual focus experience.",
        )}
      </p>
      <form
        className="gf-eval"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <fieldset>
          <legend>{tr("Em hoàn thành nhiệm vụ đến đâu?", "How much of the task did you finish?")}</legend>
          <div className="gf-choice">
            {(Object.keys(COMPLETIONS) as Completion[]).map((c) => (
              <label key={c} className={ev.completion === c ? "active" : ""}>
                <input
                  type="radio"
                  name="gf-completion"
                  checked={ev.completion === c}
                  onChange={() => set({ completion: c })}
                />
                {pair(COMPLETIONS[c])}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="gf-count">
          {tr(
            "Số lần em bị xao nhãng (nghĩ việc khác, muốn xem máy…)",
            "Times you got distracted (other thoughts, wanting to check a device…)",
          )}
          <span>
            <button
              type="button"
              className="icon-button"
              aria-label={tr("Bớt một lần", "One fewer")}
              onClick={() => set({ distractions: Math.max(0, ev.distractions - 1) })}
            >
              −
            </button>
            <input
              type="number"
              min={0}
              max={99}
              inputMode="numeric"
              value={ev.distractions}
              onChange={(e) => {
                const n = Math.floor(Number(e.target.value));
                set({ distractions: Number.isFinite(n) ? Math.min(99, Math.max(0, n)) : 0 });
              }}
            />
            <button
              type="button"
              className="icon-button"
              aria-label={tr("Thêm một lần", "One more")}
              onClick={() => set({ distractions: Math.min(99, ev.distractions + 1) })}
            >
              +
            </button>
          </span>
        </label>
        <fieldset>
          <legend>
            {tr(
              "Em tự chấm mức tập trung (1 = rất khó tập trung, 5 = rất tập trung)",
              "Rate your focus (1 = hard to focus, 5 = fully focused)",
            )}
          </legend>
          <div className="footprint-stars" role="group" aria-label={tr("Mức tập trung từ 1 đến 5", "Focus from 1 to 5")}>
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
          {tr("Em học được gì, còn vướng ở đâu? (không bắt buộc)", "What did you learn, where are you stuck? (optional)")}
          <textarea
            maxLength={240}
            rows={3}
            value={ev.reflection}
            onChange={(e) => set({ reflection: e.target.value })}
          />
          <small className="muted">
            {tr(
              "Chỉ dùng khi em nhờ AI góp ý. Không lưu vào hồ sơ nghiên cứu.",
              "Used only if you ask the AI for feedback. Not saved in the research record.",
            )}
          </small>
        </label>
        <div className="button-row">
          <button type="submit" className="button primary">
            {tr("Xem phản hồi", "See feedback")}
          </button>
          <button type="button" className="text-link" onClick={onSkip}>
            {tr("Bỏ qua phiên này", "Skip this session")}
          </button>
        </div>
      </form>
    </section>
  );
}
