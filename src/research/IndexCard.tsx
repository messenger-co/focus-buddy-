import { useEffect, useRef, useState } from "react";
import { BookOpen, FlagTriangleRight, Hourglass, Power, ShieldCheck, type LucideIcon } from "lucide-react";
import { decimal } from "../foundation/language";
import { present } from "../foundation/useHashTarget";
import { DoneMark } from "../ui/DoneMark";
import { Fold } from "../ui/Fold";
import { Stars } from "../ui/Stars";
import JoinPrompt from "./JoinPrompt";
import { dmy, errorText } from "./labels";
import {
  addAssessment,
  CRITERIA,
  CRITERION_IDS,
  indexOf,
  readDraftScores,
  validScores,
  writeDraftScores,
  type CriterionId,
  type ResearchData,
  type Scores,
} from "./store";
import { useResearch } from "./useResearch";

/** The pictures the campaign's poster gives the five criteria. */
const ICONS: Record<CriterionId, LucideIcon> = {
  attention: Hourglass,
  distraction: ShieldCheck,
  reading: BookOpen,
  persistence: FlagTriangleRight,
  device: Power,
};

const BIG_STAR =
  "M100 14c5.500 0 10 3 12.500 8l19.500 40 44 6.500c12 1.700 17 16.500 8 25l-32 31.500 7.500 44c2 12-10.500 21-21 15.500L100 163.500 61.500 184.500c-10.500 5.500-23-3.500-21-15.500l7.500-44-32-31.500c-9-8.500-4-23.300 8-25L68 62l19.500-40c2.500-5 7-8 12.500-8z";

/** One star that fills up as far as the average goes: 3 of 5 fills three fifths. */
function AverageStar({ average, rated }: { average: number | null; rated: number }) {
  const level = average === null ? 0 : average / 5;
  return (
    <div className="ix-average" aria-live="polite">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <clipPath id="ix-star">
          <path d={BIG_STAR} />
        </clipPath>
        <path className="ix-star-back" d={BIG_STAR} />
        <g clipPath="url(#ix-star)">
          <g className="ix-level" style={{ translate: `0 ${(190 - level * 180).toFixed(1)}px` }}>
            <path d="M-120 6c20-9 40-9 60 0s40 9 60 0 40-9 60 0 40 9 60 0 40-9 60 0 40 9 60 0v210h-360z" />
          </g>
        </g>
      </svg>
      <p>
        {average === null ? (
          <>
            <strong>{rated}/5</strong>
            tiêu chí đã chấm
          </>
        ) : (
          <>
            <strong>{decimal(average, 2)}</strong>
            trung bình 5 tiêu chí
          </>
        )}
      </p>
    </div>
  );
}

/** Every saved score, a column for each time. */
function History({ data }: { data: ResearchData }) {
  return (
    <div className="ui-table-wrap" tabIndex={0} role="group" aria-label="Các lần em đã chấm">
      <table className="ui-table">
        <thead>
          <tr>
            <th scope="col">Tiêu chí</th>
            {data.assessments.map((a, i) => (
              <th scope="col" key={a.id}>
                {i === 0 ? "Lần đầu" : `Lần ${i + 1}`}
                <small>{dmy(a.date)}</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CRITERIA.map((c) => (
            <tr key={c.id}>
              <th scope="row">{c.vi}</th>
              {data.assessments.map((a) => (
                <td key={a.id}>{a.scores[c.id]}</td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Trung bình</th>
            {data.assessments.map((a) => (
              <td key={a.id}>{decimal(indexOf(a.scores), 2)}</td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/**
 * "Bộ chỉ số Popcorn Brain": five criteria, each self-scored 1–5. Shows the
 * average only as arithmetic; it gives no diagnosis or rating band. Earlier
 * scores stay folded away while a new one is made, so they do not steer it.
 */
export default function IndexCard({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const [scores, setScores] = useState<Partial<Scores>>(readDraftScores);
  const latest = data.assessments.at(-1);
  // Coming back to scores that are already saved opens on the result, not on a filled-in form.
  const [saved, setSaved] = useState(() => Boolean(latest) && CRITERION_IDS.every((id) => scores[id] === latest!.scores[id]));
  const [problem, setProblem] = useState("");
  const result = useRef<HTMLHeadingElement>(null);
  const justSaved = useRef(false);
  useEffect(() => {
    if (saved && justSaved.current) present(result.current);
    justSaved.current = false;
  }, [saved]);
  const rated = CRITERION_IDS.filter((id) => scores[id]).length;
  const average = validScores(scores) ? indexOf(scores) : null;

  function rate(id: CriterionId, value: number) {
    const next = { ...scores, [id]: value };
    setScores(next);
    // The draft also picks the 20-minute task, so older scores stay until they are replaced.
    writeDraftScores({ ...readDraftScores(), ...next });
    setProblem("");
  }
  function save() {
    if (!validScores(scores)) return;
    try {
      update((old) => addAssessment(old, scores));
      justSaved.current = true;
      setSaved(true);
    } catch (reason) {
      setProblem(errorText(reason));
    }
  }

  const count = data.assessments.length;
  return (
    <div className="ix">
      {saved && latest ? (
        <section className="ix-saved" aria-labelledby="ix-saved">
          <DoneMark />
          <div>
            <h2 id="ix-saved" className="ui-h2" tabIndex={-1} ref={result}>
              Trung bình {decimal(indexOf(latest.scores), 2)} sao
            </h2>
            <p className="ui-p">
              {count > 1
                ? `Lần chấm thứ ${count}, ngày ${dmy(latest.date)}. Lần đầu em chấm ${decimal(indexOf(data.assessments[0].scores), 2)} sao.`
                : `Lần đầu, ngày ${dmy(latest.date)}. Đây là mốc để cuối đợt em so với chính mình.`}
            </p>
            <button
              type="button"
              className="ui-btn"
              data-kind="line"
              onClick={() => {
                setScores({});
                setSaved(false);
              }}
            >
              Chấm lần mới
            </button>
          </div>
        </section>
      ) : (
        <section className="ix-form" data-ground="deep" aria-label="Chấm 5 tiêu chí">
          <ul>
            {CRITERIA.map((c) => {
              const Icon = ICONS[c.id];
              return (
                <li key={c.id}>
                  <span className="ui-row-icon" aria-hidden="true">
                    <Icon size={24} />
                  </span>
                  <strong>{c.vi}</strong>
                  <Stars
                    label={`Chấm ${c.vi}`}
                    value={scores[c.id] ?? 0}
                    say={(n) => `${n} sao cho ${c.vi}`}
                    onChange={(n) => rate(c.id, n)}
                  />
                </li>
              );
            })}
          </ul>
          <div className="ix-side">
            <AverageStar average={average} rated={rated} />
            {data.consent.granted ? (
              <button type="button" className="ui-btn" data-size="lg" disabled={average === null} onClick={save}>
                {average === null ? `Còn ${5 - rated} tiêu chí` : "Lưu lần chấm này"}
              </button>
            ) : (
              <JoinPrompt what="lần tự chấm" />
            )}
            {problem && (
              <p className="ui-alert" role="alert">
                {problem}
              </p>
            )}
          </div>
        </section>
      )}
      <div className="ui-folds">
        {count > 0 && (
          <Fold title="Các lần em đã chấm" note={`${count} lần`}>
            <History data={data} />
          </Fold>
        )}
        <Fold title="Điểm này nói lên điều gì?">
          <p className="ui-p">
            Đây là tự đánh giá hành vi học tập theo bộ chỉ số của nhóm nghiên cứu, không phải chẩn đoán y khoa. Ứng dụng
            không xếp loại hay đặt ngưỡng cho điểm số. Trung bình = tổng số sao của 5 tiêu chí ÷ 5.
          </p>
        </Fold>
      </div>
    </div>
  );
}
