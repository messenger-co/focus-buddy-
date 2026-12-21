import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Waves } from "lucide-react";
import { locale } from "../foundation/language";
import {
  addUrge,
  clearUrges,
  promptAt,
  readUrges,
  URGE_SCALE,
  URGE_SECONDS,
  URGE_WHAT,
  urgeStats,
  wavePath,
  waveY,
  type UrgeEntry,
  type UrgeWhat,
} from "./urge";
import "./urge.css";

const W = 320;
const H = 120;

function Scale({
  label,
  value,
  onPick,
}: {
  label: string;
  value: number | null;
  onPick: (n: number) => void;
}) {
  return (
    <fieldset className="us-scale">
      <legend>{label}</legend>
      <div className="us-scale-row">
        {URGE_SCALE.map((n) => (
          <button
            key={n}
            type="button"
            className={value === n ? "is-on" : undefined}
            aria-pressed={value === n}
            onClick={() => onPick(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="us-scale-ends" aria-hidden="true">
        <span>1: rất nhẹ</span>
        <span>10: rất mạnh</span>
      </p>
    </fieldset>
  );
}

function resultLine(before: number, after: number) {
  if (after < before)
    return `Theo em tự chấm, cơn muốn lướt nhẹ đi ${before - after} bậc: từ ${before} xuống ${after}.`;
  if (after === before)
    return `Cơn muốn lướt vẫn ở mức ${after}. Không sao: em đã dừng lại trước khi quyết định.`;
  return `Theo em tự chấm, cơn muốn lướt mạnh lên: từ ${before} lên ${after}. Em vẫn là người quyết định bước tiếp theo.`;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString(locale, { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

type Phase = "before" | "wave" | "after" | "done";

/** The 90-second page for the moment an urge to scroll arrives. */
export default function UrgeSOS() {
  const [phase, setPhase] = useState<Phase>("before");
  const [before, setBefore] = useState<number | null>(null);
  const [what, setWhat] = useState<UrgeWhat | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [stayed, setStayed] = useState(0);
  const [after, setAfter] = useState<number | null>(null);
  const [list, setList] = useState<UrgeEntry[]>(readUrges);
  const [confirmClear, setConfirmClear] = useState(false);
  const startedAt = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);

  // Time comes from the clock, not from counting ticks, so a throttled tab stays right.
  useEffect(() => {
    if (phase !== "wave") return;
    const tick = () => {
      const seconds = (Date.now() - startedAt.current) / 1000;
      if (seconds >= URGE_SECONDS) {
        setElapsed(URGE_SECONDS);
        setStayed(URGE_SECONDS);
        setPhase("after");
      } else setElapsed(seconds);
    };
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [phase]);

  // Move focus to the new step's heading, so keyboard and screen-reader users follow along.
  useEffect(() => {
    if (phase !== "before") heading.current?.focus();
  }, [phase]);

  const start = () => {
    startedAt.current = Date.now();
    setElapsed(0);
    setAfter(null);
    setPhase("wave");
  };
  const stopEarly = () => {
    setStayed(Math.min(URGE_SECONDS, Math.floor(elapsed)));
    setPhase("after");
  };
  const rateAfter = (n: number) => {
    setAfter(n);
    if (before === null) return;
    setList((prev) => addUrge(prev, { at: new Date().toISOString(), what, before, after: n, seconds: stayed }));
    setPhase("done");
  };
  const again = () => {
    setBefore(null);
    setWhat(null);
    setAfter(null);
    setElapsed(0);
    setPhase("before");
  };

  const left = Math.max(0, Math.ceil(URGE_SECONDS - elapsed));
  const t = elapsed / URGE_SECONDS;
  const stats = urgeStats(list);
  const recent = list.slice(-5).reverse();

  return (
    <div className="research-page us-page">
      <header className="us-head">
        <h1>90 giây với cơn muốn lướt</h1>
        <p>
          Khi em muốn mở video ngắn hay mạng xã hội, hãy ở lại với cảm giác đó 90 giây rồi mới quyết định. Bài tập dựa trên cách “lướt trên cơn thèm” (urge surfing): quan sát cảm giác thay vì làm theo hay cố đè nén nó. Đây không phải bài kiểm tra. Điểm em tự chấm chỉ lưu trên máy này và không nằm trong hồ sơ nghiên cứu.
        </p>
      </header>

      <section className="us-stage" aria-labelledby="us-step">
        {phase === "before" && (
          <>
            <h2 id="us-step" ref={heading} tabIndex={-1}>
              Lúc này em muốn lướt mạnh cỡ nào?
            </h2>
            <Scale label="Em tự chấm từ 1 đến 10" value={before} onPick={setBefore} />
            <fieldset className="us-what">
              <legend>Em đang muốn mở gì? (không bắt buộc)</legend>
              <div className="us-chips">
                {(Object.keys(URGE_WHAT) as UrgeWhat[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={what === id ? "is-on" : undefined}
                    aria-pressed={what === id}
                    onClick={() => setWhat(what === id ? null : id)}
                  >
                    {URGE_WHAT[id]}
                  </button>
                ))}
              </div>
            </fieldset>
            <button type="button" className="button primary us-go" onClick={start} disabled={before === null}>
              Bắt đầu 90 giây
            </button>
            {before === null && <p className="us-hint">Chọn một mức từ 1 đến 10 để bắt đầu.</p>}
          </>
        )}

        {phase === "wave" && (
          <>
            <h2 id="us-step" ref={heading} tabIndex={-1} className="us-visually-hidden">
              Đang ở lại với cơn muốn lướt
            </h2>
            <figure className="us-wave">
              <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Còn ${left} giây`}>
                <path className="us-wave-base" d={wavePath(W, H)} />
                <path className="us-wave-done" d={wavePath(W, H, t)} />
                <circle className="us-wave-dot" cx={t * W} cy={waveY(t, H)} r="7" />
              </svg>
              <figcaption>Đường sóng chỉ là hình minh họa cho việc ở lại với cảm giác, không phải số đo của em.</figcaption>
            </figure>
            <p className="us-clock" aria-hidden="true">
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </p>
            <p key={promptAt(elapsed)} className="us-prompt" aria-live="polite">
              {promptAt(elapsed)}
            </p>
            <button type="button" className="button secondary" onClick={stopEarly}>
              Dừng sớm
            </button>
          </>
        )}

        {phase === "after" && (
          <>
            <h2 id="us-step" ref={heading} tabIndex={-1}>
              {stayed >= URGE_SECONDS ? "Đã đủ 90 giây." : `Em đã ở lại ${stayed} giây.`} Bây giờ em muốn lướt mạnh cỡ nào?
            </h2>
            <Scale label="Em tự chấm lại từ 1 đến 10" value={after} onPick={rateAfter} />
          </>
        )}

        {phase === "done" && before !== null && after !== null && (
          <>
            <h2 id="us-step" ref={heading} tabIndex={-1}>
              {resultLine(before, after)}
            </h2>
            <p className="us-lead">Bước tiếp theo do em chọn.</p>
            <div className="us-actions">
              <Link className="button primary" to="/tap-trung-vang">
                Bắt đầu 20 phút tập trung vàng
              </Link>
              <button type="button" className="button secondary" onClick={again}>
                Làm lại 90 giây
              </button>
              <Link className="text-link" to="/">
                Về Góc của bạn
              </Link>
            </div>
          </>
        )}
      </section>

      {list.length > 0 && (
        <section className="us-log" aria-labelledby="us-log-title">
          <h2 id="us-log-title">
            <Waves size={18} aria-hidden="true" /> Những lần em đã dừng lại
          </h2>
          <p>
            Em đã làm bài tập {stats.times} lần. Có {stats.eased} lần em chấm cơn muốn lướt nhẹ đi sau đó.
          </p>
          <ul>
            {recent.map((e, i) => (
              <li key={`${e.at}-${i}`}>
                <span>{when(e.at)}</span>
                <span>{e.what ? URGE_WHAT[e.what] : "Không ghi"}</span>
                <span>
                  {e.after === e.before
                    ? `giữ ở ${e.after}`
                    : `từ ${e.before} ${e.after < e.before ? "xuống" : "lên"} ${e.after}`}
                  {e.seconds < URGE_SECONDS ? `, dừng ở giây ${e.seconds}` : ""}
                </span>
              </li>
            ))}
          </ul>
          {confirmClear ? (
            <div className="us-clear" role="group" aria-label="Xác nhận xoá">
              <p>Xoá {stats.times} lần đã lưu trên máy này? Không thể hoàn tác.</p>
              <button
                type="button"
                className="button secondary"
                onClick={() => {
                  setList(clearUrges());
                  setConfirmClear(false);
                }}
              >
                Xoá
              </button>
              <button type="button" className="text-link" onClick={() => setConfirmClear(false)}>
                Giữ lại
              </button>
            </div>
          ) : (
            <button type="button" className="text-link us-clear-open" onClick={() => setConfirmClear(true)}>
              Xoá các lần đã lưu
            </button>
          )}
        </section>
      )}
    </div>
  );
}
