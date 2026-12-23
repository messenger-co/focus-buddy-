import type { ReactNode } from "react";
import Picture, { Shade, type Url } from "./Picture";
import { Book, Fox, INK, Lens, Letter, lines, Pencil, Phone, Rules, Sheet } from "./parts";
import "./small-art.css";

/** What lies behind the things. */
const LIGHT = {
  trace: "linear-gradient(170deg, #eaf1ff, #a9c0f4)",
  golden: "linear-gradient(170deg, #fff1cb, #ffc956)",
  detox: "linear-gradient(170deg, #e4f8ec, #8bd3ae)",
  family: "linear-gradient(170deg, #ffece3, #f5a98f)",
} as const;

/** The table the things stand on, running on past the picture. */
const Table = ({ u, y = 60 }: { u: Url; y?: number }) => (
  <>
    <rect x="-200" y={y} width="500" height="200" fill={u("wood")} />
    <rect x="-200" y={y} width="500" height="2.2" fill="#fff" fillOpacity="0.36" />
  </>
);
const Tick = ({ x, y, r = 6.5, fill = "#0a7a5b" }: { x: number; y: number; r?: number; fill?: string }) => (
  <>
    <circle cx={x} cy={y} r={r} fill={fill} />
    <path d={`M${x - r * 0.45} ${y + r * 0.02}l${r * 0.34} ${r * 0.36} ${r * 0.6}-${r * 0.72}`} fill="none" stroke="#fff" strokeWidth={r * 0.32} strokeLinecap="round" strokeLinejoin="round" />
  </>
);
const Star = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => (
  <path
    transform={`translate(${x} ${y}) scale(${r / 10})`}
    d="M0-10 2.9-3.6 9.8-2.9 4.6 1.7 6.1 8.5 0 5-6.1 8.5-4.6 1.7-9.8-2.9-2.9-3.6Z"
    fill={fill}
    stroke={fill}
    strokeWidth="2.4"
    strokeLinejoin="round"
  />
);
const HEART = "M0 9C-7 4.5-10 1.3-10-3a5.6 5.6 0 0 1 10-3.3A5.6 5.6 0 0 1 10-3C10 1.3 7 4.5 0 9Z";
const Clip = ({ u, x, y, children, r = 0 }: { u: Url; x: number; y: number; r?: number; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x="-23" y="-27" width="46" height="58" rx="6" fill={INK} fillOpacity="0.22" />
    <rect x="-23" y="-30" width="46" height="58" rx="6" fill="#a4683a" />
    <rect x="-19" y="-25" width="38" height="49" rx="3" fill={u("page")} />
    <rect x="-10" y="-34" width="20" height="10" rx="4" fill={u("steel")} />
    {children}
  </g>
);

/** Each picture: the light it stands in, and the things. `sm-m` moves when the row is reached for. */
const ART = {
  fanpage: [
    "detox",
    (u) => (
      <>
        <Shade u={u} x={36} y={70} r={24} h={4.5} />
        <Phone u={u} x={36} y={69} h={62} r={-5}>
          <rect x="-12.5" y="-53" width="25" height="25" rx="4" fill="#fff" />
          <path d={HEART} transform="translate(0 -40)" fill="#e24a30" />
          <Rules d="M-10-19h20M-10-12h12" color="#8fa6de" width={3.6} />
        </Phone>
        <g className="sm-m">
          <path d="m58 47 4 17h8l-4-17Z" fill="#8f2a17" />
          <path d="M54 37 74 24v34L54 47Z" fill={u("gold")} />
          <ellipse cx="74" cy="41" rx="4.2" ry="17" fill="#c8790c" />
          <rect x="49" y="35" width="9" height="14" rx="3.5" fill="#e24a30" />
          <path d="m83 29 4-3M85 41h5M83 53l4 3" stroke="#0a7a5b" strokeWidth="4" strokeLinecap="round" />
        </g>
      </>
    ),
  ],
  comic: [
    "detox",
    (u) => (
      <>
        <Sheet u={u} x={43} y={38} w={62} h={60} r={-6}>
          <rect x="-26" y="-25" width="29" height="23" rx="3" fill="#ffcf5c" />
          <rect x="7" y="-25" width="19" height="23" rx="3" fill="#8fb2ff" />
          <rect x="-26" y="2" width="19" height="23" rx="3" fill="#8fd6b4" />
          <rect x="-3" y="2" width="29" height="23" rx="3" fill="#ff9c82" />
          <path d="M-20-21h16a3.5 3.5 0 0 1 3.5 3.5v3.5a3.5 3.5 0 0 1-3.5 3.5h-8l-5 4.5.500-4.5H-20a3 3 0 0 1-3-3v-4.5a3 3 0 0 1 3-3Z" fill="#fff" />
          <circle cx="16.5" cy="-14" r="5" fill={INK} />
          <path d="M9.5-2c0-5 3-8 7-8s7 3 7 8Z" fill="#c63d24" />
          <path d={HEART} transform="translate(-16.5 13) scale(.7)" fill="#fff" />
          <path d="M2 22 9 11l6 7 4-5 5 9Z" fill="#fff" />
        </Sheet>
        <Pencil className="sm-m" x={60} y={67} r={38} len={42} color="#2f7be6" />
      </>
    ),
  ],
  dance: [
    "detox",
    () => (
      <>
        <ellipse cx="48" cy="70" rx="44" ry="6" fill="#08694e" fillOpacity="0.3" />
        <g className="sm-m">
          <path d="M14 22 30 34 46 20" fill="none" stroke="#e2572f" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26 50 20 68M35 50l7 16" stroke="#8f2a17" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M23 32h15l3 21H20Z" fill="#e2572f" stroke="#e2572f" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="30" cy="19" r="8.5" fill="#ffe0c2" />
          <path d="M21.5 18a8.5 8.5 0 0 1 17 0c-5 1-12 0-17 0Z" fill={INK} />
        </g>
        <g>
          <path d="M52 34 66 40 82 26" fill="none" stroke="#2f6be6" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M63 54 55 67M71 54l3 15" stroke="#14307c" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M60 37h14l2 19H58Z" fill="#2f6be6" stroke="#2f6be6" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="66" cy="25" r="8.5" fill="#ffe0c2" />
          <path d="M57.5 24a8.5 8.5 0 0 1 17 0c-5 1-12 0-17 0Z" fill={INK} />
        </g>
        <g fill="#c8790c">
          <path d="M84 6v14.5" stroke="#c8790c" strokeWidth="3" />
          <path d="M83 5c5 0 8 2 8 7-2-2-5-3-7-3Z" />
          <ellipse cx="80.5" cy="20.5" rx="4.8" ry="3.8" />
        </g>
      </>
    ),
  ],
  device: [
    "detox",
    (u) => (
      <>
        <Table u={u} />
        <rect x="18" y="12" width="60" height="45" rx="6" fill={INK} />
        <rect x="22.5" y="16.5" width="51" height="36" rx="3" fill="#f1f5ff" />
        <g className="sm-m">
          <Tick x={32} y={26.5} />
          <Tick x={32} y={42.5} />
        </g>
        <Rules d="M44 26.5h22M44 42.5h15" color="#8fa6de" width={4.6} />
        <path d="M9 56h78l-4 7a4 4 0 0 1-3.5 2h-63a4 4 0 0 1-3.5-2Z" fill={u("steel")} />
      </>
    ),
  ],
  sprout: [
    "golden",
    (u) => (
      <>
        <Table u={u} y={62} />
        <Shade u={u} x={48} y={68} r={24} h={5} />
        <g className="sm-m">
          <path d="M48 46V24" stroke="#0f7f56" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M48 35C35 35 27 28 25 14c14 0 22 7 23 21Z" fill={u("leaf")} />
          <path d="M48 28c0-14 9-21 23-22 0 14-9 23-23 22Z" fill="#3fae7d" />
        </g>
        <path d="M33 46h30l-3 18a5 5 0 0 1-5 4H41a5 5 0 0 1-5-4Z" fill="#d9482c" />
        <path d="M54 46h9l-3 18a5 5 0 0 1-5 4h-4Z" fill="#fff" fillOpacity="0.2" />
        <rect x="29" y="41" width="38" height="9" rx="3.5" fill="#f0704f" />
      </>
    ),
  ],
  paper: [
    "golden",
    (u) => (
      <>
        <Table u={u} y={52} />
        <Shade u={u} x={39} y={62} r={36} h={5} />
        <g transform="translate(38 25) scale(.46)">
          <Book u={u} x={0} y={0}>
            <Rules d={lines(-56, 18, [42, 48, 36], 14) + lines(16, 18, [44, 36, 46], 14)} width={6} />
          </Book>
        </g>
        <g className="sm-m">
          <Phone u={u} x={83} y={66} h={36} r={7} />
        </g>
      </>
    ),
  ],
  ai: [
    "trace",
    () => (
      <g className="sm-m">
        <path d="M20 12h56a13 13 0 0 1 13 13v23a13 13 0 0 1-13 13H47L33 73l1-12H20A13 13 0 0 1 7 48V25a13 13 0 0 1 13-13Z" fill={INK} fillOpacity="0.18" />
        <path d="M20 8h56a13 13 0 0 1 13 13v23a13 13 0 0 1-13 13H47L33 69l1-12H20A13 13 0 0 1 7 44V21A13 13 0 0 1 20 8Z" fill="#fff" />
        <g transform="translate(21.5 6) scale(1.32)">
          <Fox />
        </g>
      </g>
    ),
  ],
  numbers: [
    "golden",
    (u) => (
      <>
        <Sheet u={u} x={36} y={38} w={50} h={60} r={-5}>
          <Rules d={lines(-17, -18, [34, 26, 32, 20], 12)} width={4.6} />
        </Sheet>
        <g className="sm-m">
          <circle cx="64" cy="47" r="23" fill={INK} fillOpacity="0.2" />
          <rect x="60" y="13" width="8" height="10" rx="2.5" fill="#8a4f24" />
          <circle cx="64" cy="43" r="22" fill={INK} />
          <circle cx="64" cy="43" r="16.5" fill="#fff" />
          <path d="M64 43V26.5a16.5 16.5 0 0 1 14.3 24.7Z" fill="#ffbf3c" />
          <path d="m64 43 8 4.6" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="64" cy="43" r="2.8" fill={INK} />
        </g>
      </>
    ),
  ],
  compare: [
    "trace",
    () => (
      <>
        <path d="M10 66h76" stroke="#14264d" strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" />
        <rect x="16" y="47" width="15" height="19" rx="4" fill="#8ea8e6" />
        <rect x="40" y="37" width="15" height="29" rx="4" fill="#5c82ea" />
        <rect x="64" y="25" width="15" height="41" rx="4" fill="#2554d8" />
        <g className="sm-m">
          <path d="M23 36 47 26 72 12" fill="none" stroke="#ffb42a" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <g fill="#fff" stroke="#ffb42a" strokeWidth="3.5">
            <circle cx="23" cy="36" r="4" />
            <circle cx="47" cy="26" r="4" />
            <circle cx="72" cy="12" r="4.5" />
          </g>
        </g>
      </>
    ),
  ],
  stack: [
    "golden",
    (u) => (
      <>
        <Shade u={u} x={48} y={70} r={32} h={4.5} />
        <rect x="-17" y="-26" width="34" height="50" rx="6" fill="#0a7a5b" transform="translate(34 41) rotate(-20)" />
        <rect x="-17" y="-26" width="34" height="50" rx="6" fill="#2f6be6" transform="translate(44 39) rotate(-5)" />
        <g className="sm-m">
          <g transform="translate(58 41) rotate(10)">
            <rect x="-18" y="-25" width="36" height="52" rx="6" fill={INK} fillOpacity="0.2" />
            <rect x="-18" y="-28" width="36" height="52" rx="6" fill="#fff" />
            <circle cy="-11" r="8.5" fill="none" stroke="#ffb42a" strokeWidth="5" />
            <Rules d="M-10 8h20M-10 16h13" width={4} />
          </g>
        </g>
      </>
    ),
  ],
  table: [
    "detox",
    (u) => (
      <>
        <Sheet u={u} x={48} y={38} w={70} h={56}>
          <path d="M-35-23a5 5 0 0 1 5-5h60a5 5 0 0 1 5 5v9h-70Z" fill="#0a7a5b" />
          <path d="M-35 0h70M-35 14h70M-12-14v42M12-14v42" stroke="#c3cfe8" strokeWidth="2.4" />
          <Rules d="M-28-7h9M-28 7h10M-28 21h7M-5-7h8M-5 7h11M-5 21h10M18-7h10M18 7h7M18 21h11" color="#8fa6de" width={4} />
        </Sheet>
      </>
    ),
  ],
  file: [
    "trace",
    (u) => (
      <>
        <Shade u={u} x={48} y={69} r={36} h={5} />
        <path d="M14 18a5 5 0 0 1 5-5h18l7 8h33a5 5 0 0 1 5 5v36H14Z" fill="#1c3f9e" />
        <g className="sm-m">
          <rect x="22" y="17" width="52" height="40" rx="4" fill="#fff" />
          <Rules d={lines(30, 26, [36, 28], 9)} width={4} />
        </g>
        <path d="M10 34a5 5 0 0 1 5-5h66a5 5 0 0 1 5 5l-3 29a5 5 0 0 1-5 4.5H18a5 5 0 0 1-5-4.5Z" fill={u("cover")} />
        <path d="M10 34a5 5 0 0 1 5-5h66a5 5 0 0 1 5 5l-.3 3H10.3Z" fill="#fff" fillOpacity="0.24" />
        <rect x="38" y="44" width="20" height="8" rx="4" fill="#ffbf3c" />
      </>
    ),
  ],
  sessions: [
    "trace",
    (u) => (
      <>
        <Sheet u={u} x={45} y={38} w={62} h={62} r={-3}>
          {[-19, 0, 19].map((y) => (
            <g key={y}>
              <circle cx="-19" cy={y} r="6" fill="none" stroke="#ffb42a" strokeWidth="4.5" />
              <Rules d={`M-4 ${y}h${y === 0 ? 18 : 25}`} color="#8fa6de" width={4.6} />
            </g>
          ))}
        </Sheet>
        <Pencil className="sm-m" x={64} y={68} r={36} len={40} />
      </>
    ),
  ],
  teacher: [
    "trace",
    (u) => (
      <>
        <rect x="8" y="8" width="80" height="50" rx="6" fill="#8a4f24" />
        <rect x="12.5" y="12.5" width="71" height="41" rx="3" fill="#0b4b3c" />
        <path d="M20 46h40" stroke="#bfe3d6" strokeWidth="2.6" strokeLinecap="round" />
        <g className="sm-m">
          <rect x="24" y="34" width="8" height="12" rx="2" fill="#8fb2ff" />
          <rect x="37" y="27" width="8" height="19" rx="2" fill="#ffd873" />
          <rect x="50" y="19" width="8" height="27" rx="2" fill="#ff9c82" />
        </g>
        <Rules d="M67 22h10M67 30h8M67 38h10" color="#eefaf5" width={3.4} />
        <rect x="8" y="58" width="80" height="5" rx="2.5" fill="#c98a4c" />
        <rect x="22" y="55.5" width="14" height="3.6" rx="1.6" fill="#fff" />
        <Shade u={u} x={48} y={68} r={40} h={4} />
      </>
    ),
  ],
  badge: [
    "trace",
    (u) => (
      <>
        <path d="M30-8 46 18M66-8 50 18" stroke="#2f6be6" strokeWidth="7" />
        <g className="sm-m">
          <rect x="18" y="20" width="60" height="50" rx="8" fill={INK} fillOpacity="0.2" />
          <rect x="18" y="17" width="60" height="50" rx="8" fill="#fff" />
          <path d="M18 25a8 8 0 0 1 8-8h44a8 8 0 0 1 8 8v8H18Z" fill="#1f49bd" />
          <rect x="40" y="10" width="16" height="11" rx="4" fill={u("steel")} />
          <g fill="#dfe7fb">
            <rect x="25" y="42" width="10" height="15" rx="3" />
            <rect x="37" y="42" width="10" height="15" rx="3" />
            <rect x="49" y="42" width="10" height="15" rx="3" />
            <rect x="61" y="42" width="10" height="15" rx="3" />
          </g>
          <g fill="#1f49bd">
            <circle cx="30" cy="49.5" r="2.6" />
            <circle cx="42" cy="49.5" r="2.6" />
            <circle cx="54" cy="49.5" r="2.6" />
            <circle cx="66" cy="49.5" r="2.6" />
          </g>
        </g>
      </>
    ),
  ],
  hold: [
    "golden",
    (u) => (
      <>
        <Shade u={u} x={48} y={70} r={36} h={4.5} />
        <circle cx="34" cy="39" r="27" fill="#e24a30" />
        <circle cx="34" cy="39" r="19.5" fill="#fff" />
        <circle cx="34" cy="39" r="12.5" fill="#e24a30" />
        <circle cx="34" cy="39" r="5.5" fill="#fff" />
        <g className="sm-m">
          <path d="M54 22h27c0 14-9 17-9 23s9 9 9 23H54c0-14 9-17 9-23s-9-9-9-23Z" fill="#fff" fillOpacity="0.9" />
          <path d="M58 33h19c-2 6-7 8-8 12h-3c-1-4-6-6-8-12ZM57 65c1-7 6-9 10.5-9S77 58 78 65Z" fill={u("gold")} />
          <path d="M67.5 45v14" stroke="#f3a01c" strokeWidth="2.6" />
          <rect x="49" y="15" width="37" height="8" rx="3.5" fill="#8a4f24" />
          <rect x="49" y="64" width="37" height="8" rx="3.5" fill="#8a4f24" />
        </g>
      </>
    ),
  ],
  shield: [
    "trace",
    (u) => (
      <>
        <Shade u={u} x={48} y={71} r={34} h={4.5} />
        <Phone u={u} x={30} y={70} h={60} r={-8}>
          <circle cx="0" cy="-40" r="7" fill="#f0613f" />
          <Rules d="M-9-25h18M-9-17h11" color="#8fa6de" width={3.6} />
        </Phone>
        <g className="sm-m">
          <path d="M61 9c7 6 15 8 24 8 1 27-6 44-24 55-18-11-25-28-24-55 9 0 17-2 24-8Z" fill={INK} fillOpacity="0.22" transform="translate(-2 4)" />
          <path d="M61 9c7 6 15 8 24 8 1 27-6 44-24 55-18-11-25-28-24-55 9 0 17-2 24-8Z" fill={u("cover")} />
          <path d="M61 9c7 6 15 8 24 8 1 27-6 44-24 55Z" fill="#fff" fillOpacity="0.14" />
          <path d="m50 39 8 9 15-18" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </>
    ),
  ],
  summit: [
    "detox",
    () => (
      <>
        <path d="M-60 80 8 34l20 20 14-10 40 36Z" fill="#7cc9a4" />
        <path d="M10 80 52 24l46 56Z" fill="#0a7a5b" />
        <path d="M52 24 98 80H56Z" fill="#fff" fillOpacity="0.14" />
        <path d="M52 24 40.5 39.5l6 4 5.5-5 6 6 6.5-5Z" fill="#fff" />
        <path d="M30 72c8-2 12-6 9-11s2-8 9-9" fill="none" stroke="#ffd873" strokeWidth="3.6" strokeLinecap="round" strokeDasharray="1 7" />
        <g className="sm-m">
          <path d="M52 26V4" stroke="#8a4f24" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M53 4c8-3 12 3 21 0v13c-9 3-13-3-21 0Z" fill="#e24a30" />
        </g>
      </>
    ),
  ],
  power: [
    "family",
    (u) => (
      <>
        <Shade u={u} x={48} y={71} r={28} h={4.5} />
        <circle cx="48" cy="40" r="30" fill={INK} fillOpacity="0.2" />
        <circle cx="48" cy="37" r="30" fill="#c63d24" />
        <circle cx="48" cy="37" r="23.5" fill="#fff" />
        <g className="sm-m">
          <path d="M38.5 28.5a14.5 14.5 0 1 0 19 0" fill="none" stroke="#c63d24" strokeWidth="6" strokeLinecap="round" />
          <path d="M48 20v15" stroke="#c63d24" strokeWidth="6" strokeLinecap="round" />
        </g>
      </>
    ),
  ],
  attention: [
    "golden",
    (u) => (
      <>
        <Shade u={u} x={44} y={70} r={26} h={4.5} />
        <path d="m30 58-7 12M58 58l7 12" stroke="#8a4f24" strokeWidth="5" strokeLinecap="round" />
        <circle cx="44" cy="38" r="29" fill="#e24a30" />
        <circle cx="44" cy="38" r="21.5" fill="#fff" />
        <circle cx="44" cy="38" r="14" fill="#e24a30" />
        <circle cx="44" cy="38" r="6.5" fill="#fff" />
        <g className="sm-m">
          <path d="M45 37 79 13" stroke="#14264d" strokeWidth="4" strokeLinecap="round" />
          <path d="m74 16 5-12 5 5 9 1-9 9Z" fill="#2f6be6" stroke="#2f6be6" strokeWidth="2" strokeLinejoin="round" />
        </g>
      </>
    ),
  ],
  reading: [
    "detox",
    (u) => (
      <>
        <Table u={u} y={56} />
        <Shade u={u} x={48} y={66} r={44} h={5} />
        <g transform="translate(48 21) scale(.58)">
          <Book u={u} x={0} y={0}>
            <Rules d={lines(-58, 17, [44, 48, 38], 14) + lines(16, 17, [44, 36, 46], 14)} width={6} />
            <path d="M-34-6v30l7-7 7 7V-8Z" fill="#e24a30" />
          </Book>
        </g>
      </>
    ),
  ],
  distract: [
    "family",
    (u) => (
      <>
        <g className="sm-m">
          <path d="M40 60a8.5 8.5 0 0 0 16 0Z" fill="#a65f08" />
          <path d="M48 6c-3.5 0-6 2.5-6 6-11 2-17 11-17 23 0 11-2 15-7 20-2.5 2.5-1 6 2.5 6h55c3.5 0 5-3.5 2.5-6-5-5-7-9-7-20 0-12-6-21-17-23 0-3.5-2.5-6-6-6Z" fill={u("gold")} />
          <path d="M58 20c5 4 6 9 6 16" fill="none" stroke="#fff4cf" strokeWidth="4.5" strokeLinecap="round" />
        </g>
        <path d="M18 66 78 9" stroke="#ffe3d6" strokeWidth="14" strokeLinecap="round" />
        <path d="M18 66 78 9" stroke="#d9381f" strokeWidth="7.5" strokeLinecap="round" />
      </>
    ),
  ],
  finish: [
    "trace",
    (u) => (
      <Clip u={u} x={48} y={41}>
        <g className="sm-m">
          <Tick x={-10} y={-13} r={5.6} />
          <Tick x={-10} y={1} r={5.6} />
          <Tick x={-10} y={15} r={5.6} />
        </g>
        <Rules d="M0-13h13M0 1h9M0 15h13" color="#8fa6de" width={4.4} />
      </Clip>
    ),
  ],
  adjust: [
    "detox",
    () => (
      <>
        <rect x="12" y="11" width="72" height="58" rx="10" fill={INK} fillOpacity="0.2" />
        <rect x="12" y="7" width="72" height="58" rx="10" fill="#fff" />
        <path d="M24 21h48M24 36h48M24 51h48" stroke="#cfd9ee" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M24 21h30" stroke="#ffb42a" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M24 36h14" stroke="#e2572f" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M24 51h40" stroke="#0a7a5b" strokeWidth="5.5" strokeLinecap="round" />
        <g className="sm-m">
          <circle cx="54" cy="21" r="7" fill="#c8790c" />
          <circle cx="38" cy="36" r="7" fill="#c63d24" />
          <circle cx="64" cy="51" r="7" fill="#08694e" />
        </g>
      </>
    ),
  ],
  away: [
    "golden",
    () => (
      <>
        <rect x="-200" y="16" width="500" height="200" fill="#8a5226" />
        <rect x="-200" y="10" width="500" height="9" fill="#e2a566" />
        <path d="M22 30h52l8 18H14Z" fill="#3a1d08" />
        <g className="sm-m">
          <path d="M37 28h22a4 4 0 0 1 4 3.5l4 21H29l4-21A4 4 0 0 1 37 28Z" fill="#5a7ce0" />
          <path d="M40 31.5h8a2 2 0 0 1 2 2.4l-.7 3.6a2 2 0 0 1-2 1.6H39a2 2 0 0 1-2-2.4l1-3.6a2 2 0 0 1 2-1.6Z" fill={INK} fillOpacity="0.75" />
        </g>
        <path d="M10 47h76v40H10Z" fill="#d79a5a" />
        <path d="M10 47h76v4H10Z" fill="#fff" fillOpacity="0.36" />
        <rect x="38" y="57" width="20" height="7" rx="3.5" fill="#ffe08a" />
      </>
    ),
  ],
  time: [
    "trace",
    (u) => (
      <>
        <Shade u={u} x={48} y={71} r={28} h={4} />
        <circle cx="48" cy="38" r="31" fill={INK} />
        <circle cx="48" cy="38" r="25.5" fill="#fff" />
        <g fill="none" strokeWidth="7">
          <path d="M48 19.5a18.5 18.5 0 0 1 16 27.8" stroke="#2f6be6" />
          <path d="M64 47.3a18.5 18.5 0 0 1-32 0" stroke="#12a578" />
          <path d="M32 47.3a18.5 18.5 0 0 1 16-27.8" stroke="#ff8a5f" />
        </g>
        <g className="sm-m" style={{ transformOrigin: "48px 38px" }}>
          <path d="M48 38V26M48 38l9 6" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
        </g>
        <circle cx="48" cy="38" r="3.4" fill={INK} />
      </>
    ),
  ],
  sport: [
    "detox",
    (u) => (
      <>
        <rect x="-200" y="56" width="500" height="200" fill="#3fae7d" />
        <Shade u={u} x={36} y={66} r={22} h={4.5} />
        <g className="sm-m">
          <circle cx="36" cy="44" r="21" fill="#fff" />
          <path d="m36 33 9.5 7-3.6 11H30l-3.6-11Z" fill={INK} />
          <path d="M36 33V23M45.5 40l10-3.5M42 51l6 8.5M30 51l-6 8.5M26.5 40l-10-3.5" stroke={INK} strokeWidth="3" />
          <path d="M57 44a21 21 0 0 1-42 0 26 26 0 0 0 42 0Z" fill={INK} fillOpacity="0.16" />
        </g>
        <g transform="translate(75 40) rotate(16)">
          <path d="M-3 0-11-25c5 1 9 5 11 10 2-5 6-9 11-10L3 0Z" fill="#ff8a5f" />
          <path d="M-2 0-3-27c4 2 5 5 5 9l0 18Z" fill="#ffd873" />
          <rect x="-7" y="0" width="14" height="5" rx="2.5" fill="#c63d24" />
          <rect x="-8.5" y="5" width="17" height="5" rx="2.5" fill="#e2572f" />
        </g>
      </>
    ),
  ],
  group: [
    "family",
    () => (
      <>
        <g>
          <path d="M16 9h38a9 9 0 0 1 9 9v13a9 9 0 0 1-9 9H33l-12 10 1-10h-6a9 9 0 0 1-9-9V18a9 9 0 0 1 9-9Z" fill="#2f6be6" />
          <Rules d="M18 20h32M18 29h20" color="#fff" width={4.4} />
        </g>
        <g className="sm-m">
          <path d="M45 35h33a9 9 0 0 1 9 9v10a9 9 0 0 1-9 9h-4l1 10-12-10H45a9 9 0 0 1-9-9V44a9 9 0 0 1 9-9Z" fill={INK} fillOpacity="0.18" />
          <path d="M45 32h33a9 9 0 0 1 9 9v10a9 9 0 0 1-9 9h-4l1 10-12-10H45a9 9 0 0 1-9-9V41a9 9 0 0 1 9-9Z" fill="#fff" />
          <g fill="#c63d24">
            <circle cx="50" cy="46" r="3.8" />
            <circle cx="61.5" cy="46" r="3.8" />
            <circle cx="73" cy="46" r="3.8" />
          </g>
        </g>
      </>
    ),
  ],
  dial: [
    "golden",
    (u) => (
      <>
        <Shade u={u} x={48} y={71} r={26} h={4} />
        <circle cx="48" cy="38" r="26" fill="#fff" stroke="#fff3d0" strokeWidth="10" />
        <circle cx="48" cy="38" r="26" fill="none" stroke="#f3a01c" strokeWidth="9" />
        <path className="sm-m" style={{ transformOrigin: "48px 38px" }} d="M48 12a26 26 0 0 1 18.4 44.4" fill="none" stroke="#ffdf8f" strokeWidth="9" strokeLinecap="round" />
        <Letter x={48} y={46} size={22}>
          20
        </Letter>
      </>
    ),
  ],
  stars: [
    "trace",
    () => (
      <>
        <Star x={24} y={44} r={13} fill="#ffb42a" />
        <Star x={73} y={44} r={13} fill="#ffb42a" />
        <g className="sm-m">
          <Star x={48.5} y={33} r={19} fill="#ffc845" />
        </g>
      </>
    ),
  ],
  survey: [
    "trace",
    (u) => (
      <>
        <Clip u={u} x={42} y={41} r={-5}>
          <Tick x={-10} y={-13} r={5.6} fill="#2554d8" />
          <Tick x={-10} y={1} r={5.6} fill="#2554d8" />
          <circle cx="-10" cy="15" r="4.8" fill="none" stroke="#9db4e4" strokeWidth="2.4" />
          <Rules d="M0-13h13M0 1h9M0 15h13" width={4.4} />
        </Clip>
        <Pencil className="sm-m" x={56} y={62} r={38} len={42} />
      </>
    ),
  ],
  steps: [
    "trace",
    (u) => (
      <Sheet u={u} x={48} y={38} w={66} h={62} r={3}>
        <g className="sm-m" fill={INK}>
          <path d="M-14-22c6 0 8 6 7 13-.5 4-1.5 7-2.5 10h-9c-1.5-4-4-8-4-13 0-6 3-10 8.5-10Z" />
          <path d="M-19 5h9.5c.5 6-1 10-4.5 10s-6-4-5-10Z" />
        </g>
        <g fill="#2554d8">
          <path d="M13-12c-6 0-8 6-7 13 .5 4 1.5 7 2.5 10h9c1.5-4 4-8 4-13 0-6-3-10-8.5-10Z" />
          <path d="M18 15H8.5c-.5 6 1 10 4.5 10s6-4 5-10Z" />
        </g>
      </Sheet>
    ),
  ],
  tally: [
    "golden",
    (u) => (
      <>
        <Sheet u={u} x={43} y={38} w={62} h={60} r={-4}>
          <Rules d="M-20-17v17M-12-18v17M-4-17v17M4-18v17" color="#2f6be6" width={4} />
          <Rules d="M-25-1 10-18" color="#e2572f" width={4} />
          <Rules d="M-20 11v13M-12 10v13" color="#2f6be6" width={4} />
        </Sheet>
        <Pencil className="sm-m" x={43} y={66} r={48} len={44} color="#e2572f" />
      </>
    ),
  ],
  week: [
    "trace",
    (u) => (
      <>
        <Shade u={u} x={48} y={71} r={36} h={4.5} />
        <rect x="14" y="11" width="68" height="57" rx="9" fill="#fff" />
        <path d="M14 20a9 9 0 0 1 9-9h50a9 9 0 0 1 9 9v7H14Z" fill="#e24a30" />
        <path d="M31 6v10M65 6v10" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <g fill="#d5e0f8">
          <rect x="22" y="33" width="10" height="11" rx="3" />
          <rect x="64" y="33" width="10" height="11" rx="3" />
          <rect x="50" y="49" width="10" height="11" rx="3" />
        </g>
        <g className="sm-m" fill="#ffb42a">
          <rect x="36" y="33" width="10" height="11" rx="3" />
          <rect x="50" y="33" width="10" height="11" rx="3" />
          <rect x="22" y="49" width="10" height="11" rx="3" />
          <rect x="36" y="49" width="10" height="11" rx="3" />
        </g>
      </>
    ),
  ],
  fresh: [
    "golden",
    () => (
      <>
        <g className="sm-m">
          <circle cx="48" cy="45" r="21" fill="#fff" fillOpacity="0.6" />
          <circle cx="48" cy="45" r="15" fill="#ff8a3d" />
          <path d="M48 16V9M68.5 24.5l5-5M27.5 24.5l-5-5M77 45h7M19 45h-7" stroke="#e2700f" strokeWidth="4.6" strokeLinecap="round" />
        </g>
        <path d="M-200 62C-40 60-6 45 24 49s34 13 62 6 70-4 200 6v200h-486Z" fill="#4bb487" />
        <path d="M-200 74C-40 74 10 57 44 62s44 6 64 1 90 4 180 10v200h-486Z" fill="#0a7a5b" />
      </>
    ),
  ],
  balance: [
    "detox",
    (u) => (
      <>
        <Shade u={u} x={48} y={71} r={26} h={4} />
        <path d="M48 42 61 70H35Z" fill="#8a4f24" />
        <path d="M48 42 61 70H48Z" fill="#fff" fillOpacity="0.16" />
        <g className="sm-m" style={{ transformOrigin: "48px 45px" }}>
          <rect x="7" y="41" width="82" height="7" rx="3.5" fill="#d79a5a" />
          <rect x="11" y="32" width="27" height="9" rx="2.5" fill="#2f6be6" />
          <rect x="14" y="23.5" width="22" height="8.5" rx="2.5" fill="#ffbf3c" />
          <rect x="12" y="15" width="24" height="8.5" rx="2.5" fill="#e24a30" />
          <circle cx="63" cy="30" r="11" fill="#fff" />
          <path d="m63 24 5.6 4-2.1 6.6h-7L57.4 28Z" fill={INK} />
          <path d={HEART} transform="translate(81.5 33) scale(.82)" fill="#e24a30" />
        </g>
      </>
    ),
  ],
  video: [
    "family",
    (u) => (
      <>
        <Shade u={u} x={34} y={71} r={22} h={4.5} />
        <Phone u={u} x={34} y={70} h={64} r={-6}>
          <rect x="-13.5" y="-59" width="27" height="54" rx="4.5" fill="#1f49bd" />
          <path d="M-5-44v18l15-9Z" fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
          <Rules d="M-8-14H8" color="#8fb2ff" width={4} />
        </Phone>
        <g className="sm-m" style={{ transformOrigin: "58px 40px" }}>
          <g transform="translate(73 20) rotate(12)">
            <rect x="-13" y="-10" width="26" height="20" rx="5" fill="#ffbf3c" />
            <path d="M-3.5-5v10l8.5-5Z" fill="#fff" />
          </g>
          <g transform="translate(75 45) rotate(-9)">
            <rect x="-11" y="-8.5" width="22" height="17" rx="4.5" fill="#12a578" />
            <path d="M-3-4.2v8.4l7-4.2Z" fill="#fff" />
          </g>
          <rect x="62" y="58" width="16" height="12" rx="3.5" fill="#e24a30" transform="rotate(8 70 64)" />
        </g>
      </>
    ),
  ],
  lens: [
    "trace",
    (u) => (
      <>
        <Sheet u={u} x={38} y={37} w={52} h={58} r={-4}>
          <Rules d={lines(-18, -18, [36, 26, 34, 20], 12)} width={4.6} />
        </Sheet>
        <g className="sm-m">
          <g transform="translate(58 38) scale(.58)">
            <Lens u={u} x={0} y={0} />
          </g>
        </g>
      </>
    ),
  ],
  locked: [
    "detox",
    (u) => (
      <>
        <Shade u={u} x={48} y={71} r={30} h={4.5} />
        <path className="sm-m" d="M35 36V24.5a13 13 0 0 1 26 0V36" fill="none" stroke="#93a5cf" strokeWidth="7.5" />
        <rect x="22" y="33" width="52" height="37" rx="10" fill={u("cover")} />
        <path d="M58 33h6a10 10 0 0 1 10 10v17a10 10 0 0 1-10 10h-6Z" fill="#fff" fillOpacity="0.14" />
        <circle cx="48" cy="48" r="6" fill="#fff" />
        <path d="M48 50v9" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" />
      </>
    ),
  ],
  envelope: [
    "family",
    (u) => (
      <>
        <Shade u={u} x={48} y={70} r={36} h={4.5} />
        <path d="M12 34 48 10l36 24v32a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5Z" fill="#c63d24" />
        <g className="sm-m">
          <rect x="22" y="14" width="52" height="44" rx="4" fill="#fff" />
          <Rules d={lines(30, 24, [36, 28, 32], 9)} width={4} />
        </g>
        <path d="M12 35v31a5 5 0 0 0 5 5h62a5 5 0 0 0 5-5V35L54 55a11 11 0 0 1-12 0Z" fill="#f4795c" />
        <path d="M84 35v31a5 5 0 0 1-5 5H17c-1.5 0-2.8-.6-3.7-1.6L42 55a11 11 0 0 0 12 0Z" fill="#fff" fillOpacity="0.16" />
      </>
    ),
  ],
  wave: [
    "trace",
    () => (
      <>
        <circle cx="78" cy="17" r="9" fill="#fff6d6" />
        <g className="sm-m" style={{ transformOrigin: "46px 58px" }}>
          <path d="M46 12v36" stroke="#8a4f24" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M50 14c11 5 17 15 17 28H50Z" fill="#fff" />
          <path d="M42 21c-8 5-13 12-13 21h13Z" fill="#ffbf3c" />
          <path d="M22 48h49c-2 11-8 17-15 17H38c-7 0-14-6-16-17Z" fill="#e24a30" />
        </g>
        <path d="M-200 200V58c100 0 180 4 200-2 11-4 20-5 31 1s22 6 33 0 21-5 32 0 90 1 200 1v142Z" fill="#2f6be6" />
        <path d="M-200 200V70c100 0 170 3 196-3 12-3 24-3 35 2s23 5 34 0 24-4 35 0 90 1 196 1v130Z" fill="#1c3f9e" />
      </>
    ),
  ],
} satisfies Record<string, readonly [keyof typeof LIGHT, (u: Url) => ReactNode]>;

export type SmallArtId = keyof typeof ART;

/** The small lit picture at the head of a row: what the row leads to, as a thing. */
export default function SmallArt({ id }: { id: SmallArtId }) {
  const [light, draw] = ART[id];
  return (
    <Picture behind={LIGHT[light]} view="0 0 96 76" className="ui-row-art sm">
      {draw}
    </Picture>
  );
}
