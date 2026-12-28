import { useEffect, useRef, useState } from "react";
import type { Play } from "./play";

const W = 360;
const H = 250;
const R = 10;
const RUN_S = 20;
const STEP = 1 / 60;
const GOLD = 3;
/** The boat crosses while there is the most to count. */
const BOAT = { from: 7, until: 15.5, y: 214 };

type Dot = { x: number; y: number; vx: number; vy: number };
const scatter = (): Dot[] =>
  Array.from({ length: GOLD * 2 }, () => {
    const turn = Math.PI * (0.18 + Math.random() * 0.14 + Math.floor(Math.random() * 4) * 0.5);
    const speed = 54 + Math.random() * 12;
    return { x: 40 + Math.random() * (W - 80), y: 40 + Math.random() * (H - 80), vx: Math.cos(turn) * speed, vy: Math.sin(turn) * speed };
  });
/** Moves the dots on by one step, and says how often a gold one, which are the first, touched the edge. */
function move(dots: Dot[]): number {
  let touched = 0;
  dots.forEach((dot, i) => {
    dot.x += dot.vx * STEP;
    dot.y += dot.vy * STEP;
    const side = dot.x < R || dot.x > W - R;
    const end = dot.y < R || dot.y > H - R;
    if (side) dot.vx = Math.abs(dot.vx) * (dot.x < R ? 1 : -1);
    if (end) dot.vy = Math.abs(dot.vy) * (dot.y < R ? 1 : -1);
    if ((side || end) && i < GOLD) touched++;
  });
  return touched;
}

/** Counting one thing, with another going by that nobody was told about. */
export default function Counting({ done }: Play) {
  const [phase, setPhase] = useState<"start" | "run" | "count" | "saw" | "told" | "again">("start");
  const [guess, setGuess] = useState("");
  const [saw, setSaw] = useState(false);
  const touched = useRef(0);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const boat = useRef<SVGGElement>(null);
  const moving = phase === "run" || phase === "again";
  useEffect(() => {
    if (!moving) return;
    const all = scatter();
    let time = 0;
    let owed = 0;
    let last = performance.now();
    let frame = 0;
    if (phase === "run") touched.current = 0;
    const draw = (now: number) => {
      owed += Math.min(0.1, Math.max(0, now - last) / 1000);
      last = now;
      for (; owed >= STEP; owed -= STEP) {
        const hits = move(all);
        if (phase === "run") touched.current += hits;
        time += STEP;
      }
      all.forEach((dot, i) => dots.current[i]?.setAttribute("transform", `translate(${dot.x} ${dot.y})`));
      const way = (time - BOAT.from) / (BOAT.until - BOAT.from);
      boat.current?.setAttribute("transform", `translate(${-40 + way * (W + 80)} ${BOAT.y + Math.sin(time * 2.4) * 2.5})`);
      if (time >= RUN_S) setPhase(phase === "run" ? "count" : "told");
      else frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [moving, phase]);

  const tell = (seen: boolean) => {
    setSaw(seen);
    setPhase("told");
    done(`Em đếm ${guess}, đúng là ${touched.current}. ${seen ? "Em có thấy" : "Em không thấy"} chiếc thuyền.`);
  };
  return (
    <div className="rm-play">
      <svg className="rm-box" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Khung hình có ba đốm vàng và ba đốm xanh bay lượn">
        <rect width={W} height={H} fill="#0d2144" />
        <path d={`M0 ${H - 54}c60-26 96-8 142-14s84-36 128-26 60 18 90 12v82H0Z`} fill="#14305f" />
        <rect y={H - 44} width={W} height="44" fill="#1a3c74" />
        <path d={`M14 ${H - 26}h40M92 ${H - 14}h56M204 ${H - 30}h34M286 ${H - 16}h50`} stroke="#2b569c" strokeWidth="2.5" strokeLinecap="round" />
        <g ref={boat} transform="translate(-60 0)">
          <path d="M-24 0h48l-10 13h-28z" fill="#a9c4f5" />
          <path d="M1-3v-26l17 26ZM-3-3v-19l-13 19Z" fill="#7fa3e6" />
        </g>
        {Array.from({ length: GOLD * 2 }, (_, i) => (
          <circle
            key={i}
            ref={(node) => void (dots.current[i] = node)}
            r={R}
            fill={i < GOLD ? "#ffbf3c" : "#7fb0ff"}
            transform={`translate(${50 + i * 52} ${i % 2 ? 92 : 132})`}
          />
        ))}
      </svg>
      <div className="rm-say" aria-live="polite">
        {phase === "start" && (
          <>
            <p>
              Ba đốm vàng, ba đốm xanh. Em đếm xem các đốm <strong>vàng</strong> chạm vào mép khung tất cả bao nhiêu lần. Kệ các đốm xanh.
            </p>
            <button type="button" className="ui-btn" data-kind="gold" onClick={() => setPhase("run")}>
              Bắt đầu, 20 giây
            </button>
          </>
        )}
        {phase === "run" && <p>Đếm đốm vàng nhé. Đừng rời mắt.</p>}
        {phase === "count" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (guess) setPhase("saw");
            }}
          >
            <label htmlFor="rm-count">Các đốm vàng chạm mép khung bao nhiêu lần?</label>
            <span className="rm-field">
              <input
                id="rm-count"
                inputMode="numeric"
                autoComplete="off"
                autoFocus
                maxLength={2}
                value={guess}
                onChange={(e) => setGuess(e.target.value.replace(/\D/g, ""))}
              />
              <button type="submit" className="ui-btn" data-kind="gold" disabled={!guess}>
                Xong
              </button>
            </span>
          </form>
        )}
        {phase === "saw" && (
          <>
            <p>Còn một câu nữa. Trong lúc đếm, em có thấy thứ gì khác đi ngang khung không?</p>
            <span className="rm-choice">
              <button type="button" className="ui-btn" onClick={() => tell(false)}>
                Không thấy gì
              </button>
              <button type="button" className="ui-btn" onClick={() => tell(true)}>
                Có thấy
              </button>
            </span>
          </>
        )}
        {phase === "told" && (
          <>
            <p>
              Đúng là <strong>{touched.current} lần</strong>
              {Number(guess) === touched.current ? ", em đếm chuẩn" : `, em đếm ${guess}`}.{" "}
              {saw ? "Và em cũng bắt gặp chiếc thuyền giấy, nhiều người mải đếm thì không." : "Và một chiếc thuyền giấy vừa đi ngang, suốt tám giây."}
            </p>
            <button type="button" className="ui-btn" data-kind="gold" onClick={() => setPhase("again")}>
              Xem lại, lần này đừng đếm
            </button>
          </>
        )}
        {phase === "again" && <p>Cứ nhìn thôi, không đếm gì cả.</p>}
      </div>
    </div>
  );
}
