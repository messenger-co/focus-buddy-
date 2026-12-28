import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap, UserRound } from "lucide-react";
import { campaignImgProps } from "../foundation/campaignMedia";
import { LANDING_ROUTE } from "../foundation/firstVisit";
import BrandMark from "../shell/BrandMark";
import type { SampleRole } from "./role";
import "../account/welcome.css";
import "./sample.css";

/** Where a link or a QR code on a poster leads: the look round, chosen with one press and without an account. */
export default function SampleDoor({ onEnter, failed }: { onEnter: (role: SampleRole) => Promise<void>; failed: boolean }) {
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    document.title = "Xem thử · Focus Buddy";
  }, []);
  const enter = (role: SampleRole) => {
    setAsked(true);
    void onEnter(role).finally(() => setAsked(false));
  };
  return (
    <div className="wl xt-door" data-state="open" data-ground="night" data-still="">
      <div className="wl-scene">
        <img className="wl-photo" {...campaignImgProps("desk-night-banner.webp", "(max-width: 900px) 150vw, 90vw")} alt="" fetchPriority="high" decoding="async" />
        <header className="wl-brand">
          <BrandMark size={40} />
          <strong>Focus Buddy</strong>
        </header>
        <main id="main-content" tabIndex={-1}>
          <div className="xt-ask">
            <h1 className="ui-h1">Xem thử Focus Buddy</h1>
            <p className="ui-lead">
              Không cần tài khoản. Trang mở ra như trên máy của một học sinh đã dùng bảy tuần, và máy của cô giáo dạy lớp ấy.
            </p>
            {failed && (
              <p className="ui-alert" role="alert">
                Trình duyệt này đang chặn lưu dữ liệu nên chưa mở được bản xem thử. Bạn thử cửa sổ thường, hoặc trình duyệt khác.
              </p>
            )}
            <div className="ui-actions">
              <button type="button" className="ui-btn" data-kind="gold" data-size="lg" disabled={asked} onClick={() => enter("student")}>
                <UserRound size={20} aria-hidden="true" />
                Xem như học sinh
              </button>
              <button type="button" className="ui-btn" data-kind="line" data-size="lg" disabled={asked} onClick={() => enter("teacher")}>
                <GraduationCap size={21} aria-hidden="true" />
                Xem như thầy cô
              </button>
            </div>
            <p className="ui-small">
              Tên người, bài làm và số liệu trong bản xem thử đều do nhóm đặt ra để minh họa. Số liệu thật nằm ở mục Kết quả của trang giới thiệu dự án.
            </p>
            <Link className="ui-link" to={LANDING_ROUTE}>
              Về trang đăng nhập
              <ArrowRight size={17} className="ui-go" aria-hidden="true" />
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
