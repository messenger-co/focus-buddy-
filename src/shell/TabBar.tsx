import type { CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import * as m from "motion/react-m";
import { matchesPath } from "../foundation/TopNav";
import { SPRING_NAV } from "../foundation/motionTokens";
import { page, TAB_PAGES, TEACHER_TABS } from "./nav";

/**
 * The phone's bottom bar: five places a thumb can reach, with the 20 minutes in
 * the middle. While a session runs, a ring round the middle tab shows how much
 * of it has passed (without a number, so it does not pull the eye back).
 */
export default function TabBar({ done, teacher = false }: { done: number | null; teacher?: boolean }) {
  const { pathname } = useLocation();
  return (
    // Buddy rises above this bar instead of sitting on it.
    <nav className="sh-tabs" aria-label="Thanh dưới" data-buddy-avoid="">
      {(teacher ? TEACHER_TABS : TAB_PAGES).map(({ to, label }) => {
        const Icon = page(to).icon;
        const here = matchesPath(to, pathname);
        const main = to === "/tap-trung-vang";
        return (
          <Link
            key={to}
            to={to}
            className={`sh-tab${main ? " is-main" : ""}`}
            aria-label={page(to).label}
            aria-current={here ? "page" : undefined}
          >
            <span
              className="sh-tab-icon"
              data-live={main && done !== null ? "" : undefined}
              style={main && done !== null ? ({ "--done": done } as CSSProperties) : undefined}
            >
              {here && !main && (
                <m.span layoutId="tab-here" className="sh-tab-here" transition={SPRING_NAV} aria-hidden="true" />
              )}
              <Icon size={main ? 25 : 21} strokeWidth={here || main ? 2.2 : 1.9} aria-hidden="true" />
            </span>
            <span className="sh-tab-label">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
