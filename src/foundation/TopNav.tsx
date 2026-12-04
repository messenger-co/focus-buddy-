import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
} from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

type Icon = ComponentType<{
  size?: number;
  strokeWidth?: number;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export type NavItem = {
  to: string;
  label: string;
  icon: Icon;
  /** One short line shown under the label inside a group menu. */
  hint?: string;
  /** Highlighted at the top level (the golden 20-minute focus). */
  featured?: boolean;
};

export type NavGroup = {
  id: string;
  label: string;
  icon: Icon;
  items: readonly NavItem[];
};

export type NavEntry = NavItem | NavGroup;

export const isNavGroup = (entry: NavEntry): entry is NavGroup =>
  "items" in entry;

/** The rule NavLink uses: exact for "/", the page or its sub-pages otherwise. */
export const matchesPath = (to: string, pathname: string) =>
  to === "/"
    ? pathname === "/"
    : pathname === to || pathname.startsWith(to + "/");

/** Every page in the navigation, groups flattened, in order. */
export const flattenNav = (entries: readonly NavEntry[]): NavItem[] =>
  entries.flatMap((entry) => (isNavGroup(entry) ? [...entry.items] : [entry]));

import { SPRING_NAV } from "./motionTokens";

const LIVE_PATH = "/tap-trung";
const MENU_WIDTH = 300;

function ActivePill() {
  return (
    <motion.span
      layoutId="topnav-active"
      className="topnav-active-pill"
      transition={SPRING_NAV}
      aria-hidden="true"
    />
  );
}

/**
 * Horizontal primary navigation with grouped menus. Every page stays
 * reachable: top-level links go straight to a page, and each group button
 * opens a small menu (disclosure pattern: Enter/Space toggles, Arrow keys
 * move between pages, Escape closes and returns focus). The strip scrolls
 * sideways when it does not fit, fades at the edges to show there is more,
 * offers arrow buttons for mouse users and keeps the current page in view.
 *
 * A menu is positioned against the strip rather than the scrolling row, so
 * the row's overflow never clips it, while staying right after its button
 * in the DOM so Tab order is natural.
 */
export default function TopNav({
  items,
  live,
  label,
}: {
  items: readonly NavEntry[];
  live: boolean;
  label: string;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLElement>(null);
  const toggles = useRef(new Map<string, HTMLButtonElement>());
  const focusFirst = useRef<string | null>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const [open, setOpen] = useState<string | null>(null);
  const [left, setLeft] = useState(8);
  const { pathname } = useLocation();
  const uid = useId();
  const panelId = (id: string) => `${uid}-menu-${id}`;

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
    setOpen(null);
    const el = scroller.current;
    const current = el?.querySelector<HTMLElement>("[data-top].active");
    if (!el || !current) return;
    const left = current.offsetLeft - el.offsetLeft;
    const right = left + current.offsetWidth;
    // Only scroll when the active page is (partly) hidden.
    if (left < el.scrollLeft || right > el.scrollLeft + el.clientWidth)
      el.scrollTo?.({ left: Math.max(0, left - 24), behavior: "smooth" });
  }, [pathname]);

  const place = useCallback((id: string) => {
    const box = strip.current?.getBoundingClientRect();
    const button = toggles.current.get(id)?.getBoundingClientRect();
    if (!box || !button) return;
    const width = Math.min(MENU_WIDTH, box.width - 16);
    setLeft(
      Math.max(8, Math.min(button.left - box.left, box.width - width - 8)),
    );
  }, []);

  useEffect(() => {
    if (!open) return;
    place(open);
    if (focusFirst.current === open)
      document
        .getElementById(panelId(open))
        ?.querySelector<HTMLAnchorElement>("a")
        ?.focus();
    focusFirst.current = null;
    const el = scroller.current;
    const reposition = () => place(open);
    const outside = (event: PointerEvent) => {
      if (!strip.current?.contains(event.target as Node)) setOpen(null);
    };
    el?.addEventListener("scroll", reposition, { passive: true });
    window.addEventListener("resize", reposition);
    document.addEventListener("pointerdown", outside);
    return () => {
      el?.removeEventListener("scroll", reposition);
      window.removeEventListener("resize", reposition);
      document.removeEventListener("pointerdown", outside);
    };
    // panelId only depends on the stable useId value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, place]);

  const nudge = (direction: 1 | -1) => {
    const el = scroller.current;
    el?.scrollBy?.({ left: direction * el.clientWidth * 0.6, behavior: "smooth" });
  };

  const toggleKeys = (event: KeyboardEvent<HTMLButtonElement>, id: string) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (open === id)
        document
          .getElementById(panelId(id))
          ?.querySelector<HTMLAnchorElement>("a")
          ?.focus();
      else {
        focusFirst.current = id;
        setOpen(id);
      }
    } else if (event.key === "Escape" && open === id) {
      event.preventDefault();
      setOpen(null);
    }
  };

  const menuKeys = (event: KeyboardEvent<HTMLDivElement>, id: string) => {
    const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>("a")];
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(null);
      toggles.current.get(id)?.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const down = event.key === "ArrowDown";
      const next =
        index < 0
          ? down
            ? 0
            : links.length - 1
          : (index + (down ? 1 : -1) + links.length) % links.length;
      links[next]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      links[event.key === "Home" ? 0 : links.length - 1]?.focus();
    }
  };

  return (
    <div
      ref={strip}
      className="topnav-strip"
      data-fade-start={edges.start ? "" : undefined}
      data-fade-end={edges.end ? "" : undefined}
      data-open={open ? "" : undefined}
      onBlur={(event) => {
        // Keyboard users tabbing out of the navigation close the menu.
        // (A null relatedTarget is a click; the pointerdown check handles it.)
        const next = event.relatedTarget as Node | null;
        if (open && next && !strip.current?.contains(next)) setOpen(null);
      }}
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
        {items.map((entry) => {
          if (!isNavGroup(entry)) {
            const { to, icon: Icon, label: text, featured } = entry;
            return (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                data-top=""
                className={({ isActive }) =>
                  `topnav-link${featured ? " featured" : ""}${isActive ? " active" : ""}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <ActivePill />}
                    <Icon size={15} strokeWidth={2} aria-hidden="true" />
                    <span>{text}</span>
                    {to === LIVE_PATH && live && (
                      <span className="live-dot topnav-live-dot" aria-hidden="true" />
                    )}
                  </>
                )}
              </NavLink>
            );
          }
          const { id, icon: Icon, label: text, items: pages } = entry;
          const active = pages.some((page) => matchesPath(page.to, pathname));
          const expanded = open === id;
          return (
            <div key={id} className="topnav-group">
              <button
                type="button"
                data-top=""
                ref={(node) => {
                  if (node) toggles.current.set(id, node);
                  else toggles.current.delete(id);
                }}
                className={`topnav-link topnav-toggle${active ? " active" : ""}`}
                aria-expanded={expanded}
                aria-controls={panelId(id)}
                onClick={() => setOpen((current) => (current === id ? null : id))}
                onKeyDown={(event) => toggleKeys(event, id)}
              >
                {active && <ActivePill />}
                <Icon size={15} strokeWidth={2} aria-hidden="true" />
                <span>{text}</span>
                {live && pages.some((page) => page.to === LIVE_PATH) && (
                  <span className="live-dot topnav-live-dot" aria-hidden="true" />
                )}
                <ChevronDown size={13} className="topnav-caret" aria-hidden="true" />
              </button>
              <div
                id={panelId(id)}
                className="topnav-panel"
                hidden={!expanded}
                style={{ left }}
                onKeyDown={(event) => menuKeys(event, id)}
              >
                <ul>
                  {pages.map(({ to, icon: PageIcon, label: page, hint }) => (
                    <li key={to}>
                      <NavLink
                        to={to}
                        end={to === "/"}
                        aria-label={page}
                        className={({ isActive }) =>
                          `topnav-menu-link${isActive ? " active" : ""}`
                        }
                        onClick={() => setOpen(null)}
                      >
                        <PageIcon size={17} strokeWidth={2} aria-hidden="true" />
                        <span>
                          <strong>{page}</strong>
                          {hint && <small>{hint}</small>}
                        </span>
                        {to === LIVE_PATH && live && (
                          <span className="live-dot" aria-hidden="true" />
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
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
