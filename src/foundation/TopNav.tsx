import { useEffect, useRef, useState, type ComponentType } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type NavItem = {
  to: string;
  label: string;
  icon: ComponentType<{
    size?: number;
    strokeWidth?: number;
    "aria-hidden"?: boolean | "true" | "false";
  }>;
};

/**
 * Horizontal primary navigation. Every page stays one click away: the strip
 * scrolls sideways when it does not fit, fades at the edges to show there is
 * more, offers arrow buttons for mouse users and keeps the current page in
 * view. A shared pill slides to the active page (disabled by reduced motion).
 */
export default function TopNav({
  items,
  live,
  label,
}: {
  items: readonly NavItem[];
  live: boolean;
  label: string;
}) {
  const scroller = useRef<HTMLElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const { pathname } = useLocation();

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const start = el.scrollLeft > 4;
      const end = max > 4 && el.scrollLeft < max - 4;
      setEdges((old) =>
        old.start === start && old.end === end ? old : { start, end },
      );
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = scroller.current;
    const current = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el || !current) return;
    const left = current.offsetLeft - el.offsetLeft;
    const right = left + current.offsetWidth;
    // Only scroll when the active page is (partly) hidden.
    if (left < el.scrollLeft || right > el.scrollLeft + el.clientWidth)
      el.scrollTo?.({ left: Math.max(0, left - 24), behavior: "smooth" });
  }, [pathname]);

  const nudge = (direction: 1 | -1) => {
    const el = scroller.current;
    el?.scrollBy?.({ left: direction * el.clientWidth * 0.6, behavior: "smooth" });
  };

  return (
    <div
      className="topnav-strip"
      data-fade-start={edges.start ? "" : undefined}
      data-fade-end={edges.end ? "" : undefined}
    >
      <button
        type="button"
        className="topnav-scroll prev"
        aria-hidden="true"
        tabIndex={-1}
        hidden={!edges.start}
        onClick={() => nudge(-1)}
      >
        <ChevronLeft size={18} />
      </button>
      <motion.nav
        ref={scroller}
        layoutScroll
        className="topnav-inner"
        aria-label={label}
      >
        {items.map(({ to, icon: Icon, label: text }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) => `topnav-link${isActive ? " active" : ""}`}
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="topnav-active"
                    className="topnav-active-pill"
                    transition={{ type: "spring", stiffness: 480, damping: 38 }}
                    aria-hidden="true"
                  />
                )}
                <Icon size={15} strokeWidth={2} aria-hidden="true" />
                <span>{text}</span>
                {to === "/tap-trung" && live && (
                  <span className="live-dot topnav-live-dot" aria-hidden="true" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </motion.nav>
      <button
        type="button"
        className="topnav-scroll next"
        aria-hidden="true"
        tabIndex={-1}
        hidden={!edges.end}
        onClick={() => nudge(1)}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
