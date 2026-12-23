import { useState } from "react";
import { ArrowRight, BookOpen, Check, Sprout, Target } from "lucide-react";
import { EXERCISES } from "../data";
import { CampaignFigureCard } from "../foundation/CampaignShowcase";
import type { Buddy } from "../state";
import Modal from "../ui/Modal";
import { MissionRows, PageTitle } from "./parts";

export default function MissionsPage({ buddy }: { buddy: Buddy; busy: boolean }) {
  const [exercise, setExercise] = useState<(typeof EXERCISES)[number] | null>(
    null,
  );
  const [choice, setChoice] = useState<number | null>(null);
  const [result, setResult] = useState<{
    correct: boolean;
    awarded_xp: number;
    explanation: string;
  } | null>(null);
  const [subject, setSubject] = useState("all");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const subjects = Array.from(new Set(EXERCISES.map((ex) => ex.subject)));
  const visibleExercises = EXERCISES.map((ex, idx) => ({ ex, idx })).filter(
    ({ ex }) => subject === "all" || ex.subject === subject,
  );
  const completedCount = buddy.progress.completed_exercises.length;
  const submit = async () => {
    if (!exercise || choice === null) return;
    setSubmitting(true);
    setError("");
    try {
      setResult(await buddy.submitExercise(exercise.id, choice));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <>
      <PageTitle
        title="Những nhiệm vụ nhỏ, niềm vui lớn"
        description="Khám phá theo nhịp của bạn. Mỗi lần thử đều là một cơ hội để học."
      />
      <div className="campaign-pair-grid">
        <CampaignFigureCard
          assetId="card-what-to-know"
          compact
        />
        <CampaignFigureCard
          assetId="card-reset-guide"
          compact
        />
      </div>
      <section className="card">
        <div className="section-heading">
          <h2>Mục tiêu đầu tiên</h2>
          <Target size={20} />
        </div>
        <MissionRows buddy={buddy} />
      </section>
      <div className="section-heading standalone">
        <div>
          <h2>Thử thách dành cho bạn</h2>
        </div>
        <span className="muted">
          {completedCount}/{EXERCISES.length} bài tập đã hoàn thành
        </span>
      </div>
      <div className="filter-tabs mission-filters" role="group" aria-label="Lọc bài tập theo môn">
        <button
          type="button"
          className={`filter-tab${subject === "all" ? " active" : ""}`}
          aria-pressed={subject === "all"}
          onClick={() => setSubject("all")}
        >
          Tất cả ({EXERCISES.length})
        </button>
        {subjects.map((sub) => (
          <button
            key={sub}
            type="button"
            className={`filter-tab${subject === sub ? " active" : ""}`}
            aria-pressed={subject === sub}
            onClick={() => setSubject(sub)}
          >
            {sub}
          </button>
        ))}
      </div>
      <div className="exercise-grid">
        {visibleExercises.map(({ ex, idx }) => (
          <button
            className="card exercise-card"
            key={ex.id}
            onClick={() => {
              setExercise(ex);
              setChoice(null);
              setResult(null);
              setError("");
            }}
          >
            <span
              className={`exercise-art ${["mint", "peach", "lavender"][idx % 3]}`}
            >
              {idx % 3 === 0 ? (
                <Target size={40} strokeWidth={1.3} />
              ) : idx % 3 === 1 ? (
                <Sprout size={44} strokeWidth={1.3} />
              ) : (
                <BookOpen size={40} strokeWidth={1.3} />
              )}
            </span>
            <h3>{ex.title}</h3>
            <span className="exercise-subject">{ex.subject}</span>
            <p>{ex.question}</p>
            <div>
              <span className="reward-tag">
                {buddy.progress.completed_exercises.includes(ex.id) ? (
                  <>
                    <Check size={14} />
                    Đã hoàn thành
                  </>
                ) : (
                  "+30 điểm"
                )}
              </span>
              <ArrowRight size={18} />
            </div>
          </button>
        ))}
      </div>
      {exercise && (
        <Modal title={exercise.title} close={() => setExercise(null)}>
          <span className="pill">
            {exercise.subject} · +30 điểm lần đầu trả lời đúng
          </span>
          <h3 className="exercise-question">{exercise.question}</h3>
          <div className="answer-options">
            {exercise.options.map((option, i) => (
              <button
                key={option}
                aria-label={`Đáp án ${String.fromCharCode(65 + i)}: ${option}`}
                aria-pressed={choice === i}
                disabled={submitting || result?.correct}
                onClick={() => {
                  setChoice(i);
                  setResult(null);
                }}
                className={`answer-option ${choice === i ? "selected" : ""}`}
              >
                <span>{String.fromCharCode(65 + i)}</span>
                {option}
                {choice === i && <Check size={17} />}
              </button>
            ))}
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {result && (
            <div
              className={`exercise-feedback ${result.correct ? "correct" : ""}`}
              role="status"
            >
              <strong>
                {result.correct
                  ? `Đúng rồi! ${result.awarded_xp ? `+${result.awarded_xp} điểm` : "Bạn đã nhận điểm cho bài này."}`
                  : "Gần đúng rồi, thử suy nghĩ thêm nhé."}
              </strong>
              <p>{result.explanation}</p>
            </div>
          )}
          <div className="button-row">
            <button
              className="button secondary"
              onClick={() => setExercise(null)}
            >
              {result?.correct ? "Hoàn tất" : "Để sau"}
            </button>
            {!result?.correct && (
              <button
                className="button primary"
                disabled={choice === null || submitting}
                onClick={() => void submit()}
              >
                {submitting ? "Đang kiểm tra…" : "Kiểm tra câu trả lời"}
              </button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
