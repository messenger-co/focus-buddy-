import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Pause, Play, ShieldAlert } from "lucide-react";
import GatherCanvas from "../ui/gather/GatherCanvas";
import "../ui/gather/gather.css";
import { useGuide } from "../work/useGuide";
import CardArt from "./CardArt";
import type { FocusChallenge } from "./challenges";
import {
  answeredCount,
  currentPart,
  DURATION_MS,
  PART_STEP,
  PLAN_PARTS,
  PLAN_SHORT,
  QUESTION_PART,
  timerText,
  wordCount,
  type ChallengeRun,
} from "./run";

/** The 20 minutes as one bar, cut where the document's time plan cuts it. */
function TimeBar({ plan, elapsed }: { plan: readonly number[] | undefined; elapsed: number }) {
  if (!plan)
    return (
      <div className="ch-bar" aria-hidden="true">
        <i style={{ scale: `${Math.min(1, elapsed / DURATION_MS)} 1` }} />
      </div>
    );
  const now = currentPart(plan, elapsed);
  let before = 0;
  return (
    <ol className="ch-plan" aria-label="Phân bổ thời gian 20 phút">
      {plan.map((minutes, i) => {
        const from = before * 60_000;
        before += minutes;
        const share = Math.min(1, Math.max(0, (elapsed - from) / (minutes * 60_000)));
        return (
          <li key={PLAN_PARTS[i]} style={{ flexGrow: minutes }} aria-current={i === now ? "step" : undefined}>
            <span className="ch-bar" aria-hidden="true">
              <i style={{ scale: `${share} 1` }} />
            </span>
            <span className="ui-sr">{`${PLAN_PARTS[i]}, ${minutes} phút`}</span>
            <span className="ch-plan-name" aria-hidden="true">
              {PLAN_PARTS[i]}
            </span>
            <span className="ch-plan-short" aria-hidden="true">
              {PLAN_SHORT[i]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Scenario({ challenge }: { challenge: FocusChallenge }) {
  return (
    <>
      <p>{challenge.scenario}</p>
      {challenge.safety && (
        <p className="ch-safety">
          <ShieldAlert size={20} aria-hidden="true" />
          <span>{challenge.safety}</span>
        </p>
      )}
    </>
  );
}

/**
 * The 20 minutes of work: first only the scenario, then one question at a time
 * on a sheet of paper, with the scenario within reach and the time along the top.
 */
export default function Writing({
  challenge,
  run,
  elapsed,
  update,
  togglePause,
  finish,
  leave,
}: {
  challenge: FocusChallenge;
  run: ChallengeRun;
  elapsed: number;
  update: (patch: Partial<ChallengeRun>) => void;
  togglePause: () => void;
  finish: () => void;
  leave: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const { guide } = useGuide(`thu-thach-${challenge.id}`);
  const prompt = useRef<HTMLHeadingElement>(null);
  const moved = useRef<"next" | "back" | null>(null);
  const step = run.step ?? 0;
  const left = Math.max(0, DURATION_MS - elapsed);
  const over = left === 0;
  const paused = Boolean(run.pausedAt);
  const answered = answeredCount(run);
  const part = challenge.plan ? currentPart(challenge.plan, elapsed) : 0;
  const ownPart = step ? QUESTION_PART[step - 1] : 0;
  const ahead = !over && !paused && part > ownPart ? PART_STEP[part] : 0;

  const go = (to: number) => {
    moved.current = to > step ? "next" : "back";
    update({ step: to });
  };
  useEffect(() => {
    if (!moved.current) return;
    prompt.current?.focus({ preventScroll: true });
    prompt.current?.scrollIntoView?.({ block: "nearest" });
  }, [step]);

  return (
    <div className="ui-page ch" data-tone="golden" data-no-reveal="">
      <header className="ui-top">
        <h1 id="ch-title" className="ui-h1" tabIndex={-1}>
          {challenge.title}
        </h1>
        {leaving ? (
          <div className="ch-leave" role="group" aria-label="Bỏ bài đang làm?">
            <p>Bỏ bài đang làm?</p>
            <button type="button" className="ui-btn" data-size="sm" onClick={() => setLeaving(false)}>
              Làm tiếp
            </button>
            <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={leave}>
              Bỏ bài
            </button>
          </div>
        ) : (
          <button type="button" className="ui-link" onClick={() => (answered ? setLeaving(true) : leave())}>
            <ArrowLeft size={18} aria-hidden="true" />
            Chọn thẻ khác
          </button>
        )}
      </header>

      <section className="ch-desk" data-ground="night" data-panel="" aria-label="Bài làm 20 phút">
        <div className="ch-time">
          <div className="ch-clock ui-num" role="timer" aria-label={`Thời gian còn lại ${timerText(left)}`}>
            {timerText(left)}
          </div>
          {!over && (
            <button
              type="button"
              className="ch-pause"
              aria-label={paused ? "Tiếp tục" : "Tạm dừng"}
              data-paused={paused || undefined}
              onClick={togglePause}
            >
              {paused ? <Play size={20} aria-hidden="true" /> : <Pause size={20} aria-hidden="true" />}
            </button>
          )}
          <TimeBar plan={challenge.plan} elapsed={elapsed} />
        </div>

        {over && (
          <div className="ch-over" role="status">
            <p>
              <strong>Đã hết 20 phút.</strong> Giờ em xem tiêu chí và tự chấm nhé.
            </p>
            <button type="button" className="ui-btn" data-kind="gold" onClick={finish}>
              Xem tiêu chí và tự chấm
              <ArrowRight size={19} className="ui-go" aria-hidden="true" />
            </button>
          </div>
        )}

        {paused ? (
          <div className="ch-paused">
            <GatherCanvas gathered={false} count={34} seed={12} alive />
            <div data-gather-clear="">
              <h2 className="ui-h2">Đang tạm dừng</h2>
              <p className="ui-lead">Đồng hồ đứng lại. Bài của em vẫn còn nguyên.</p>
              <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={togglePause}>
                <Play size={20} aria-hidden="true" />
                Làm tiếp
              </button>
            </div>
          </div>
        ) : step === 0 ? (
          <div className="ch-read">
            <div className="ch-print" data-live="">
              <CardArt id={challenge.id} />
            </div>
            <h2 ref={prompt} className="ui-h2" tabIndex={-1}>
              Đọc kĩ tình huống
            </h2>
            <div className="ch-scenario">
              <Scenario challenge={challenge} />
            </div>
            <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={() => go(1)}>
              Đọc xong, sang Câu 1
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="ch-work">
            <aside className="ch-side" aria-label="Tình huống">
              <CardArt id={challenge.id} />
              <h2 className="ui-h4">Tình huống</h2>
              <Scenario challenge={challenge} />
            </aside>
            <details className="ui-why ch-again">
              <summary>Xem lại tình huống</summary>
              <Scenario challenge={challenge} />
            </details>

            <div className="ch-sheet" data-ground="paper" data-turn={moved.current ?? undefined} key={step}>
              <nav className="ch-nums" aria-label="Các câu hỏi">
                {challenge.questions.map((_, i) => {
                  const written = Boolean(run.answers[i]?.trim());
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Câu ${i + 1}${written ? ", đã viết" : ""}`}
                      aria-current={step === i + 1 ? "step" : undefined}
                      data-done={written || undefined}
                      onClick={() => go(i + 1)}
                    >
                      {written && step !== i + 1 ? <Check size={17} strokeWidth={3} aria-hidden="true" /> : i + 1}
                    </button>
                  );
                })}
              </nav>
              <h2 ref={prompt} className="ch-prompt" tabIndex={-1}>
                {challenge.questions[step - 1].prompt}
              </h2>
              {guide && "hints" in guide && (
                <details className="ui-why ch-hint">
                  <summary>Em bí? Xem gợi ý</summary>
                  <p>{guide.hints[step - 1]}</p>
                </details>
              )}
              <label className="ui-field" htmlFor="ch-answer">
                Câu trả lời của em
              </label>
              <textarea
                id="ch-answer"
                className="ui-lines"
                rows={4}
                maxLength={1800}
                value={run.answers[step - 1] || ""}
                onChange={(event) => {
                  const answers = [...run.answers];
                  answers[step - 1] = event.target.value;
                  update({ answers });
                }}
              />
              <p className="ui-small">
                {`Câu này rèn: ${challenge.skills[step - 1]}. Em đã viết ${wordCount(run.answers[step - 1] || "")} từ.`}
              </p>
              <div className="ch-move">
                <button type="button" className="ui-btn" data-kind="line" onClick={() => go(step - 1)}>
                  <ArrowLeft size={18} aria-hidden="true" />
                  {step === 1 ? "Tình huống" : `Câu ${step - 1}`}
                </button>
                {step < 5 ? (
                  <button type="button" className="ui-btn" onClick={() => go(step + 1)}>
                    {`Sang Câu ${step + 1}`}
                    <ArrowRight size={19} className="ui-go" aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" className="ui-btn" data-kind="gold" onClick={finish}>
                    Nộp bài và tự chấm
                    <ArrowRight size={19} className="ui-go" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {!paused && step > 0 && !over && (
          <div className="ch-foot">
            <p role="status">
              {ahead > 0 && (
                <button type="button" className="ui-link" onClick={() => go(ahead)}>
                  {`Theo gợi ý thời gian, giờ nên sang Câu ${ahead}`}
                </button>
              )}
            </p>
            {step < 5 && (
              <button type="button" className="ui-link" onClick={finish}>
                Nộp bài sớm
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
