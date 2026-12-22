import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { motionAllowed } from "../foundation/motion";
import { handwriting } from "./desk/handwriting";
import "./session-steps.css";

/** One step stays this long while the strip plays itself, once through. */
const STAY_MS = 3400;

const at = (i: number) => ({ "--n": i }) as CSSProperties;
const STAR = "M0-13 3.8-4.7 12.9-3.7 6.1 2.4 8 11.4 0 6.9-8 11.4-6.1 2.4-12.9-3.7-3.8-4.7Z";
const WRITTEN = [0, 1, 2, 3, 4].map((i) => handwriting(23 + i * 6, 132, 66 + i * 28, i === 4 ? 206 : 262 - (i % 3) * 13, 1.25));
const REPLY = [0, 1, 2].map((i) => handwriting(61 + i * 6, 118, 86 + i * 29, i === 2 ? 178 : 246 - i * 11, 1.3));

/** A sheet of paper with the shadow the lamp gives it. */
function Paper({ x, y, w, h, fill = "#fffdf6", r = 8 }: { x: number; y: number; w: number; h: number; fill?: string; r?: number }) {
  return (
    <>
      <rect className="ss-shade" x={x - 7} y={y + 9} width={w} height={h} rx={r} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />
    </>
  );
}

/** A task card: a coloured head, a few lines. */
function TaskCard({ hue, className, turn, children }: { hue: string; className: string; turn: number; children?: ReactNode }) {
  return (
    <g className={`ss-card ${className}`} style={{ "--turn": `${turn}deg` } as CSSProperties}>
      <Paper x={130} y={34} w={100} h={138} r={11} />
      <path d="M130 45a11 11 0 0 1 11-11h78a11 11 0 0 1 11 11v31H130Z" fill={hue} />
      <path d="M146 98h68M146 114h68M146 130h42" stroke="#b9c4dc" strokeWidth="5" />
      {children}
    </g>
  );
}

const SCENES: { id: string; name: string; text: string; art: ReactNode }[] = [
  {
    id: "task",
    name: "Nhận nhiệm vụ",
    text: "Chọn lớp và mức năng lượng. App gợi ý một bài vừa sức, em đổi bài khác lúc nào cũng được.",
    art: (
      <>
        <TaskCard hue="#0a7a5b" className="ss-card-a" turn={-13} />
        <TaskCard hue="#c63d24" className="ss-card-b" turn={13} />
        <TaskCard hue="#ffbf3c" className="ss-card-main" turn={0}>
          <path d="M168 47h24a3 3 0 0 1 3 3v18h-27a4 4 0 0 0-4 4V51a4 4 0 0 1 4-4Z" fill="#14264d" />
          <g className="ss-stamp">
            <circle cx="212" cy="150" r="17" fill="#ffbf3c" />
            <path className="ss-tick" d="m204 150 6 6 11-12" pathLength={1} />
          </g>
        </TaskCard>
      </>
    ),
  },
  {
    id: "phone",
    name: "Cất điện thoại",
    text: "Bật Không làm phiền, rồi úp điện thoại xuống hoặc để sang phòng khác.",
    art: (
      <>
        <rect className="ss-shade" x="118" y="22" width="112" height="180" rx="20" />
        <rect x="124" y="13" width="112" height="180" rx="20" fill="#c98b45" />
        <rect x="132" y="21" width="96" height="164" rx="14" fill="#7a4a1c" />
        <circle className="ss-blue" cx="180" cy="103" r="96" />
        <g className="ss-phone">
          <g className="ss-phone-front">
            <rect x="142" y="32" width="76" height="142" rx="14" fill="#0b1630" />
            <rect x="148" y="38" width="64" height="130" rx="9" fill="#cfdeff" />
            <rect className="ss-ping" x="153" y="54" width="54" height="19" rx="6" fill="#2554d8" />
            <rect className="ss-ping" x="153" y="79" width="54" height="19" rx="6" fill="#c63d24" />
            <rect className="ss-ping" x="153" y="104" width="54" height="19" rx="6" fill="#0a7a5b" />
          </g>
          <g className="ss-phone-back">
            <rect x="142" y="32" width="76" height="142" rx="14" fill="#223763" />
            <path d="M142 46a14 14 0 0 1 14-14h48L142 128Z" fill="#fff" fillOpacity="0.09" />
            <rect x="150" y="40" width="26" height="42" rx="11" fill="#0b1630" />
            <circle cx="163" cy="52" r="6" fill="#5876b4" />
            <circle cx="163" cy="70" r="6" fill="#5876b4" />
          </g>
        </g>
      </>
    ),
  },
  {
    id: "paper",
    name: "20 phút trên giấy",
    text: "Chỉ một việc. Mỗi lần muốn cầm điện thoại, em gạch một vạch ở lề rồi làm tiếp.",
    art: (
      <>
        <Paper x={86} y={16} w={196} h={184} />
        <path d="M86 44h196M86 72h196M86 100h196M86 128h196M86 156h196M86 184h196" stroke="#9fb6dd" strokeOpacity="0.5" strokeWidth="1" />
        <path d="M122 16v184" stroke="#e07a66" strokeWidth="1.6" />
        {WRITTEN.map((d, i) => (
          <path key={d.slice(0, 30)} className="ss-write" d={d} style={at(i)} />
        ))}
        <path className="ss-tally" d="M99 84v18" pathLength={1} />
        <path className="ss-tally" d="M107 84v18" pathLength={1} />
        <g className="ss-pencil">
          <path d="M0 0 14-15 92-68l9 13L23-3Z" fill="#ffc64d" />
          <path d="M9.5-8.5 92-68l4.5 6.500L16-4Z" fill="#ffe09a" />
          <path d="M0 0 14-15l9 12Z" fill="#f6dfb4" />
          <path d="M0 0 5-5.5 8.2-1Z" fill="#20304f" />
          <path d="m84-62.5 8-5.5 9 13-8 5.500Z" fill="#e58a78" />
        </g>
      </>
    ),
  },
  {
    id: "rate",
    name: "Tự đánh giá",
    text: "Em ghi mình làm tới đâu và xao nhãng mấy lần. Không ai chấm điểm em.",
    art: (
      <>
        <Paper x={60} y={42} w={240} h={132} r={12} />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(${98 + i * 41} 92) scale(1.35)`}>
            <path d={STAR} fill="#e6e1d3" />
            {i < 4 && <path className="ss-star" d={STAR} style={at(i)} />}
          </g>
        ))}
        <path d="M88 138h184M88 154h112" stroke="#c9cfdd" strokeWidth="5" />
      </>
    ),
  },
  {
    id: "reply",
    name: "Nhận phản hồi",
    text: "App nhắc lại buổi vừa rồi và gợi ý một điều nhỏ cho lần sau.",
    art: (
      <g className="ss-note">
        <path className="ss-shade" d="M91 41h178a9 9 0 0 1 9 9v114l-34 24H91a9 9 0 0 1-9-9V50a9 9 0 0 1 9-9Z" />
        <path d="M98 30h178a9 9 0 0 1 9 9v112l-36 26H98a9 9 0 0 1-9-9V39a9 9 0 0 1 9-9Z" fill="#ffe3a0" />
        <path d="M285 151h-27a9 9 0 0 0-9 9v17Z" fill="#e8ac3a" />
        <path d="M150 20h62v22h-62Z" fill="#fff" fillOpacity="0.55" transform="rotate(-3 181 31)" />
        {REPLY.map((d, i) => (
          <path key={d.slice(0, 30)} className="ss-write" d={d} style={at(i)} />
        ))}
        <path className="ss-ok" d="m214 142 10 10 19-22" pathLength={1} />
      </g>
    ),
  },
];

/**
 * How one 20-minute session goes, as five small scenes on the student's desk,
 * seen from above. It plays itself once when it comes into view, then waits;
 * pressing a step shows that step.
 */
export default function SessionSteps() {
  const host = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const box = host.current;
    if (!box || !motionAllowed()) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        seen.disconnect();
        setPlaying(true);
      },
      { threshold: 0.6 },
    );
    seen.observe(box);
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (step < SCENES.length - 1) setStep(step + 1);
      else {
        setPlaying(false);
        setStep(0);
      }
    }, STAY_MS);
    return () => window.clearTimeout(timer);
  }, [playing, step]);

  const pick = (i: number) => {
    setPlaying(false);
    setStep(i);
  };
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const way = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!way) return;
    event.preventDefault();
    const next = (step + way + SCENES.length) % SCENES.length;
    pick(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
  };
  const scene = SCENES[step];

  return (
    <div className="ss" ref={host} data-tone="golden">
      <div className="ss-stage" role="tabpanel" id="ss-panel" aria-labelledby={`ss-tab-${scene.id}`}>
        <div className="ss-desk">
          <svg key={scene.id} viewBox="0 0 360 214" aria-hidden="true" data-scene={scene.id}>
            {scene.art}
          </svg>
        </div>
        <p key={`t-${scene.id}`}>{scene.text}</p>
      </div>
      <div className="ss-tabs" role="tablist" aria-label="Năm bước của phiên" onKeyDown={keys}>
        {SCENES.map((s, i) => (
          <button
            key={s.id}
            id={`ss-tab-${s.id}`}
            type="button"
            role="tab"
            aria-selected={i === step}
            aria-controls="ss-panel"
            tabIndex={i === step ? 0 : -1}
            data-past={i < step || undefined}
            onClick={() => pick(i)}
          >
            <span className="ss-no" aria-hidden="true">
              <i key={`${step}-${playing}`} data-run={i === step && playing ? "" : undefined} />
              {i + 1}
            </span>
            <span className="ss-name">{s.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
