import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import BrandMark from "./BrandMark";
import type { Page } from "./nav";

/** The last thing on every page: every page once more, and where the data lives. */
export default function SiteFooter({
  sections,
  online,
  onStorage,
}: {
  sections: { title: string; pages: Page[] }[];
  /** Study progress is synced to an account; research records never are. */
  online: boolean;
  onStorage: () => void;
}) {
  return (
    <footer className="sh-foot">
      <div className="sh-foot-row">
        <div className="sh-foot-about">
          <BrandMark size={44} />
          <p>
            Focus Buddy là ứng dụng của đề tài Popcorn Brain ở học sinh THCS, THCS Đồng Giao, Ninh Bình.
          </p>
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
        <span>Ghi chép nghiên cứu chỉ nằm trên thiết bị này.</span>
        <button type="button" className="ui-link" onClick={onStorage}>
          {online ? "Đã kết nối tài khoản" : "Lưu trên thiết bị"}
        </button>
      </p>
    </footer>
  );
}
