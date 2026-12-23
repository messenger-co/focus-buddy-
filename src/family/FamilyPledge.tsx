import { useState } from "react";
import { PenLine } from "lucide-react";
import { PLEDGE_PERIODS, setPledge, type PledgePeriod, type ResearchData } from "../research/store";
import { useResearch } from "../research/useResearch";
import JoinPrompt from "../research/JoinPrompt";
import { Pick } from "../ui/Pick";
import { Poster } from "../ui/Poster";
import SmallArt, { type SmallArtId } from "../ui/scene/SmallArt";
import { reasonText, when } from "./FamilyRules";
import { PLEDGE_GOALS, PLEDGE_PERIOD_LABELS, STUDENT_PLEDGE } from "./pledgeText";

/** One picture for each line of the pledge, in its order. */
const ART: readonly SmallArtId[] = ["attention", "away", "time", "reading", "sport", "device"];
const GOAL_ART: readonly SmallArtId[] = ["hold", "sprout", "week", "balance"];

function Sign({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const [period, setPeriod] = useState<PledgePeriod | null>(data.family.pledgePeriod);
  const [error, setError] = useState("");
  const signed = data.family.pledgeSignedAt;
  function save(next: PledgePeriod | null, sign: boolean) {
    try {
      update((old) => setPledge(old, sign, next));
      setError("");
    } catch (reason) {
      setError(reasonText(reason));
    }
  }
  return (
    <>
      <fieldset className="ui-picks">
        <legend>Em sẽ thực hiện cam kết này:</legend>
        {PLEDGE_PERIODS.map((p) => (
          <Pick
            key={p}
            type="radio"
            name="pledge-period"
            title={PLEDGE_PERIOD_LABELS[p]}
            on={period === p}
            onChange={() => {
              setPeriod(p);
              setError("");
              if (signed) save(p, true);
            }}
          />
        ))}
      </fieldset>
      {error && (
        <p className="ui-alert" role="alert">
          {error}
        </p>
      )}
      {signed ? (
        <div className="fp-signed" role="status">
          <svg viewBox="0 0 260 60" aria-hidden="true">
            <path
              pathLength={1}
              d="M8 40c14-26 26-34 30-24 5 13-18 34-12 36 9 3 22-34 32-32 8 2-8 24 0 26 9 2 16-24 26-23 8 1-6 20 2 22 12 3 18-30 34-28 14 2-2 28 12 29 18 1 22-22 44-24 22-2 40 14 72 2"
            />
          </svg>
          <p>{`Đã ghi nhận em ký cam kết lúc ${when(signed)}`}</p>
          <button type="button" className="ui-link" onClick={() => save(null, false)}>
            Bỏ ghi nhận
          </button>
        </div>
      ) : (
        <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={() => save(period, true)}>
          <PenLine size={20} aria-hidden="true" />
          Em đã ký bản cam kết giấy
        </button>
      )}
      <p className="ui-small">
        Trên bản giấy có chữ ký của học sinh và giáo viên chủ nhiệm. App chỉ lưu ngày em ký và thời gian em chọn.
      </p>
    </>
  );
}

/** The student's pledge from the report: what it says, for how long, and that the paper form was signed. */
export default function FamilyPledge({ data }: { data: ResearchData }) {
  return (
    <>
      <div className="ui-head">
        <h2 className="ui-h2">Cam kết học tập tập trung</h2>
        <p className="ui-lead">Làm chủ sự chú ý – Học hiệu quả hơn – Phát triển bản thân mỗi ngày!</p>
      </div>
      <div className="fp" data-ground="wood">
        <section className="fp-paper" data-ground="paper" aria-labelledby="fp-lines">
          <h3 id="fp-lines" className="ui-h3">
            Em cam kết:
          </h3>
          <ol>
            {STUDENT_PLEDGE.map((line, i) => (
              <li key={line} className="sm-reach">
                <SmallArt id={ART[i]} />
                {line}
              </li>
            ))}
          </ol>
        </section>
        <div className="fp-sign">{data.consent.granted ? <Sign data={data} /> : <JoinPrompt what="cam kết của em" />}</div>
      </div>
      <section className="fh-form" data-turned="" aria-labelledby="fp-goals">
        <Poster id="focused-study-pledge" name="Cam kết học tập tập trung" sizes="(max-width: 899px) 88vw, 420px" />
        <div>
          <h3 id="fp-goals" className="ui-h2">
            Mục tiêu
          </h3>
          <ul className="fp-goals">
            {PLEDGE_GOALS.map((line, i) => (
              <li key={line} className="sm-reach">
                <SmallArt id={GOAL_ART[i]} />
                {line}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
