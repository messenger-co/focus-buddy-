import { useContext, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Settings } from "lucide-react";
import { BETA_TITLE } from "../foundation/beta";
import NightScene from "../ui/scene/NightScene";
import HandInLink from "../research/HandInLink";
import { CLASS_SCAN_PATH } from "../research/paths";
import { TEACHER_PATH } from "../teacher/teacher";
import { page } from "./nav";
import PageArt from "./PageArt";
import { ReaderContext, useSay } from "../foundation/reader";
import "./lost.css";

/** Where most visitors want to be, when the page they asked for is not there. */
const PLACES = ["/", "/tap-trung-vang", "/nghien-cuu", "/thao-luan"].map(page);
const TEACHER_PLACES = [TEACHER_PATH, CLASS_SCAN_PATH, "/tap-trung-vang", "/thao-luan"].map(page);

/** A page that cannot be shown: what happened in one line, and the way on. */
function Lost({ title, children, actions, places = false }: { title: string; children: ReactNode; actions: ReactNode; places?: boolean }) {
  const say = useSay();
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
            {say("Có thể em đang tìm")}
          </h2>
          <ul className="lost-places">
            {(useContext(ReaderContext) === "teacher" ? TEACHER_PLACES : PLACES).map(({ to, label, hint }) => (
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

/** A student's own record, opened with a teacher's account. */
export const StudentsOnly = () => (
  <Lost
    title="Trang này của riêng học sinh"
    actions={
      <>
        <Link className="ui-btn" data-kind="gold" data-size="lg" to={CLASS_SCAN_PATH}>
          Nhận kết quả của lớp
        </Link>
        <Link className="ui-btn" data-kind="line" data-size="lg" to={TEACHER_PATH}>
          Về Góc thầy cô
        </Link>
      </>
    }
  >
    Hồ sơ, tiến trình và mã QR do từng em tự tạo trên máy của mình. Thầy cô quét mã đó để nhận kết quả.
  </Lost>
);

/** A teacher's page, opened by a student. A guest may turn out to be the teacher; whoever has a student's account goes to the code that is scanned here. */
export const TeachersOnly = ({ onSignIn }: { onSignIn?: () => void }) => (
  <Lost
    title="Trang này của thầy cô"
    actions={
      <>
        {onSignIn ? (
          <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={onSignIn}>
            <GraduationCap size={20} aria-hidden="true" />
            Thầy cô đăng nhập
          </button>
        ) : (
          <HandInLink kind="gold" size="lg" />
        )}
        <Home kind="line" />
      </>
    }
  >
    {onSignIn
      ? "Khách dùng được các trang của học sinh. Nhận kết quả của lớp thì cần tài khoản thầy cô."
      : "Thầy cô quét mã ở trang này, trên máy của thầy cô. Phần của em là mở mã QR ra cho thầy cô quét."}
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
