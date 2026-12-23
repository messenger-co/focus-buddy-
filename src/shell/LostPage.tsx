import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Settings } from "lucide-react";
import { BETA_TITLE } from "../foundation/beta";
import NightScene from "../ui/scene/NightScene";
import { page } from "./nav";
import PageArt from "./PageArt";
import "./lost.css";

/** Where most visitors want to be, when the page they asked for is not there. */
const PLACES = ["/", "/tap-trung-vang", "/nghien-cuu", "/thao-luan"].map(page);

/** A page that cannot be shown: what happened in one line, and the way on. */
function Lost({ title, children, actions, places = false }: { title: string; children: ReactNode; actions: ReactNode; places?: boolean }) {
  return (
    <div className="ui-page lost" data-no-reveal="">
      <section className="lost-panel" data-ground="night" data-panel="" aria-labelledby="lost-title">
        <NightScene alive />
        <div className="lost-words">
          <h1 id="lost-title" className="ui-h1">
            {title}
          </h1>
          <p className="ui-lead">{children}</p>
          <div className="ui-actions">{actions}</div>
        </div>
      </section>
      {places && (
        <section aria-labelledby="lost-places">
          <h2 id="lost-places" className="ui-h3">
            Có thể em đang tìm
          </h2>
          <ul className="lost-places">
            {PLACES.map(({ to, label, hint }) => (
              <li key={to}>
                <Link to={to}>
                  <span className="lost-pic">
                    <PageArt to={to} />
                  </span>
                  <strong>{label}</strong>
                  <small>{hint}</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const Home = ({ kind = "gold" }: { kind?: "gold" | "line" }) => (
  <Link className="ui-btn" data-kind={kind} data-size="lg" to="/">
    Về trang chủ
  </Link>
);

/** An address that leads nowhere. */
export const NotFound = () => (
  <Lost title="Không tìm thấy trang này" actions={<Home />} places>
    Địa chỉ có thể đã đổi hoặc bị gõ nhầm.
  </Lost>
);

/** A beta page while its switch in Settings is off. */
export const BetaOff = ({ name, openSettings }: { name: string; openSettings: () => void }) => (
  <Lost
    title={`“${name}” là tính năng thử nghiệm`}
    actions={
      <>
        <Home />
        <button type="button" className="ui-btn" data-kind="line" data-size="lg" onClick={openSettings}>
          <Settings size={18} aria-hidden="true" />
          Mở cài đặt
        </button>
      </>
    }
  >
    {`Tính năng này không thuộc yêu cầu của đề tài nghiên cứu nên đang tắt. Có thể bật lại trong Cài đặt, mục “${BETA_TITLE}”.`}
  </Lost>
);

/** Something in the page broke. The rest of the site still works. */
export const Crashed = () => (
  <div role="alert">
    <Lost
      title="Trang này chưa tải được"
      actions={
        <>
          <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
          <button
            type="button"
            className="ui-btn"
            data-kind="line"
            data-size="lg"
            onClick={() => {
              window.location.hash = "#/";
              window.location.reload();
            }}
          >
            Về trang chủ
          </button>
        </>
      }
    >
      Tiến trình đã lưu vẫn còn trên thiết bị này.
    </Lost>
  </div>
);
