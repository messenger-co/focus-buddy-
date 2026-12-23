import { useEffect, useRef, type CSSProperties } from "react";
import { Link, NavLink } from "react-router-dom";
import { Footprints, MessageCircle, Moon, Settings, Sun, X } from "lucide-react";
import { TOUR_PATH } from "../tour/path";
import type { Page } from "./nav";
import PageArt, { hasPageArt } from "./PageArt";

/**
 * Every page on one sheet, each with its picture and a line that says what it is for. Used on
 * phones and tablets; it closes at the width where the top bar takes over.
 */
export default function SiteMenu({
  state,
  sections,
  dark,
  onClose,
  onPick,
  onChat,
  onTheme,
  onSettings,
}: {
  state: "open" | "closing";
  sections: { title: string; pages: Page[] }[];
  dark: boolean;
  /** Dismissed without choosing: focus goes back to the menu button. */
  onClose: () => void;
  onPick: () => void;
  onChat: () => void;
  onTheme: () => void;
  onSettings: () => void;
}) {
  const sheet = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  const pick = useRef(onPick);
  close.current = onClose;
  pick.current = onPick;

  useEffect(() => {
    if (state !== "open") return;
    sheet.current?.querySelector<HTMLButtonElement>(".sh-menu-close")?.focus({ preventScroll: true });
    const wide = window.matchMedia("(min-width: 1120px)");
    const resize = () => {
      if (wide.matches) pick.current();
    };
    const keys = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = sheet.current?.querySelectorAll<HTMLElement>(":is(a[href], button:not(:disabled))");
      if (!items?.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    wide.addEventListener("change", resize);
    document.addEventListener("keydown", keys);
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      wide.removeEventListener("change", resize);
      document.removeEventListener("keydown", keys);
      document.body.style.overflow = scroll;
    };
  }, [state]);

  let order = 0;
  return (
    <>
      <button
        type="button"
        className="sh-scrim"
        data-state={state}
        aria-label="Đóng trình đơn"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
      />
      <aside
        ref={sheet}
        id="site-menu"
        className="sh-menu"
        data-state={state}
        // While it slides out, the closing copy takes no focus or input.
        inert={state === "closing"}
        role="dialog"
        aria-modal="true"
        aria-label="Trình đơn"
      >
        <div className="sh-menu-top">
          <strong>Tất cả các trang</strong>
          <button type="button" className="sh-tool sh-menu-close" aria-label="Đóng trình đơn" onClick={onClose}>
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Tất cả các trang">
          {sections.map((section) => (
            <section key={section.title}>
              <h2>{section.title}</h2>
              <ul>
                {section.pages.map(({ to, icon: Icon, label, hint, tone }) => (
                  <li key={to} style={{ "--i": order++ } as CSSProperties}>
                    <NavLink to={to} end={to === "/"} className="sh-menu-link" data-tone={tone} onClick={onPick}>
                      {hasPageArt(to) ? (
                        <span className="sh-menu-pic">
                          <PageArt to={to} />
                        </span>
                      ) : (
                        <span className="sh-menu-icon">
                          <Icon size={20} aria-hidden="true" />
                        </span>
                      )}
                      <span>
                        <strong>{label}</strong>
                        {hint && <small>{hint}</small>}
                      </span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
        <div className="sh-menu-tools">
          <button type="button" onClick={onChat}>
            <MessageCircle size={19} aria-hidden="true" />
            Hỏi trợ lý
          </button>
          <Link to={TOUR_PATH} onClick={onPick}>
            <Footprints size={19} aria-hidden="true" />
            Cách dùng
          </Link>
          <button type="button" onClick={onTheme}>
            {dark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
            {dark ? "Nền sáng" : "Nền tối"}
          </button>
          <button type="button" onClick={onSettings}>
            <Settings size={19} aria-hidden="true" />
            Cài đặt
          </button>
        </div>
      </aside>
    </>
  );
}
