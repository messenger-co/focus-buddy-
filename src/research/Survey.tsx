import { useState, type FormEvent } from "react";
import { ClipboardList, Save } from "lucide-react";
import { locale, tr } from "../foundation/language";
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

export const ROUNDS: Record<SurveyRound, [string, string]> = {
  pre: ["Lần 1 · Trước tác động", "Round 1 · Before the intervention"],
  post: ["Lần 2 · Sau tác động", "Round 2 · After the intervention"],
};
export const HELPFUL: Record<ChatbotHelpful, [string, string]> = {
  yes: ["Có, Chatbot giúp em chia nhỏ nhiệm vụ", "Yes, the chatbot helped me break tasks down"],
  no: ["Chưa thấy hữu ích", "Not helpful yet"],
  unused: ["Em chưa dùng Chatbot", "I haven't used the chatbot"],
};
const pair = (p: readonly [string, string]) => tr(p[0], p[1]);

/** Text of one answer, e.g. "B. Đã nghe nhưng chưa hiểu rõ". */
export function answerText(item: SurveyItemId, answer: SurveyAnswer) {
  const q = SURVEY_ITEMS.find((x) => x.id === item)!;
  return `${answer}. ${pair(q.options[SURVEY_ANSWERS.indexOf(answer)])}`;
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
      if (quiz !== null && !Number.isFinite(quiz)) throw new Error(tr("Điểm bài kiểm tra cần là một số.", "The test score must be a number."));
      update((old) =>
        saveSurvey(old, round, {
          answers: draft.answers,
          quizScore: quiz,
          chatbotHelpful: round === "post" ? draft.helpful : null,
        }),
      );
      setMessage({ ok: true, text: tr(`Đã lưu ${ROUNDS[round][0]}.`, `${ROUNDS[round][1]} saved.`) });
    } catch (reason) {
      setMessage({ ok: false, text: reason instanceof Error ? reason.message : String(reason) });
    }
  }

  const pre = saved("pre");
  const post = saved("post");
  return (
    <div className="pb-survey">
      <div className="pb-survey-tabs" role="tablist" aria-label={tr("Lần khảo sát", "Survey round")}>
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
            <strong>{pair(ROUNDS[r])}</strong>
            <small>
              {saved(r)
                ? tr(`Đã lưu ${saved(r)!.date}`, `Saved ${saved(r)!.date}`)
                : tr("Chưa làm", "Not done yet")}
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
              {qi + 1}. {tr(q.vi, q.en)}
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
                      <b>{value}.</b> {pair(option)}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}

        <label className="pb-quiz">
          <span>
            {tr(
              "Điểm bài kiểm tra nhận thức về Popcorn Brain do nhà trường tổ chức (thang 0–10). Để trống nếu em chưa làm.",
              "Your score in the school's Popcorn Brain awareness test (0–10). Leave empty if you haven't taken it.",
            )}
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
              {tr(
                "5. Chatbot AI “Cứu trợ tập trung” có hữu ích với em trong việc chia nhỏ nhiệm vụ không?",
                "5. Was the “Focus Rescue” AI chatbot useful for breaking your tasks down?",
              )}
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
                  <span>{pair(HELPFUL[h])}</span>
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
          {current ? tr("Cập nhật câu trả lời", "Update my answers") : tr("Lưu phiếu khảo sát", "Save the survey")}
        </button>
        {current && (
          <p className="muted pb-survey-note">
            {tr(
              `Đã lưu lúc ${new Date(current.createdAt).toLocaleString(locale)}. Lưu lại sẽ thay câu trả lời cũ của lần này.`,
              `Saved ${new Date(current.createdAt).toLocaleString(locale)}. Saving again replaces this round's answers.`,
            )}
          </p>
        )}
      </form>

      {pre && post && (
        <div className="dcs-table-wrap" tabIndex={0}>
          <table className="dcs-table">
            <caption className="sr-only">{tr("So sánh hai lần khảo sát", "Both survey rounds compared")}</caption>
            <thead>
              <tr>
                <th scope="col">
                  <ClipboardList size={13} aria-hidden="true" /> {tr("Câu hỏi", "Question")}
                </th>
                <th scope="col">{pair(ROUNDS.pre)}</th>
                <th scope="col">{pair(ROUNDS.post)}</th>
              </tr>
            </thead>
            <tbody>
              {SURVEY_ITEMS.map((q) => (
                <tr key={q.id}>
                  <td>{tr(q.vi, q.en)}</td>
                  <td>{answerText(q.id, pre.answers[q.id])}</td>
                  <td>{answerText(q.id, post.answers[q.id])}</td>
                </tr>
              ))}
              <tr>
                <td>{tr("Điểm bài kiểm tra nhận thức (0–10)", "Awareness test score (0–10)")}</td>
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
