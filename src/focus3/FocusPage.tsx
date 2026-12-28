import { lazy, Suspense, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUp, BookOpenCheck, Gamepad2, Maximize2, Minimize2, Pause, Play, Wind } from "lucide-react";
import Keyhole from "../doors/Keyhole";
import type { Buddy, FocusSession } from "../state";
import { useBeta } from "../foundation/beta";
import { motionAllowed } from "../foundation/motion";
import { paletteLibrary } from "../foundation/themes";
import { LeaveLine, OpenWords, PickUpLine } from "../golden/OpenLine";
import { bankTask, useOpenLine, useResumedLine, waitingLine } from "../golden/openLine";
import { MISSION_PREFIX } from "../golden/prefix";
import TaskArt from "../golden/TaskArt";
import { findTask, textOf, type FocusTask } from "../golden/taskBank";
import NightScene from "../ui/scene/NightScene";
import CaseCard from "../case/CaseCard";
import CaseSheet from "../case/CaseSheet";
import { episodeOf } from "../case/episodes";
import SkipAhead from "../sample/SkipAhead";
import SessionDone, { type Ended } from "../work/SessionDone";
import WorkGallery from "../work/WorkGallery";
import ClockDial, { type DialState } from "./ClockDial";
import { DurationPicker, NotesFold, SettingsFold, TasksFold, WeekFold } from "./ClockFolds";
import MissionSelector from "./MissionSelector";
import SoundControl from "./SoundControl";
import WeekLights from "./WeekLights";
import { isMissionLocked, lockCuratedMission, lockCustomMission, type LockedMission } from "./missionGate";
import {
  elapsedMs,
  faceMs,
  focusModes,
  latestBreak,
  MINUTE,
  plannedMs,
  sessionMinutes,
  studyReward,
  studyWeek,
  type FocusPlan,
} from "./model";
import { CLOCK_LOOKS, selectedPlan, useFocusSettings } from "./settings";
import { flyPicture } from "./flyPicture";
import { setFullView } from "./fullView";
import { primeChime, useAmbience } from "./useAmbience";
import { MAY_SLEEP, primeAwake, useAwake } from "../foundation/awake";
import { useTaps } from "./useTaps";
import { firstLook } from "../work/firstLook";
import { Stuck } from "../work/HowTo";
import { fetchAnswers } from "../work/useAnswer";
import { fetchGuides } from "../work/useGuide";
import { ReaderContext, useSay } from "../foundation/reader";
import "./focus.css";

const Companion = lazy(() => import("../components/Companion"));
const DAY_MS = 24 * 60 * MINUTE;
/** The answer still comes up by itself for whoever returns to a phone that lay face down for a while. */
const ANSWER_WITHIN = 2 * 60 * MINUTE;

/** The task's steps on paper, so the student need not leave the clock to read them. */
function Steps({ task, open }: { task: FocusTask; open: boolean }) {
  return (
    <details className="fc-steps" open={open}>
      <summary>{task.steps.length} bước làm trên giấy</summary>
      <ol>
        {task.steps.map((step, i) => (
          <li key={i}>{textOf(step)}</li>
        ))}
      </ol>
    </details>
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
  buddy: Buddy;
  now: number;
  busy: boolean;
  start: (p: FocusPlan) => Promise<void>;
  cancel: () => Promise<void>;
  finish: () => Promise<void>;
  /** Page heading; "20 phút tập trung vàng" reuses this timer. */
  title?: string;
  /** Enter full screen as the countdown starts (the start press is the required user gesture). */
  autoFullscreen?: boolean;
  /** Require choosing a mission before the student can start the focus countdown. */
  requireMission?: boolean;
  /** Beside the heading, such as the switch to the guided session. */
  intro?: ReactNode;
  /** A section under the clock; hidden while a session runs. */
  lead?: ReactNode;
}) {
  const say = useSay();
  const [settings, write] = useFocusSettings();
  const audio = useAmbience(settings.volume);
  // Points and the games belong to beta features; without them the page stays a plain study timer.
  const beta = useBeta();
  const [confirm, setConfirm] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [breathing, setBreathing] = useState(false);
  const [feedback, setFeedback] = useState("");
  // The home feed can send a mission along; it is then picked already.
  const sent = findTask((useLocation().state as { mission?: string } | null)?.mission);
  const [mission, setMission] = useState<LockedMission | null>(() => (sent ? lockCuratedMission(sent) : null));
  const [prompted, setPrompted] = useState(false);
  const [ended, setEnded] = useState<Ended | null>(null);
  const teaching = useContext(ReaderContext) === "teacher";
  const root = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLElement | null>(null);
  const stage = useRef<HTMLElement | null>(null);
  /** The picture on the card that was just picked, for as long as it takes to lay it beside the clock. */
  const picked = useRef<HTMLElement | null>(null);

  const rows = buddy.progress.focus_sessions;
  const profile = buddy.progress.profile;
  const active = rows.find((s) => s.status === "active");
  const rest = latestBreak(rows);
  const plan = selectedPlan(settings);
  const phase = active ? "study" : rest ? "rest" : "ready";
  const choosing = requireMission && phase === "ready";
  const chosen = isMissionLocked(mission) ? mission : null;
  const blocked = choosing && !chosen;
  const task = active
    ? active.task_id?.startsWith(MISSION_PREFIX)
      ? findTask(active.task_id.slice(MISSION_PREFIX.length))
      : undefined
    : choosing && chosen?.kind === "curated"
      ? chosen.task
      : undefined;
  /** A part of the story in seven parts brings its own sheet. */
  const part = episodeOf(task?.id);
  // "Dừng giữa câu": the break opens with the sentence to leave open, the next session with that sentence.
  const line = useOpenLine();
  const waiting = choosing ? waitingLine(line, rows) : null;
  const resumed = useResumedLine(active, rows);
  const [allDone, setAllDone] = useState<string | null>(null);
  const leaving = requireMission && rest && allDone !== rest.id ? rest : undefined;
  const asking = !!leaving && line?.session !== leaving.id;
  const mode = active?.mode ?? plan.mode;
  const watch = mode === "stopwatch";
  const paused = !!active?.paused_at;
  const breakLeft = rest ? Math.max(0, Date.parse(rest.break_ends_at!) - now) : 0;
  const ms = active ? faceMs(active, now) : rest ? breakLeft : plan.minutes * MINUTE;
  const duration = active ? plannedMs(active) : rest ? (rest.break_minutes ?? 5) * MINUTE : plan.minutes * MINUTE;
  const day = new Date(now + 7 * 60 * MINUTE).toISOString().slice(0, 10);
  const done = useMemo(() => new Set(rows.flatMap((s) => (s.status === "completed" && bankTask(s)) || [])), [rows]);
  const stats = useMemo(() => studyWeek(rows, Date.parse(day + "T06:00:00Z")), [rows, day]);
  const recent = rows.filter((s) => s.status === "completed").slice(0, 8);
  const noteRow = active ?? rest ?? recent[0];
  const color = CLOCK_LOOKS[settings.look].color;

  const report = (work: Promise<unknown>) => {
    void work.catch((e) => setFeedback(e instanceof Error ? e.message : "Chưa lưu được thay đổi."));
  };
  const dismiss = () => {
    if (rest) report(buddy.changeFocus(rest.id, "endBreak"));
  };
  const startHidden = () => {
    const button = stage.current?.querySelector("[data-start]");
    return !!button && button.getBoundingClientRect().bottom > window.innerHeight - 96;
  };
  const glide = (el: HTMLElement | null, block: ScrollLogicalPosition) =>
    el?.scrollIntoView({ behavior: motionAllowed() ? "smooth" : "auto", block });

  function askForMission() {
    setPrompted(true);
    setFeedback("Chọn một việc trước, rồi bấm bắt đầu.");
    glide(deck.current, "center");
  }
  function pickMission(next: LockedMission) {
    if (next.kind === "curated" && next.task.id !== task?.id)
      picked.current = deck.current?.querySelector<HTMLElement>(`[data-task="${next.task.id}"] .cc`) ?? null;
    setMission(next);
    setPrompted(false);
    setFeedback("");
  }
  const shown = task?.id;
  useLayoutEffect(() => {
    const from = picked.current;
    picked.current = null;
    const to = stage.current?.querySelector<HTMLElement>(".fc-print");
    if (from && to && root.current && !startHidden()) flyPicture(from, to, root.current);
  }, [shown]);
  useEffect(() => {
    // On a phone the clock is under the cards: bring the start button into view.
    if (chosen && startHidden()) glide(stage.current, "center");
  }, [chosen]);
  function toggle() {
    if (busy) return;
    if (active) return report(buddy.changeFocus(active.id, paused ? "resume" : "pause"));
    if (rest) return dismiss();
    if (blocked) return askForMission();
    launch(requireMission ? chosen : null);
  }
  function launch(work: LockedMission | null) {
    // Both only listen to a press, and the bell rings 20 minutes after it.
    primeChime();
    primeAwake();
    const next: FocusPlan = work
      ? {
          ...plan,
          goal: work.title.slice(0, 180),
          taskId: work.kind === "curated" ? MISSION_PREFIX + work.task.id : plan.taskId,
          full: autoFullscreen,
        }
      : { ...plan, full: autoFullscreen };
    // Request full screen before the session call awaits, while the press still counts as a gesture.
    if (autoFullscreen && !expanded) void full();
    void start(next);
  }
  /** The same work again, straight from the sentence it stopped in. */
  function goOn() {
    const same = findTask(waiting?.task ?? undefined);
    const work = same ? lockCuratedMission(same) : lockCustomMission(waiting?.title ?? "");
    if (work) launch(work);
    else askForMission();
  }
  /** Ends the session before its time and shows what comes after one. It is cancelled first: leaving full screen would do that too. */
  async function endNow(tapped = false) {
    if (!active || busy) return;
    const ended: Ended = { title: active.goal || (task ? textOf(task.title) : ""), task, counted: false, tapped };
    setConfirm(false);
    await cancel();
    await showDone(ended);
  }
  /** The dialog lies over the page, so the page has to be back from full screen. */
  async function showDone(ended: Ended) {
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    setExpanded(false);
    setEnded(ended);
  }
  const tapClock = useTaps(() => void endNow(true));
  /** From the guide straight back to the same work, with all of its 20 minutes. */
  const work = ended && (ended.task ? lockCuratedMission(ended.task) : lockCustomMission(ended.title));
  const again = work
    ? () => {
        setEnded(null);
        launch(work);
      }
    : undefined;
  const whole = (s: FocusSession): Ended => ({ title: s.goal ?? "", task: findTask(bankTask(s)), counted: true });
  // Time is up: the answer comes up by itself, once for every session.
  useEffect(() => {
    if (requireMission && rest && now - Date.parse(rest.completed_at ?? rest.ends_at) < ANSWER_WITHIN && firstLook(rest.id)) void showDone(whole(rest));
  }, [rest?.id]);
  // It is fetched long before, for the device may be offline by then.
  useEffect(() => {
    if (!requireMission) return;
    void fetchAnswers().catch(() => {});
    void fetchGuides().catch(() => {});
  }, [requireMission]);
  async function full() {
    if (!root.current) return;
    if (expanded) {
      // Giving up the full screen ends the session, so it is asked first.
      if (active?.full) return setConfirm(true);
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      setExpanded(false);
      return;
    }
    try {
      await root.current.requestFullscreen?.();
    } catch {
      /* Phones without full screen get the same view over the whole page. */
    }
    setExpanded(true);
  }
  useEffect(() => {
    const changed = () => setExpanded(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  useEffect(() => {
    setFullView(expanded);
    return () => setFullView(false);
  }, [expanded]);
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.repeat ||
        e.isComposing ||
        document.querySelector('[role="dialog"],dialog[open]') ||
        (e.target as HTMLElement)?.closest?.("input,select,textarea,button,a,[contenteditable=true],summary")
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

  const beat = Math.floor(now / 1000) % 12;
  const breath =
    beat < 4
      ? ({ id: "inhale", say: "Hít vào chậm", left: 4 - beat } as const)
      : beat < 8
        ? ({ id: "hold", say: "Giữ nhẹ", left: 8 - beat } as const)
        : ({ id: "exhale", say: "Thở ra thật êm", left: 12 - beat } as const);
  const dial: DialState = active ? (paused ? "paused" : "running") : rest ? "resting" : blocked ? "empty" : "ready";
  const hour = new Date(now).getHours();
  const night = hour >= 19 || hour < 7 || paletteLibrary.some(([id, , , dark]) => id === profile.theme && dark);

  const awake = useAwake();
  const bell = settings.chime && awake !== "refused" ? " Bật tiếng và đừng tắt màn hình, hết giờ máy kêu chuông." : "";
  const heading = rest
    ? breakLeft
      ? "Xong rồi. Nghỉ một chút nhé."
      : say("Hết giờ nghỉ. Học tiếp khi em sẵn sàng.")
    : active
      ? active.goal || (task ? textOf(task.title) : (focusModes.find((m) => m.id === mode)?.name ?? "Tập trung"))
      : choosing
        ? chosen
          ? chosen.title
          : say("Em sẽ làm việc gì?")
        : plan.goal || "Chọn một việc vừa sức và dành trọn thời gian cho nó.";
  const tip = rest
    ? breakLeft
      ? "Đứng dậy, nhìn ra xa, uống một ngụm nước."
      : ""
    : paused
      ? say("Đồng hồ đứng yên cho tới khi em tiếp tục.")
      : active
        ? watch
          ? "Lưu phiên khi học xong."
          : requireMission
            ? active.full
              ? `Úp máy xuống, để ngoài tầm mắt.${bell} Thoát toàn màn hình trước khi hết giờ thì phiên không được tính.`
              : "Úp máy xuống, để ngoài tầm mắt. Hết giờ thì dừng bút ngay, kể cả đang giữa câu."
            : "Để máy ngoài tầm mắt. Mở lại lúc nào phiên cũng còn đó."
        : blocked
          ? "Chọn một thẻ việc, đồng hồ sẽ sẵn sàng."
          : task
            ? `Chuẩn bị: ${textOf(task.materials)}.`
            : watch
              ? "Bấm giờ và tự kết thúc khi học xong."
              : beta.gamifiedHome
                ? say(`Xong phiên này em nhận ${studyReward(plan.minutes * MINUTE)} điểm.`)
                : "Cất điện thoại ra xa tầm mắt trước khi bắt đầu.";

  return (
    <div
      ref={root}
      className="ui-page fc"
      data-phase={phase}
      data-choosing={(choosing && !expanded) || undefined}
      data-expanded={expanded || undefined}
      data-no-reveal=""
      style={{ "--face": color } as CSSProperties}
    >
      <header className="ui-top">
        <h1 className="ui-h1">{title}</h1>
        {!active && intro}
      </header>

      {waiting && !expanded && (
        <PickUpLine
          line={waiting}
          now={now}
          busy={busy}
          action={watch ? "Viết tiếp và bấm giờ" : `Viết tiếp ${plan.minutes} phút`}
          onGoOn={goOn}
        />
      )}

      <div className="fc-main">
        {choosing && !expanded && part && (
          <section className="vk-brief" aria-labelledby="vk-brief">
            <h2 id="vk-brief" className="ui-h3">
              Tập {part.no}. {part.title}
            </h2>
            {part.story.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <CaseSheet episode={part} />
            <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => setMission(null)}>
              Chọn việc khác
            </button>
          </section>
        )}
        {choosing && !expanded && !part && (
          <MissionSelector
            selected={chosen}
            onSelect={pickMission}
            highlight={prompted}
            deckRef={deck}
            day={Date.parse(day) / DAY_MS}
            done={done}
          />
        )}

        <section ref={stage} className="fc-stage" data-ground="night" data-panel="" aria-label="Đồng hồ tập trung">
          <NightScene alive={!active && !rest} share={rest ? 1 : watch ? undefined : active && duration ? 1 - Math.min(1, ms / duration) : 0} />
          {rest && <span className="fc-water" aria-hidden="true" />}
          {phase === "ready" && !expanded && <Keyhole id="dong-ho" />}
          <div className="fc-clock">
            {phase === "ready" && !requireMission && <DurationPicker settings={settings} write={write} />}
            <ClockDial
              ms={ms}
              duration={duration}
              countUp={watch && !!active}
              state={dial}
              color={color}
              label={watch && active ? "Thời gian đã học" : rest ? "Giờ nghỉ còn lại" : "Thời gian còn lại"}
              caption={
                rest
                  ? breathing && breakLeft
                    ? (
                        <>
                          {breath.say}
                          <br />
                          {breath.left} giây
                        </>
                      )
                    : "giờ nghỉ"
                  : paused
                    ? "đang tạm dừng"
                    : active
                      ? "đang tập trung"
                      : "phút"
              }
              breath={breathing && breakLeft ? breath.id : undefined}
              kept={rest ? Math.max(1, sessionMinutes(rest)) : undefined}
              onTap={tapClock}
            />
            <div className="fc-now">
              {task && (
                <span className="fc-print" key={task.id}>
                  <TaskArt id={task.id} />
                </span>
              )}
              <div>
                <p className="fc-task" aria-live="polite">
                  {heading}
                </p>
                {tip && <p className="fc-tip">{tip}</p>}
                {active && !paused && !watch && settings.chime && awake === "refused" && <p className="fc-tip">{say(MAY_SLEEP)}</p>}
                {autoFullscreen && phase === "ready" && !blocked && (
                  <p className="fc-tip">Giữ toàn màn hình tới hết giờ thì phiên mới được tính.</p>
                )}
              </div>
            </div>

            {confirm && active ? (
              <div className="fc-confirm" role="alertdialog" aria-label="Kết thúc phiên sớm?">
                <p>
                  {beta.gamifiedHome
                    ? say("Kết thúc sớm sẽ không cộng điểm. Ghi chú của em vẫn được lưu.")
                    : active.full
                      ? say("Dừng ở đây thì phiên này không được tính. Ghi chú của em vẫn được lưu.")
                      : say("Kết thúc phiên sớm? Ghi chú của em vẫn được lưu.")}
                </p>
                <div className="ui-actions">
                  <button type="button" className="ui-btn" data-kind="gold" onClick={() => setConfirm(false)}>
                    Học tiếp
                  </button>
                  <button
                    type="button"
                    className="ui-btn"
                    data-kind="line"
                    onClick={() => void endNow()}
                  >
                    Kết thúc phiên
                  </button>
                </div>
              </div>
            ) : (
              <div className="fc-actions" data-buddy-avoid="">
                {rest ? (
                  <button type="button" className="ui-btn" data-kind={asking && breakLeft ? "line" : "gold"} data-size="lg" onClick={dismiss}>
                    {breakLeft > 0 ? "Trở lại bàn học" : "Chuẩn bị phiên tiếp"}
                    <ArrowRight size={20} className="ui-go" aria-hidden="true" />
                  </button>
                ) : blocked ? (
                  <button type="button" className="ui-btn" data-kind="line" data-size="lg" data-start="" onClick={askForMission}>
                    <ArrowUp size={20} aria-hidden="true" />
                    Chọn một việc để bắt đầu
                  </button>
                ) : (
                  <button
                    type="button"
                    className="ui-btn"
                    data-kind={active && !paused ? "soft" : "gold"}
                    data-size="lg"
                    data-start=""
                    disabled={busy}
                    onClick={toggle}
                  >
                    {active && !paused ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
                    {active ? (paused ? "Học tiếp" : "Tạm dừng") : watch ? "Bắt đầu bấm giờ" : `Bắt đầu ${plan.minutes} phút`}
                  </button>
                )}
                {active && (
                  <button
                    type="button"
                    className="ui-btn"
                    data-kind="line"
                    disabled={busy}
                    onClick={() => (watch ? void finish() : setConfirm(true))}
                  >
                    {watch ? "Lưu thời gian học" : "Kết thúc sớm"}
                  </button>
                )}
                {active && <SkipAhead buddy={buddy} session={active} now={now} />}
                {rest && requireMission && (
                  <button
                    type="button"
                    className="ui-btn"
                    data-kind="line"
                    onClick={() => void showDone(whole(rest))}
                  >
                    <BookOpenCheck size={18} aria-hidden="true" />
                    Xem lại đáp án
                  </button>
                )}
                {rest && breakLeft > 0 && (
                  <button
                    type="button"
                    className="ui-btn"
                    data-kind="line"
                    aria-pressed={breathing}
                    onClick={() => setBreathing((v) => !v)}
                  >
                    <Wind size={18} aria-hidden="true" />
                    {breathing ? "Dừng bài tập thở" : "Thở cùng vòng tròn"}
                  </button>
                )}
              </div>
            )}
            {rest && beta.games && breakLeft > 0 && (
              <p className="fc-games">
                <Gamepad2 size={18} aria-hidden="true" />
                <Link className="ui-link" to="/tro-choi/noi-so">
                  Bước chân con số, 1 phút
                </Link>
                <Link className="ui-link" to="/tro-choi/lat-the">
                  Lật lá, 2 phút
                </Link>
                <Link className="ui-link" to="/tro-choi?ghim=1">
                  Trò chơi đã ghim
                </Link>
              </p>
            )}
          </div>

          {(task || phase !== "ready") && (
            <div className="fc-side">
              {leaving && (
                <LeaveLine
                  key={leaving.id}
                  session={leaving}
                  title={leaving.goal ?? ""}
                  onAllDone={() => setAllDone(leaving.id)}
                />
              )}
              {resumed && (
                <div className="fc-again">
                  <p>Viết tiếp từ câu này</p>
                  <OpenWords words={resumed.words} write />
                </div>
              )}
              {task && <Steps key={phase} task={task} open={phase === "study"} />}
              {part && active && <CaseSheet episode={part} small />}
              {requireMission && active && <Stuck key={active.id} task={task} className="fc-steps" />}
              {phase !== "ready" && (
                <div className="fc-mate">
                  <Suspense fallback={null}>
                    <Companion
                      kind={profile.companion}
                      color={profile.color}
                      accessory={profile.accessory}
                      size={150}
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
                  <p>
                    {active && elapsedMs(active, now) >= 45 * MINUTE
                      ? "Học được một lúc rồi. Thả lỏng vai và nhìn xa một chút nhé."
                      : rest
                        ? "Giãn vai cùng mình nhé."
                        : say("Mình học cùng em đây.")}
                  </p>
                </div>
              )}
            </div>
          )}

          {rest && (
            <WeekLights key={rest.id} days={stats.days} fresh={now - Date.parse(rest.completed_at ?? rest.ends_at) < 9000} />
          )}

          <div className="fc-tools">
            <SoundControl settings={settings} write={write} audio={audio} />
            <button
              type="button"
              className="fc-round"
              onClick={() => void full()}
              aria-pressed={expanded}
              aria-label={expanded ? "Thu nhỏ" : "Toàn màn hình"}
              title={expanded ? "Thu nhỏ" : "Toàn màn hình"}
            >
              {expanded ? <Minimize2 size={19} aria-hidden="true" /> : <Maximize2 size={19} aria-hidden="true" />}
            </button>
          </div>
        </section>
      </div>

      <p className="fc-say" role="status">
        {feedback}
      </p>

      {choosing && !expanded && !part && <CaseCard />}
      {requireMission && !teaching && !expanded && !active && <WorkGallery />}
      {lead && !expanded && !active && lead}
      {ended && <SessionDone ended={ended} close={() => setEnded(null)} again={again} />}

      {!expanded && (
        <section className="fc-more" aria-labelledby="fc-more">
          <h2 id="fc-more" className="ui-h3">
            {say("Góc học của em")}
          </h2>
          <div className="ui-folds" data-tone="golden">
            <WeekFold stats={stats} settings={settings} write={write} />
            <TasksFold settings={settings} write={write} idle={phase === "ready"} />
            {noteRow && (
              <NotesFold
                key={noteRow.id}
                row={noteRow}
                live={!!active}
                recent={recent}
                open={phase === "rest"}
                onEdit={(text) => report(buddy.saveSessionNote(noteRow.id, text))}
              />
            )}
            <SettingsFold
              settings={settings}
              write={write}
              running={phase !== "ready"}
              needsMission={requireMission}
              onNotice={setFeedback}
            />
          </div>
        </section>
      )}
    </div>
  );
}
