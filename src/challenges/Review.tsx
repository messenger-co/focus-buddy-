import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, MessageCircle } from "lucide-react";
import { Fold } from "../ui/Fold";
import SmallArt from "../ui/scene/SmallArt";
import type { FocusChallenge } from "./challenges";
import { useShowing } from "../foundation/reader";
import { useGuide } from "../work/useGuide";
import { answeredCount, DURATION_MS, spentText, summaryText, totalOf, type ChallengeRun } from "./run";

/** Two pips for each question, filled by the mark it was given. */
function Pips({ mark }: { mark: number }) {
  return (
    <span className="ch-pips" aria-hidden="true">
      <i data-on={mark > 0 || undefined} />
      <i data-on={mark > 1 || undefined} />
    </span>
  );
}

/**
 * After the 20 minutes: the criteria for one question at a time next to what the
 * student wrote, a mark of 0, 1 or 2, and then a look back at the whole session.
 */
export default function Review({
  challenge,
  run,
  update,
  leave,
  openChat,
}: {
  challenge: FocusChallenge;
  run: ChallengeRun;
  update: (patch: Partial<ChallengeRun>) => void;
  leave: () => void;
  openChat?: () => void;
}) {
  const [copied, setCopied] = useState<"" | "summary" | "tutor">("");
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef<"next" | "back" | null>(null);
  const wait = useRef(0);
  const marked = run.marked ?? [];
  const all = [0, 1, 2, 3, 4].every((i) => marked[i]);
  const step = run.step === 5 && !all ? 0 : (run.step ?? 0);
  const total = totalOf(run);
  const answered = answeredCount(run);
  const usedMs = run.usedMs ?? DURATION_MS;
  const showing = useShowing();
  const { guide } = useGuide(`thu-thach-${challenge.id}`);
  useEffect(() => () => window.clearTimeout(wait.current), []);

  const go = (to: number) => {
    window.clearTimeout(wait.current);
    moved.current = to > step ? "next" : "back";
    update({ step: to });
  };
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: "nearest" });
  }, [step]);

  const give = (mark: number) => {
    const nextMarks = run.marks.map((old, i) => (i === step ? mark : old));
    const nextMarked = [0, 1, 2, 3, 4].map((i) => i === step || Boolean(marked[i]));
    update({ marks: nextMarks, marked: nextMarked });
    // Move on by itself the first time a question is marked; a second look stays put.
    if (marked[step]) return;
    const next = [1, 2, 3, 4].map((n) => (step + n) % 5).find((i) => !nextMarked[i]);
    window.clearTimeout(wait.current);
    wait.current = window.setTimeout(() => go(next ?? 5), 620);
  };

  const copy = (kind: "summary" | "tutor") =>
    navigator.clipboard
      ?.writeText(summaryText(challenge, run, kind === "tutor"))
      .then(() => {
        setCopied(kind);
        window.setTimeout(() => setCopied(""), 2400);
        return true;
      })
      .catch(() => false) ?? Promise.resolve(false);

  const nav = (
    <nav className="ch-score" aria-label="Điểm từng câu">
      {challenge.questions.map((_, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Câu ${i + 1}, ${marked[i] ? `${run.marks[i]} điểm` : "chưa chấm"}`}
          aria-current={step === i ? "step" : undefined}
          onClick={() => go(i)}
        >
          {`Câu ${i + 1}`}
          <Pips mark={marked[i] ? run.marks[i] : 0} />
        </button>
      ))}
    </nav>
  );

  if (step < 5) {
    const question = challenge.questions[step];
    const text = run.answers[step]?.trim();
    // A letter or two is not an answer.
    const seen = showing || usedMs >= DURATION_MS || (text?.length ?? 0) >= 12;
    return (
      <div className="ui-page ch" data-tone="golden" data-no-reveal="">
        <header className="ch-head">
          <div className="ui-top">
            <h1 id="ch-title" className="ui-h1" tabIndex={-1}>
              Tự chấm bài của em
            </h1>
            <button type="button" className="ui-link" onClick={leave}>
              <ArrowLeft size={18} aria-hidden="true" />
              Chọn thẻ khác
            </button>
          </div>
          <p className="ui-lead">
            Không cần giống hệt mẫu. Điều quan trọng là hiểu vấn đề và biết dùng vào thực tế.
          </p>
        </header>
        <section className="ch-marking" aria-label={`Thử thách: ${challenge.title}`}>
          {nav}
          <div className="ch-mark" data-turn={moved.current ?? undefined} key={step}>
            <h2 ref={heading} className="ch-prompt" tabIndex={-1}>
              {question.prompt}
            </h2>
            <div className="ch-compare">
              <div>
                <h3 className="ui-h4">Em viết</h3>
                <p data-empty={!text || undefined}>{text || "Em chưa viết câu này."}</p>
              </div>
              <div>
                <h3 className="ui-h4">{seen ? "Tiêu chí" : "Gợi ý cách làm"}</h3>
                {seen ? (
                  <p>{question.rubric}</p>
                ) : (
                  <>
                    <p>{guide && "hints" in guide ? guide.hints[step] : "Đang mở gợi ý…"}</p>
                    <p data-empty="">Tiêu chí mở khi em đã viết câu này, hoặc khi hết 20 phút.</p>
                  </>
                )}
              </div>
            </div>
            <div className="ch-marks" role="group" aria-label={`Tự chấm câu ${step + 1}`}>
              {[0, 1, 2].map((mark) => (
                <button
                  key={mark}
                  type="button"
                  aria-pressed={Boolean(marked[step]) && run.marks[step] === mark}
                  onClick={() => give(mark)}
                >
                  <Pips mark={mark} />
                  {`${mark} điểm`}
                </button>
              ))}
            </div>
          </div>
          <div className="ch-move">
            {step > 0 ? (
              <button type="button" className="ui-btn" data-kind="line" onClick={() => go(step - 1)}>
                <ArrowLeft size={18} aria-hidden="true" />
                {`Câu ${step}`}
              </button>
            ) : (
              <span />
            )}
            {(step < 4 || all) && (
              <button
                type="button"
                className="ui-btn"
                data-kind={all ? undefined : "line"}
                onClick={() => go(all ? 5 : step + 1)}
              >
                {all ? "Xem kết quả" : `Câu ${step + 2}`}
                <ArrowRight size={19} className="ui-go" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="ui-page ch" data-tone="golden" data-no-reveal="">
      <header className="ui-top">
        <h1 id="ch-title" className="ui-h1" tabIndex={-1}>
          {challenge.title}
        </h1>
      </header>
      <section className="ch-result" data-ground="night" data-panel="" aria-labelledby="ch-result">
        <p className="ch-total">
          <span className="ui-sr">{`Em tự chấm ${total}/10 điểm.`}</span>
          <strong aria-hidden="true">{total}</strong>
          <span aria-hidden="true">/10</span>
        </p>
        <div>
          <h2 ref={heading} id="ch-result" className="ui-h2" tabIndex={-1}>
            {answered === 5 && usedMs < DURATION_MS
              ? `Em viết đủ 5 câu trong ${spentText(usedMs)}`
              : `Em viết được ${answered}/5 câu trong ${spentText(usedMs)}`}
          </h2>
          <p className="ui-lead">Đây là điểm em tự chấm, không phải điểm do AI chấm. Bấm vào một câu để xem lại.</p>
          {nav}
        </div>
      </section>

      <section className="ch-back" aria-labelledby="ch-back">
        <h2 id="ch-back" className="ui-h2">
          Nhìn lại cách em tập trung
        </h2>
        <div className="ch-asks">
          <div>
            <h3 id="ch-distracted" className="ui-h4">
              Em có bị phân tâm trong lúc làm bài không?
            </h3>
            <div className="ui-pills" role="group" aria-labelledby="ch-distracted">
              {([
                [false, "Không, em tập trung suốt"],
                [true, "Có, đôi lúc"],
              ] as const).map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={run.distracted === value}
                  onClick={() => update({ distracted: value })}
                >
                  {label}
                </button>
              ))}
            </div>
            {run.distracted && (
              <p className="ui-note" role="status">
                Lần sau, thử để điện thoại ở phòng khác và tắt thông báo trước khi bắt đầu.
              </p>
            )}
          </div>
          <div>
            <h3 id="ch-focus" className="ui-h4">
              Em tập trung ở mức nào?
            </h3>
            <div className="ch-rate" role="group" aria-labelledby="ch-focus" aria-describedby="ch-focus-note">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  aria-pressed={run.focusRating === rating}
                  data-on={rating <= run.focusRating || undefined}
                  onClick={() => update({ focusRating: rating })}
                >
                  {rating}
                </button>
              ))}
            </div>
            <p id="ch-focus-note" className="ui-small">
              1 là thấp nhất, 5 là cao nhất.
            </p>
          </div>
        </div>
      </section>

      {challenge.motto && (
        <p className="ch-motto">
          <span className="ui-sr">Thông điệp ghi nhớ: </span>
          {challenge.motto}
        </p>
      )}

      {challenge.followUp && (
        <div className="ui-folds">
          <Fold icon={<SmallArt id="summit" />} title="Thử thêm một tình huống nâng cao" note="Không tính điểm">
            <div className="ch-more">
              <p className="ch-prompt">{challenge.followUp.prompt}</p>
              <label className="ui-field" htmlFor="ch-followup">
                Em sẽ xử lí thế nào?
              </label>
              <textarea
                id="ch-followup"
                className="ui-lines"
                rows={3}
                maxLength={1800}
                value={run.followUpAnswer || ""}
                onChange={(event) => update({ followUpAnswer: event.target.value })}
              />
              {challenge.followUp.principles && (
                <details className="ui-why">
                  <summary>Viết xong rồi? Xem các nguyên tắc để tự đối chiếu</summary>
                  <ol>
                    {challenge.followUp.principles.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
          </Fold>
        </div>
      )}

      <div className="ch-end">
        <div className="ui-actions">
          <button className="ui-btn" data-size="lg" type="button" onClick={leave}>
            Lưu điểm, chọn thẻ mới
            <ArrowRight size={20} className="ui-go" aria-hidden="true" />
          </button>
          {openChat && (
            <button
              className="ui-btn"
              data-kind="line"
              type="button"
              onClick={() => void copy("tutor").then(() => openChat())}
            >
              {copied === "tutor" ? <Check size={18} aria-hidden="true" /> : <MessageCircle size={18} aria-hidden="true" />}
              Nhờ Trợ lý AI nhận xét
            </button>
          )}
          <button className="ui-btn" data-kind="line" type="button" onClick={() => void copy("summary")}>
            {copied === "summary" ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
            {copied === "summary" ? "Đã sao chép bài làm" : "Sao chép bài làm"}
          </button>
        </div>
        {copied === "tutor" && (
          <p className="ui-small" role="status">
            Đã sao chép bài làm. Dán vào ô chat của Trợ lý AI để nhận nhận xét. Nhận xét của AI có thể sai; hãy đối
            chiếu với tiêu chí.
          </p>
        )}
      </div>
    </div>
  );
}
