import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { campaignImgProps } from "../foundation/campaignMedia";
import { usePointerLight } from "../foundation/motion";
import { FAMILY_GOLDEN_PATH } from "../golden/prefix";
import { fetchPage } from "../pages";
import BrandMark from "../shell/BrandMark";
import { GatherText } from "../ui/GatherText";
import GatherCanvas from "../ui/gather/GatherCanvas";
import AccountForm, { AccountsClosed, type Mode, type Trouble } from "./AccountForm";
import { readGate, type Role } from "./server";
import "./welcome.css";

/** Where the kernels drift: round the headline, clear of the form and of the desk. */
const ZONE = { x0: 0.42, x1: 0.99, y0: 0.07, y1: 0.5 };
/** The thread they gather on runs under the headline, over the desk. */
const COURSE = { y: 0.485, swell: 0.03 };

/** How long the screen takes to clear, once somebody is in. */
export const WELCOME_EXIT_MS = 620;

/**
 * The first thing the site shows: sign in, then everything else. It opens on the picture that the
 * introduction opens on, so after signing in the form lifts off and the page is already there.
 */
export default function Welcome({
  state,
  notice,
  first,
  onGuest,
  visit,
}: {
  state: "open" | "closing";
  /** Why somebody who had just signed in is still here. */
  notice: string | null;
  first: { role: Role; mode: Mode; keep: boolean | null };
  /** Goes on without an account. For students: a teacher's pages are all about their own classes. */
  onGuest: () => void;
  /** Judges and visitors: the site with made-up data. */
  visit: () => Promise<void>;
}) {
  const screen = useRef<HTMLDivElement>(null);
  const [role, setRole] = useState(first.role);
  const [ready, setReady] = useState(false);
  const [visiting, setVisiting] = useState(false);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const { pathname } = useLocation();
  const open = state === "open";
  usePointerLight(screen, { x: 44, y: 22 });

  // Before anybody fills in a form for nothing: does the server take accounts just now?
  const ask = useCallback(async (signal?: AbortSignal) => {
    const gate = await readGate(signal);
    if (!signal?.aborted) setTrouble(gate === null ? "unreachable" : gate.signIn ? null : "closed");
  }, []);
  useEffect(() => {
    if (!open) return;
    const asking = new AbortController();
    const again = () => void ask(asking.signal);
    again();
    window.addEventListener("online", again);
    return () => {
      asking.abort();
      window.removeEventListener("online", again);
    };
  }, [open, ask]);

  // The page behind this screen comes while the form is being filled in.
  useEffect(() => void fetchPage(pathname), [pathname]);
  useEffect(() => {
    if (open) document.title = "Đăng nhập · Focus Buddy";
  }, [open]);

  // While it clears, the screen lies over the site and keeps the place it was scrolled to.
  const scrolled = useRef<number | null>(null);
  scrolled.current = open ? null : (scrolled.current ?? window.scrollY);

  return (
    <div
      ref={screen}
      className="wl"
      data-state={state}
      data-ground="night"
      data-still=""
      inert={!open}
      aria-hidden={!open || undefined}
      style={open ? undefined : ({ "--up": `${-(scrolled.current ?? 0)}px` } as CSSProperties)}
    >
      <div className="wl-scene">
        <img
          className="wl-photo"
          data-tilt=""
          {...campaignImgProps("desk-night-banner.webp", "(max-width: 900px) 150vw, 90vw")}
          alt=""
          fetchPriority="high"
          decoding="async"
        />
        <GatherCanvas gathered={ready || !open} count={16} seed={41} zone={ZONE} course={COURSE} alive className="wl-field" />
        <i className="wl-people" data-gather-clear="" aria-hidden="true" />
        <header className="wl-brand" data-gather-clear="">
          <BrandMark size={40} />
          <strong>Focus Buddy</strong>
          <span className="wl-visit">
            <span>Đến xem dự án?</span>
            <button
              type="button"
              className="ui-btn"
              data-kind="line"
              data-size="sm"
              disabled={visiting}
              onClick={() => {
                setVisiting(true);
                void visit().finally(() => setVisiting(false));
              }}
            >
              <span>
                Xem thử<span className="wl-visit-more"> với dữ liệu mẫu</span>
              </span>
            </button>
          </span>
        </header>
        <main>
          <div className="wl-say">
            <div data-gather-clear="">
              <h1 className="ui-h1">
                <GatherText text="Gom sự chú ý về một việc" />
              </h1>
              <p className="ui-lead">Mỗi ngày 20 phút học trên giấy, cất điện thoại sang một bên.</p>
            </div>
          </div>
          <div className="wl-side">
            <div className="wl-card" data-ground="paper" data-tone="trace" data-gather-clear="">
              {notice && (
                <p className="ui-alert" role="alert">
                  {notice}
                </p>
              )}
              {trouble === "closed" ? (
                <AccountsClosed onPass={onGuest} />
              ) : (
                <>
                  {trouble === "unreachable" && (
                    <div className="wl-trouble" role="alert">
                      <p>Chưa kết nối được máy chủ nên chưa đăng nhập được.</p>
                      <div>
                        <button type="button" className="ui-btn" data-size="sm" onClick={() => void ask()}>
                          Thử lại
                        </button>
                        {role === "student" && (
                          <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={onGuest}>
                            Vào với tư cách khách
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  <AccountForm
                    role={role}
                    onRole={setRole}
                    first={first.mode}
                    keep={first.keep}
                    // While the server does not answer, the same button stands above, with the reason.
                    onGuest={trouble ? undefined : onGuest}
                    stopped={notice !== null}
                    onReady={setReady}
                    onTrouble={setTrouble}
                  />
                </>
              )}
            </div>
            <Link className="ui-link wl-parents" to={FAMILY_GOLDEN_PATH} data-gather-clear="">
              Bố mẹ có mã 4 số? Vào cùng con
              <ArrowRight size={17} className="ui-go" aria-hidden="true" />
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
