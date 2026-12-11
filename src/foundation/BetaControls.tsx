import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { FlaskConical, Home, Settings } from "lucide-react";
import { tr } from "./language";
import { BETA_FEATURES, noBeta, setBeta, useBeta, writeBeta, type BetaId } from "./beta";
import "./beta.css";

export const BETA_TITLE = "BETA FEATURES, NOT FOR DEPLOYMENT";

/** Settings section: one switch per feature that the research does not need. */
export function BetaSettings() {
  const flags = useBeta();
  const enabled = BETA_FEATURES.filter((f) => flags[f.id]).length;
  return (
    <section className="settings-section beta-settings" aria-labelledby="beta-settings-title">
      <h3 id="beta-settings-title">
        <FlaskConical size={16} aria-hidden="true" /> {BETA_TITLE}
      </h3>
      <p className="muted">
        {tr(
          "Tính năng thử nghiệm, không dùng khi triển khai. Các phần này không thuộc yêu cầu của đề tài Popcorn Brain nên được tắt sẵn. Bật chỉ để thử; lựa chọn lưu trên thiết bị này và dữ liệu cũ vẫn được giữ.",
          "Experimental, not for deployment. These parts are not required by the Popcorn Brain study, so they start switched off. Turn them on only to try them; the choice stays on this device and existing data is kept.",
        )}
      </p>
      <ul className="beta-list">
        {BETA_FEATURES.map((f) => (
          <li key={f.id}>
            <label className="beta-toggle">
              <input
                type="checkbox"
                role="switch"
                checked={flags[f.id]}
                aria-describedby={`beta-hint-${f.id}`}
                onChange={(e) => setBeta(f.id, e.target.checked)}
              />
              <span>
                <strong>{tr(f.vi, f.en)}</strong>
                <small id={`beta-hint-${f.id}`}>{tr(f.hintVi, f.hintEn)}</small>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p className="muted beta-count" aria-live="polite">
        {tr(`Đang bật ${enabled}/${BETA_FEATURES.length} tính năng thử nghiệm.`, `${enabled} of ${BETA_FEATURES.length} beta features on.`)}
      </p>
      {enabled > 0 && (
        <button type="button" className="button secondary" onClick={() => writeBeta(noBeta())}>
          {tr("Tắt tất cả tính năng thử nghiệm", "Turn off all beta features")}
        </button>
      )}
    </section>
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
  const feature = BETA_FEATURES.find((f) => f.id === id)!;
  return (
    <div className="empty-state beta-gate">
      <FlaskConical size={40} aria-hidden="true" />
      <h1>{tr(`“${feature.vi}” là tính năng thử nghiệm`, `“${feature.en}” is a beta feature`)}</h1>
      <p>
        {tr(
          `Tính năng này không thuộc yêu cầu của đề tài nghiên cứu nên đang tắt. Có thể bật lại trong Cài đặt, mục “${BETA_TITLE}”.`,
          `It is not part of the research requirements, so it is switched off. You can turn it on in Settings under “${BETA_TITLE}”.`,
        )}
      </p>
      <div className="beta-gate-actions">
        <button type="button" className="button primary" onClick={openSettings}>
          <Settings size={16} aria-hidden="true" /> {tr("Mở cài đặt", "Open settings")}
        </button>
        <NavLink className="button secondary" to="/">
          <Home size={16} aria-hidden="true" /> {tr("Về trang chính", "Back to home")}
        </NavLink>
      </div>
    </div>
  );
}
