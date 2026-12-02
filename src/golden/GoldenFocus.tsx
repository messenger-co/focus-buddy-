import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  BellOff,
  Bot,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Gauge,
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
} from "lucide-react";
import { apiConfigured } from "../cloud";
import { vietnamDay, type FocusSession, type useBuddy } from "../state";
import { clockText, elapsedMs, faceMs, MINUTE } from "../focus3/model";
import { english, tr } from "../foundation/language";
import { campaignUrl } from "../foundation/campaignMedia";
import { Answer } from "../ai3/Answer";
import { COMPLETIONS } from "../research/Journal7";
import { addGolden, readDraftScores, setGoldenFeedback, type Completion } from "../research/store";
import { useResearch } from "../research/useResearch";
import { askAi, feedbackPrompt, parsePick, recommendationPrompt } from "./aiCoach";
import { ruleFeedback, type Line, type Measured } from "./feedback";
import { CHECKLIST, GOLDEN_PREFIX, newFlow, readFlow, writeFlow, type CheckId, type Flow, type Stage } from "./flow";
import { ENERGY_NAMES, rankTasks, targetLevel, weakest, type Energy } from "./select";
import { findTask, TASK_TYPES, textOf, type FocusTask } from "./taskBank";
import "./golden.css";

type Buddy = ReturnType<typeof useBuddy>;
const STEPS: { id: Stage; vi: string; en: string; time: [string, string] }[] = [
  { id: "choose", vi: "Nhận nhiệm vụ", en: "Get a task", time: ["1–2 phút", "1–2 min"] },
  { id: "prepare", vi: "Không làm phiền", en: "Do Not Disturb", time: ["1 phút", "1 min"] },
  { id: "work", vi: "Làm việc ngoại tuyến", en: "Offline work", time: ["20 phút", "20 min"] },
  { id: "evaluate", vi: "Tự đánh giá", en: "Self-assessment", time: ["1 phút", "1 min"] },
  { id: "feedback", vi: "Phản hồi", en: "Feedback", time: ["1 phút", "1 min"] },
];
const CHECK_TEXT: Record<CheckId, [string, string]> = {
  dnd: ["Đã bật Không làm phiền hoặc tắt âm thông báo.", "Do Not Disturb is on, or notifications are muted."],
  away: ["Điện thoại, máy tính bảng để ngoài tầm mắt (úp xuống hoặc ở phòng khác).", "Phone and tablet are out of sight (face down or in another room)."],
  materials: ["Đã chuẩn bị đủ đồ dùng ghi ở trên.", "The materials listed above are ready."],
  copied: ["Đã đọc kỹ các bước, hoặc chép/in ra giấy.", "I have read the steps carefully, or copied/printed them."],
};
const DND_GUIDE: [string, string, string][] = [
  ["iPhone / iPad", "Mở Trung tâm điều khiển → Tập trung → Không làm phiền.", "Open Control Centre → Focus → Do Not Disturb."],
  ["Android", "Vuốt xuống từ cạnh trên màn hình → Không làm phiền (tên có thể khác tùy hãng máy).", "Swipe down from the top of the screen → Do Not Disturb (the name may differ by brand)."],
  ["Windows 11", "Cài đặt → Hệ thống → Thông báo → bật Không làm phiền.", "Settings → System → Notifications → turn on Do not disturb."],
  ["macOS", "Trung tâm điều khiển → Tập trung → Không làm phiền.", "Control Centre → Focus → Do Not Disturb."],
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

/** "20 phút tập trung vàng": task → Do Not Disturb → 20 min offline → self-assessment → feedback. */
export default function GoldenFocus({ buddy, now }: { buddy: Buddy; now: number }) {
  const [flow, setFlowState] = useState<Flow>(readFlow);
  const [research, updateResearch] = useResearch();
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState("");
  const [notice, setNotice] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const request = useRef<AbortController | null>(null);
  const setFlow = (change: (old: Flow) => Flow) =>
    setFlowState((old) => {
      const next = change(old);
      writeFlow(next);
      return next;
    });
  useEffect(() => () => request.current?.abort(), []);

  const sessions = buddy.progress.focus_sessions;
  const active = sessions.find((s) => s.status === "active");
  const golden = active?.task_id?.startsWith(GOLDEN_PREFIX) ? active : undefined;
  const otherActive = active && !golden ? active : undefined;
  const ended = flow.sessionId ? sessions.find((s) => s.id === flow.sessionId && s.status !== "active") : undefined;

  // Keep the stage in step with the timer, which lives in the app's progress.
  useEffect(() => {
    if (buddy.loading) return;
    if (golden) {
      const id = golden.task_id!.slice(GOLDEN_PREFIX.length);
      if (flow.stage !== "work" || flow.sessionId !== golden.id)
        setFlow((f) => ({ ...f, stage: "work", sessionId: golden.id, taskId: findTask(id)?.id ?? f.taskId }));
    } else if (flow.stage === "work") {
      setFlow((f) => (ended ? { ...f, stage: "evaluate" } : { ...f, stage: f.taskId ? "prepare" : "choose", sessionId: null }));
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
  const ranked = useMemo(
    () => rankTasks({ grade: flow.grade, energy: flow.energy, scores, history: flow.history }),
    [flow.grade, flow.energy, flow.history, JSON.stringify(scores)],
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

  // Other choices: the best task of each type first, for variety.
  const others = useMemo(() => {
    const rest = ranked.filter((r) => r.task.id !== task?.id);
    if (showAll) return rest;
    const types = new Set<string>();
    return rest.filter((r) => !types.has(r.task.type) && types.add(r.task.type)).slice(0, 5);
  }, [ranked, task?.id, showAll]);

  const choose = (id: string) =>
    setFlow((f) => ({ ...f, taskId: id, selectedBy: id === recommendedId ? "recommended" : "student" }));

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
            candidates,
          },
          english,
        ),
        { mode: "planner", language: english ? "en" : "vi" },
        { signal: controller.signal },
      );
      const result = parsePick(reply, candidates.map((c) => c.task.id));
      if (!result) {
        setAiNote(tr("AI trả lời chưa đúng định dạng. Đang dùng gợi ý theo quy tắc.", "The AI reply was not usable. Using the rule-based suggestion."));
        return;
      }
      setFlow((f) => ({ ...f, ai: result, taskId: result.taskId, selectedBy: "recommended" }));
    } catch (reason) {
      if (controller.signal.aborted && request.current !== controller) return;
      setAiNote(
        controller.signal.aborted
          ? tr("AI phản hồi quá lâu. Đang dùng gợi ý theo quy tắc.", "The AI took too long. Using the rule-based suggestion.")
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
          ? tr("AI phản hồi quá lâu. Phản hồi theo quy tắc ở trên vẫn đầy đủ.", "The AI took too long. The rule-based feedback above is complete.")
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
        { taskId: t.id, taskType: t.type, completion: ev.completion, focusRating: ev.focusRating, endedEarly: m.endedEarly },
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
          <li key={s.id} className={i === current ? "current" : i < current ? "done" : ""} aria-current={i === current ? "step" : undefined}>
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

  if (golden) {
    const zenTask = findTask(golden.task_id!.slice(GOLDEN_PREFIX.length));
    const left = faceMs(golden, now);
    const total = (golden.minutes ?? 20) * MINUTE;
    const done = Math.min(1, Math.max(0, 1 - left / total));
    return (
      <div className="gf-zen" role="region" aria-label={tr("Phiên 20 phút tập trung vàng", "Golden 20-minute session")}>
        <div className="gf-zen-inner">
          <span className="section-kicker">{tr("BƯỚC 3 · 20 PHÚT NGOẠI TUYẾN", "STEP 3 · 20 MINUTES OFFLINE")}</span>
          <div
            className="gf-clock"
            role="timer"
            aria-label={tr(`Còn ${clockText(left)}`, `${clockText(left)} left`)}
            style={{ "--done": `${done * 360}deg` } as CSSProperties}
          >
            <span>{clockText(left)}</span>
            <small>{golden.paused_at ? tr("Đang tạm dừng", "Paused") : tr("còn lại", "left")}</small>
          </div>
          <h1 id="gf-zen-title" tabIndex={-1}>{zenTask ? textOf(zenTask.title) : golden.goal || tr("Nhiệm vụ 20 phút", "20-minute task")}</h1>
          <p className="gf-zen-note">
            {tr(
              "Đặt thiết bị xuống và làm trên giấy. Đồng hồ vẫn chạy đúng khi em tắt màn hình hoặc đóng thẻ; mở lại trang này khi hết giờ để tự đánh giá.",
              "Put the device down and work on paper. The timer stays accurate if you turn off the screen or close the tab; come back when time is up to assess yourself.",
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
                onClick={() => void buddy.changeFocus(golden.id, golden.paused_at ? "resume" : "pause").catch(() => undefined)}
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
              <p>{tr("Kết thúc sớm? Em vẫn tự đánh giá được, và phiên được ghi là dừng sớm.", "End early? You can still assess yourself; the session is recorded as ended early.")}</p>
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

  return (
    <div className="gf-page">
      <header className="gf-hero">
        <div>
          <span className="section-kicker">
            <Sparkles size={14} /> {tr("CAN THIỆP CHÍNH · POPCORN BRAIN RESET", "CORE INTERVENTION · POPCORN BRAIN RESET")}
          </span>
          <h1>{tr("20 phút tập trung vàng", "Golden 20-minute focus")}</h1>
          <p>
            {tr(
              "Nhận một nhiệm vụ vừa sức, bật Không làm phiền, làm 20 phút trên giấy không dùng thiết bị, rồi tự đánh giá và nhận phản hồi.",
              "Get a task that fits you, turn on Do Not Disturb, work 20 minutes on paper without devices, then assess yourself and get feedback.",
            )}
          </p>
        </div>
        <img
          src={campaignUrl("poster-20min-golden.jpg")}
          alt={tr("Áp phích 20 phút tập trung vàng", "Golden 20-minute focus poster")}
          loading="lazy"
        />
      </header>
      {stepper}
      {otherActive && (
        <p className="inline-notice" role="status">
          {tr("Em đang có một phiên tập trung khác.", "You already have another focus session running.")}{" "}
          <Link className="inline-link" to="/tap-trung">{tr("Mở Giờ tập trung", "Open the focus timer")}</Link>
        </p>
      )}
      {notice && <p className="form-error" role="alert">{notice}</p>}

      {stage === "choose" && (
        <section className="card gf-card" aria-labelledby="gf-choose">
          <h2 id="gf-choose" tabIndex={-1}><Gauge size={19} /> {tr("Bước 1 · Nhận nhiệm vụ", "Step 1 · Get a task")}</h2>
          <p className="gf-byline">
            <Bot size={15} aria-hidden="true" />
            {tr(
              "Cứu trợ tập trung, trợ lý chọn nhiệm vụ: gợi ý theo quy tắc giải thích được, chỉ hỏi AI khi em bấm “Cá nhân hóa bằng AI”.",
              "Focus Rescue, the task assistant: suggests with explainable rules and asks the AI only when you press “Personalise with AI”.",
            )}
          </p>
          <div className="gf-form">
            <label>
              {tr("Lớp", "Grade")}
              <select
                value={flow.grade ?? ""}
                onChange={(e) => setFlow((f) => ({ ...f, grade: e.target.value ? Number(e.target.value) : null, taskId: null, ai: null }))}
              >
                <option value="">{tr("Không nêu", "Not given")}</option>
                {[6, 7, 8, 9].map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </label>
            <fieldset className="gf-energy">
              <legend>{tr("Năng lượng lúc này", "Energy right now")}</legend>
              {(Object.keys(ENERGY_NAMES) as Energy[]).map((e) => (
                <label key={e} className={flow.energy === e ? "active" : ""}>
                  <input
                    type="radio"
                    name="gf-energy"
                    checked={flow.energy === e}
                    onChange={() => setFlow((f) => ({ ...f, energy: e, taskId: null, ai: null }))}
                  />
                  {tr(ENERGY_NAMES[e].vi, ENERGY_NAMES[e].en)}
                </label>
              ))}
            </fieldset>
            <label className="wide">
              {tr("Môn hoặc bài em định học (không bắt buộc)", "Subject or lesson you plan to study (optional)")}
              <input
                maxLength={80}
                value={flow.subject}
                placeholder={tr("Ví dụ: Ngữ văn, bài Sang thu", "e.g. Literature, an autumn poem")}
                onChange={(e) => setFlow((f) => ({ ...f, subject: e.target.value }))}
              />
            </label>
          </div>
          <p className="muted gf-basis">
            {scoreDate
              ? tr(`Dựa trên lần tự đánh giá Popcorn Brain ngày ${scoreDate}.`, `Based on your Popcorn Brain self-assessment from ${scoreDate}.`)
              : weak.length
                ? tr("Dựa trên bản nháp tự đánh giá Popcorn Brain trên thiết bị này.", "Based on the Popcorn Brain self-assessment draft on this device.")
                : tr("Chưa có tự đánh giá Popcorn Brain, nên gợi ý chỉ dựa vào năng lượng và các phiên trước.", "No Popcorn Brain self-assessment yet, so suggestions use only your energy and past sessions.")}{" "}
            <Link className="inline-link" to="/nghien-cuu">{tr("Tự đánh giá", "Self-assess")}</Link>
          </p>

          {task && entry && (
            <article className="gf-pick" aria-labelledby="gf-pick-title">
              <div className="gf-pick-head">
                <span className={`gf-badge${aiTask?.taskId === task.id ? " ai" : ""}`}>
                  {aiTask?.taskId === task.id ? <Bot size={13} /> : <ShieldCheck size={13} />}
                  {task.id !== recommendedId
                    ? tr("Em tự chọn", "Your choice")
                    : aiTask
                      ? tr("AI gợi ý", "AI suggestion")
                      : tr("Gợi ý theo quy tắc", "Rule-based suggestion")}
                </span>
                <span className="gf-meta">
                  {textOf(TASK_TYPES[task.type])} · {tr("độ khó", "difficulty")} {task.difficulty}/3
                  {!task.reviewed && ` · ${tr("chờ nhóm nghiên cứu duyệt", "awaiting research team review")}`}
                </span>
              </div>
              <h3 id="gf-pick-title">{textOf(task.title)}</h3>
              <p className="muted">{tr("Chuẩn bị", "You need")}: {textOf(task.materials)}</p>
              {aiTask?.taskId === task.id && (
                <div className="gf-ai-note">
                  <p><strong>{tr("Lý do của AI", "AI's reason")}:</strong> {aiTask.reason}</p>
                  {aiTask.tip && <p><strong>{tr("Mẹo bắt đầu", "Starting tip")}:</strong> {aiTask.tip}</p>}
                  <small>{tr("Do AI tạo, chỉ chọn trong các nhiệm vụ đã lọc bằng quy tắc. Có thể chưa chính xác.", "AI-generated; it can only choose among rule-filtered tasks. It may be imperfect.")}</small>
                </div>
              )}
              <details className="gf-why" open>
                <summary>{tr("Vì sao gợi ý nhiệm vụ này?", "Why this task?")}</summary>
                <ul>
                  {level.reasons.map((r) => (
                    <li key={r.code}><span className="gf-points zero">·</span>{tr(r.vi, r.en)}</li>
                  ))}
                  {entry.reasons.map((r) => (
                    <li key={r.code}>
                      <span className={`gf-points${r.points < 0 ? " minus" : ""}`}>{r.points > 0 ? `+${r.points}` : r.points}</span>
                      {tr(r.vi, r.en)}
                    </li>
                  ))}
                </ul>
                <p className="gf-total">
                  {tr("Tổng điểm theo quy tắc", "Rule score")}: <strong>{entry.score}</strong>
                  {flow.grade && ` · ${tr(`chỉ gồm nhiệm vụ cho lớp ${flow.grade}`, `grade ${flow.grade} tasks only`)}`}
                </p>
              </details>
              <div className="button-row">
                <button type="button" className="button primary" onClick={() => setFlow((f) => ({ ...f, taskId: task.id, stage: "prepare" }))}>
                  {tr("Chọn nhiệm vụ này", "Choose this task")}
                </button>
                <button
                  type="button"
                  className="button secondary"
                  disabled={aiBusy || !apiConfigured || !online}
                  onClick={() => void personalize()}
                >
                  <Wand2 size={15} /> {aiBusy ? tr("AI đang chọn…", "AI is choosing…") : tr("Cá nhân hóa bằng AI", "Personalise with AI")}
                </button>
              </div>
              {(!apiConfigured || !online) && (
                <p className="muted">{tr("Ngoại tuyến: dùng gợi ý theo quy tắc, không cần mạng.", "Offline: rule-based suggestions work without a connection.")}</p>
              )}
              {aiNote && <p className="form-error" role="status">{aiNote}</p>}
              <details className="gf-privacy">
                <summary>{tr("AI nhận những gì?", "What does the AI receive?")}</summary>
                <p>
                  {tr(
                    "Chỉ lớp, mức năng lượng, tên hai tiêu chí em tự chấm thấp nhất, dạng nhiệm vụ gần đây, môn học em ghi (đã ẩn số điện thoại, email) và danh sách 6 nhiệm vụ ứng viên. Không gửi mã tham gia, biệt danh hay hồ sơ đã lưu.",
                    "Only your grade, energy level, the names of your two lowest self-rated criteria, recent task types, the subject you typed (phone numbers and emails hidden) and the 6 candidate tasks. Never your participant code, nickname or saved records.",
                  )}
                </p>
              </details>
            </article>
          )}

          <div className="gf-others">
            <h3>{tr("Hoặc chọn nhiệm vụ khác", "Or pick another task")}</h3>
            <ul>
              {others.map((r) => (
                  <li key={r.task.id}>
                    <button type="button" onClick={() => choose(r.task.id)}>
                      <span>
                        <strong>{textOf(r.task.title)}</strong>
                        <small>
                          {textOf(TASK_TYPES[r.task.type])} · {tr("độ khó", "difficulty")} {r.task.difficulty}/3 · {tr("điểm", "score")} {r.score}
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
            </ul>
            {ranked.length > 5 && (
              <button type="button" className="text-link" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
                <ChevronDown size={14} /> {showAll ? tr("Thu gọn", "Show fewer") : tr(`Xem tất cả ${ranked.length} nhiệm vụ`, `Show all ${ranked.length} tasks`)}
              </button>
            )}
          </div>
        </section>
      )}

      {stage === "prepare" && task && (
        <section className="card gf-card" aria-labelledby="gf-prepare">
          <h2 id="gf-prepare" tabIndex={-1}><BellOff size={19} /> {tr("Bước 2 · Bật Không làm phiền", "Step 2 · Turn on Do Not Disturb")}</h2>
          <article className="gf-print">
            <span className="gf-meta">{textOf(TASK_TYPES[task.type])} · {tr("độ khó", "difficulty")} {task.difficulty}/3 · 20 {tr("phút", "min")}</span>
            <h3>{textOf(task.title)}</h3>
            <p><strong>{tr("Chuẩn bị", "You need")}:</strong> {textOf(task.materials)}</p>
            <ol>
              {task.steps.map((s, i) => (
                <li key={i}>{textOf(s)}</li>
              ))}
            </ol>
            <p><strong>{tr("Tự kiểm tra", "Check yourself")}:</strong> {textOf(task.check)}</p>
          </article>
          <div className="button-row">
            <button type="button" className="button secondary" onClick={() => window.print()}>
              <Printer size={15} /> {tr("In nhiệm vụ", "Print the task")}
            </button>
            <button type="button" className="text-link" onClick={() => setFlow((f) => ({ ...f, stage: "choose", checks: [] }))}>
              <RotateCcw size={14} /> {tr("Đổi nhiệm vụ", "Change task")}
            </button>
          </div>
          <div className="gf-dnd">
            <h3>{tr("Cách bật Không làm phiền", "How to turn on Do Not Disturb")}</h3>
            <dl>
              {DND_GUIDE.map(([device, vi, en]) => (
                <div key={device}>
                  <dt>{device}</dt>
                  <dd>{tr(vi, en)}</dd>
                </div>
              ))}
            </dl>
            <p className="muted">
              {tr(
                "Chế độ Không làm phiền có thể chặn cả chuông báo hết giờ của trang. Nếu cần, dùng đồng hồ thường. Em không cần nhìn màn hình trong lúc làm.",
                "Do Not Disturb may also silence this page's time-up alert. Use an ordinary clock if needed. You don't need to watch the screen while working.",
              )}
            </p>
          </div>
          <fieldset className="gf-checks">
            <legend>{tr("Trước khi bắt đầu", "Before you start")}</legend>
            {CHECKLIST.map((id) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={flow.checks.includes(id)}
                  onChange={(e) =>
                    setFlow((f) => ({
                      ...f,
                      checks: e.target.checked ? [...new Set([...f.checks, id])] : f.checks.filter((c) => c !== id),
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
        <Evaluate flow={flow} setFlow={setFlow} task={task} session={ended} onSubmit={() => submitEvaluation(task, ended)} onSkip={restart} />
      )}

      {stage === "feedback" && task && ended && (
        <section className="card gf-card" aria-labelledby="gf-feedback">
          <h2 id="gf-feedback" tabIndex={-1}><ClipboardCheck size={19} /> {tr("Bước 5 · Phản hồi", "Step 5 · Feedback")}</h2>
          <Summary session={ended} completion={flow.evaluation.completion} distractions={flow.evaluation.distractions} focusRating={flow.evaluation.focusRating} />
          {(() => {
            const m = measure(ended);
            const fb = ruleFeedback(task, flow.evaluation, m);
            return (
              <>
                <div className="gf-feedback">
                  <h3>{tr("Phản hồi theo quy tắc", "Rule-based feedback")} <small>{tr("không dùng AI", "no AI")}</small></h3>
                  <div className="gf-feedback-cols">
                    <div>
                      <h4>{tr("Em đã làm tốt", "What went well")}</h4>
                      <ul>
                        {fb.went.length ? fb.went.map((l, i) => <FeedbackLine key={i} line={l} />) : <li>{tr("Em đã thử, và đó là bước đầu.", "You tried, and that is the first step.")}</li>}
                      </ul>
                    </div>
                    <div>
                      <h4>{tr("Lần sau thử", "Next time")}</h4>
                      <ul>
                        {fb.next.map((l, i) => <FeedbackLine key={i} line={l} />)}
                      </ul>
                    </div>
                  </div>
                  {task.challengeId && (
                    <p>
                      <Link className="inline-link" to="/thu-thach">{tr("Tự chấm theo tiêu chí ở 20 phút thử thách", "Score yourself with the criteria in 20-minute challenges")}</Link>
                    </p>
                  )}
                </div>
                <div className="gf-feedback ai">
                  <h3><Bot size={17} /> {tr("Góp ý từ AI", "AI feedback")} <small>{tr("không bắt buộc", "optional")}</small></h3>
                  {flow.aiFeedback ? (
                    <>
                      <Answer text={flow.aiFeedback} lang={english ? "en" : "vi"} />
                      <small className="muted">{tr("Do AI tạo, chỉ để tham khảo. Thầy cô và em mới là người đánh giá.", "AI-generated, for reference only. You and your teacher do the assessing.")}</small>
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
                        disabled={aiBusy || !apiConfigured || !online}
                        onClick={() => void aiFeedback(task, m)}
                      >
                        <Bot size={15} /> {aiBusy ? tr("AI đang viết…", "AI is writing…") : tr("Nhận góp ý từ AI", "Get AI feedback")}
                      </button>
                    </>
                  )}
                  {aiNote && <p className="form-error" role="status">{aiNote}</p>}
                </div>
              </>
            );
          })()}
          <p className="gf-saved" role="status">
            {research.consent.granted ? (
              flow.recordId ? (
                <>
                  <ShieldCheck size={15} /> {tr("Đã lưu vào hồ sơ nghiên cứu với mã", "Saved to your research record under code")} <strong>{research.participant}</strong>.{" "}
                  <Link className="inline-link" to="/nghien-cuu">{tr("Xem hồ sơ", "View record")}</Link>
                </>
              ) : (
                tr("Phiên này chưa được lưu vào hồ sơ nghiên cứu.", "This session was not saved to the research record.")
              )
            ) : (
              <>
                {tr("Phiên này không được lưu vào hồ sơ nghiên cứu vì em chưa tham gia.", "This session is not in the research record because you have not joined.")}{" "}
                <Link className="inline-link" to="/nghien-cuu">{tr("Tìm hiểu", "Learn more")}</Link>
              </>
            )}
          </p>
          <button type="button" className="button primary" onClick={restart}>
            <RotateCcw size={15} /> {tr("Phiên mới", "New session")}
          </button>
        </section>
      )}
    </div>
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
  return (
    <dl className="gf-summary">
      <div className="measured">
        <dt>{tr("Đo được · phút làm việc", "Measured · minutes worked")}</dt>
        <dd>{m.focusedMinutes}/{m.plannedMinutes}{m.endedEarly ? tr(" (dừng sớm)", " (ended early)") : ""}</dd>
      </div>
      <div className="measured">
        <dt>{tr("Đo được · phút tạm dừng", "Measured · paused minutes")}</dt>
        <dd>{m.pausedMinutes}</dd>
      </div>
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
      </div>
    </dl>
  );
}

function Evaluate({
  flow,
  setFlow,
  task,
  session,
  onSubmit,
  onSkip,
}: {
  flow: Flow;
  setFlow: (change: (old: Flow) => Flow) => void;
  task: FocusTask;
  session: FocusSession;
  onSubmit: () => void;
  onSkip: () => void;
}) {
  const ev = flow.evaluation;
  const m = measure(session);
  const set = (patch: Partial<Flow["evaluation"]>) => setFlow((f) => ({ ...f, evaluation: { ...f.evaluation, ...patch } }));
  return (
    <section className="card gf-card" aria-labelledby="gf-evaluate">
      <h2 id="gf-evaluate" tabIndex={-1}><ClipboardCheck size={19} /> {tr("Bước 4 · Tự đánh giá", "Step 4 · Self-assessment")}</h2>
      <p className="muted">{textOf(task.title)}</p>
      <dl className="gf-summary">
        <div className="measured">
          <dt>{tr("Đo được · phút làm việc", "Measured · minutes worked")}</dt>
          <dd>{m.focusedMinutes}/{m.plannedMinutes}{m.endedEarly ? tr(" (dừng sớm)", " (ended early)") : ""}</dd>
        </div>
        <div className="measured">
          <dt>{tr("Đo được · phút tạm dừng", "Measured · paused minutes")}</dt>
          <dd>{m.pausedMinutes}</dd>
        </div>
      </dl>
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
                <input type="radio" name="gf-completion" checked={ev.completion === c} onChange={() => set({ completion: c })} />
                {pair(COMPLETIONS[c])}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="gf-count">
          {tr("Số lần em bị xao nhãng (nghĩ việc khác, muốn xem máy…)", "Times you got distracted (other thoughts, wanting to check a device…)")}
          <span>
            <button type="button" className="icon-button" aria-label={tr("Bớt một lần", "One fewer")} onClick={() => set({ distractions: Math.max(0, ev.distractions - 1) })}>−</button>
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
            <button type="button" className="icon-button" aria-label={tr("Thêm một lần", "One more")} onClick={() => set({ distractions: Math.min(99, ev.distractions + 1) })}>+</button>
          </span>
        </label>
        <fieldset>
          <legend>{tr("Em tự chấm mức tập trung (1 = rất khó tập trung, 5 = rất tập trung)", "Rate your focus (1 = hard to focus, 5 = fully focused)")}</legend>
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
          <small className="muted">{tr("Chỉ dùng khi em nhờ AI góp ý. Không lưu vào hồ sơ nghiên cứu.", "Used only if you ask the AI for feedback. Not saved in the research record.")}</small>
        </label>
        <div className="button-row">
          <button type="submit" className="button primary">{tr("Xem phản hồi", "See feedback")}</button>
          <button type="button" className="text-link" onClick={onSkip}>{tr("Bỏ qua phiên này", "Skip this session")}</button>
        </div>
      </form>
    </section>
  );
}
