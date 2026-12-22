import type { CSSProperties, ReactNode } from "react";
import { handwriting } from "../ui/desk/handwriting";
import Picture, { Shade, type Url } from "../ui/scene/Picture";
import { Book, INK, Letter, lines, Pencil, Rules, Sheet } from "../ui/scene/parts";
import "./step-picture.css";

/** One light for each solution, so a picture already says where it leads. */
const BEHIND = {
  trace: "linear-gradient(170deg, #eaf1ff, #b4c9f6)",
  golden: "linear-gradient(170deg, #fff1cb, #ffc956)",
  detox: "linear-gradient(170deg, #e4f8ec, #90d6b3)",
  family: "linear-gradient(170deg, #ffece3, #f5b19a)",
} as const;

const BLUE = "#2554d8";
const STAR = "M0-1l.31.63.69.1-.5.48.12.69L0 .57-.62.9l.12-.69-.5-.48.69-.1Z";
const SOLE = "M-6.8 7.4C-7.5 5-8.1 3.3-8.5 1-10-7-8.2-21.5.5-21.5 8.7-21.5 10-12 8.6-4 8 0 7.3 3.8 7 7.4z";
const HEEL = "M-6.2 12.8H6.8c.1 1 .1 2 .1 3 0 7.6-12.9 7.6-12.9 0 0-1-.1-2-.2-3z";

function Star({ x, y, r, lit, i }: { x: number; y: number; r: number; lit: boolean; i: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={STAR} transform={`translate(0 ${r * 0.14}) scale(${r})`} fill={INK} fillOpacity="0.16" />
      <path
        className="rp-star"
        style={{ "--i": i } as CSSProperties}
        d={STAR}
        transform={`scale(${r})`}
        fill={lit ? "#ffb92e" : "#fff"}
        stroke={lit ? "#ffb92e" : "#fff"}
        strokeWidth="0.2"
        strokeLinejoin="round"
      />
    </g>
  );
}

/** Which round it is, on a small round tab. */
const Round = ({ x, y, children }: { x: number; y: number; children: string }) => (
  <>
    <circle cx={x} cy={y + 3} r="17" fill={INK} fillOpacity="0.2" />
    <circle cx={x} cy={y} r="17" fill={BLUE} />
    <Letter x={x} y={y + 7.4} size={21} color="#fff">
      {children}
    </Letter>
  </>
);

/** A form on a clipboard: three questions, so many of them ticked. */
export function Form({ u, x, y, r, ticks }: { u: Url; x: number; y: number; r: number; ticks: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-51" y="-58" width="102" height="130" rx="12" fill={INK} fillOpacity="0.2" />
      <rect x="-50" y="-64" width="100" height="130" rx="11" fill={u("wood")} />
      <rect x="-41" y="-51" width="82" height="109" rx="4" fill={u("page")} />
      <rect x="-21" y="-71" width="42" height="18" rx="7" fill={u("steel")} />
      {[-28, 2, 32].map((at, i) => (
        <g key={at}>
          <circle cx="-26" cy={at} r="8" fill={i < ticks ? BLUE : "#fff"} stroke={i < ticks ? BLUE : "#aebfe4"} strokeWidth="2.6" />
          {i < ticks && (
            <path
              className="rp-tick"
              style={{ "--i": i } as CSSProperties}
              d={`m-29.8 ${at + 0.4} 2.8 3 5.2-6`}
              pathLength={1}
              fill="none"
              stroke="#fff"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          <Rules d={`M-10 ${at - 4}h${[38, 32, 40][i]}M-10 ${at + 6}h${[24, 30, 20][i]}`} width={4} />
        </g>
      ))}
    </g>
  );
}

/** A popped kernel. */
const Corn = ({ u, x, y, s = 1, i = 0 }: { u: Url; x: number; y: number; s?: number; i?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g className="rp-corn" style={{ "--i": i } as CSSProperties}>
      <path d="M-9 3a8 8 0 0 1 3-13A9 9 0 0 1 10-8a8 8 0 0 1 2 13 8 8 0 0 1-11 5A8 8 0 0 1-9 3Z" fill={u("corn")} />
      <path d="M-3 3c1-4 5-5 8-3" fill="none" stroke="#d99a4a" strokeWidth="2" strokeLinecap="round" />
    </g>
  </g>
);

function Phone({ x, y, r = 0, w = 56, h = 108, children }: { x: number; y: number; r?: number; w?: number; h?: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x={-w / 2} y={-h / 2 + 6} width={w} height={h} rx="11" fill={INK} fillOpacity="0.22" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="11" fill={INK} />
      {children}
    </g>
  );
}

const SCENES = {
  form: [
    "trace",
    (u) => (
      <>
        <Form u={u} x={96} y={76} r={-4} ticks={2} />
        <Pencil className="rp-pencil" x={80} y={112} r={44} len={78} />
      </>
    ),
  ],
  pre: [
    "trace",
    (u) => (
      <>
        <Form u={u} x={92} y={76} r={-4} ticks={2} />
        <Pencil className="rp-pencil" x={76} y={112} r={44} len={78} />
        <Round x={150} y={34}>
          1
        </Round>
      </>
    ),
  ],
  post: [
    "trace",
    (u) => (
      <>
        <g opacity="0.72">
          <Form u={u} x={76} y={78} r={-12} ticks={3} />
        </g>
        <Form u={u} x={116} y={76} r={4} ticks={3} />
        <Round x={165} y={30}>
          2
        </Round>
      </>
    ),
  ],
  index: [
    "trace",
    () => (
      <>
        {(
          [
            [35, 99, 14],
            [63, 72, 18.5],
            [100, 59, 26],
            [137, 72, 18.5],
            [165, 99, 14],
          ] as const
        ).map(([x, y, r], i) => (
          <Star key={x} x={x} y={y} r={r} i={i} lit={i < 3} />
        ))}
        <Rules d="M64 124q36-12 72 0" color="#7f9be0" width={5} />
      </>
    ),
  ],
  "index-again": [
    "trace",
    (u) => (
      <>
        <Sheet u={u} x={94} y={58} w={122} h={60} r={-8} fill="#f1f5ff" />
        <Sheet u={u} x={100} y={92} w={132} h={66} r={3}>
          {[-46, -23, 0, 23, 46].map((x, i) => (
            <Star key={x} x={x} y={1} r={11.5} i={i} lit={i < 3} />
          ))}
        </Sheet>
        <Round x={156} y={44}>
          2
        </Round>
      </>
    ),
  ],
  journal: [
    "trace",
    (u) => (
      <g transform="rotate(-4 100 78)">
        {["#2554d8", "#12a594", "#d9740b", "#2554d8", "#12a594", "#d9740b", "#2554d8"].map((c, i) => (
          <rect key={i} x="140" y={22 + i * 15.5} width="20" height="12" rx="4" fill={c} />
        ))}
        <rect x="43" y="18" width="106" height="124" rx="10" fill={INK} fillOpacity="0.2" />
        <rect x="44" y="12" width="104" height="124" rx="9" fill={u("page")} />
        <path d="M64 12v124" stroke="#e8a08e" strokeWidth="2" />
        {[24, 42, 60, 78, 96, 114].map((y) => (
          <path key={y} d={`M37 ${y}a7 5 0 0 1 14 0`} fill="none" stroke="#7d8fbd" strokeWidth="3.6" strokeLinecap="round" transform={`translate(0 6)`} />
        ))}
        {(
          [
            [88, 106, 1],
            [118, 84, -1],
            [96, 50, 1],
          ] as const
        ).map(([x, y, side], i) => (
          <g key={y} transform={`translate(${x} ${y}) rotate(16) scale(${side} 1)`}>
            <g className="rp-print" style={{ "--i": i } as CSSProperties}>
              <path d={SOLE} fill={BLUE} />
              <path d={HEEL} fill={BLUE} />
            </g>
          </g>
        ))}
      </g>
    ),
  ],
  golden: [
    "golden",
    (u) => (
      <>
        <path d="M-300 122h800v400h-800Z" fill="#c98a45" />
        <path d="M-300 122h800v7h-800Z" fill="#e3ab63" />
        <Shade u={u} x={79} y={136} r={58} />
        <circle cx="79" cy="72" r="56" fill="#fff" />
        <circle cx="79" cy="72" r="45" fill="none" stroke="#ffe7b0" strokeWidth="12" />
        <circle
          className="rp-turn"
          cx="79"
          cy="72"
          r="45"
          pathLength={1}
          fill="none"
          stroke={u("gold")}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray="0.8 1"
          transform="rotate(-90 79 72)"
        />
        <Letter x={79} y={86} size={40}>
          20
        </Letter>
        <g className="rp-down">
          <g transform="translate(-9 0)">
          <path d="M130 126h52l8 14h-68Z" fill={INK} fillOpacity="0.24" transform="translate(0 5)" />
          <path d="M134 118h46a5 5 0 0 1 4 2l7 12a4 4 0 0 1-3 6h-62a4 4 0 0 1-3-6l7-12a5 5 0 0 1 4-2Z" fill={INK} />
          <circle cx="140" cy="125" r="3.4" fill="#5d74ad" />
          </g>
        </g>
      </>
    ),
  ],
  detox: [
    "detox",
    (u) => (
      <>
        <Shade u={u} x={100} y={142} r={62} />
        <rect x="52" y="44" width="96" height="98" rx="20" fill={u("glass")} />
        {(
          [
            [72, 124, 1.05],
            [99, 127, 1.1],
            [127, 124, 1],
            [84, 105, 1],
            [113, 106, 1.08],
            [70, 88, 0.94],
            [98, 86, 1.05],
            [127, 88, 0.96],
          ] as const
        ).map(([x, y, s], i) => (
          <Corn key={i} u={u} x={x} y={y} s={s} i={i} />
        ))}
        <rect x="52" y="44" width="96" height="98" rx="20" fill="none" stroke="#0a7a5b" strokeWidth="4.5" />
        <path d="M64 62v56" stroke="#fff" strokeOpacity="0.8" strokeWidth="6" strokeLinecap="round" />
        <g className="rp-lid">
          <rect x="45" y="24" width="110" height="27" rx="9" fill={INK} fillOpacity="0.18" transform="translate(0 4)" />
          <rect x="45" y="24" width="110" height="27" rx="9" fill={u("leaf")} />
          <path d="M62 29v17M79 29v17M96 29v17M113 29v17M130 29v17" stroke="#fff" strokeOpacity="0.26" strokeWidth="4" strokeLinecap="round" />
        </g>
      </>
    ),
  ],
  reading: [
    "detox",
    (u) => (
      <>
        <Book u={u} x={96} y={44}>
          <path d="M-58 20c14-4 28-4 42-1M-58 32c14-4 28-4 42-1M-58 44c14-4 28-4 42-1M16 19c14-4 28-4 42-1M16 31c14-4 28-4 42-1M16 43c14-4 28-4 42-1M16 55c12-3 20-3 30-2" stroke="#c3cfe8" strokeWidth="3.4" strokeLinecap="round" fill="none" />
          <path className="rp-page" d="M0 8C18-3 46-5 70 2v63C46 58 18 60 0 70Z" fill="#fff" />
          <path d="M26-2v34l7-7 7 7V-4" fill="#e8674b" />
        </Book>
        <g transform="translate(153 118)">
          <Shade u={u} x={0} y={24} r={24} h={5} />
          <path d="M14-2h6a8 8 0 0 1 0 16h-8" fill="none" stroke="#fff" strokeWidth="5" />
          <path d="M-18-8h34l-3 26a6 6 0 0 1-6 5H-9a6 6 0 0 1-6-5Z" fill="#fff" />
          <path d="M-18-8h34l-1 7h-32Z" fill="#b9763f" />
          <path className="rp-steam" d="M-6-16c-5-6 5-9 0-16M6-16c-5-6 5-9 0-16" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />
        </g>
      </>
    ),
  ],
  family: [
    "family",
    (u) => (
      <>
        <Sheet u={u} x={77} y={74} w={92} h={118} r={-10} fill="#fff4ee" />
        <Sheet u={u} x={106} y={74} w={104} h={122} r={3}>
          <path d="M0-52l24 19v23h-48v-23Z" fill="#ffd9cc" />
          <path d="M-28-31 0-54l28 23" fill="none" stroke="#c63d24" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M-6-10v-13a6 6 0 0 1 12 0v13Z" fill="#c63d24" />
          <Rules d="M-38 6h76M-38 17h56" width={3.8} />
          <Rules d="M-40 46h34M6 46h34" width={2.4} color="#9fb0d3" />
          <path className="rp-sign" d={handwriting(5, -38, 42, 28, 1.7)} pathLength={1} fill="none" stroke="#2b49a0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path className="rp-sign" d={handwriting(23, 8, 42, 28, 1.7)} pathLength={1} fill="none" stroke="#2b49a0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </Sheet>
        <Pencil className="rp-pencil" x={138} y={114} r={33} len={56} color="#3f6de6" />
      </>
    ),
  ],
  send: [
    "trace",
    (u) => (
      <>
        <path d="M-300 128h800v400h-800Z" fill="#7fc6a4" />
        <g transform="translate(-8 0)">
        <Shade u={u} x={142} y={132} r={46} />
        <rect x="104" y="82" width="76" height="48" rx="3" fill="#fff" />
        <path d="M96 84 142 58l46 26Z" fill="#c63d24" />
        <path d="M142 58V34" stroke={INK} strokeWidth="3" />
        <path d="M143 35h20l-6 6 6 6h-20Z" fill="#ffbf3c" />
        <path d="M134 130v-22a8 8 0 0 1 16 0v22Z" fill={BLUE} />
        <path d="M111 94h13v13h-13ZM160 94h13v13h-13Z" fill="#a9d3ff" />
        </g>
        <path className="rp-way" d="M-20 118C10 116 34 104 50 78" pathLength={1} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.06 0.07" />
        <g className="rp-plane">
          <path d="M26 74 98 34 74 90 58 74Z" fill="#fff" />
          <path d="M98 34 58 74l3 24 13-8Z" fill="#c9d8fb" />
          <path d="M98 34 58 74l3 24 8-15Z" fill="#9db6f2" />
        </g>
      </>
    ),
  ],
  /** How often the phone called: strokes in the margin, the phone turned over beside them. */
  tally: [
    "golden",
    (u) => (
      <>
        <Sheet u={u} x={78} y={74} w={104} h={124} r={-5}>
          <path d="M-8-62V62" stroke="#e8674b" strokeWidth="2.4" />
          <Rules d={lines(2, -40, [38, 30, 40, 26, 36, 32, 20], 14)} width={3.8} />
          <path
            className="rp-sign"
            d="M-43-42v20M-36-42v20M-29-42v20M-22-42v20M-47-25l30-14M-43-6v20M-36-6v20M-29-6v20"
            pathLength={1}
            fill="none"
            stroke="#2b49a0"
            strokeWidth="3.8"
            strokeLinecap="round"
          />
        </Sheet>
        <g className="rp-down">
          <Phone x={154} y={86} r={10} w={52} h={98}>
            <rect x="-20" y="-43" width="22" height="22" rx="7" fill="#263d78" />
            <circle cx="-13" cy="-36" r="4" fill="#8ea6e0" />
            <circle cx="-5" cy="-28" r="4" fill="#8ea6e0" />
          </Phone>
        </g>
      </>
    ),
  ],
  /** What the student wrote down beside what the phone measured. */
  screen: [
    "trace",
    (u) => (
      <>
        <Sheet u={u} x={138} y={78} w={88} h={112} r={6}>
          <Rules d={lines(-32, -38, [28, 40, 24, 36, 30], 18)} width={4} />
          <Rules d={lines(12, -38, [18, 0, 18, 18, 0], 18)} width={4.4} color="#3f6de6" />
        </Sheet>
        <Phone x={66} y={76} r={-6} w={68} h={126}>
          <rect x="-28" y="-54" width="56" height="108" rx="6" fill={u("screen")} />
          <circle cy="-14" r="19" fill="#fff" />
          <g className="rp-hand">
            <path d="M0-14v-12" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          </g>
          <path d="M0-14h9" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <path d="M-18 24h36M-18 36h22" stroke="#8fabff" strokeWidth="5" strokeLinecap="round" />
        </Phone>
      </>
    ),
  ],
  /** Kept on this device only. */
  here: [
    "trace",
    (u) => (
      <>
        <Shade u={u} x={100} y={146} r={44} />
        <Phone x={100} y={78} w={78} h={134}>
          <rect x="-32" y="-60" width="64" height="120" rx="6" fill={u("screen")} />
          <path className="rp-shackle" d="M-13-6v-10a13 13 0 0 1 26 0v10" fill="none" stroke="#f3f6ff" strokeWidth="6.5" strokeLinecap="round" />
          <rect x="-21" y="-7" width="42" height="35" rx="8" fill={u("gold")} />
          <path d="M0 6v9" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        </Phone>
      </>
    ),
  ],
  /** A badge with a code where the name would be. */
  badge: [
    "trace",
    (u) => (
      <g className="rp-swing">
        <path d="M56-60 97 34M144-60l-41 94" stroke={BLUE} strokeWidth="8" />
        <rect x="86" y="28" width="28" height="14" rx="5" fill={u("steel")} />
        <Sheet u={u} x={100} y={92} w={132} h={92}>
          <circle cx="-38" cy="-12" r="13" fill="#9db6f2" />
          <path d="M-60 28a22 22 0 0 1 44 0Z" fill="#9db6f2" />
          <rect x="-6" y="-24" width="62" height="28" rx="8" fill={BLUE} />
          <Letter x={25} y={-3.6} size={20} color="#fff">
            FB-7K
          </Letter>
          <Rules d="M-4 18h48M-4 30h30" width={4.4} />
        </Sheet>
      </g>
    ),
  ],
  /** Every line can be rubbed out again. */
  erase: [
    "trace",
    (u) => (
      <>
        <Sheet u={u} x={92} y={76} w={128} h={118} r={-4}>
          <Rules d="M-50-42h92M-50-24h70M-50-6h40" width={4.6} color="#9fb0d3" />
          <Rules d="M-2-6h36M-50 12h84M-50 30h58" width={4.6} color="#e6ecfa" />
        </Sheet>
        <g className="rp-rub">
          <g transform="translate(124 88) rotate(-32)">
            <rect x="-33" y="-13" width="66" height="34" rx="8" fill={INK} fillOpacity="0.2" />
            <rect x="-33" y="-18" width="66" height="34" rx="8" fill="#ff8a6f" />
            <path d="M-6-18h31a8 8 0 0 1 8 8V8a8 8 0 0 1-8 8H-6Z" fill="#3f6de6" />
          </g>
        </g>
      </>
    ),
  ],
} satisfies Record<string, readonly [keyof typeof BEHIND, (u: Url) => ReactNode]>;

export type StepPictureId = keyof typeof SCENES;

/** One small lit picture for each thing the study asks of a student, and for what it promises. */
export default function StepPicture({ id, className }: { id: StepPictureId; className?: string }) {
  const [light, draw] = SCENES[id];
  return (
    <Picture behind={BEHIND[light]} view="14 0 172 160" className={className}>
      {draw}
    </Picture>
  );
}
