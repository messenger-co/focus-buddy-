import { Suspense, useEffect } from "react";
import { Link } from "react-router-dom";
import { LANDING_ROUTE } from "../foundation/firstVisit";
import { FamilyGoldenPage } from "../pages";
import BrandMark from "../shell/BrandMark";
import PageLoading from "../ui/PageLoading";
import "./welcome.css";

/** Parents come with the code on their child's device. They need no account, and see this one page. */
export default function ParentDoor() {
  useEffect(() => {
    document.title = "Giờ vàng cùng con · Focus Buddy";
  }, []);
  return (
    <div className="wl-door">
      <header className="wl-bar">
        <span className="wl-brand">
          <BrandMark size={36} />
          <strong>Focus Buddy</strong>
        </span>
        <Link className="ui-btn" data-kind="line" data-size="sm" to={LANDING_ROUTE}>
          Đăng nhập
        </Link>
      </header>
      <main id="main-content" className="ui-main" tabIndex={-1} data-frame="page">
        <Suspense fallback={<PageLoading>Đang mở phòng cùng con…</PageLoading>}>
          <FamilyGoldenPage />
        </Suspense>
      </main>
    </div>
  );
}
