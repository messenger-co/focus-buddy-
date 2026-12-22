import { useState, type CSSProperties } from "react";
import {
  BedDouble,
  BookOpen,
  CalendarCheck,
  Check,
  HeartHandshake,
  MessagesSquare,
  MonitorX,
  PhoneOff,
  ShieldAlert,
  Target,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { locale } from "../foundation/language";
import { setFamilyRules, type ResearchData } from "../research/store";
import { useResearch } from "../research/useResearch";
import JoinPrompt from "../research/JoinPrompt";
import { Pick } from "../ui/Pick";
import { Poster } from "../ui/Poster";
import Evening from "./Evening";
import { RULES_NO, RULES_YES } from "./familyText";
import { FAMILY_PLEDGE } from "./pledgeText";

const RULES: readonly { text: string; icon: LucideIcon }[] = [
  ...RULES_NO.map((text, i) => ({ text, icon: [PhoneOff, Utensils, MonitorX, BedDouble, ShieldAlert][i] })),
  ...RULES_YES.map((text, i) => ({ text, icon: [CalendarCheck, Target, BookOpen, MessagesSquare, HeartHandshake][i] })),
];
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

/**
 * The Family Digital Rules. The family goes through the ten rules together:
 * each one they already keep lights one of the ten windows of the house. The
 * ticks are only for looking at together and are never stored.
 */
export default function FamilyRules({ data }: { data: ResearchData }) {
  const [kept, setKept] = useState<readonly number[]>([]);
  const [near, setNear] = useState<number | null>(null);
  const toggle = (i: number, on: boolean) => setKept((old) => (on ? [...old, i] : old.filter((n) => n !== i)));
  const group = (from: number, title: string) => (
    <fieldset className="ui-picks">
      <legend>{title}</legend>
      {RULES.slice(from, from + 5).map((rule, k) => {
        const i = from + k;
        return (
          <div key={rule.text} onPointerEnter={() => setNear(i)} onPointerLeave={() => setNear(null)}>
            <Pick title={rule.text} on={kept.includes(i)} onChange={(on) => toggle(i, on)} />
          </div>
        );
      })}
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
      <div className="fr">
        <div
          className="fr-house"
          data-ground="deep"
          data-full={kept.length === RULES.length || undefined}
          style={{ "--k": kept.length / RULES.length } as CSSProperties}
        >
          <div className="fr-sky" aria-hidden="true">
            <Evening />
          </div>
          <div className="fr-build" aria-hidden="true">
            <i className="fr-roof" />
            <div className="fr-wall">
              {RULES.map(({ text, icon: Icon }, i) => (
                <span
                  key={text}
                  data-on={kept.includes(i) || undefined}
                  data-near={near === i || undefined}
                  onClick={() => toggle(i, !kept.includes(i))}
                >
                  <Icon size={24} strokeWidth={2} />
                </span>
              ))}
            </div>
            <i className="fr-road" />
          </div>
          <p role="status">
            {kept.length === RULES.length ? (
              <strong>Cả mười ô cửa đều sáng!</strong>
            ) : (
              <>
                <strong>{`${kept.length}/10`}</strong> ô cửa sáng đèn
              </>
            )}
          </p>
        </div>
        <div className="fr-lists">
          {group(0, "5 KHÔNG")}
          {group(5, "5 CÓ")}
          <p className="ui-small">Các dấu tích chỉ để cả nhà cùng xem, app không lưu lại.</p>
        </div>
      </div>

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
