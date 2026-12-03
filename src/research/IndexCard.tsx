import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Save, Star } from "lucide-react";
import { decimal, tr } from "../foundation/language";
import {
  addAssessment,
  CRITERIA,
  CRITERION_IDS,
  indexOf,
  readDraftScores,
  validScores,
  writeDraftScores,
  type Scores,
} from "./store";
import { useResearch } from "./useResearch";

/**
 * "Bộ chỉ số Popcorn Brain": five criteria, each self-scored 1–5.
 * Shows the average only as arithmetic; it gives no diagnosis or rating band.
 */
export default function IndexCard({ compact = false }: { compact?: boolean }) {
  const [scores, setScores] = useState<Partial<Scores>>(readDraftScores);
  const [research, update] = useResearch();
  const [message, setMessage] = useState("");
  const rated = CRITERION_IDS.filter((id) => scores[id]).length;
  const complete = validScores(scores);
  const total = CRITERION_IDS.reduce((sum, id) => sum + (scores[id] ?? 0), 0);

  function rate(id: (typeof CRITERION_IDS)[number], value: number) {
    const next = { ...scores, [id]: value };
    setScores(next);
    writeDraftScores(next);
    setMessage("");
  }
  function save() {
    if (!complete) return;
    try {
      update((old) => addAssessment(old, scores));
      setMessage(
        tr(
          "Đã lưu lần đánh giá vào hồ sơ nghiên cứu trên thiết bị này.",
          "Saved this assessment to the research record on this device.",
        ),
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <div className={`pb-index${compact ? " compact" : ""}`}>
      <div className="pb-index-list">
        {CRITERIA.map((criterion) => {
          const current = scores[criterion.id] ?? 0;
          const name = tr(criterion.vi, criterion.en);
          return (
            <div key={criterion.id} className="pb-index-row">
              <strong>{name}</strong>
              <div
                className="footprint-stars"
                role="group"
                aria-label={tr(`Đánh giá ${name}`, `Rate: ${name}`)}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`footprint-star${star <= current ? " active" : ""}`}
                    aria-label={tr(`${star} sao cho ${name}`, `${star} stars for ${name}`)}
                    aria-pressed={current === star}
                    onClick={() => rate(criterion.id, star)}
                  >
                    <Star size={15} fill={star <= current ? "currentColor" : "none"} />
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="pb-index-foot">
        <p className="pb-index-sum" aria-live="polite">
          {complete ? (
            <>
              <strong>
                {tr("Chỉ số trung bình", "Average index")}:{" "}
                {decimal(indexOf(scores as Scores), 2)}
              </strong>{" "}
              <span>
                = {total} ÷ 5 · {tr("thang 1–5", "scale 1–5")}
              </span>
            </>
          ) : (
            tr(
              `Đã chấm ${rated}/5 tiêu chí.`,
              `${rated}/5 criteria rated.`,
            )
          )}
        </p>
        {research.consent.granted ? (
          <button
            type="button"
            className="button secondary"
            disabled={!complete}
            onClick={save}
          >
            <Save size={15} /> {tr("Lưu lần đánh giá", "Save this assessment")}
          </button>
        ) : (
          <Link className="inline-link" to="/nghien-cuu">
            {tr(
              "Tham gia hồ sơ nghiên cứu để lưu theo ngày",
              "Join the research record to save dated results",
            )}
          </Link>
        )}
      </div>
      <p className="pb-index-note muted">
        {tr(
          "Đây là tự đánh giá hành vi học tập theo bộ chỉ số của nhóm nghiên cứu, không phải chẩn đoán y khoa. Ứng dụng không xếp loại hay đặt ngưỡng cho điểm số.",
          "This is a self-assessment of study behaviour using the research team's index, not a medical diagnosis. The app does not grade or set cut-offs for the scores.",
        )}
      </p>
      {message && (
        <p className="pb-index-message" role="status">
          <Check size={14} /> {message}
        </p>
      )}
    </div>
  );
}
