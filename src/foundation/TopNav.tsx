import { useEffect, useId, useRef, useState, type ComponentType, type CSSProperties, type KeyboardEvent } from "react";
import { NavLink, useLocation } from "react-router-dom";
import * as m from "motion/react-m";
import { ChevronDown } from "lucide-react";
import PageArt from "../shell/PageArt";
import { SPRING_NAV } from "./motionTokens";
import { useSay } from "./reader";

type Icon = ComponentType<{
  size?: number;
  strokeWidth?: number;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export type NavItem = {
  to: string;
  label: string;
  icon: Icon;
  /** One short line shown under the label inside a menu. */
  hint?: string;
  /** Highlighted at the top level (the golden 20-minute focus). */
  featured?: boolean;
  /** The solution whose colour marks this page. */
  tone?: string;
};

export type NavGroup = {
  id: string;
  label: string;
  icon: Icon;
  items: readonly NavItem[];
  /** Its pages stand side by side, each with its picture. */
  pictures?: boolean;
};

export type NavEntry = NavItem | NavGroup;

export const isNavGroup = (entry: NavEntry): entry is NavGroup => "items" in entry;

/** The rule NavLink uses: exact for "/", the page or its sub-pages otherwise. */
export const matchesPath = (to: string, pathname: string) =>
  to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(to + "/");

/** Every page in the navigation, groups flattened, in order. */
export const flattenNav = (entries: readonly NavEntry[]): NavItem[] =>
  entries.flatMap((entry) => (isNavGroup(entry) ? [...entry.items] : [entry]));

/** Pages that own a running timer. */
const LIVE_PATHS = new Set(["/tap-trung", "/tap-trung-vang"]);

function Here() {
  return <m.span layoutId="sn-here" className="sn-here" transition={SPRING_NAV} aria-hidden="true" />;
}
const LiveDot = () => <span className="live-dot sn-live" aria-hidden="true" />;

/**
 * The pages, in one row at the top of wide screens. A plain entry goes straight
 * to its page; a group button opens a small menu (disclosure pattern:
 * Enter/Space toggles, Arrow keys move between pages, Escape closes and returns
 * focus). The mark behind the current page slides when the page changes.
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
  const say = useSay();
  const root = useRef<HTMLElement>(null);
  const toggles = useRef(new Map<string, HTMLButtonElement>());
  const focusFirst = useRef<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const { pathname } = useLocation();
  const uid = useId();
  const panelId = (id: string) => `${uid}-menu-${id}`;
  const firstLink = (id: string) => document.getElementById(panelId(id))?.querySelector<HTMLAnchorElement>("a");

  useEffect(() => setOpen(null), [pathname]);

  useEffect(() => {
    if (!open) return;
    if (focusFirst.current === open) firstLink(open)?.focus();
    focusFirst.current = null;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
    // panelId only depends on the stable useId value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const toggleKeys = (event: KeyboardEvent<HTMLButtonElement>, id: string) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (open === id) firstLink(id)?.focus();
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
    } else if (/^Arrow(Down|Up|Left|Right)$/.test(event.key)) {
      event.preventDefault();
      const down = event.key === "ArrowDown" || event.key === "ArrowRight";
      const next = index < 0 ? (down ? 0 : links.length - 1) : (index + (down ? 1 : -1) + links.length) % links.length;
      links[next]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      links[event.key === "Home" ? 0 : links.length - 1]?.focus();
    }
  };

  return (
    <nav
      ref={root}
      className="sn"
      aria-label={label}
      onBlur={(event) => {
        // Keyboard users tabbing out of the navigation close the menu.
        // (A null relatedTarget is a click; the pointerdown check handles it.)
        const next = event.relatedTarget as Node | null;
        if (open && next && !root.current?.contains(next)) setOpen(null);
      }}
    >
      <div className="sn-row">
        {items.map((entry, i) => {
          if (!isNavGroup(entry)) {
            const { to, icon: Icon, label: text, featured } = entry;
            return (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `sn-link${featured ? " featured" : ""}${isActive ? " active" : ""}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <Here />}
                    {featured && <Icon size={17} strokeWidth={2.2} aria-hidden="true" />}
                    <span>{text}</span>
                    {live && LIVE_PATHS.has(to) && <LiveDot />}
                  </>
                )}
              </NavLink>
            );
          }
          const { id, label: text, items: pages, pictures } = entry;
          const active = pages.some((page) => matchesPath(page.to, pathname));
          const expanded = open === id;
          return (
            <div key={id} className="sn-group" data-end={i >= items.length - 2 || undefined}>
              <button
                type="button"
                ref={(node) => {
                  if (node) toggles.current.set(id, node);
                  else toggles.current.delete(id);
                }}
                className={`sn-link sn-toggle${active ? " active" : ""}`}
                aria-expanded={expanded}
                aria-controls={panelId(id)}
                onClick={() => setOpen((current) => (current === id ? null : id))}
                onKeyDown={(event) => toggleKeys(event, id)}
              >
                {active && <Here />}
                <span>{text}</span>
                {live && pages.some((page) => LIVE_PATHS.has(page.to)) && <LiveDot />}
                <ChevronDown size={15} className="sn-caret" aria-hidden="true" />
              </button>
              <div
                id={panelId(id)}
                className="sn-panel"
                data-pictures={pictures || undefined}
                hidden={!expanded}
                onKeyDown={(event) => menuKeys(event, id)}
              >
                <ul>
                  {pages.map(({ to, icon: PageIcon, label: page, hint, tone }, n) => (
                    <li key={to} style={{ "--i": n } as CSSProperties}>
                      <NavLink
                        to={to}
                        end={to === "/"}
                        aria-label={page}
                        data-tone={tone}
                        className={({ isActive }) => `sn-item${pictures ? " sn-place" : ""}${isActive ? " active" : ""}`}
                        onClick={() => setOpen(null)}
                      >
                        {pictures ? (
                          <span className="sn-pic">
                            <PageArt to={to} />
                          </span>
                        ) : (
                          <span className="sn-item-icon">
                            <PageIcon size={20} strokeWidth={2} aria-hidden="true" />
                          </span>
                        )}
                        <span>
                          <strong>{page}</strong>
                          {hint && <small>{say(hint)}</small>}
                        </span>
                        {live && LIVE_PATHS.has(to) && <LiveDot />}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
