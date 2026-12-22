import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { motionAllowed } from "../foundation/motion";
import "./session-steps.css";

/** One step stays this long while the strip plays itself, once through. */
const STAY_MS = 3400;

/** A phone lying on the desk: its screen lights up, then it is turned face down. */
function PhoneDown() {
  return (
    <>
      <ellipse className="ss-shade" cx="130" cy="152" rx="66" ry="9" />
      <g className="ss-phone">
        <g className="ss-phone-front">
          <rect x="94" y="28" width="72" height="122" rx="14" fill="#0d1b3e" />
          <rect x="100" y="36" width="60" height="106" rx="8" fill="#e6ecff" />
          <rect className="ss-ping" x="105" y="46" width="50" height="16" rx="6" fill="#2554d8" />
          <rect className="ss-ping" x="105" y="67" width="50" height="16" rx="6" fill="#c63d24" />
          <rect className="ss-ping" x="105" y="88" width="50" height="16" rx="6" fill="#0a7a5b" />
        </g>
        <g className="ss-phone-back">
          <rect x="94" y="28" width="72" height="122" rx="14" fill="#1d3459" />
          <rect x="101" y="36" width="24" height="24" rx="8" fill="#0d1b3e" />
          <circle cx="113" cy="48" r="6" fill="#34507f" />
        </g>
      </g>
    </>
  );
}

const SCENES: { id: string; name: string; text: string; art: ReactNode }[] = [
  {
    id: "task",
    name: "Nhận nhiệm vụ",
    text: "Chọn lớp và mức năng lượng. App gợi ý một bài vừa sức, em đổi bài khác lúc nào cũng được.",
    art: (
      <>
        <g className="ss-card ss-card-a">
          <rect x="54" y="46" width="76" height="100" rx="12" />
          <path d="M68 70h48M68 86h36" />
        </g>
        <g className="ss-card ss-card-b">
          <rect x="130" y="46" width="76" height="100" rx="12" />
          <path d="M144 70h48M144 86h36" />
        </g>
        <g className="ss-card ss-card-main">
          <rect x="88" y="34" width="84" height="112" rx="13" />
          <path d="M104 60h52M104 78h52M104 96h32" />
          <circle cx="156" cy="126" r="14" fill="#ffbf3c" stroke="none" />
          <path className="ss-tick" d="m149 126 5 5 9-10" pathLength={1} />
        </g>
      </>
    ),
  },
  {
    id: "phone",
    name: "Cất điện thoại",
    text: "Bật Không làm phiền, rồi úp điện thoại xuống hoặc để sang phòng khác.",
    art: <PhoneDown />,
  },
  {
    id: "paper",
    name: "20 phút trên giấy",
    text: "Chỉ một việc. Mỗi lần muốn cầm điện thoại, em gạch một vạch ở lề rồi làm tiếp.",
    art: (
      <>
        <rect className="ss-sheet" x="66" y="22" width="128" height="136" rx="10" />
        <path className="ss-margin" d="M92 22v136" />
        <path className="ss-write" d="M104 52h72" pathLength={1} style={{ "--n": 0 } as CSSProperties} />
        <path className="ss-write" d="M104 76h64" pathLength={1} style={{ "--n": 1 } as CSSProperties} />
        <path className="ss-write" d="M104 100h72" pathLength={1} style={{ "--n": 2 } as CSSProperties} />
        <path className="ss-write" d="M104 124h42" pathLength={1} style={{ "--n": 3 } as CSSProperties} />
        <path className="ss-tally" d="M75 68v14" pathLength={1} />
        <path className="ss-tally" d="M82 68v14" pathLength={1} />
        <g className="ss-pencil">
          <path d="m0 0 4.500-12.500L38-46l8 8L12.500-4.500Z" fill="#ffbf3c" />
          <path d="m0 0 4.500-12.500 8 8Z" fill="#fff6e0" />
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
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} className={`ss-rate${i < 4 ? " is-on" : ""}`} cx={50 + i * 40} cy="78" r="15" style={{ "--n": i } as CSSProperties} />
        ))}
        <path className="ss-line" d="M50 122h160M50 140h96" />
      </>
    ),
  },
  {
    id: "reply",
    name: "Nhận phản hồi",
    text: "App nhắc lại buổi vừa rồi và gợi ý một điều nhỏ cho lần sau.",
    art: (
      <>
        <path className="ss-bubble" d="M58 34h144a16 16 0 0 1 16 16v54a16 16 0 0 1-16 16h-92l-26 24v-24H58a16 16 0 0 1-16-16V50a16 16 0 0 1 16-16Z" />
        <path className="ss-write" d="M66 62h128" pathLength={1} style={{ "--n": 0 } as CSSProperties} />
        <path className="ss-write" d="M66 80h108" pathLength={1} style={{ "--n": 1 } as CSSProperties} />
        <path className="ss-write" d="M66 98h72" pathLength={1} style={{ "--n": 2 } as CSSProperties} />
      </>
    ),
  },
];

/**
 * How one 20-minute session goes, as five small scenes. It plays itself once
 * when it comes into view, then waits; pressing a step shows that step.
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
        <svg key={scene.id} viewBox="0 0 260 180" aria-hidden="true" data-scene={scene.id}>
          {scene.art}
        </svg>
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
              {i + 1}
            </span>
            <span className="ss-name">{s.name}</span>
            <span className="ss-run" aria-hidden="true">
              <i key={`${step}-${playing}`} data-run={i === step && playing ? "" : undefined} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
