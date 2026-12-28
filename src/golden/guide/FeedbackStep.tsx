import { useContext, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bot, RotateCcw } from "lucide-react";
import { Answer } from "../../ai3/Answer";
import { ReaderContext, useShowing } from "../../foundation/reader";
import { COMPLETIONS } from "../../research/labels";
import type { FocusSession } from "../../state";
import { Fold } from "../../ui/Fold";
import NightScene from "../../ui/scene/NightScene";
import SmallArt, { type SmallArtId } from "../../ui/scene/SmallArt";
import { ruleFeedback, type About, type Line, type Measured } from "../feedback";
import { GOLDEN_CURRENT_STEP_ID, type Flow } from "../flow";
import { measure } from "../measure";
import { LeaveLine } from "../OpenLine";
import { useOpenLine } from "../openLine";
import PaperScreen from "../PaperScreen";
import { textOf, type FocusTask } from "../taskBank";
import { CareEarned } from "../../care/CareBar";
import KeyEarned from "../../doors/KeyEarned";
import LightEarned from "../../together/LightEarned";
import { wasTapped } from "../../focus3/useTaps";
import AfterWork from "../../work/AfterWork";
import { mins } from "./EvaluateStep";
import SessionRing from "./SessionRing";

const BASIS: Record<Line["basis"], string> = {
  measured: "Đồng hồ đo",
  "self-report": "Em tự ghi",
  task: "Theo bài em làm",
};

const ART: Record<About, SmallArtId> = {
  time: "dial",
  pause: "away",
  done: "finish",
  halfway: "sessions",
  easier: "adjust",
  calm: "shield",
  returned: "hold",
  drifted: "distract",
  urges: "tally",
  rating: "stars",
  rest: "fresh",
  check: "survey",
};

function Lines({ side, title, lines, none }: { side: "went" | "next"; title: string; lines: readonly Line[]; none?: string }) {
  return (
    <section data-side={side}>
      <h3 className="ui-h3">{title}</h3>
      <ul>
        {lines.map((l, i) => (
          <li key={i} className="sm-reach" style={{ "--n": i } as CSSProperties}>
            <SmallArt id={ART[l.about]} />
            <p>
              {l.vi}
              <small>{BASIS[l.basis]}</small>
            </p>
          </li>
        ))}
        {!lines.length && none && (
          <li className="sm-reach">
            <SmallArt id="sprout" />
            <p>{none}</p>
          </li>
        )}
      </ul>
    </section>
  );
}

/** Every number of the session, with what the clock measured apart from what the student wrote. */
function Numbers({ flow, m }: { flow: Flow; m: Measured }) {
  const ev = flow.evaluation;
  const groups: { name: string; note: string; rows: [string, ReactNode][] }[] = [
    {
      name: "Đồng hồ đo",
      note: "Chỉ là thời gian đồng hồ chạy, không chứng minh em tập trung đến đâu.",
      rows: [
        ["Thời gian làm bài", `${mins(m.focusedMinutes)} trên ${m.plannedMinutes} phút${m.endedEarly ? ", dừng sớm" : ""}`],
        ["Thời gian tạm dừng", `${mins(m.pausedMinutes)} phút`],
      ],
    },
    {
      name: "Em tự ghi",
      note: "Đánh giá của riêng em sau khi làm bài trên giấy.",
      rows: [
        ["Hoàn thành", COMPLETIONS[ev.completion]],
        ["Số lần xao nhãng", ev.distractions],
        ["Trong đó, muốn cầm điện thoại", ev.phoneUrges],
        ...(ev.feltMinutes !== null ? ([["Em đoán phiên dài", `${ev.feltMinutes} phút`]] as [string, ReactNode][]) : []),
        ["Mức tập trung", `${ev.focusRating} trên 5`],
        ...(flow.familyOutcome
          ? ([
              [
                "Phiên cùng gia đình (bố mẹ tự ghi)",
                flow.familyOutcome === "both-done" ? "Được tính: cả hai cùng xong" : "Chưa được tính",
              ],
            ] as [string, ReactNode][])
          : []),
      ],
    },
  ];
  return (
    <div className="ft-numbers">
      {groups.map((g) => (
        <section key={g.name}>
          <h3 className="ui-h4">{g.name}</h3>
          <p className="ui-small">{g.note}</p>
          <dl>
            {g.rows.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

/** Self-rated focus over the last sessions on this device, newest on the right. */
function Recent({ history }: { history: Flow["history"] }) {
  const recent = history.slice(-5);
  return (
    <ol className="ft-recent">
      {recent.map((s, i) => (
        <li key={`${s.taskId}-${i}`} style={{ "--h": s.focusRating / 5, "--n": i } as CSSProperties}>
          <b>{s.focusRating} trên 5</b>
          <i aria-hidden="true" />
          <small>
            {i === recent.length - 1 ? "Vừa xong: " : `${recent.length - 1 - i} phiên trước: `}
            {s.endedEarly ? "dừng sớm" : COMPLETIONS[s.completion].toLowerCase()}
          </small>
        </li>
      ))}
    </ol>
  );
}

/** Step 5: what went well, one thing for next time, and the numbers behind both. */
export default function FeedbackStep({
  flow,
  task,
  session,
  sessions,
  now,
  participant,
  coach,
  onRestart,
}: {
  flow: Flow;
  task: FocusTask;
  session: FocusSession;
  sessions: readonly FocusSession[];
  now: number;
  /** The student's research code; null when they have not joined the study. */
  participant: string | null;
  coach: { online: boolean; busy: boolean; note: string; ask: (m: Measured) => void };
  onRestart: () => void;
}) {
  const teaching = useContext(ReaderContext) === "teacher";
  const showing = useShowing();
  const m = measure(session);
  const { went, next } = ruleFeedback(task, flow.evaluation, m);
  const whole = !m.endedEarly && m.focusedMinutes >= m.plannedMinutes - 0.5;
  // A finished task leaves no sentence to go on from.
  const [allDone, setAllDone] = useState(flow.evaluation.completion === "done");
  const asking = useOpenLine()?.session !== session.id && !allDone;
  return (
    <section className="gs-feedback" id={GOLDEN_CURRENT_STEP_ID} aria-labelledby="gf-feedback">
      <div className="gs-desk" data-ground="night" data-panel="">
        <NightScene />
        <SessionRing gathered={whole} share={m.focusedMinutes / Math.max(1, m.plannedMinutes)} state="over">
          <span>
            <strong>{mins(m.focusedMinutes)}</strong>
            <small>phút trên giấy</small>
          </span>
        </SessionRing>
        <div className="ft-lead">
          <h2 id="gf-feedback" className="ui-h2" tabIndex={-1}>
            Bước 5: Nhận phản hồi
          </h2>
          <p className="ui-lead">
            {whole
              ? "Một phiên trọn vẹn. Bên dưới là điều em làm tốt và điều để thử lần sau."
              : "Phiên này dừng sớm. Bên dưới là điều em làm tốt và điều để thử lần sau."}
          </p>
          <div className="ui-actions">
            <button type="button" className="ui-btn" data-kind={asking ? "line" : "gold"} data-size="lg" onClick={onRestart}>
              <RotateCcw size={19} aria-hidden="true" />
              Phiên mới
            </button>
            {task.challengeId && (
              <Link className="ui-btn" data-kind="line" to="/thu-thach">
                Tự chấm bài này theo tiêu chí
                <ArrowRight size={18} className="ui-go" aria-hidden="true" />
              </Link>
            )}
          </div>
          <p className="ui-small" role="status">
            {participant === null ? (
              <>
                Phiên này không được lưu vào hồ sơ nghiên cứu vì em chưa tham gia.{" "}
                <Link className="ui-link" to="/nghien-cuu#tham-gia">
                  Tìm hiểu
                </Link>
              </>
            ) : flow.recordId ? (
              <>
                Đã lưu vào hồ sơ nghiên cứu với mã <strong>{participant}</strong>.{" "}
                <Link className="ui-link" to="/nghien-cuu#cac-phien">
                  Xem các phiên đã lưu
                </Link>
              </>
            ) : (
              "Phiên này chưa được lưu vào hồ sơ nghiên cứu."
            )}
          </p>
        </div>
      </div>

      {!allDone && (
        <div className="ft-open" data-tone="golden">
          <LeaveLine session={session} title={textOf(task.title)} onAllDone={() => setAllDone(true)} />
        </div>
      )}

      <section className="ft-work" aria-labelledby="ft-work">
        <h3 id="ft-work" className="ui-h3">
          {teaching ? "So với đáp án" : "So với đáp án, rồi thêm vào bộ sưu tập"}
        </h3>
        {whole && <CareEarned />}
        {whole && <KeyEarned />}
        {whole && <LightEarned />}
        <AfterWork title={textOf(task.title)} task={task} open={showing || whole || wasTapped(session.id)} />
      </section>

      <div className="ft-lines">
        <Lines side="went" title="Em đã làm tốt" lines={went} none="Em đã thử, và đó là bước đầu." />
        <Lines side="next" title="Lần sau thử" lines={next} />
        <p className="ui-small">Phản hồi này viết theo quy tắc có sẵn, không dùng AI.</p>
      </div>

      <div className="ui-folds gs-more" data-tone="golden">
        <Fold
          icon={
            <SmallArt id="ai" />
          }
          title="Nhờ AI góp ý thêm"
          note={flow.aiFeedback ? "Góp ý đã có ở bên dưới." : coach.online ? "Không bắt buộc." : "Cần có mạng."}
          open={flow.aiFeedback !== null}
        >
          <div className="ft-ai">
            {flow.aiFeedback ? (
              <>
                <Answer text={flow.aiFeedback} />
                <p className="ui-small">Do AI tạo, chỉ để tham khảo. Thầy cô và em mới là người đánh giá.</p>
              </>
            ) : (
              <>
                <p className="ui-p">
                  AI chỉ nhận tên nhiệm vụ, số liệu của phiên và ghi chú ngắn của em (đã ẩn số điện thoại, email).
                </p>
                <button type="button" className="ui-btn" disabled={coach.busy || !coach.online} onClick={() => coach.ask(m)}>
                  <Bot size={19} aria-hidden="true" />
                  {coach.busy ? "AI đang viết…" : "Nhận góp ý từ AI"}
                </button>
              </>
            )}
            {coach.note && (
              <p className="ui-alert" role="status">
                {coach.note}
              </p>
            )}
          </div>
        </Fold>
        <Fold
          icon={
            <SmallArt id="numbers" />
          }
          title="Số liệu của phiên này"
          note="Cái gì đồng hồ đo, cái gì em tự ghi."
        >
          <Numbers flow={flow} m={m} />
        </Fold>
        {flow.history.length >= 2 && (
          <Fold
            icon={
              <SmallArt id="compare" />
            }
            title="So với các phiên trước"
            note="Mức tập trung em tự chấm, trên máy này."
          >
            <Recent history={flow.history} />
          </Fold>
        )}
        <PaperScreen sessions={sessions} now={now} />
      </div>
    </section>
  );
}
