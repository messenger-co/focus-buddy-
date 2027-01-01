import type { CSSProperties, ReactNode } from "react";
import Picture, { Shade, type Url } from "../ui/scene/Picture";
import { Book, INK, Letter, Rules, Sheet } from "../ui/scene/parts";
import "./room-art.css";

/** The light inside, by room, so the rooms side by side do not look alike. */
const WALL = {
  gold: "linear-gradient(170deg, #fff0c2, #ffca66)",
  sky: "linear-gradient(170deg, #eaf2ff, #a3c1f8)",
  mint: "linear-gradient(170deg, #e5f9ee, #92d9b6)",
  peach: "linear-gradient(170deg, #ffefe4, #ffbd9f)",
  board: "linear-gradient(170deg, #3b8b71, #1e5c4a)",
} as const;
const RED = "#d9472d";
const BLUE = "#2554d8";
const order = (i: number) => ({ "--i": i }) as CSSProperties;

/** The desk that runs through every room; things stand on it at y 88. */
const Desk = ({ u }: { u: Url }) => (
  <>
    <rect x="-300" y="80" width="800" height="20" fill="#d3935a" />
    <rect x="-300" y="80" width="800" height="2.4" fill="#ffe3b6" fillOpacity="0.7" />
    <rect x="-300" y="99" width="800" height="300" fill={u("wood")} />
    <rect x="-300" y="99" width="800" height="300" fill="#5b2d10" fillOpacity="0.42" />
  </>
);

/** A book lying flat, its pages to the right. */
const Volume = ({ x, y, w, h, color }: { x: number; y: number; w: number; h: number; color: string }) => (
  <>
    <rect x={x} y={y} width={w} height={h} rx="2.6" fill={color} />
    <path d={`M${x + w - 5} ${y + 2.4}h5v${h - 4.8}h-5a${h / 2} ${h / 2} 0 0 1 0-${h - 4.8}Z`} fill="#fff6e4" />
    <rect x={x + 9} y={y} width="5" height={h} fill="#fff" fillOpacity="0.32" />
  </>
);

/** A chalk line. */
const Chalk = ({ d, className }: { d: string; className?: string }) => (
  <path className={className} d={d} pathLength={1} fill="none" stroke="#fdf8ea" strokeOpacity="0.9" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
);

const Note = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} fill={BLUE}>
    <ellipse cx="-3" cy="12" rx="5.4" ry="4.2" transform="rotate(-18 -3 12)" />
    <path d="M.6 12V-10l12-3.4v5.6L3.2-5.2V12Z" />
  </g>
);

const Tick = ({ d, i, color = "#fff", width = 4 }: { d: string; i: number; color?: string; width?: number }) => (
  <path className="ra-tick" style={order(i)} d={d} pathLength={1} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);

/** Two pieces that fit: 40 by 40, the tab of one in the gap of the other. */
const PIECE = "M4 0H36a4 4 0 0 1 4 4v9a8 8 0 1 1 0 14v9a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4Z";
const PARTNER = "M4 0H36a4 4 0 0 1 4 4V36a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4v-9a8 8 0 1 0 0-14V4a4 4 0 0 1 4-4Z";

const SCENES = {
  // The bench under the tree of the school yard, where everybody meets.
  chung: [
    "sky",
    (u) => (
      <>
        <circle cx="160" cy="22" r="30" fill={u("sun")} fillOpacity="0.8" />
        <circle cx="160" cy="22" r="11" fill="#ffd45e" />
        <path d="M-300 78h800v300h-800Z" fill="#62c298" />
        <path d="M-300 78h800v5h-800Z" fill="#8fe0bb" />
        <path d="M30 84c4-16 3-34 0-50h13c-3 16-4 34 0 50Z" fill="#8a5230" />
        <g className="ra-head">
          <circle cx="20" cy="26" r="20" fill="#1f9d78" />
          <circle cx="52" cy="24" r="21" fill="#27b088" />
          <circle cx="36" cy="10" r="20" fill="#37c79b" />
        </g>
        <Shade u={u} x={110} y={95} r={52} h={5} />
        <path d="M64 72h92v8H64ZM72 80h7v15h-7ZM141 80h7v15h-7Z" fill="#b5713a" />
        <path d="M64 56h92v7H64ZM72 56h7v20h-7ZM141 56h7v20h-7Z" fill="#8a5230" />
        {[
          [86, BLUE],
          [110, RED],
          [134, "#ffb42a"],
        ].map(([x, color], i) => (
          <g key={String(x)}>
            <path d={`M${Number(x) - 10} 74c0-15 4-20 10-20s10 5 10 20Z`} fill={String(color)} />
            <circle cx={Number(x)} cy="46" r="8" fill={["#ffd9b8", "#f2c199", "#ffe0c4"][i]} />
            <path d={`M${Number(x) - 8} 45c0-7 4-10 8-10s8 3 8 10c-4-4-12-4-16 0Z`} fill="#33231a" />
          </g>
        ))}
        <g className="ra-song">
          <path d="M92 8h36a7 7 0 0 1 7 7v8a7 7 0 0 1-7 7h-16l-8 7v-7H92a7 7 0 0 1-7-7v-8a7 7 0 0 1 7-7Z" fill="#fff" />
          <circle cx="99" cy="19" r="2.8" fill={BLUE} />
          <circle cx="110" cy="19" r="2.8" fill={BLUE} />
          <circle cx="121" cy="19" r="2.8" fill={BLUE} />
        </g>
      </>
    ),
  ],
  "tu-hoc": [
    "gold",
    (u) => (
      <>
        <Desk u={u} />
        <path className="ra-light" d="M100 31 54 88h88l-7-42Z" fill="#fffce6" fillOpacity="0.8" />
        <Shade u={u} x={56} y={90} r={44} h={5} />
        <Volume x={22} y={76} w={64} h={12} color={BLUE} />
        <Volume x={28} y={64} w={56} h={12} color={RED} />
        <Volume x={25} y={53} w={50} h={11} color="#0f7f56" />
        <path d="M92 95 100 84h44l8 11Z" fill="#fff" />
        <path d="M122 84v11M104 88h13M102 91.5h15M127 88h14M127 91.5h15" stroke="#9fb3df" strokeWidth="1.5" />
        <Shade u={u} x={164} y={90} r={24} h={4.5} />
        <ellipse cx="164" cy="88" rx="17" ry="4" fill="#8a4f24" />
        <path d="M164 87 174 48 127 17" fill="none" stroke="#c98a2e" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="174" cy="48" r="4.4" fill="#8a4f24" />
        <g className="ra-head">
          <g transform="translate(122 28) rotate(24)">
            <path d="M-8-13a4 4 0 0 1 4-3H4a4 4 0 0 1 4 3l12 24h-40Z" fill={u("gold")} />
            <ellipse cy="11" rx="20" ry="4.2" fill="#fffbe2" />
          </g>
        </g>
      </>
    ),
  ],
  "go-bai": [
    "sky",
    (u) => (
      <>
        <Desk u={u} />
        <Shade u={u} x={70} y={90} r={34} h={5} />
        <Shade u={u} x={134} y={90} r={32} h={5} />
        <g className="ra-left">
          <g transform="translate(40 36) scale(1.3)">
            <path d={PIECE} fill={u("gold")} />
            <Letter x={20} y={29} size={25}>
              ?
            </Letter>
          </g>
        </g>
        <g className="ra-right">
          <g transform="translate(110 36) scale(1.3)">
            <path d={PARTNER} fill={u("cover")} />
            <Tick i={3} d="m17 20.5 5.5 5.5 9.5-11" width={4.2} />
          </g>
        </g>
      </>
    ),
  ],
  "meo-hoc": [
    "peach",
    (u) => (
      <>
        <Desk u={u} />
        <circle className="ra-glow" cx="100" cy="44" r="58" fill={u("sun")} />
        <g className="ra-swing">
          <path d="M100-90V12" stroke={INK} strokeWidth="2.6" />
          <path d="M91 14a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v12H91Z" fill={u("steel")} />
          <path d="M91 25h18c1 6 14 9 14 23a23 23 0 0 1-46 0c0-14 13-17 14-23Z" fill="#ffe48c" />
          <path d="M91 25h18c1 6 14 9 14 23a23 23 0 0 1-46 0c0-14 13-17 14-23Z" fill={u("glass")} />
          <path d="M94 26v14l-5 8h22l-5-8V26" fill="none" stroke="#e08a12" strokeWidth="2.4" strokeLinejoin="round" />
        </g>
        {(
          [
            [38, 32, -7, "#fff3a3"],
            [56, 66, 5, "#ffffff"],
            [162, 32, 6, "#cfe0ff"],
            [146, 66, -5, "#c8f0d8"],
          ] as const
        ).map(([x, y, r, fill], i) => (
          <g key={x} className="ra-note" style={{ ...order(i), transformOrigin: `${x}px ${y - 13}px` }}>
            <Sheet u={u} x={x} y={y} w={30} h={28} r={r} fill={fill}>
              <Rules d={`M-9-5h18M-9 2h${i % 2 ? 12 : 17}M-9 9h${i % 2 ? 16 : 9}`} color={INK} width={2} />
            </Sheet>
          </g>
        ))}
      </>
    ),
  ],
  "on-thi": [
    "mint",
    (u) => (
      <>
        <Desk u={u} />
        <path d="M54 12 76 2l22 10" fill="none" stroke={INK} strokeWidth="2.2" />
        <Sheet u={u} x={76} y={43} w={78} h={64}>
          <path d="M-39-27a5 5 0 0 1 5-5H34a5 5 0 0 1 5 5v13h-78Z" fill={RED} />
          {[0, 1, 2].map((row) =>
            [0, 1, 2, 3, 4].map((col) => (
              <rect key={`${row}${col}`} x={-32 + col * 13.5} y={-6 + row * 12} width="9" height="6" rx="2" fill={row === 1 && col === 3 ? "#ffb92e" : "#c9d5ee"} />
            )),
          )}
          <circle className="ra-ring" cx="13" cy="9" r="10" pathLength={1} fill="none" stroke={RED} strokeWidth="3" />
        </Sheet>
        <Shade u={u} x={150} y={90} r={26} h={5} />
        <g className="ra-clock">
          <path d="m137 80-5 8M163 80l5 8" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
          <circle cx="136" cy="42" r="7.5" fill={u("gold")} />
          <circle cx="164" cy="42" r="7.5" fill={u("gold")} />
          <circle cx="150" cy="63" r="23" fill={u("cover")} />
          <circle cx="150" cy="63" r="17" fill="#fff" />
          <path d="M150 51.5V63l8 5" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </>
    ),
  ],
  toan: [
    "board",
    (u) => (
      <>
        <Desk u={u} />
        <Chalk d="M136 8V74M100 62h74" />
        <Chalk className="ra-curve" d="M112 12c8 66 40 66 48 0" />
        <Shade u={u} x={58} y={90} r={42} h={5} />
        <g className="ra-lean">
          <path fillRule="evenodd" d="M24 88V24L88 88ZM36 76V53l23 23Z" fill="#9ad6ff" fillOpacity="0.88" />
          <path d="M24 24 88 88" stroke="#fff" strokeOpacity="0.8" strokeWidth="2.4" />
          <path d="M34 88v-5M44 88v-5M54 88v-5M64 88v-5M74 88v-5" stroke="#1d4f8f" strokeWidth="2" />
        </g>
        <rect x="150" y="83" width="24" height="7" rx="3" fill="#fdf8ea" />
      </>
    ),
  ],
  "khoa-hoc": [
    "sky",
    (u) => (
      <>
        <Desk u={u} />
        <Shade u={u} x={70} y={90} r={38} h={5} />
        <path d="M60 60h20l15 21a4.5 4.5 0 0 1-4 7H49a4.5 4.5 0 0 1-4-7Z" fill="#28b886" />
        <ellipse cx="70" cy="60" rx="10" ry="2.6" fill="#8ff0cb" />
        <path d="M59 20h22v20L99 78a7 7 0 0 1-6.5 10h-45A7 7 0 0 1 41 78l18-38Z" fill={u("glass")} stroke="#fff" strokeOpacity="0.8" strokeWidth="2.2" />
        <rect x="55" y="15" width="30" height="7" rx="3.5" fill="#fff" fillOpacity="0.9" />
        {(
          [
            [64, 76, 3.4],
            [76, 80, 2.6],
            [70, 68, 2.8],
          ] as const
        ).map(([x, y, r], i) => (
          <circle key={x} className="ra-bubble" style={order(i)} cx={x} cy={y} r={r} fill="#e9fff6" fillOpacity="0.9" />
        ))}
        {(
          [
            [126, 64, "#ff8a6f"],
            [146, 52, "#ffbf3c"],
            [166, 58, "#6f97ff"],
          ] as const
        ).map(([x, y, fill]) => (
          <g key={x}>
            <path d={`M${x - 6} ${y}h12v18a6 6 0 0 1-12 0Z`} fill={fill} />
            <path d={`M${x - 6} 34h12v48a6 6 0 0 1-12 0Z`} fill={u("glass")} stroke="#fff" strokeOpacity="0.8" strokeWidth="1.8" />
          </g>
        ))}
        <rect x="112" y="60" width="68" height="6" rx="2.5" fill={u("wood")} />
        <path d="M114 62v26M178 62v26" stroke="#a4683a" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  ],
  "tieng-anh": [
    "peach",
    (u) => (
      <>
        <Desk u={u} />
        <Shade u={u} x={64} y={90} r={38} h={5} />
        <g transform="rotate(-9 40 88)">
          <rect x="30" y="32" width="22" height="56" rx="3" fill="#0f7f56" />
          <rect x="34" y="40" width="14" height="4" rx="2" fill="#fff" fillOpacity="0.6" />
        </g>
        <rect x="50" y="24" width="50" height="64" rx="4" fill={u("cover")} />
        <path d="M54 24h4v64h-4a4 4 0 0 1-4-4V28a4 4 0 0 1 4-4Z" fill={INK} fillOpacity="0.34" />
        <Letter x={79} y={64} size={28} color="#fff">
          Aa
        </Letter>
        <g className="ra-say">
          <path d="M128 17h36a14 14 0 0 1 14 14v10a14 14 0 0 1-14 14h-28l-16 13 3.5-15a14 14 0 0 1-9.5-12V31a14 14 0 0 1 14-14Z" fill={INK} fillOpacity="0.16" transform="translate(0 4)" />
          <path d="M128 17h36a14 14 0 0 1 14 14v10a14 14 0 0 1-14 14h-28l-16 13 3.5-15a14 14 0 0 1-9.5-12V31a14 14 0 0 1 14-14Z" fill="#fff" />
          <Letter x={146} y={42} size={19}>
            Hello!
          </Letter>
        </g>
      </>
    ),
  ],
  "doc-sach": [
    "gold",
    (u) => (
      <>
        <Desk u={u} />
        {Array.from({ length: 27 }, (_, i) => {
          const tall = 25 + ((i * 7) % 5) * 2.5;
          return (
            <rect
              key={i}
              x={-62 + i * 12}
              y={24 - tall}
              width={i % 4 === 1 ? 8.5 : 10.5}
              height={tall}
              rx="1.6"
              fill={[BLUE, "#0f7f56", RED, "#f3a01c", "#35539f", "#e8d3a8"][(i * 5) % 6]}
            />
          );
        })}
        <rect x="-300" y="24" width="800" height="5" fill="#a4683a" />
        <rect x="-300" y="29" width="800" height="5" fill={INK} fillOpacity="0.14" />
        <Shade u={u} x={100} y={90} r={60} h={6} />
        <g transform="translate(100 40) scale(0.66)">
          <Book u={u} x={0} y={0}>
            <Rules d="M-58 16c14-3 30-2 44 3M-58 30c14-3 30-2 44 3M-58 44c14-3 24-2 32 0M58 16c-14-3-30-2-44 3M58 30c-14-3-30-2-44 3M58 44c-14-3-30-2-44 3" width={3.4} />
            <path className="ra-page" d="M0 8C18-3 46-5 70 2v63C46 58 18 60 0 70Z" fill="#f4f7ff" stroke="#c3cfe8" strokeWidth="1.4" />
          </Book>
        </g>
      </>
    ),
  ],
  "so-thich": [
    "mint",
    (u) => (
      <>
        <Desk u={u} />
        <Shade u={u} x={62} y={90} r={34} h={5} />
        <g className="ra-strum">
          <g transform="translate(62 64) rotate(24) scale(0.86)">
            <rect x="-3.6" y="-64" width="7.2" height="56" fill="#5b2d10" />
            <rect x="-7" y="-77" width="14" height="16" rx="3" fill="#8a4f24" />
            <ellipse cy="-6" rx="17" ry="15" fill={u("wood")} />
            <ellipse cy="14" rx="23" ry="19" fill={u("wood")} />
            <ellipse cy="-6" rx="13" ry="11" fill="#ffc877" />
            <ellipse cy="14" rx="19" ry="15" fill="#ffc877" />
            <circle cy="1" r="7" fill="#5b2d10" />
            <rect x="-9" y="19" width="18" height="4" rx="2" fill="#5b2d10" />
            <path d="M-2-64V20M2-64V20" stroke="#fff" strokeWidth="1" />
          </g>
        </g>
        <Shade u={u} x={142} y={91} r={20} h={4} />
        <g className="ra-ball">
          <circle cx="142" cy="72" r="17" fill="#fff" />
          <path d="m142 64.5 7.2 5.3-2.7 8.5h-9l-2.7-8.5Z" fill={INK} />
          <path d="M142 64.5V55M149.2 69.8l9-3M146.5 78.3l5.5 7.7M137.5 78.3 132 86M134.8 69.8l-9-3" stroke={INK} strokeWidth="2.2" />
        </g>
        <g className="ra-song" style={order(0)}>
          <Note x={114} y={30} />
        </g>
        <g className="ra-song" style={order(1)}>
          <Note x={162} y={28} />
        </g>
      </>
    ),
  ],
  "noi-quy": [
    "sky",
    (u) => (
      <>
        <Desk u={u} />
        <Sheet u={u} x={72} y={43} w={70} h={70} r={-3}>
          {[-20, -5, 10, 25].map((y, i) => (
            <g key={y}>
              <Tick i={i} color={BLUE} width={3.6} d={`m-27 ${y} 3.5 3.5 6-7`} />
              <Rules d={`M-10 ${y - 0.5}h${[36, 28, 38, 24][i]}`} width={3.6} />
            </g>
          ))}
          <circle cy="-31" r="4" fill={RED} />
        </Sheet>
        <Shade u={u} x={144} y={90} r={28} h={5} />
        <g className="ra-shield">
          <path d="M144 26 170 35v20c0 17-11 27-26 33-15-6-26-16-26-33V35Z" fill={u("cover")} />
          <path d="M144 26v62c-15-6-26-16-26-33V35Z" fill="#fff" fillOpacity="0.14" />
          <Tick i={4} width={6} d="m132.5 56 8.5 9 15-18" />
        </g>
      </>
    ),
  ],
} satisfies Record<string, readonly [keyof typeof WALL, (u: Url) => ReactNode]>;

/** What is inside a room of the discussion page. */
function RoomArt({ id }: { id: string }) {
  const [wall, draw] = SCENES[id as keyof typeof SCENES] ?? SCENES["tu-hoc"];
  return (
    <Picture behind={WALL[wall]} view="0 0 200 100" className="ra">
      {draw}
    </Picture>
  );
}

/**
 * A room seen through its window. The light is on while somebody is inside; "me"
 * stands for this student alone, which only counts where the open room is on
 * screen too.
 */
export default function RoomWindow({
  id,
  lit,
  live,
  children,
}: {
  id: string;
  lit?: boolean | "me";
  /** Plays the room's small movement by itself. */
  live?: boolean;
  children?: ReactNode;
}) {
  return (
    <span className="tl-win" data-lit={lit === "me" ? "me" : lit ? "" : undefined} data-live={live || undefined} aria-hidden="true">
      <RoomArt id={id} />
      {children}
    </span>
  );
}
