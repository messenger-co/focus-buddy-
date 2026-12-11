import { useState, type FormEvent } from "react";
import { ClipboardList, Save } from "lucide-react";
import { locale } from "../foundation/language";
import {
  saveSurvey,
  SURVEY_ANSWERS,
  SURVEY_ITEMS,
  type ChatbotHelpful,
  type SurveyAnswer,
  type SurveyItemId,
  type SurveyRecord,
  type SurveyRound,
} from "./store";
import { useResearch } from "./useResearch";

export const ROUNDS: Record<SurveyRound, string> = {
  pre: "Lần 1: trước tác động",
  post: "Lần 2: sau tác động",
};
export const HELPFUL: Record<ChatbotHelpful, string> = {
  yes: "Có, Chatbot giúp em chia nhỏ nhiệm vụ",
  no: "Chưa thấy hữu ích",
  unused: "Em chưa dùng Chatbot",
};

/** Text of one answer, e.g. "B. Đã nghe nhưng chưa hiểu rõ". */
export function answerText(item: SurveyItemId, answer: SurveyAnswer) {
  const q = SURVEY_ITEMS.find((x) => x.id === item)!;
  return `${answer}. ${q.options[SURVEY_ANSWERS.indexOf(answer)]}`;
}

type Draft = {
  answers: Partial<Record<SurveyItemId, SurveyAnswer>>;
  quiz: string;
  helpful: ChatbotHelpful | null;
};
const draftOf = (record: SurveyRecord | undefined): Draft => ({
  answers: record ? { ...record.answers } : {},
  quiz: record?.quizScore === null || record?.quizScore === undefined ? "" : String(record.quizScore),
  helpful: record?.chatbotHelpful ?? null,
});

/**
 * The report's four-item survey, answered before (Lần 1) and after (Lần 2)
 * the intervention, plus the school's awareness-test score and, after the
 * intervention, whether the chatbot helped to break tasks down.
 */
export default function Survey() {
  const [data, update] = useResearch();
  const saved = (round: SurveyRound) => data.surveys.find((s) => s.round === round);
  const [round, setRound] = useState<SurveyRound>(saved("pre") ? "post" : "pre");
  const [draft, setDraft] = useState<Draft>(() => draftOf(saved(round)));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const current = saved(round);

  if (!data.consent.granted) return null;

  function pick(next: SurveyRound) {
    setRound(next);
    setDraft(draftOf(saved(next)));
    setMessage(null);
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
      setMessage({ ok: true, text: `Đã lưu ${ROUNDS[round]}.` });
    } catch (reason) {
      setMessage({ ok: false, text: reason instanceof Error ? reason.message : String(reason) });
    }
  }

  const pre = saved("pre");
  const post = saved("post");
  return (
    <div className="pb-survey">
      <div className="pb-survey-tabs" role="tablist" aria-label="Lần khảo sát">
        {(Object.keys(ROUNDS) as SurveyRound[]).map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            id={`survey-tab-${r}`}
            aria-selected={r === round}
            aria-controls="survey-panel"
            className={`dcs-day${r === round ? " active" : ""}${saved(r) ? " has-data" : ""}`}
            onClick={() => pick(r)}
          >
            <strong>{ROUNDS[r]}</strong>
            <small>
              {saved(r)
                ? `Đã lưu ${saved(r)!.date}`
                : "Chưa làm"}
            </small>
          </button>
        ))}
      </div>

      <form
        id="survey-panel"
        role="tabpanel"
        aria-labelledby={`survey-tab-${round}`}
        className="dcs-form pb-survey-form"
        onSubmit={submit}
      >
        {SURVEY_ITEMS.map((q, qi) => (
          <fieldset key={q.id} className="pb-question">
            <legend>
              {qi + 1}. {q.vi}
            </legend>
            <div className="pb-options">
              {q.options.map((option, oi) => {
                const value = SURVEY_ANSWERS[oi];
                return (
                  <label key={value} className="pb-option">
                    <input
                      type="radio"
                      name={`survey-${round}-${q.id}`}
                      value={value}
                      checked={draft.answers[q.id] === value}
                      onChange={() =>
                        setDraft((old) => ({ ...old, answers: { ...old.answers, [q.id]: value } }))
                      }
                    />
                    <span>
                      <b>{value}.</b> {option}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}

        <label className="pb-quiz">
          <span>
            Điểm bài kiểm tra nhận thức về Popcorn Brain do nhà trường tổ chức (thang 0–10). Để trống nếu em chưa làm.
          </span>
          {/* A text field, not type="number": a number field silently empties a
              decimal comma such as "4,5" in some browsers, which would lose the score. */}
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            maxLength={5}
            value={draft.quiz}
            onChange={(e) => setDraft((old) => ({ ...old, quiz: e.target.value }))}
          />
        </label>

        {round === "post" && (
          <fieldset className="pb-question">
            <legend>
              5. Chatbot AI “Cứu trợ tập trung” có hữu ích với em trong việc chia nhỏ nhiệm vụ không?
            </legend>
            <div className="pb-options">
              {(Object.keys(HELPFUL) as ChatbotHelpful[]).map((h) => (
                <label key={h} className="pb-option">
                  <input
                    type="radio"
                    name="survey-post-helpful"
                    value={h}
                    checked={draft.helpful === h}
                    onChange={() => setDraft((old) => ({ ...old, helpful: h }))}
                  />
                  <span>{HELPFUL[h]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {message && (
          <p className={message.ok ? "form-success" : "form-error"} role={message.ok ? "status" : "alert"}>
            {message.text}
          </p>
        )}
        <button className="button primary" type="submit">
          <Save size={15} aria-hidden="true" />{" "}
          {current ? "Cập nhật câu trả lời" : "Lưu phiếu khảo sát"}
        </button>
        {current && (
          <p className="muted pb-survey-note">
            {`Đã lưu lúc ${new Date(current.createdAt).toLocaleString(locale)}. Lưu lại sẽ thay câu trả lời cũ của lần này.`}
          </p>
        )}
      </form>

      {pre && post && (
        <div className="dcs-table-wrap" tabIndex={0}>
          <table className="dcs-table">
            <caption className="sr-only">So sánh hai lần khảo sát</caption>
            <thead>
              <tr>
                <th scope="col">
                  <ClipboardList size={13} aria-hidden="true" /> Câu hỏi
                </th>
                <th scope="col">{ROUNDS.pre}</th>
                <th scope="col">{ROUNDS.post}</th>
              </tr>
            </thead>
            <tbody>
              {SURVEY_ITEMS.map((q) => (
                <tr key={q.id}>
                  <td>{q.vi}</td>
                  <td>{answerText(q.id, pre.answers[q.id])}</td>
                  <td>{answerText(q.id, post.answers[q.id])}</td>
                </tr>
              ))}
              <tr>
                <td>Điểm bài kiểm tra nhận thức (0–10)</td>
                <td>{pre.quizScore ?? "—"}</td>
                <td>{post.quizScore ?? "—"}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
