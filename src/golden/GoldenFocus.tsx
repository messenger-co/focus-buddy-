import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Image as ImageIcon } from "lucide-react";
import { apiConfigured } from "../cloud";
import { useBeta } from "../foundation/beta";
import { CampaignLightbox } from "../foundation/CampaignShowcase";
import { getCampaignAsset } from "../foundation/campaignMedia";
import { useOnline } from "../foundation/useOnline";
import { addGolden, readDraftScores, setGoldenFeedback } from "../research/store";
import { useResearch } from "../research/useResearch";
import { vietnamDay, type Buddy, type FocusSession } from "../state";
import { askAi, feedbackPrompt, parsePick, recommendationPrompt } from "./aiCoach";
import type { Measured } from "./feedback";
import { familyOutcome, parentsIn, type ChildStage } from "./familyRoom";
import { GOLDEN_PREFIX, HISTORY_KEPT, newFlow, readFlow, writeFlow, type Flow, type Stage } from "./flow";
import GoldenWays from "./GoldenWays";
import ChooseStep from "./guide/ChooseStep";
import EvaluateStep from "./guide/EvaluateStep";
import FeedbackStep from "./guide/FeedbackStep";
import PrepareStep from "./guide/PrepareStep";
import StepThread, { STEPS } from "./guide/StepThread";
import WorkView from "./guide/WorkView";
import { GOLDEN_MINUTES, measure } from "./measure";
import { PickUpLine } from "./OpenLine";
import { useOpenLine, useResumedLine, waitingLine } from "./openLine";
import { GOLDEN_TASK_PATH } from "./prefix";
import { aiChoices, rankTasks, summarizeJournal, targetLevel, weakest } from "./select";
import { SUPPORT_IDS, supportsToday } from "./supports";
import { findTask, textOf, type FocusTask } from "./taskBank";
import { useFamilyRoom } from "./useFamilyRoom";
import { primeChime } from "../focus3/useAmbience";
import { primeAwake } from "../foundation/awake";
import { fetchAnswers } from "../work/useAnswer";
import { fetchGuides } from "../work/useGuide";
import "./guide/guide.css";


const POSTER = [getCampaignAsset("poster-20min-golden")];
const placeOf = (stage: Stage) => STEPS.findIndex((s) => s.id === stage);

/**
 * "20 phút tập trung vàng", guided: task, phone away, 20 minutes on paper,
 * self-assessment, feedback. This component keeps the student's place and the
 * records; each step draws itself (see guide/).
 */
// `now` ticks every second from the app shell; the session page itself shows no time.
export default function GoldenFocus({ buddy, now }: { buddy: Buddy; now: number }) {
  const [flow, setFlowState] = useState<Flow>(readFlow);
  const [research, updateResearch] = useResearch();
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState("");
  const [notice, setNotice] = useState("");
  const [posterOpen, setPosterOpen] = useState(false);
  const closePoster = useCallback(() => setPosterOpen(false), []);
  const request = useRef<AbortController | null>(null);

  const setFlow = (change: (old: Flow) => Flow) =>
    setFlowState((old) => {
      const next = change(old);
      writeFlow(next);
      return next;
    });

  useEffect(() => () => request.current?.abort(), []);
  // For the last step. By then the device may well be offline.
  useEffect(() => {
    void fetchAnswers().catch(() => {});
    void fetchGuides().catch(() => {});
  }, []);

  const sessions = buddy.progress.focus_sessions;
  const active = sessions.find((s) => s.status === "active");
  const golden = active?.task_id?.startsWith(GOLDEN_PREFIX) ? active : undefined;
  const otherActive = active && !golden ? active : undefined;
  const freeTimer = useBeta().focusTimer;
  // "Dừng giữa câu": a sentence left open in a task of the bank opens the next session.
  const waiting = waitingLine(useOpenLine(), sessions);
  const resumed = useResumedLine(golden, sessions);
  const again = findTask(waiting?.task);
  const ended = flow.sessionId ? sessions.find((s) => s.id === flow.sessionId && s.status !== "active") : undefined;

  // Keep the stage in step with the timer, which lives in the app's progress.
  useEffect(() => {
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
  }, [golden?.id, flow.stage, flow.sessionId, ended?.id]);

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
  // Which way the last step change went, so the next step comes in from that side.
  const [turn, setTurn] = useState({ stage, way: 0 });
  if (turn.stage !== stage) setTurn({ stage, way: Math.sign(placeOf(stage) - placeOf(turn.stage)) });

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

  const choose = (id: string) =>
    setFlow((f) => ({
      ...f,
      taskId: id,
      // Picking the suggested task without having seen the suggestion is the student's own choice.
      selectedBy: id === recommendedId && suggestionOpen ? "recommended" : "student",
    }));

  /** Resolves true when the AI picked a task; otherwise the rules' suggestion stays. */
  async function personalize(): Promise<boolean> {
    if (aiBusy) return false;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setAiBusy(true);
    setAiNote("");
    const candidates = aiChoices(ranked, flow.subject);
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
          "AI trả lời chưa đúng định dạng. App vẫn dùng gợi ý theo quy tắc.",
        );
        return false;
      }
      setFlow((f) => ({ ...f, ai: result, taskId: result.taskId, selectedBy: "recommended" }));
      return true;
    } catch (reason) {
      if (controller.signal.aborted && request.current !== controller) return false;
      setAiNote(
        controller.signal.aborted
          ? "AI phản hồi quá lâu. App vẫn dùng gợi ý theo quy tắc."
          : `${reason instanceof Error ? reason.message : String(reason)} App vẫn dùng gợi ý theo quy tắc.`,
      );
      return false;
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
          ? "AI phản hồi quá lâu. Phản hồi ở trên vẫn đầy đủ."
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
    // Both only listen to a press, and the bell rings 20 minutes after it.
    primeChime();
    primeAwake();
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
      ].slice(-HISTORY_KEPT),
    }));
  }

  const restart = () => {
    request.current?.abort();
    setAiNote("");
    setNotice("");
    setFlow((f) => newFlow(f));
  };

  // Step 3 covers the whole screen, so nothing else is drawn.
  if (golden)
    return (
      <WorkView
        buddy={buddy}
        session={golden}
        task={findTask(golden.task_id!.slice(GOLDEN_PREFIX.length))}
        withFamily={flow.familyRound !== null}
        resumed={resumed}
      />
    );

  const coachOnline = apiConfigured && online;
  return (
    <div className="ui-page gs" data-no-reveal="">
      <header className="ui-top">
        <h1 className="ui-h1">20 phút tập trung vàng</h1>
        <GoldenWays current={GOLDEN_TASK_PATH} />
      </header>
      <StepThread stage={stage} />

      {otherActive && (
        <div className="ui-note" role="status">
          <p>Em đang có một phiên tập trung khác.</p>
          {freeTimer ? (
            <Link className="ui-link" to="/tap-trung">
              Mở Giờ tập trung
            </Link>
          ) : (
            // The free timer is a beta page that is switched off, so offer to end the session here.
            <button
              type="button"
              className="ui-link"
              onClick={() => {
                void buddy.cancelFocus().catch((reason: unknown) =>
                  setNotice(reason instanceof Error ? reason.message : String(reason)),
                );
              }}
            >
              Kết thúc phiên đó
            </button>
          )}
        </div>
      )}
      {notice && (
        <p className="ui-alert" role="alert">
          {notice}
        </p>
      )}

      <div className="gs-stage" key={stage} data-way={turn.way || undefined} style={{ "--way": turn.way } as CSSProperties}>
        {stage === "choose" && waiting && again && (
          <PickUpLine
            line={waiting}
            now={now}
            action="Viết tiếp bài này"
            onGoOn={() => setFlow((f) => ({ ...f, taskId: again.id, selectedBy: "student", stage: "prepare" }))}
          />
        )}
        {stage === "choose" && (
          <ChooseStep
            flow={flow}
            setFlow={setFlow}
            ranked={ranked}
            entry={featuredId ? entry : undefined}
            level={level.reasons}
            recommendedId={recommendedId}
            suggestionOpen={suggestionOpen}
            scoreDate={scoreDate}
            drafted={!scoreDate && weak.length > 0}
            journal={journalSummary}
            coach={{ online: coachOnline, busy: aiBusy, note: aiNote, ask: personalize }}
            week={week}
            started={since !== null}
            supports={supports}
            sessions={sessions}
            now={now}
            onChoose={choose}
          />
        )}
        {stage === "prepare" && task && (
          <PrepareStep
            task={task}
            flow={flow}
            setFlow={setFlow}
            supports={supports}
            online={online}
            blocked={Boolean(otherActive)}
            onStart={() => void start(task)}
          />
        )}
        {stage === "evaluate" && task && ended && (
          <EvaluateStep
            flow={flow}
            setFlow={setFlow}
            task={task}
            session={ended}
            onSubmit={() => submitEvaluation(task, ended)}
            onSkip={restart}
          />
        )}
        {stage === "feedback" && task && ended && (
          <FeedbackStep
            flow={flow}
            task={task}
            session={ended}
            sessions={sessions}
            now={now}
            participant={research.consent.granted ? research.participant : null}
            coach={{ online: coachOnline, busy: aiBusy, note: aiNote, ask: (m) => void aiFeedback(task, m) }}
            onRestart={restart}
          />
        )}
      </div>

      <p className="gs-poster">
        <button type="button" className="ui-link" onClick={() => setPosterOpen(true)}>
          <ImageIcon size={18} aria-hidden="true" />
          Xem áp phích gốc
        </button>
      </p>
      {posterOpen && <CampaignLightbox items={POSTER} index={0} onClose={closePoster} onIndex={() => undefined} />}
    </div>
  );
}
