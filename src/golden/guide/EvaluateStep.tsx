import type { CSSProperties } from "react";
import { Minus, Plus } from "lucide-react";
import { decimal } from "../../foundation/language";
import { COMPLETIONS } from "../../research/labels";
import type { Completion } from "../../research/store";
import type { FocusSession } from "../../state";
import GatherCanvas from "../../ui/gather/GatherCanvas";
import NightScene from "../../ui/scene/NightScene";
import { FamilyRoundResult } from "../FamilyRoomCard";
import type { Measured } from "../feedback";
import { GOLDEN_CURRENT_STEP_ID, type Flow } from "../flow";
import { measure } from "../measure";
import { SELF_TIMED_CAP_MINUTES } from "../supports";
import { textOf, type FocusTask } from "../taskBank";

/** 7 or 7,5: a measured time never needs more than one decimal. */
export const mins = (n: number) => decimal(n, Number.isInteger(n) ? 0 : 1);

const STROKES = ["M7 5 5.500 26", "M15 4.500 14 26", "M23 5 22.500 26", "M31 4.500 31 26", "M1 23 37 7"];

/** The strokes the student drew in the margin, drawn again as they are entered. */
function Tally({ n }: { n: number }) {
  return (
    <span className="ev-tally" aria-hidden="true">
      {Array.from({ length: Math.ceil(n / 5) }, (_, g) => (
        <svg key={g} viewBox="0 0 40 30">
          {STROKES.slice(0, n - g * 5).map((d, i) => (
            <path key={i} d={d} pathLength={1} />
          ))}
        </svg>
      ))}
    </span>
  );
}

/** A 0–99 count with − and + buttons, for what the student counted. */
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
    <div className="ev-count" role="group" aria-label={label}>
      <p>
        <strong>{label}</strong>
        <small>{hint}</small>
      </p>
      <div>
        <button type="button" aria-label={less} disabled={value === 0} onClick={() => onChange(clamp(value - 1))}>
          <Minus size={22} aria-hidden="true" />
        </button>
        <input
          type="number"
          min={0}
          max={99}
          inputMode="numeric"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
        />
        <button type="button" aria-label={more} onClick={() => onChange(clamp(value + 1))}>
          <Plus size={22} aria-hidden="true" />
        </button>
        <Tally n={value} />
      </div>
    </div>
  );
}

/** The student's guess beside the clock, as two lengths on one scale. */
function GuessAndClock({ felt, m }: { felt: number | null; m: Measured }) {
  const most = Math.max(felt ?? 0, m.focusedMinutes, m.plannedMinutes);
  const gap = felt === null ? 0 : Math.round(felt - m.focusedMinutes);
  return (
    <div className="ev-times">
      <h3 className="ui-h2">
        {felt === null
          ? `Đồng hồ đo được ${mins(m.focusedMinutes)} phút`
          : gap === 0
            ? "Em đoán gần như đúng"
            : gap > 0
              ? `Em thấy phiên dài hơn thật ${gap} phút`
              : `Em thấy phiên ngắn hơn thật ${-gap} phút`}
      </h3>
      <dl>
        {felt !== null && (
          <div style={{ "--w": felt / most } as CSSProperties}>
            <dt>Em đoán</dt>
            <dd>{felt} phút</dd>
          </div>
        )}
        <div data-real="" style={{ "--w": m.focusedMinutes / most } as CSSProperties}>
          <dt>Đồng hồ đo</dt>
          <dd>{mins(m.focusedMinutes)} phút</dd>
        </div>
      </dl>
      <p className="ui-p">
        Dự định {m.plannedMinutes} phút{m.endedEarly ? ", phiên dừng sớm" : ""}.
        {m.pausedMinutes > 0 && ` Có ${mins(m.pausedMinutes)} phút tạm dừng.`}
      </p>
    </div>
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
    <form
      className="ev-felt"
      data-gather-clear=""
      onSubmit={(e) => {
        e.preventDefault();
        if (value !== null) onReveal();
      }}
    >
      <p id="gf-felt-q" className="ui-h2">
        Trước khi xem giờ: em cảm thấy phiên vừa rồi dài khoảng bao nhiêu phút?
      </p>
      <p className="ui-p">Đoán theo cảm giác, không có đáp án đúng hay sai.</p>
      <label>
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
      <div className="ui-actions">
        <button type="submit" className="ui-btn" data-kind="gold" data-size="lg" disabled={value === null}>
          Xem thời gian thật
        </button>
        <button type="button" className="ui-btn" data-kind="line" onClick={onSkip}>
          Bỏ qua câu này
        </button>
      </div>
    </form>
  );
}

/** On a phone the question fills the desk, so the kernels keep to the band above it. */
const ABOVE = { count: 12, zone: { x0: 0.05, x1: 0.95, y0: 0.03, y1: 0.19 } };
/** Gathered, they run above the answer, not across it. */
const OVERHEAD = { y: 0.14, swell: 0.055 };

const FILLED: Record<Completion, number> = { done: 1, partial: 0.5, not: 0 };

/** Step 4: the student guesses the time, sees it, then says how it went. */
export default function EvaluateStep({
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
  const set = (patch: Partial<Flow["evaluation"]>) =>
    setFlow((f) => ({ ...f, evaluation: { ...f.evaluation, ...patch } }));
  return (
    <section className="gs-evaluate" id={GOLDEN_CURRENT_STEP_ID} aria-labelledby="gf-evaluate">
      <div className="gs-intro">
        <h2 id="gf-evaluate" className="ui-h2" tabIndex={-1}>
          Bước 4: Tự đánh giá
        </h2>
        <p className="ui-lead">Dừng bút được rồi, câu đang dở cứ để dở. Bài em vừa làm: {textOf(task.title)}. Em tự chấm trước, đáp án hiện ở bước sau.</p>
      </div>
      <div className="gs-desk" data-ground="night" data-panel="">
        <NightScene />
        <GatherCanvas gathered={ev.timeRevealed} count={30} seed={77} narrow={ABOVE} course={OVERHEAD} alive />
        {ev.timeRevealed ? (
          <GuessAndClock felt={ev.feltMinutes} m={m} />
        ) : (
          <FeltTime
            value={ev.feltMinutes}
            onChange={(n) => set({ feltMinutes: n })}
            onReveal={() => set({ timeRevealed: true })}
            onSkip={() => set({ feltMinutes: null, timeRevealed: true })}
          />
        )}
      </div>

      {ev.timeRevealed && (
        <div className="ev-form">
          <div className="ev-aside">
            <h3 className="ui-h3">Còn em thấy thế nào?</h3>
            <p className="ui-p">
              Đồng hồ chỉ cho biết phiên dài bao lâu. Em tập trung đến đâu thì chỉ em biết, nên cứ trả lời thật.
            </p>
            {session.mode === "stopwatch" && (
              <p className="ui-small">
                {m.focusedMinutes >= SELF_TIMED_CAP_MINUTES
                  ? `Phiên này em tự canh giờ. App đã tự dừng ở phút ${SELF_TIMED_CAP_MINUTES} vì chưa thấy em bấm “Em đã xong”, nên số phút ghi lại có thể dài hơn thời gian em thật sự làm.`
                  : "Phiên này em tự canh giờ: số phút là từ lúc bắt đầu đến lúc em bấm “Em đã xong”, trừ lúc tạm dừng."}
              </p>
            )}
            {flow.familyRound !== null && <FamilyRoundResult round={flow.familyRound} endedEarly={m.endedEarly} />}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            <fieldset className="ev-done">
              <legend>Em hoàn thành nhiệm vụ đến đâu?</legend>
              <div>
                {(Object.keys(COMPLETIONS) as Completion[]).map((c) => (
                  <label key={c} data-on={ev.completion === c || undefined}>
                    <input
                      type="radio"
                      name="gf-completion"
                      checked={ev.completion === c}
                      onChange={() => set({ completion: c })}
                    />
                    <svg viewBox="0 0 32 32" aria-hidden="true">
                      <circle cx="16" cy="16" r="12.500" />
                      <circle cx="16" cy="16" r="6.250" pathLength={1} strokeDasharray={`${FILLED[c]} 1`} />
                    </svg>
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
            <fieldset className="ev-rate">
              <legend>Em tự chấm mức tập trung</legend>
              <div role="group" aria-label="Mức tập trung từ 1 đến 5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    data-on={n <= ev.focusRating || undefined}
                    aria-pressed={ev.focusRating === n}
                    aria-label={`${n}/5`}
                    onClick={() => set({ focusRating: n })}
                    style={{ "--n": n } as CSSProperties}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <p aria-hidden="true">
                <span>1 là rất khó tập trung</span>
                <span>5 là rất tập trung</span>
              </p>
            </fieldset>
            <label className="ui-field">
              Em học được gì, còn vướng ở đâu?
              <small>Không bắt buộc. Chỉ dùng khi em nhờ AI góp ý, không lưu vào hồ sơ nghiên cứu.</small>
              <textarea
                className="ui-textarea"
                maxLength={240}
                rows={3}
                value={ev.reflection}
                onChange={(e) => set({ reflection: e.target.value })}
              />
            </label>
            <div className="ui-actions" data-buddy-avoid="">
              <button type="submit" className="ui-btn" data-kind="gold" data-size="lg">
                Xem phản hồi
              </button>
              <button type="button" className="ui-btn" data-kind="line" onClick={onSkip}>
                Bỏ qua phiên này
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
