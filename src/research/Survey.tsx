import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, PencilLine } from "lucide-react";
import { decimal } from "../foundation/language";
import { prefersLessMotion, present } from "../foundation/useHashTarget";
import { DoneMark } from "../ui/DoneMark";
import { Segmented } from "../ui/Segmented";
import { answerText, dmy, errorText, HELPFUL, ROUNDS } from "./labels";
import { daysTooEarly, surveyRoundNow } from "./nextStep";
import {
  saveSurvey,
  SURVEY_ANSWERS,
  SURVEY_ITEMS,
  type ChatbotHelpful,
  type ResearchData,
  type SurveyAnswer,
  type SurveyItemId,
  type SurveyRecord,
  type SurveyRound,
} from "./store";
import { Print } from "./Trail";
import { useResearch } from "./useResearch";

type Draft = {
  answers: Partial<Record<SurveyItemId, SurveyAnswer>>;
  quiz: string;
  helpful: ChatbotHelpful | null;
};
const draftOf = (record: SurveyRecord | undefined): Draft => ({
  answers: record ? { ...record.answers } : {},
  quiz: record?.quizScore == null ? "" : decimal(record.quizScore, Number.isInteger(record.quizScore) ? 0 : 2),
  helpful: record?.chatbotHelpful ?? null,
});

const HELPFUL_QUESTION = "Chatbot AI “Cứu trợ tập trung” có hữu ích với em trong việc chia nhỏ nhiệm vụ không?";
const score = (q: number | null) => (q === null ? "Chưa làm" : `${decimal(q, Number.isInteger(q) ? 0 : 2)} trên 10`);

/** What was answered; once both rounds are in, the first answer stands beside the second. */
function Answers({ record, before }: { record: SurveyRecord; before?: SurveyRecord }) {
  const rows: [string, string, string | null][] = SURVEY_ITEMS.map((q) => [
    q.vi,
    answerText(q.id, record.answers[q.id]),
    before ? answerText(q.id, before.answers[q.id]) : null,
  ]);
  rows.push(["Điểm bài kiểm tra nhận thức", score(record.quizScore), before ? score(before.quizScore) : null]);
  if (record.round === "post" && record.chatbotHelpful) rows.push([HELPFUL_QUESTION, HELPFUL[record.chatbotHelpful], null]);
  return (
    <dl className="sv-answers-given" data-compare={before ? "" : undefined}>
      {rows.map(([question, now, then]) => (
        <div key={question}>
          <dt>{question}</dt>
          {then !== null && (
            <dd>
              <small>Lần 1</small>
              {then}
            </dd>
          )}
          <dd data-now="">
            {before && <small>Lần 2</small>}
            {now}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The report's four-item survey, answered before (Lần 1) and after (Lần 2) the
 * seven weeks, one question at a time; then, in the second round, whether the
 * chatbot helped to break tasks down, and the school's awareness-test score.
 */
export default function Survey({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const saved = (r: SurveyRound) => data.surveys.find((s) => s.round === r);
  const asked = (useLocation().state as { round?: SurveyRound } | null)?.round;
  const [round, setRound] = useState<SurveyRound>(() => asked ?? surveyRoundNow(data, Date.now()));
  const record = saved(round);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => draftOf(record));
  const [at, setAt] = useState(0);
  const [back, setBack] = useState(false);
  const [problem, setProblem] = useState("");
  /** Told by the teacher to do the second round already. */
  const [sure, setSure] = useState(false);
  const early = round === "post" && !sure ? daysTooEarly(data, Date.now()) : null;
  const question = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const timer = useRef(0);

  const last = SURVEY_ITEMS.length + (round === "post" ? 1 : 0);
  const item = SURVEY_ITEMS[at];
  const helpfulStep = !item && at < last;
  const asking = !record || editing;

  useEffect(() => () => window.clearTimeout(timer.current), []);
  // A new question is read out and is where the keyboard goes on from.
  useEffect(() => {
    if (moved.current) present(question.current);
    moved.current = false;
  }, [at, asking]);

  function go(to: number) {
    window.clearTimeout(timer.current);
    moved.current = true;
    setBack(to < at);
    setAt(to);
    setProblem("");
  }
  /** Shows the chosen answer for a moment, then turns to the next question. */
  function choose(change: (old: Draft) => Draft) {
    setDraft(change);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => go(at + 1), prefersLessMotion() ? 0 : 420);
  }
  function pick(next: SurveyRound) {
    window.clearTimeout(timer.current);
    setRound(next);
    setDraft(draftOf(saved(next)));
    setEditing(false);
    setAt(0);
    setBack(false);
    setProblem("");
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const quiz = draft.quiz.trim() === "" ? null : Number(draft.quiz.replace(",", "."));
    try {
      if (quiz !== null && !Number.isFinite(quiz)) throw new Error("Điểm bài kiểm tra cần là một số.");
      update((old) =>
        saveSurvey(old, round, {
          answers: draft.answers,
          quizScore: quiz,
          chatbotHelpful: round === "post" ? draft.helpful : null,
        }),
      );
      moved.current = true;
      setEditing(false);
      setProblem("");
    } catch (reason) {
      setProblem(errorText(reason));
    }
  }

  const answered = (i: number) =>
    SURVEY_ITEMS[i] ? Boolean(draft.answers[SURVEY_ITEMS[i].id]) : i < last ? draft.helpful !== null : draft.quiz.trim() !== "";
  const choices = item
    ? SURVEY_ANSWERS.map((letter, i) => ({
        key: letter,
        mark: letter as string,
        text: item.options[i] as string,
        on: draft.answers[item.id] === letter,
        set: (old: Draft): Draft => ({ ...old, answers: { ...old.answers, [item.id]: letter } }),
      }))
    : (Object.keys(HELPFUL) as ChatbotHelpful[]).map((h, i) => ({
        key: h,
        mark: SURVEY_ANSWERS[i] as string,
        text: HELPFUL[h],
        on: draft.helpful === h,
        set: (old: Draft): Draft => ({ ...old, helpful: h }),
      }));

  return (
    <div className="sv">
      <Segmented
        label="Lần khảo sát"
        value={round}
        options={[
          { id: "pre", label: ROUNDS.pre },
          { id: "post", label: ROUNDS.post },
        ]}
        onChange={pick}
      />
      {early !== null ? (
        <div className="ui-note" role="group" aria-label="Khảo sát lần 2 để dành cho cuối đợt">
          <p>
            Lần 2 để dành cho cuối đợt, khoảng 7 tuần sau lần 1. Em vừa làm lần 1 {early ? `cách đây ${early} ngày` : "hôm nay"}, làm
            tiếp bây giờ thì chưa so được gì.
          </p>
          <div className="ui-actions">
            <button type="button" className="ui-btn" data-size="sm" onClick={() => pick("pre")}>
              Xem lại lần 1
            </button>
            <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => setSure(true)}>
              Thầy cô bảo em làm bây giờ
            </button>
          </div>
        </div>
      ) : asking ? (
        <form className="sv-ask" data-ground="deep" onSubmit={submit}>
          <div className="sv-steps">
            {Array.from({ length: last + 1 }, (_, i) => (
              <svg key={i} viewBox="-14 -25 28 50" aria-hidden="true" data-state={i === at ? "now" : answered(i) ? "done" : "todo"}>
                <Print left={i % 2 === 0} />
              </svg>
            ))}
            <p>
              Câu {at + 1} trong {last + 1}
            </p>
          </div>
          <div className="sv-card" key={`${round}-${at}`} data-back={back || undefined}>
            <h2 className="ui-h2" ref={question} tabIndex={-1} id="sv-question">
              {item ? item.vi : helpfulStep ? HELPFUL_QUESTION : "Điểm bài kiểm tra nhận thức về Popcorn Brain"}
            </h2>
            {at < last ? (
              <div className="sv-choices" role="group" aria-labelledby="sv-question">
                {choices.map((c) => (
                  <button key={c.key} type="button" aria-pressed={c.on} onClick={() => choose(c.set)}>
                    <b>{c.mark}</b>
                    <span>{c.text}</span>
                  </button>
                ))}
              </div>
            ) : (
              <label className="sv-score">
                <span className="ui-p">
                  Bài do nhà trường tổ chức, thang điểm 0 đến 10. Để trống nếu em chưa làm.
                </span>
                {/* A text field, not type="number": a number field silently empties a
                    decimal comma such as "4,5" in some browsers, which would lose the score. */}
                <span className="sv-score-field">
                  <input
                    type="text"
                    className="ui-input"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={5}
                    placeholder="–"
                    aria-label="Điểm bài kiểm tra nhận thức, từ 0 đến 10"
                    value={draft.quiz}
                    onChange={(e) => {
                      // Read now: React may settle the field again before the update runs.
                      const quiz = e.target.value;
                      setDraft((old) => ({ ...old, quiz }));
                    }}
                  />
                  trên 10
                </span>
              </label>
            )}
          </div>
          {problem && (
            <p className="ui-alert" role="alert">
              {problem}
            </p>
          )}
          <div className="sv-nav">
            {at > 0 && (
              <button type="button" className="ui-btn" data-kind="line" onClick={() => go(at - 1)}>
                <ArrowLeft size={19} aria-hidden="true" />
                Câu trước
              </button>
            )}
            {at < last ? (
              (answered(at) || helpfulStep) && (
                <button type="button" className="ui-btn" data-kind="line" onClick={() => go(at + 1)}>
                  {answered(at) ? "Câu tiếp" : "Bỏ qua câu này"}
                  <ArrowRight size={19} className="ui-go" aria-hidden="true" />
                </button>
              )
            ) : (
              <button type="submit" className="ui-btn" data-size="lg">
                Lưu phiếu khảo sát
              </button>
            )}
          </div>
        </form>
      ) : (
        <section className="sv-saved" aria-labelledby="sv-saved">
          <header>
            <DoneMark />
            <div>
              <h2 id="sv-saved" className="ui-h2" ref={question} tabIndex={-1}>
                Đã lưu khảo sát {ROUNDS[round].toLowerCase()}
              </h2>
              <p className="ui-p">
                Ngày {dmy(record.date)}. {round === "pre" && !saved("post") && "Lần 2 em làm khi đợt nghiên cứu kết thúc."}
              </p>
            </div>
          </header>
          <Answers record={record} before={round === "post" ? saved("pre") : undefined} />
          <button
            type="button"
            className="ui-link"
            onClick={() => {
              setDraft(draftOf(record));
              moved.current = true;
              setAt(0);
              setBack(false);
              setEditing(true);
            }}
          >
            <PencilLine size={18} aria-hidden="true" />
            Sửa câu trả lời
          </button>
        </section>
      )}
    </div>
  );
}
