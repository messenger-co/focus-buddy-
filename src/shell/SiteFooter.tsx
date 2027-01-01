import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { cloudConfigured } from "../cloudConfig";
import { useSay } from "../foundation/reader";
import { sampleRole } from "../sample/role";
import { TOUR_PATH } from "../tour/path";
import BrandMark from "./BrandMark";
import Dusk from "./Dusk";
import type { Page } from "./nav";

/** The end of every page: the evening river, every page once more, and where the data lives. */
export default function SiteFooter({
  sections,
  guide = true,
  online,
  onStorage,
}: {
  sections: { title: string; pages: Page[] }[];
  /** The look round the site is for students. */
  guide?: boolean;
  /** Study progress is synced to an account; research records never are. */
  online: boolean;
  onStorage: () => void;
}) {
  const say = useSay();
  // A page that is open tells the server so (src/site/line.ts), and everybody may know that.
  const seen = cloudConfigured && !sampleRole();
  return (
    <footer className="sh-foot">
      <Dusk />
      <div className="sh-foot-ground" data-ground="night">
        <div className="sh-foot-row">
          <div className="sh-foot-about">
            <p className="sh-foot-name">
              <BrandMark size={44} />
              <strong>Focus Buddy</strong>
            </p>
            <p>Ứng dụng của đề tài Popcorn Brain ở học sinh THCS, THCS Đồng Giao, Ninh Bình.</p>
            {guide && (
              <Link className="ui-link" to={TOUR_PATH}>
                Xem cách dùng
                <ArrowRight size={17} className="ui-go" aria-hidden="true" />
              </Link>
            )}
          </div>
          <nav aria-label="Liên kết cuối trang">
            {sections.map((section) => (
              <div key={section.title}>
                <p>{section.title}</p>
                <ul>
                  {section.pages.map((item) => (
                    <li key={item.to}>
                      <Link to={item.to}>{item.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="sh-foot-note">
          <ShieldCheck size={17} aria-hidden="true" />
          <span>
            Ghi chép nghiên cứu chỉ nằm trên thiết bị này.
            {seen && say(" Khi em mở trang, người quản lý thấy em đang xem trang nào.")}
          </span>
          <button type="button" className="ui-link" onClick={onStorage}>
            {online ? "Đã kết nối tài khoản" : "Lưu trên thiết bị"}
          </button>
        </p>
      </div>
    </footer>
  );
}
