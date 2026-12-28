import type { ReactNode } from "react";
import { FlaskConical } from "lucide-react";
import { BetaOff, NotFound } from "../shell/LostPage";
import { Fold } from "../ui/Fold";
import { BETA_FEATURES, BETA_TITLE, betaAllowed, noBeta, setBeta, useBeta, writeBeta, type BetaId } from "./beta";

/** Settings section: one switch per feature that the research does not need. */
export function BetaSettings() {
  const flags = useBeta();
  const enabled = BETA_FEATURES.filter((f) => flags[f.id]).length;
  if (!betaAllowed()) return null;
  return (
    <Fold title={BETA_TITLE} icon={<FlaskConical size={21} />}>
      <section className="st-part" aria-label={BETA_TITLE}>
        <p>
          Các phần dưới đây không thuộc yêu cầu của đề tài Popcorn Brain nên tắt sẵn. Bật chỉ để thử. Lựa chọn lưu trên
          máy này, dữ liệu cũ vẫn còn.
        </p>
      <ul className="st-beta">
        {BETA_FEATURES.map((f) => (
          <li key={f.id}>
            <label className="st-tick">
              <input
                type="checkbox"
                className="ui-tick"
                role="switch"
                checked={flags[f.id]}
                aria-describedby={`beta-hint-${f.id}`}
                onChange={(e) => setBeta(f.id, e.target.checked)}
              />
              <span>
                <strong>{f.vi}</strong>
                <small id={`beta-hint-${f.id}`}>{f.hintVi}</small>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p className="st-count" aria-live="polite">
        {`Đang bật ${enabled}/${BETA_FEATURES.length} tính năng thử nghiệm.`}
      </p>
      {enabled > 0 && (
        <button type="button" className="ui-btn" data-kind="line" onClick={() => writeBeta(noBeta())}>
          Tắt tất cả tính năng thử nghiệm
        </button>
      )}
    </section>
    </Fold>
  );
}

/** Serves a beta page only while its switch is on; otherwise explains where to turn it on. */
export function BetaGate({
  id,
  openSettings,
  children,
}: {
  id: BetaId;
  openSettings: () => void;
  children: ReactNode;
}) {
  const flags = useBeta();
  if (flags[id]) return <>{children}</>;
  if (!betaAllowed()) return <NotFound />;
  return <BetaOff name={BETA_FEATURES.find((f) => f.id === id)!.vi} openSettings={openSettings} />;
}
