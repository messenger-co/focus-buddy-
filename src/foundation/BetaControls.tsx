import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { FlaskConical, Home, Settings } from "lucide-react";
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
        Tính năng thử nghiệm, không dùng khi triển khai. Các phần này không thuộc yêu cầu của đề tài Popcorn Brain nên được tắt sẵn. Bật chỉ để thử; lựa chọn lưu trên thiết bị này và dữ liệu cũ vẫn được giữ.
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
                <strong>{f.vi}</strong>
                <small id={`beta-hint-${f.id}`}>{f.hintVi}</small>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p className="muted beta-count" aria-live="polite">
        {`Đang bật ${enabled}/${BETA_FEATURES.length} tính năng thử nghiệm.`}
      </p>
      {enabled > 0 && (
        <button type="button" className="button secondary" onClick={() => writeBeta(noBeta())}>
          Tắt tất cả tính năng thử nghiệm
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
      <h1>{`“${feature.vi}” là tính năng thử nghiệm`}</h1>
      <p>
        {`Tính năng này không thuộc yêu cầu của đề tài nghiên cứu nên đang tắt. Có thể bật lại trong Cài đặt, mục “${BETA_TITLE}”.`}
      </p>
      <div className="beta-gate-actions">
        <button type="button" className="button primary" onClick={openSettings}>
          <Settings size={16} aria-hidden="true" /> Mở cài đặt
        </button>
        <NavLink className="button secondary" to="/">
          <Home size={16} aria-hidden="true" /> Về trang chính
        </NavLink>
      </div>
    </div>
  );
}
