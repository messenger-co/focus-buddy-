import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, ChevronUp, Download, LogOut, Pointer, Route, X } from "lucide-react";
import { Segmented } from "../ui/Segmented";
import { LANDING_ROUTE } from "../foundation/firstVisit";
import { fetchPage } from "../pages";
import { leaveSample, switchSample } from "./moves";
import { packReady, packSize, savePack } from "./pack";
import { CLASSES, STUDENT_NAME, TEACHER_NAME, type SampleRole } from "./role";
import { keepStanding, readStanding, STOPS, stopAt, type Standing } from "./stops";
import "./sample.css";

const HOME: Record<SampleRole, string> = { student: "/", teacher: "/thay-co" };

/**
 * Over every page of a look round: that the data is made up, whose screen this is, and the way out.
 * Below it a card leads through the pages worth showing, with what to say at each.
 */
export default function SampleBar({ role, busy }: { role: SampleRole; busy: boolean }) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [standing, setStanding] = useState(readStanding);
  const { at, open } = standing;
  const stop = STOPS[at];
  const next = STOPS[at + 1];
  const card = useRef<HTMLElement>(null);
  const stand = (to: Standing) => {
    keepStanding(to);
    setStanding(to);
    setSmall(false);
  };
  const go = (to: number) => {
    const { role: eyes = role, to: page } = STOPS[to];
    stand({ at: to, open: true });
    if (eyes !== role) return switchSample(eyes, page);
    navigate(page);
    card.current?.focus({ preventScroll: true });
  };
  useEffect(() => void (next && fetchPage(next.to.replace(/[?#].*$/, ""))), [next]);
  // On a phone the card lies over the page. As soon as the visitor goes for the page, only its first line stays.
  const [small, setSmall] = useState(false);
  useEffect(() => {
    if (small || !open) return;
    const from = window.scrollY;
    const moved = () => Math.abs(window.scrollY - from) > 90 && setSmall(true);
    // The page of a new stop may still come to its place.
    const timer = window.setTimeout(() => window.addEventListener("scroll", moved, { passive: true }), 900);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", moved);
    };
  }, [small, open, at]);
  // Whoever walks on alone is met there by what the guide has to say about that page.
  const here = stopAt(pathname + search, role);
  const away = here !== at;
  useEffect(() => {
    if (here < 0) return;
    setStanding((old) => {
      const now = { ...old, at: here };
      keepStanding(now);
      return now;
    });
    setSmall(false);
  }, [here]);
  /** The introduction tells of the study itself, so nothing on it is made up. */
  const real = pathname === LANDING_ROUTE;
  return (
    <>
      <div className="xt-bar" data-ground="night" role="region" aria-label="Bản xem thử">
        <p>
          <strong data-real={real || undefined}>{real ? "Số liệu thật" : "Dữ liệu mẫu"}</strong>
          <span>{real ? "Trang này lấy số liệu từ báo cáo của đề tài" : role === "student" ? `Máy của ${STUDENT_NAME}, lớp ${CLASSES[0].name}` : `Máy của cô ${TEACHER_NAME}`}</span>
        </p>
        <Segmented
          label="Xem trang web như"
          value={role}
          options={[
            { id: "student", label: "Học sinh" },
            { id: "teacher", label: "Thầy cô" },
          ]}
          onChange={(eyes) => {
            if (eyes !== role) switchSample(eyes, HOME[eyes]);
          }}
        />
        {!open && (
          <button type="button" className="xt-tool" onClick={() => stand({ at, open: true })}>
            <Route size={18} aria-hidden="true" />
            <span>Đi theo hướng dẫn</span>
          </button>
        )}
        <button type="button" className="xt-tool" onClick={() => leaveSample()}>
          <LogOut size={18} aria-hidden="true" />
          <span>Thoát</span>
        </button>
      </div>
      {open && !busy && (
        <aside ref={card} className="xt-guide" data-small={small || undefined} tabIndex={-1} aria-label="Hướng dẫn xem trang web" data-buddy-avoid="">
          <div className="xt-steps" aria-hidden="true">
            {STOPS.map((one, i) => (
              <i key={one.to} data-on={i <= at || undefined} />
            ))}
          </div>
          <div className="xt-text" aria-live="polite" key={at}>
            <h2>
              <small>
                {at + 1}/{STOPS.length}
              </small>
              {stop.title}
            </h2>
            <p>{stop.say}</p>
            {stop.press && (
              <p className="xt-press">
                <Pointer size={17} aria-hidden="true" />
                {stop.press}
              </p>
            )}
            {at === 0 && <Pack />}
          </div>
          <div className="xt-ways">
            <button type="button" className="ui-btn xt-more" data-kind="line" data-size="sm" aria-label="Xem lời hướng dẫn" onClick={() => setSmall(false)}>
              <ChevronUp size={18} aria-hidden="true" />
            </button>
            <button type="button" className="ui-btn xt-back" data-kind="line" data-size="sm" disabled={!at} aria-label="Về bước trước" onClick={() => go(at - 1)}>
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            {away && (
              <button type="button" className="ui-btn xt-return" data-kind="line" data-size="sm" onClick={() => go(at)}>
                Quay lại bước này
              </button>
            )}
            {next ? (
              <button type="button" className="ui-btn" data-kind="gold" data-size="sm" onClick={() => go(at + 1)}>
                <span>
                  Tiếp<span className="xt-next">: {next.title.charAt(0).toLocaleLowerCase("vi") + next.title.slice(1)}</span>
                </span>
                <ArrowRight size={18} className="ui-go" aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className="ui-btn" data-kind="gold" data-size="sm" onClick={() => stand({ at: 0, open: false })}>
                <Check size={18} aria-hidden="true" />
                Xem xong
              </button>
            )}
          </div>
          <button type="button" className="xt-shut" aria-label="Cất hướng dẫn" onClick={() => stand({ at, open: false })}>
            <X size={18} aria-hidden="true" />
          </button>
        </aside>
      )}
    </>
  );
}

/** For a hall without a network: everything the pages need, fetched beforehand. */
function Pack() {
  const [state, setState] = useState<"unknown" | "none" | "asked" | "ready" | "failed">("unknown");
  const [share, setShare] = useState(0);
  const [size, setSize] = useState(0);
  useEffect(() => {
    let live = true;
    void Promise.all([packReady(), packSize()]).then(([ready, bytes]) => {
      if (!live) return;
      setSize(bytes);
      setState(bytes ? (ready ? "ready" : "none") : "unknown");
    });
    return () => {
      live = false;
    };
  }, []);
  if (state === "unknown") return null;
  if (state === "ready") return <p className="xt-pack" role="status">Đã tải đủ. Ngắt mạng vẫn xem được.</p>;
  if (state === "asked") return <p className="xt-pack" role="status">Đang tải sẵn, {Math.round(share * 100)}%</p>;
  return (
    <button
      type="button"
      className="xt-pack"
      onClick={() => {
        setState("asked");
        void savePack(setShare).then((done) => setState(done ? "ready" : "failed"));
      }}
    >
      <Download size={16} aria-hidden="true" />
      {state === "failed" ? "Mạng ngắt giữa chừng. Bấm để tải tiếp." : `Tải sẵn để trình bày khi không có mạng (${Math.ceil(size / 1_048_576)} MB)`}
    </button>
  );
}
