import { useState, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { locale } from "../foundation/language";
import { setFamilyRules, type ResearchData } from "../research/store";
import { useResearch } from "../research/useResearch";
import JoinPrompt from "../research/JoinPrompt";
import { Pick } from "../ui/Pick";
import { Poster } from "../ui/Poster";
import Evening from "./Evening";
import { RULES_NO, RULES_YES } from "./familyText";
import { FAMILY_PLEDGE } from "./pledgeText";
import RuleArt from "./RuleArt";
import "./house.css";

export const when = (iso: string) => new Date(iso).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
export const reasonText = (reason: unknown) => (reason instanceof Error ? reason.message : String(reason));

function Signed({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const [error, setError] = useState("");
  const signed = data.family.rulesSignedAt;
  return (
    <>
      <Pick
        title="Gia đình em đã ký bản giấy Quy tắc gia đình số"
        note={
          signed
            ? `Đã ghi nhận lúc ${when(signed)}`
            : "Bản giấy có chữ ký của học sinh và cha mẹ. App không lưu chữ ký hay họ tên."
        }
        on={Boolean(signed)}
        onChange={(on) => {
          try {
            update((old) => setFamilyRules(old, on));
            setError("");
          } catch (reason) {
            setError(reasonText(reason));
          }
        }}
      />
      {error && (
        <p className="ui-alert" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

/** One room of the house: a rule under its window. Ticking the rule switches the light on. */
function Room({ rule, on, onChange }: { rule: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="hs-room" data-lit={on || undefined}>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className="hs-window" aria-hidden="true">
        <RuleArt rule={rule} />
        <i>
          <Check size={17} strokeWidth={3.4} />
        </i>
      </span>
      <span className="hs-rule">{rule}</span>
    </label>
  );
}

/**
 * The Family Digital Rules as a house at dusk with ten rooms. The family goes
 * through the rules together: each one they already keep lights its room. The
 * ticks are only for looking at together and are never stored.
 */
export default function FamilyRules({ data }: { data: ResearchData }) {
  const [kept, setKept] = useState<readonly string[]>([]);
  const all = RULES_NO.length + RULES_YES.length;
  const floor = (title: string, rules: readonly string[]) => (
    <fieldset className="hs-floor">
      <legend>{title}</legend>
      <div>
        {rules.map((rule) => (
          <Room
            key={rule}
            rule={rule}
            on={kept.includes(rule)}
            onChange={(on) => setKept((old) => (on ? [...old, rule] : old.filter((r) => r !== rule)))}
          />
        ))}
      </div>
    </fieldset>
  );
  return (
    <>
      <div className="ui-head">
        <h2 className="ui-h2">Quy tắc gia đình số</h2>
        <p className="ui-lead">
          Cả nhà cùng đọc. Điều nào nhà mình đã làm được thì bấm vào, một ô cửa sẽ sáng đèn.
        </p>
      </div>
      <div
        className="hs"
        data-ground="deep"
        data-panel=""
        data-full={kept.length === all || undefined}
        style={{ "--k": kept.length / all } as CSSProperties}
      >
        <div className="hs-sky" aria-hidden="true">
          <Evening />
        </div>
        <div className="hs-roof" aria-hidden="true">
          <svg className="hs-top" viewBox="0 0 138 84">
            <path d="M22 84V20M8 28h28M12 38h20M22 20v-8" stroke="#4b130b" strokeWidth="3.4" strokeLinecap="round" fill="none" />
            <path d="M64 84v-16M118 84v-16M64 70h54" stroke="#4b130b" strokeWidth="6" fill="none" />
            <rect x="54" y="32" width="74" height="38" rx="19" fill="#7d8fb8" />
            <path d="M73 32h36a19 19 0 0 1 18 13H55a19 19 0 0 1 18-13Z" fill="#ffd9ae" fillOpacity="0.75" />
            <path d="M76 32v38M106 32v38" stroke="#5a6a94" strokeWidth="2.6" />
            <rect x="84" y="25" width="14" height="8" rx="3" fill="#5a6a94" />
          </svg>
          <i />
        </div>
        <div className="hs-wall">
          {floor("5 KHÔNG", RULES_NO)}
          {floor("5 CÓ", RULES_YES)}
        </div>
        <p role="status">
          {kept.length === all ? (
            <strong>Cả mười ô cửa đều sáng!</strong>
          ) : (
            <>
              <strong>{`${kept.length}/${all}`}</strong> ô cửa sáng đèn
            </>
          )}
        </p>
      </div>
      <p className="ui-small hs-note">Các dấu tích chỉ để cả nhà cùng xem, app không lưu lại.</p>

      <section className="fh-form" aria-labelledby="fr-pledge">
        <Poster id="family-digital-rules" name="Quy tắc gia đình số" sizes="(max-width: 899px) 88vw, 420px" />
        <div>
          <h3 id="fr-pledge" className="ui-h2">
            Gia đình cùng cam kết
          </h3>
          <ul className="fh-checks">
            {FAMILY_PLEDGE.map((line) => (
              <li key={line}>
                <Check size={20} strokeWidth={2.6} aria-hidden="true" />
                {line}
              </li>
            ))}
          </ul>
          <p className="fh-message">Thông điệp: bớt lướt, tăng tập trung, sống trọn từng khoảnh khắc!</p>
          {data.consent.granted ? <Signed data={data} /> : <JoinPrompt what="việc gia đình đã ký" />}
        </div>
      </section>
    </>
  );
}
