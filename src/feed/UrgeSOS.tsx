import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as Press } from "react";
import { Link } from "react-router-dom";
import { CircleDashed, Clapperboard, Gamepad2, MessageCircle, MoveHorizontal, RotateCcw, UsersRound, type LucideIcon } from "lucide-react";
import { clock } from "../campaign/detoxTime";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { dm } from "../research/labels";
import { Fold } from "../ui/Fold";
import SmallArt from "../ui/scene/SmallArt";
import { vnDay } from "./feed";
import { dawnAt, levelAt } from "./sea";
import {
  addUrge,
  clearUrges,
  nameUrge,
  promptAt,
  readUrges,
  URGE_PROMPTS,
  URGE_SCALE,
  URGE_SECONDS,
  URGE_WHAT,
  urgeStats,
  type UrgeEntry,
  type UrgeWhat,
} from "./urge";
import UrgeSea, { type SeaView } from "./UrgeSea";
import UrgeSky from "./UrgeSky";
import "./urge.css";

type Phase = "before" | "ride" | "after" | "done";

const WHAT_ICON: Record<UrgeWhat, LucideIcon> = {
  video: Clapperboard,
  social: UsersRound,
  game: Gamepad2,
  chat: MessageCircle,
  other: CircleDashed,
};

/** What the student's own two ratings say, and nothing more. */
function result(before: number, after: number): [title: string, line: string] {
  if (after < before)
    return [`Cơn muốn lướt nhẹ đi ${before - after} bậc`, `Theo em tự chấm: từ ${before} xuống ${after}.`];
  if (after === before)
    return [
      "Cơn muốn lướt vẫn như cũ",
      `Theo em tự chấm: vẫn ở mức ${after}. Không sao, em đã dừng lại trước khi quyết định.`,
    ];
  return [
    `Cơn muốn lướt mạnh lên ${after - before} bậc`,
    `Theo em tự chấm: từ ${before} lên ${after}. Em vẫn là người quyết định bước tiếp theo.`,
  ];
}

const change = (e: UrgeEntry) =>
  e.after === e.before ? `giữ ở ${e.after}` : `từ ${e.before} ${e.after < e.before ? "xuống" : "lên"} ${e.after}`;

/** "Hôm nay, 15:20", or the date when it was longer ago than yesterday. */
function when(iso: string) {
  const day = vnDay(Date.parse(iso));
  const near = day === vnDay(Date.now()) ? "Hôm nay" : day === vnDay(Date.now() - 86_400_000) ? "Hôm qua" : dm(day);
  return `${near}, ${clock(iso)}`;
}

/** The 90-second page for the moment an urge to scroll arrives: say how strong it is, ride it out, say it again. */
export default function UrgeSOS() {
  const [phase, setPhase] = useState<Phase>("before");
  const [level, setLevel] = useState<number | null>(null);
  const [before, setBefore] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [stayed, setStayed] = useState(0);
  const [problem, setProblem] = useState("");
  const [list, setList] = useState<UrgeEntry[]>(readUrges);
  const [saved, setSaved] = useState<UrgeEntry | null>(null);
  const [sure, setSure] = useState(false);
  const [held, setHeld] = useState(0);
  const startedAt = useRef(0);
  const opened = useRef<DOMRect | null>(null);
  const acted = useRef(false);
  const stage = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; on: boolean } | null>(null);

  const rating = phase === "before" || phase === "after";
  const view = useMemo<SeaView>(
    () =>
      phase === "ride"
        ? { kind: "ride", startedAt: startedAt.current, force: before ?? 5 }
        : {
            kind: "scale",
            level,
            earlier: phase === "done" ? before : null,
            dawn: phase === "before" ? 0 : dawnAt(stayed / URGE_SECONDS),
          },
    [phase, level, before, stayed],
  );

  const stop = () => {
    const stay = Math.min(URGE_SECONDS, Math.floor((Date.now() - startedAt.current) / 1000));
    setStayed(stay);
    setLevel(null);
    setPhase("after");
  };
  const stopping = useRef(stop);
  stopping.current = stop;

  // Time comes from the clock, not from counting ticks, so a throttled tab stays right.
  useEffect(() => {
    if (phase !== "ride") return;
    const id = window.setInterval(() => {
      const gone = Math.floor((Date.now() - startedAt.current) / 1000);
      if (gone >= URGE_SECONDS) stopping.current();
      else setSeconds(gone);
    }, 250);
    const keys = (event: KeyboardEvent) => {
      if (event.key === "Escape") stopping.current();
    };
    window.addEventListener("keydown", keys);
    // Nothing is touched for 90 seconds, so the screen must not go dark on its own.
    let lock: WakeLockSentinel | null = null;
    let over = false;
    navigator.wakeLock
      ?.request("screen")
      .then((sentinel) => {
        if (over) void sentinel.release();
        else lock = sentinel;
      })
      .catch(() => {});
    return () => {
      window.clearInterval(id);
      window.removeEventListener("keydown", keys);
      over = true;
      void lock?.release().catch(() => {});
    };
  }, [phase]);

  // Focus follows to the new step, so keyboard and screen-reader users come along.
  useEffect(() => {
    if (acted.current) heading.current?.focus({ preventScroll: true });
  }, [phase]);

  // The ride opens out from the panel to the whole screen, and comes back softly.
  useLayoutEffect(() => {
    const node = stage.current;
    if (!node || !acted.current || typeof node.animate !== "function" || prefersLessMotion()) return;
    const from = opened.current;
    opened.current = null;
    if (phase === "ride" && from)
      node.animate(
        [
          {
            clipPath: `inset(${Math.max(0, from.top)}px ${window.innerWidth - from.right}px ${Math.max(0, window.innerHeight - from.bottom)}px ${from.left}px round 32px)`,
          },
          { clipPath: "inset(0px 0px 0px 0px round 0px)" },
        ],
        { duration: 720, easing: "cubic-bezier(0.2, 0.75, 0.2, 1)" },
      );
    else if (phase === "after")
      node.animate([{ opacity: 0, transform: "scale(1.03)" }, { opacity: 1, transform: "none" }], {
        duration: 620,
        easing: "cubic-bezier(0.2, 0.75, 0.2, 1)",
      });
  }, [phase]);

  const pick = (n: number) => {
    setLevel(n);
    setProblem("");
  };
  const asked = () => {
    setProblem("Em kéo chiếc thuyền để chọn mức trước nhé.");
    range.current?.focus({ preventScroll: true });
  };
  const start = () => {
    if (level === null) return asked();
    const node = stage.current;
    opened.current = node?.getBoundingClientRect() ?? null;
    setHeld(node?.offsetHeight ?? 0);
    acted.current = true;
    startedAt.current = Date.now();
    setBefore(level);
    setSeconds(0);
    setPhase("ride");
  };
  const finish = () => {
    if (level === null || before === null) return asked();
    const entry: UrgeEntry = { at: new Date().toISOString(), what: null, before, after: level, seconds: stayed };
    setList((old) => addUrge(old, entry));
    setSaved(entry);
    setPhase("done");
  };
  const again = () => {
    setBefore(null);
    setLevel(null);
    setSaved(null);
    setPhase("before");
  };
  const name = (what: UrgeWhat) => {
    if (!saved) return;
    const next = saved.what === what ? null : what;
    setSaved({ ...saved, what: next });
    setList((old) => nameUrge(old, saved.at, next));
  };

  /** Slide or tap anywhere on the water. A finger that only wants to scroll the page chooses nothing. */
  const under = (event: Press<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width) pick(levelAt((event.clientX - box.left) / box.width));
  };
  const press = (event: Press<HTMLDivElement>) => {
    if (!rating || event.button) return;
    drag.current = { x: event.clientX, on: event.pointerType !== "touch" };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    if (drag.current.on) under(event);
  };
  const slide = (event: Press<HTMLDivElement>) => {
    const from = drag.current;
    if (!from) return;
    if (!from.on && Math.abs(event.clientX - from.x) > 5) from.on = true;
    if (from.on) under(event);
  };
  const drop = (event: Press<HTMLDivElement>) => {
    if (drag.current) under(event);
    drag.current = null;
  };

  const left = URGE_SECONDS - seconds;
  const prompt = promptAt(seconds);
  const done = phase === "done" && before !== null && level !== null ? result(before, level) : null;
  const stats = urgeStats(list);
  const recent = list.slice(-5).reverse();

  return (
    <div className="ui-page us" data-no-reveal="">
      <header className="ui-top">
        <h1 className="ui-h1">90 giây với cơn muốn lướt</h1>
      </header>

      <div className="us-hold" style={phase === "ride" && held ? { minHeight: held } : undefined}>
        <section
          ref={stage}
          className="us-stage"
          data-still=""
          data-tone="detox"
          data-ground="deep"
          data-panel=""
          data-lamp="off"
          data-phase={phase}
          aria-labelledby="us-step"
        >
          <UrgeSky />
          <UrgeSea view={view} tick={seconds} band={band} label={tag} words={words} />

          <div className="us-say" ref={words}>
            {phase === "ride" ? (
              <>
                <h2 id="us-step" ref={heading} tabIndex={-1} className="ui-sr">
                  Đang ở lại với cơn muốn lướt
                </h2>
                <p key={prompt} className="us-prompt" aria-live="polite">
                  {prompt}
                  {prompt === URGE_PROMPTS[2] && !prefersLessMotion() && (
                    <small>Đèn trên thuyền sáng dần khi hít vào, tối dần khi thở ra.</small>
                  )}
                </p>
              </>
            ) : done ? (
              <>
                <h2 id="us-step" ref={heading} tabIndex={-1} className="ui-h2">
                  {done[0]}
                </h2>
                <p>{done[1]}</p>
              </>
            ) : (
              <>
                <h2 id="us-step" ref={heading} tabIndex={-1} className="ui-h2">
                  {phase === "before"
                    ? "Lúc này em muốn lướt mạnh cỡ nào?"
                    : stayed >= URGE_SECONDS
                      ? "Đủ 90 giây rồi. Giờ em muốn lướt mạnh cỡ nào?"
                      : `Em đã ở lại ${stayed} giây. Giờ em muốn lướt mạnh cỡ nào?`}
                </h2>
                <p>
                  {phase === "before"
                    ? "Kéo chiếc thuyền. Sóng càng cao, em càng muốn lướt."
                    : "Kéo chiếc thuyền tới mức của lúc này."}
                </p>
              </>
            )}
          </div>

          <div
            className="us-scale"
            data-live={rating || undefined}
            onPointerDown={press}
            onPointerMove={slide}
            onPointerUp={drop}
            onPointerCancel={() => {
              drag.current = null;
            }}
          >
            <div className="us-band" ref={band} />
            {rating && (
              <input
                ref={range}
                type="range"
                className="us-range"
                // Below the scale until a level is chosen, so that every level counts as a choice.
                min={level === null ? 0 : 1}
                max={10}
                step={1}
                value={level ?? 0}
                aria-label="Mức muốn lướt, từ 1 rất nhẹ đến 10 rất mạnh"
                aria-valuetext={level === null ? "Chưa chọn" : `${level} trên 10`}
                onChange={(event) => pick(levelAt((Number(event.target.value) - 0.5) / 10))}
              />
            )}
            {phase !== "ride" && (
              <>
                <ol className="us-ticks" aria-hidden="true">
                  {URGE_SCALE.map((n) => (
                    <li key={n} data-on={level === n || undefined} data-was={(done && before === n) || undefined}>
                      <span>{n}</span>
                    </li>
                  ))}
                </ol>
                <p className="us-ends" aria-hidden="true">
                  <span>Rất nhẹ</span>
                  <span>Rất mạnh</span>
                </p>
              </>
            )}
          </div>

          <div ref={tag} className="us-tag" aria-hidden="true" hidden={phase === "ride"}>
            {level === null ? (
              <span className="us-grab">
                <MoveHorizontal size={20} />
                Kéo
              </span>
            ) : (
              <strong key={level}>{level}</strong>
            )}
          </div>

          <div className="us-foot">
            {phase === "ride" ? (
              <>
                <p className="us-left" role="timer" aria-label={`Còn ${left} giây`}>
                  Còn <strong>{left}</strong> giây
                </p>
                <button type="button" className="ui-btn" data-kind="line" onClick={stop}>
                  Dừng sớm
                </button>
              </>
            ) : done ? (
              <div className="ui-actions">
                <Link className="ui-btn" data-kind="gold" data-size="lg" to="/tap-trung-vang">
                  Học 20 phút thay vì lướt
                </Link>
                <button type="button" className="ui-btn" data-kind="line" data-size="lg" onClick={again}>
                  <RotateCcw size={18} aria-hidden="true" />
                  Làm lại 90 giây
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="ui-btn"
                  data-kind="gold"
                  data-size="lg"
                  onClick={phase === "before" ? start : finish}
                >
                  {phase === "before" ? "Bắt đầu 90 giây" : "Xong"}
                </button>
                {problem ? (
                  <p className="us-problem" role="alert">
                    {problem}
                  </p>
                ) : (
                  phase === "before" && <p className="us-aside">Không phải bài kiểm tra. Chỉ lưu trên máy này.</p>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {saved && phase === "done" && (
        <section className="us-what" aria-labelledby="us-what">
          <h2 id="us-what" className="ui-h3">
            Lúc nãy em định mở gì?
          </h2>
          <div className="ui-pills" role="group" aria-labelledby="us-what">
            {(Object.keys(URGE_WHAT) as UrgeWhat[]).map((id) => {
              const Icon = WHAT_ICON[id];
              return (
                <button key={id} type="button" aria-pressed={saved.what === id} onClick={() => name(id)}>
                  <Icon size={19} aria-hidden="true" />
                  {URGE_WHAT[id]}
                </button>
              );
            })}
          </div>
          <p className="ui-small">Không bắt buộc. Ghi lại để em biết thứ gì hay kéo mình đi.</p>
        </section>
      )}

      {list.length > 0 && (
        <section className="us-log" aria-labelledby="us-log">
          <header className="ui-head">
            <h2 id="us-log" className="ui-h2">
              Những lần em đã dừng lại
            </h2>
            <p className="ui-p">
              Em đã làm {stats.times} lần. Có {stats.eased} lần em chấm cơn muốn lướt nhẹ đi sau đó.
            </p>
          </header>
          <ul className="ui-rows">
            {recent.map((e, i) => (
              <li key={`${e.at}-${i}`} className="us-row">
                <span className="us-row-when">
                  <strong>{when(e.at)}</strong>
                  <small>
                    {[e.what && URGE_WHAT[e.what], e.seconds < URGE_SECONDS && `dừng ở giây ${e.seconds}`]
                      .filter(Boolean)
                      .join(", ") || "Đủ 90 giây"}
                  </small>
                </span>
                <span
                  className="us-row-line"
                  aria-hidden="true"
                  style={{ "--from": (e.before - 1) / 9, "--to": (e.after - 1) / 9 } as CSSProperties}
                >
                  <i data-back={e.after < e.before || undefined} />
                  <span data-was="">{e.before}</span>
                  <span>{e.after}</span>
                </span>
                <span className="us-row-change ui-num">{change(e)}</span>
              </li>
            ))}
          </ul>
          {sure ? (
            <div className="us-clear" role="group" aria-label="Xác nhận xoá">
              <p className="ui-p">Xoá {stats.times} lần đã lưu trên máy này? Không lấy lại được.</p>
              <button
                type="button"
                className="ui-btn ui-erase"
                data-size="sm"
                onClick={() => {
                  setList(clearUrges());
                  setSaved(null);
                  setSure(false);
                }}
              >
                Xoá
              </button>
              <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => setSure(false)}>
                Giữ lại
              </button>
            </div>
          ) : (
            <button type="button" className="ui-link" onClick={() => setSure(true)}>
              Xoá các lần đã lưu
            </button>
          )}
        </section>
      )}

      <div className="ui-folds">
        <Fold icon={<SmallArt id="wave" />} title="Bài tập này là gì?">
          <p className="ui-p">
            Bài tập dựa trên cách “lướt trên cơn thèm” (urge surfing): quan sát cảm giác, không làm theo và cũng không cố
            đè nén nó.
          </p>
          <p className="ui-p">Con sóng, cơn mưa và trời sáng chỉ là hình minh họa, không phải số đo của em.</p>
          <p className="ui-p">Điểm em tự chấm chỉ lưu trên máy này và không nằm trong hồ sơ nghiên cứu.</p>
        </Fold>
      </div>
    </div>
  );
}
