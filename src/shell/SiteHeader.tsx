import { useEffect, useState, type RefObject } from "react";
import { Link, NavLink } from "react-router-dom";
import { Clock3, Coffee, Flame, GraduationCap, LogIn, Menu, MessageCircle, Moon, Settings, Sun } from "lucide-react";
import type { Student } from "../account/student";
import TopNav, { type NavEntry } from "../foundation/TopNav";
import { BOARD_PATH } from "../streak/paths";
import { initialOf, TEACHER_PATH, type Teacher } from "../teacher/teacher";
import BrandMark from "./BrandMark";

/** True once the page has moved: the bar then needs its own background. */
function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") {
      const read = () => setScrolled(window.scrollY > 12);
      read();
      window.addEventListener("scroll", read, { passive: true });
      return () => window.removeEventListener("scroll", read);
    }
    // A mark on the first 12 px of the page: the browser says when it is gone, and no scroll has to ask.
    const mark = document.createElement("i");
    mark.style.cssText = "position:absolute;top:0;left:0;width:1px;height:12px;pointer-events:none";
    mark.setAttribute("aria-hidden", "true");
    document.body.prepend(mark);
    const eye = new IntersectionObserver((entries) => setScrolled(!entries[entries.length - 1].isIntersecting));
    eye.observe(mark);
    return () => {
      eye.disconnect();
      mark.remove();
    };
  }, []);
  return scrolled;
}

/**
 * One row: the name, the pages (wide screens), and three tools. On phones the
 * pages move to the tab bar and the menu, so the row keeps only the name, the
 * assistant and the menu button. `tone="night"` lets the bar sit on a page that
 * opens on a night field; it turns white as soon as the page scrolls.
 */
export default function SiteHeader({
  entries,
  live,
  tone,
  dark,
  name,
  student,
  teacher,
  streak,
  onSignIn,
  session,
  menuOpen,
  menuButton,
  onMenu,
  onChat,
  onTheme,
  onSettings,
}: {
  entries: readonly NavEntry[];
  live: boolean;
  tone?: "night";
  dark: boolean;
  name: string;
  /** Who is signed in on this device. */
  student: Student | null;
  teacher: Teacher | null;
  /** How many days in a row the student has been here; null until it is known. */
  streak: number | null;
  /** Back to the start screen, for a visitor who was let in without an account. */
  onSignIn: (() => void) | null;
  /** A running session or break, shown while the student is on another page. */
  session: { to: string; text: string; resting: boolean } | null;
  menuOpen: boolean;
  menuButton: RefObject<HTMLButtonElement | null>;
  onMenu: () => void;
  onChat: () => void;
  onTheme: () => void;
  onSettings: () => void;
}) {
  const scrolled = useScrolled();
  const themeLabel = dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
  return (
    <header
      className="sh-head"
      data-scrolled={scrolled || undefined}
      data-ground={tone === "night" && !scrolled ? "night" : undefined}
    >
      <div className="sh-head-row">
        <Link to={teacher ? TEACHER_PATH : "/"} className="sh-brand">
          <BrandMark />
          <strong>Focus Buddy</strong>
        </Link>
        <TopNav items={entries} live={live} label="Điều hướng chính" />
        <div className="sh-tools">
          {session && (
            <NavLink
              to={session.to}
              className="sh-session"
              aria-label={session.resting ? "Quay về giờ nghỉ" : "Quay về phiên học"}
            >
              {session.resting ? <Coffee size={16} aria-hidden="true" /> : <Clock3 size={16} aria-hidden="true" />}
              <span>{session.text}</span>
            </NavLink>
          )}
          {student && streak !== null && (
            <NavLink to={BOARD_PATH} className="sh-streak" aria-label={`Chuỗi ${streak} ngày liền, mở bảng xếp hạng`} title={`Chuỗi ${streak} ngày liền`}>
              <Flame size={19} aria-hidden="true" />
              <span key={streak}>{streak}</span>
            </NavLink>
          )}
          <button type="button" className="sh-ask" aria-label="Trò chuyện cùng bạn" onClick={onChat}>
            <MessageCircle size={18} aria-hidden="true" />
            <span>Hỏi trợ lý</span>
          </button>
          {student ? (
            <button type="button" className="sh-who" aria-label={`Tài khoản của em: ${student.name}`} title="Tài khoản của em" onClick={onSettings}>
              <b aria-hidden="true">{initialOf(student.name, student.username)}</b>
              <span>{student.name}</span>
            </button>
          ) : onSignIn ? (
            <button type="button" className="sh-who" onClick={onSignIn}>
              <LogIn size={20} aria-hidden="true" />
              <span>Đăng nhập</span>
            </button>
          ) : (
            <NavLink
              to={TEACHER_PATH}
              className="sh-who"
              aria-label={teacher ? `Góc thầy cô, đang đăng nhập: ${teacher.name || teacher.email}` : "Góc thầy cô"}
              title={teacher ? teacher.name || teacher.email : "Góc thầy cô"}
            >
              {teacher ? <b aria-hidden="true">{initialOf(teacher.name, teacher.email)}</b> : <GraduationCap size={20} aria-hidden="true" />}
              <span>Thầy cô</span>
            </NavLink>
          )}
          <button type="button" className="sh-tool sh-wide sh-theme" aria-label={themeLabel} title={themeLabel} onClick={onTheme}>
            {dark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="sh-tool sh-wide"
            aria-label="Cài đặt & tài khoản"
            title={`Cài đặt & tài khoản: ${name}`}
            onClick={onSettings}
          >
            <Settings size={19} aria-hidden="true" />
          </button>
          <button
            ref={menuButton}
            type="button"
            className="sh-tool sh-narrow"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label="Mở trình đơn"
            onClick={onMenu}
          >
            <Menu size={22} aria-hidden="true" />
          </button>
        </div>
      </div>
      <span className="sh-thread" aria-hidden="true">
        <i />
        <span />
      </span>
    </header>
  );
}
