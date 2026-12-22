import { useId, type CSSProperties, type ReactNode } from "react";
import "./card-art.css";

type Url = (name: string) => string;

/** The colour behind each picture. All of them come from the app's own palette. */
const BEHIND: Record<string, string> = {
  "hanh-tinh-xanh": "linear-gradient(170deg, #dff7ea, #8ed9b9)",
  "bi-mat-suc-khoe": "linear-gradient(170deg, #eaf1ff, #bcd0f8)",
  "hanh-trinh-an-toan": "linear-gradient(180deg, #17295c, #3a5aa6 78%)",
  "an-toan-mang": "linear-gradient(170deg, #4c7bf3, #1c3ea6)",
  "bat-coc-truc-tuyen": "linear-gradient(170deg, #1d3168, #0a1534)",
  "phong-chay": "linear-gradient(170deg, #fff1e2, #ffcfa8)",
  "ranh-gioi-an-toan": "linear-gradient(170deg, #27b189, #075a43)",
  "phong-duoi-nuoc": "linear-gradient(180deg, #dcf3fd, #8fd3ee 74%)",
  "noi-khong-ma-tuy": "linear-gradient(180deg, #2c3d7c, #e78d6b 84%)",
  "khong-bat-nat": "linear-gradient(170deg, #ffe9e0, #f6b29d)",
  "nao-bong-ngo": "linear-gradient(170deg, #ffdf8c, #ffab22)",
};

const at = (i: number) => ({ "--n": i }) as CSSProperties;

/** A soft shadow where a thing stands on the ground. */
const Shade = ({ u, x, y, r, h = 7 }: { u: Url; x: number; y: number; r: number; h?: number }) => (
  <ellipse cx={x} cy={y} rx={r} ry={h} fill={u("shade")} />
);

function Planet(u: Url) {
  return (
    <>
      <Shade u={u} x={100} y={157} r={50} h={8} />
      <circle cx="100" cy="98" r="52" fill={u("sea")} />
      <g clipPath={u("globe")}>
        <g className="cc-turn" fill="#46bd7d">
          {[0, -150].map((dx) => (
            <g key={dx} transform={`translate(${dx} 0)`}>
              <path d="M58 72c8-14 28-19 39-12 5 4-2 10-9 11 7 4 5 13-4 16-9 3-11 13-20 11-9-1-13-15-6-26Z" />
              <path d="M112 64c11-5 27 2 33 13 5 8 0 13-9 11-6-2-9 5-4 11 4 9-2 22-13 22-10 0-9-13-15-20-7-8-5-31 8-37Z" />
              <path d="M66 116c9-4 22 0 28 7 6 6 2 15-6 19-9 5-22 0-26-9-3-6-2-14 4-17Z" />
            </g>
          ))}
        </g>
        <path d="M100 46a52 52 0 1 0 52 52 60 60 0 0 1-84 20c-22-15-24-46-4-66 10-5 22-7 36-6Z" fill="#0a2c66" fillOpacity="0.26" />
      </g>
      <ellipse cx="124" cy="70" rx="15" ry="9" transform="rotate(38 124 70)" fill="#fff" fillOpacity="0.42" />
      <g className="cc-sprout">
        <path d="M100 50c1-9 1-16 0-25" fill="none" stroke="#1d8150" strokeWidth="4.6" strokeLinecap="round" />
        <path d="M100 32C95 17 80 10 65 13c2 15 17 26 35 19Z" fill="#2ba568" />
        <path d="M100 26c4-15 19-23 34-20-2 16-16 28-34 20Z" fill="#57cd8c" />
      </g>
    </>
  );
}

function Health(u: Url) {
  return (
    <>
      <path d="M-300 128h800v400h-800Z" fill={u("wood")} />
      <Shade u={u} x={80} y={135} r={34} />
      <Shade u={u} x={138} y={135} r={32} />
      <path d="M54 46h50l-6 84a6 6 0 0 1-6 5.6H66a6 6 0 0 1-6-5.6Z" fill="#fff" fillOpacity="0.5" />
      <g className="cc-water">
        <path d="M57 79c8-5 15 4 23 1s13-4 21-1l-3.6 48a5.5 5.5 0 0 1-5.5 5H66a5.5 5.5 0 0 1-5.5-5Z" fill={u("water")} />
      </g>
      <path d="M54 46h50" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="m64 56 4 66" stroke="#fff" strokeOpacity="0.85" strokeWidth="4.5" strokeLinecap="round" />
      <g className="cc-apple">
        <path d="M138 88c-7-6-24-5-29 9-6 16 4 38 19 40 4 .6 7-1.6 10-1.6s6 2.2 10 1.6c15-2 25-24 19-40-5-14-22-15-29-9Z" fill={u("red")} />
        <path d="M138 91c-1-9 1-15 6-20" fill="none" stroke="#6b3a1e" strokeWidth="4" strokeLinecap="round" />
        <path d="M143 79c5-10 17-13 26-9-4 10-15 15-26 9Z" fill="#34a86a" />
        <ellipse cx="154" cy="103" rx="6" ry="9" transform="rotate(24 154 103)" fill="#fff" fillOpacity="0.42" />
      </g>
    </>
  );
}

function Crossing(u: Url) {
  return (
    <>
      <path d="M-300 118v-26h34V74h40v18h38V66h46v30h36V80h36v20h30V84h32v34ZM128 118V88h30V72h36v24h30V68h44v28h36V80h40v14h180v24Z" fill="#0f1d47" />
      <path d="M-12 84h8v8h-8ZM10 96h8v8h-8ZM34 92h8v8h-8ZM170 82h8v8h-8ZM150 100h8v8h-8ZM206 80h8v8h-8Z" fill="#ffd88a" />
      <path d="M-300 118h800v400h-800Z" fill="#13224f" />
      <path d="M86 118h28l150 180H-64Z" fill="#26376c" />
      <path d="M44 146h16l-8 12H34ZM70 146h15l-4 12H63ZM95 146h12l1 12H92ZM117 146h15l7 12h-18ZM142 146h16l10 12h-18Z" fill="#f4f7ff" />
      <ellipse className="cc-pool" cx="100" cy="150" rx="66" ry="12" fill="#4be39a" fillOpacity="0.22" />
      <path d="M95 112h10v40H95Z" fill="#0a1230" />
      <rect x="71" y="8" width="58" height="112" rx="20" fill="#0a1230" />
      <path d="M91 8h18a20 20 0 0 1 20 20v72a20 20 0 0 1-20 20c12-6 12-16 12-28V36c0-12 0-22-12-28Z" fill="#fff" fillOpacity="0.14" />
      <g className="cc-lamps">
        <circle cx="100" cy="34" r="13.5" fill="#ff5b3f" />
        <circle cx="100" cy="64" r="13.5" fill="#ffc23c" />
        <g>
          <circle cx="100" cy="94" r="42" fill={u("green")} />
          <circle cx="100" cy="94" r="13.5" fill="#52ea9f" />
          <circle cx="104" cy="90" r="4.5" fill="#fff" fillOpacity="0.8" />
        </g>
      </g>
    </>
  );
}

function Bait(u: Url) {
  return (
    <>
      <path d="m44 118 34-54h44l34 54Z" fill={u("beam")} />
      <rect x="42" y="112" width="116" height="220" rx="22" fill="#0a1638" />
      <rect x="51" y="122" width="98" height="220" rx="14" fill="#eaf1ff" />
      <path d="M68 142h64M68 158h42" stroke="#b7c8ef" strokeWidth="7" strokeLinecap="round" />
      <g className="cc-hook">
        <path d="M114-400V40c0 14-8 22-18 22s-17-7-17-17c0-6 2-10 6-13" fill="none" stroke="#f3f7ff" strokeWidth="5" strokeLinecap="round" />
        <path d="m88 26-13 7 9 9Z" fill="#f3f7ff" />
        <path d="M97 66c-6-12-22-14-24-5-2 8 12 9 24 5ZM97 66c4-13 20-17 23-8 3 8-10 11-23 8Z" fill="#ff7a5e" />
        <rect x="66" y="74" width="62" height="38" rx="6" fill={u("gold")} />
        <rect x="61" y="64" width="72" height="16" rx="6" fill="#ffd775" />
        <path d="M91 64h12v48H91Z" fill="#e6553b" />
        <path d="M66 80h62v5H66Z" fill="#7a4700" fillOpacity="0.2" />
      </g>
    </>
  );
}

function Caller(u: Url) {
  return (
    <>
      {[50, 74].map((r, i) => (
        <circle key={r} className="cc-ring" style={at(i)} cx="100" cy="84" r={r} fill="none" stroke="#ff8f73" strokeOpacity={0.5 - i * 0.22} strokeWidth="3" />
      ))}
      <g className="cc-shake">
        <rect x="62" y="8" width="76" height="152" rx="18" fill={u("steel")} />
        <rect x="67" y="13" width="66" height="142" rx="13" fill={u("screen")} />
        <circle cx="100" cy="54" r="21" fill="#7f97d6" />
        <path d="M93 49a7 7 0 1 1 10.5 6c-2.6 1.5-3.5 2.8-3.5 5.4" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <circle cx="100" cy="66.5" r="2.5" fill="#fff" />
        <path d="M84 88h32" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <path d="M90 100h20" stroke="#fff" strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" />
        <circle cx="84" cy="133" r="11.5" fill="#f0563c" />
        <path d="M78 135c3-4 9-4 12 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <circle cx="116" cy="133" r="11.5" fill="#35c281" />
        <path d="M112.5 128c0 5 3 8.5 8 9" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </g>
    </>
  );
}

function Fire(u: Url) {
  return (
    <>
      <path d="M-300 134h800v400h-800Z" fill="#f3b07f" />
      <Shade u={u} x={122} y={146} r={38} />
      <Shade u={u} x={44} y={146} r={22} h={5} />
      <g className="cc-flame">
        <path d="M44 146c-16 0-25-10-25-24 0-13 9-17 12-31 9 5 11 12 11 18 4-3 6-8 5-15 11 7 21 17 21 30 0 13-9 22-24 22Z" fill="#f2632f" />
        <path d="M44 146c-9 0-14-6-14-14 0-9 8-12 10-22 9 6 17 13 17 23 0 8-5 13-13 13Z" fill="#ffc247" />
      </g>
      <g className="cc-spray">
        <circle cx="74" cy="112" r="7" fill="#fff" />
        <circle cx="66" cy="121" r="9" fill="#fff" fillOpacity="0.92" />
        <circle cx="56" cy="131" r="12" fill="#fff" fillOpacity="0.85" />
      </g>
      <path d="M116 44c-26-3-32 12-32 32v20" fill="none" stroke="#14264d" strokeWidth="7" strokeLinecap="round" />
      <path d="m79 94 11 2-6 15-10-4Z" fill="#14264d" />
      <rect x="98" y="54" width="50" height="92" rx="18" fill={u("tank")} />
      <path d="M113 38h20v18h-20Z" fill="#14264d" />
      <path d="M106 38h38a5 5 0 0 0 0-10l-34-8" fill="none" stroke="#14264d" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="107" y="84" width="32" height="34" rx="6" fill="#fff5e6" />
      <path d="M123 113c-6 0-10-4-10-9 0-6 5-8 6-14 6 3 14 8 14 14 0 5-4 9-10 9Z" fill="#e6553b" />
      <path d="M139 66v66" stroke="#fff" strokeOpacity="0.45" strokeWidth="5" strokeLinecap="round" />
    </>
  );
}

function Palm(u: Url) {
  return (
    <>
      {[60, 82].map((r, i) => (
        <circle key={r} className="cc-ring" style={at(i)} cx="100" cy="88" r={r} fill="#fff" fillOpacity={0.3 - i * 0.12} stroke="#fff" strokeOpacity={1 - i * 0.55} strokeWidth="4" />
      ))}
      <g className="cc-palm">
        <path d="M74 134h48v300H74Z" fill="#14264d" />
        <path d="M68 128h60v17H68Z" fill="#fff" />
        <g fill={u("skin")}>
          <rect x="70" y="46" width="12.4" height="62" rx="6.2" />
          <rect x="83.6" y="34" width="12.8" height="74" rx="6.4" />
          <rect x="97.6" y="31" width="12.8" height="74" rx="6.4" />
          <rect x="111.6" y="40" width="12.4" height="66" rx="6.2" />
          <path d="M70 84h54v14c3-9 8-19 15-23 6-3 12 3 9 9-6 12-10 27-19 37-6 7-8 9-9 13H78c-1-9-8-13-8-28Z" />
        </g>
        <path d="M83 84v-8M97 82v-8M111 84v-8" stroke="#c98a5f" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M82 108c11 6 24 6 35-3" fill="none" stroke="#c98a5f" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </>
  );
}

const swell = (y: number, height: number, length: number) => {
  let d = `M-400 ${y}`;
  for (let x = -400; x < 700; x += length) d += `q${length / 4} ${-height} ${length / 2} 0t${length / 2} 0`;
  return `${d}V600H-400Z`;
};
function Buoy(u: Url) {
  return (
    <>
      <circle cx="158" cy="26" r="40" fill={u("sun")} />
      <path className="cc-wave" style={at(0)} d={swell(76, 9, 100)} fill="#5bb9e2" />
      <g className="cc-buoy">
        <circle cx="100" cy="88" r="33" fill="none" stroke="#fff" strokeWidth="24" />
        <circle cx="100" cy="88" r="33" fill="none" stroke="#f0563c" strokeWidth="24" strokeDasharray="25.92 25.92" strokeDashoffset="-13" />
        <circle cx="100" cy="88" r="42.5" fill="none" stroke="#0d1b3e" strokeOpacity="0.16" strokeWidth="5" />
        <circle cx="101.5" cy="85" r="29" fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="4" strokeDasharray="46 200" strokeDashoffset="56" strokeLinecap="round" />
        <path d="M143.7 98.9Q142.4 130.4 110.9 131.7M89.1 131.7Q57.6 130.4 56.3 98.9M56.3 77.1Q57.6 45.6 89.1 44.3M110.9 44.3Q142.4 45.6 143.7 77.1" fill="none" stroke="#fff3da" strokeWidth="3.4" strokeLinecap="round" />
      </g>
      <path className="cc-wave" style={at(1)} d={swell(110, 12, 120)} fill="#2f95cc" fillOpacity="0.92" />
      <path className="cc-wave" style={at(2)} d={swell(138, 12, 160)} fill="#176ba8" />
    </>
  );
}

function Fork(u: Url) {
  return (
    <>
      <circle cx="34" cy="78" r="60" fill={u("sun")} />
      <circle cx="34" cy="78" r="15" fill="#fff1c4" />
      <path d="M-300 104c60-24 90 0 130-18 40-20 60 12 100 6 30-4 50-26 80-14 34 14 60 22 96 6 30-12 48-10 70 8 40 30 90-12 150 6 60 16 100-10 174 6v500h-800Z" fill="#4a4a86" />
      <path d="M-300 124c120-10 280-14 400-10 130 4 260 2 400 8v500h-800Z" fill="#28376f" />
      <path d="M100 150c8-18 40-30 130-36v11c-70 8-108 22-116 41Z" fill="#40508c" />
      <path className="cc-way" d="M100 150C92 132 60 120-30 114v11c70 8 108 22 116 41Z" fill={u("way")} />
      <path d="M86 166c4-6 9-11 14-16 5 5 10 10 14 16l34 200H52Z" fill="#6a619c" />
      <Shade u={u} x={101} y={133} r={18} h={4} />
      <rect x="95.5" y="22" width="9" height="112" rx="4" fill="#141d44" />
      <path d="M118 28H56L42 43l14 15h62Z" fill={u("gold")} />
      <path d="m68 43 7 7 13-14" fill="none" stroke="#14264d" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M84 66h58l12 13-12 13H84Z" fill="#8e96b8" />
      <path d="m116 73 12 12M128 73l-12 12" stroke="#28376f" strokeWidth="4.6" strokeLinecap="round" />
    </>
  );
}

function Chain(u: Url) {
  const dolls = ["M-25-18h50v9H12l5 25H8.5v24H1.5V16h-3v24h-7V16H-17l5-25h-13Z", "M-25-18h50v9H12v24l-1 25H2l-1.5-23h-1L-2 40h-9l-1-25V-9h-13Z"];
  return (
    <>
      <path d="M-300 142h800v400h-800Z" fill="#ee9f88" />
      {[-25, 25, 75, 125, 175, 225].map((x, i) => (
        <Shade key={x} u={u} x={x} y={146} r={i > 0 && i < 5 ? 20 : 14} h={5} />
      ))}
      {[-25, 25, 75, 125, 175, 225].map((x, i) => (
        <g key={x} className="cc-doll" style={at(i)}>
          <g transform={`translate(${x} 102) scale(1.02)`}>
            <path d={dolls[i % 2]} fill={["#fff", "#fff", "#ffbf3c", "#fff", "#2f5fe0", "#fff"][i]} />
            <circle cy="-31" r="13" fill={["#fff", "#fff", "#ffbf3c", "#fff", "#2f5fe0", "#fff"][i]} />
            <path d={i % 2 ? "M0-18h25v9H12v24l-1 25H2L0 17Z" : "M0-18h25v9H12l5 25H8.5v24H1.5V16H0Z"} fill="#0d1b3e" fillOpacity={i % 2 ? 0.05 : 0.12} />
            <path d="M0-44a13 13 0 0 1 0 26Z" fill="#0d1b3e" fillOpacity={i % 2 ? 0.05 : 0.12} />
          </g>
        </g>
      ))}
    </>
  );
}

const LOBES = [
  [0, 1, 7.6],
  [-7, -3.4, 5.8],
  [3, -7.4, 5.9],
  [8.4, 0.4, 5.2],
  [3.4, 7.6, 5.4],
  [-6, 6.2, 5],
] as const;
const Kernel = ({ u, x, y, s, n }: { u: Url; x: number; y: number; s: number; n: number }) => (
  <g className="cc-kernel" style={at(n)}>
    <g transform={`translate(${x} ${y}) rotate(${n * 67}) scale(${s})`}>
      {LOBES.map(([cx, cy, r]) => (
        <circle key={cx} cx={cx} cy={cy} r={r} fill={u("corn")} />
      ))}
      <path d="M-2.4 2.6c2.2 1.6 4.6 1.200 6-1" fill="none" stroke="#dc9a3f" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  </g>
);
function Bucket(u: Url) {
  return (
    <>
      <path d="M-300 142h800v400h-800Z" fill="#f29a13" />
      <Shade u={u} x={100} y={150} r={44} h={8} />
      {[
        [66, 62, 1.15],
        [84, 52, 1.3],
        [106, 50, 1.35],
        [128, 57, 1.2],
        [96, 64, 1.2],
        [118, 67, 1.1],
        [138, 66, 0.95],
        [76, 70, 1.05],
      ].map(([x, y, s], i) => (
        <Kernel key={i} u={u} x={x} y={y} s={s} n={i} />
      ))}
      <path d="M58 70h84l-11 76a7 7 0 0 1-7 6H76a7 7 0 0 1-7-6Z" fill="#fff9ec" />
      <path d="M58 70h15l5 82h-2a7 7 0 0 1-7-6ZM89 70h22l-2 82H91ZM127 70h15l-11 76a7 7 0 0 1-7 6h-2Z" fill="#e24a30" />
      <path d="M58 70h84l-1.4 9H59.4Z" fill="#0d1b3e" fillOpacity="0.14" />
      <path d="M120 70h22l-11 76a7 7 0 0 1-7 6h-10Z" fill="#0d1b3e" fillOpacity="0.1" />
      <Kernel u={u} x={42} y={30} s={0.95} n={9} />
      <Kernel u={u} x={158} y={22} s={1.05} n={11} />
      <Kernel u={u} x={102} y={16} s={0.8} n={14} />
      <Kernel u={u} x={172} y={84} s={0.7} n={17} />
      <Kernel u={u} x={26} y={92} s={0.7} n={19} />
    </>
  );
}

const SCENES: Record<string, (u: Url) => ReactNode> = {
  "hanh-tinh-xanh": Planet,
  "bi-mat-suc-khoe": Health,
  "hanh-trinh-an-toan": Crossing,
  "an-toan-mang": Bait,
  "bat-coc-truc-tuyen": Caller,
  "phong-chay": Fire,
  "ranh-gioi-an-toan": Palm,
  "phong-duoi-nuoc": Buoy,
  "noi-khong-ma-tuy": Fork,
  "khong-bat-nat": Chain,
  "nao-bong-ngo": Bucket,
};

/**
 * The picture on a challenge card. The subject always shows whole; the ground
 * and the sky run on past it, so the same picture fills a tall card or a wide
 * band. Its one movement plays when the card is reached for.
 */
export default function CardArt({ id, className = "" }: { id: string; className?: string }) {
  const key = `cc${useId().replaceAll(":", "")}`;
  const u: Url = (name) => `url(#${key}${name})`;
  const g = (name: string) => `${key}${name}`;
  return (
    <span className={`cc ${className}`} style={{ background: BEHIND[id] }} aria-hidden="true">
      <svg viewBox="0 0 200 170">
        <defs>
          <radialGradient id={g("shade")}>
            <stop offset="0" stopColor="#0d1b3e" stopOpacity="0.42" />
            <stop offset="1" stopColor="#0d1b3e" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={g("sea")} cx="0.68" cy="0.24" r="0.86">
            <stop offset="0" stopColor="#a9e2ff" />
            <stop offset="0.45" stopColor="#3f93dc" />
            <stop offset="1" stopColor="#123f86" />
          </radialGradient>
          <clipPath id={g("globe")}>
            <circle cx="100" cy="98" r="52" />
          </clipPath>
          <radialGradient id={g("sun")}>
            <stop offset="0" stopColor="#fff6cf" />
            <stop offset="0.3" stopColor="#ffe08a" stopOpacity="0.72" />
            <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={g("green")}>
            <stop offset="0" stopColor="#4be39a" stopOpacity="0.75" />
            <stop offset="1" stopColor="#4be39a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={g("red")} cx="0.68" cy="0.26" r="0.9">
            <stop offset="0" stopColor="#ff9c82" />
            <stop offset="0.5" stopColor="#e24a30" />
            <stop offset="1" stopColor="#9c2110" />
          </radialGradient>
          <linearGradient id={g("tank")} x1="0" x2="1">
            <stop offset="0" stopColor="#a82312" />
            <stop offset="0.55" stopColor="#e8492e" />
            <stop offset="0.86" stopColor="#ff8a6f" />
            <stop offset="1" stopColor="#d23a22" />
          </linearGradient>
          <linearGradient id={g("gold")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffd873" />
            <stop offset="1" stopColor="#f3a01c" />
          </linearGradient>
          <linearGradient id={g("wood")} x1="0" y1="0" x2="0" y2="0.25">
            <stop offset="0" stopColor="#d99b5a" />
            <stop offset="1" stopColor="#a4683a" />
          </linearGradient>
          <linearGradient id={g("water")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a6dcff" />
            <stop offset="1" stopColor="#3b8fe4" />
          </linearGradient>
          <linearGradient id={g("beam")} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#dbe8ff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#dbe8ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={g("steel")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f3f6ff" />
            <stop offset="1" stopColor="#98a9d3" />
          </linearGradient>
          <linearGradient id={g("screen")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#35539f" />
            <stop offset="1" stopColor="#101f49" />
          </linearGradient>
          <linearGradient id={g("skin")} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#e8a97a" />
            <stop offset="1" stopColor="#ffe3c6" />
          </linearGradient>
          <linearGradient id={g("way")} x1="0" x2="1">
            <stop offset="0.2" stopColor="#ffe29a" />
            <stop offset="0.62" stopColor="#f0b463" />
            <stop offset="1" stopColor="#6a619c" />
          </linearGradient>
          <radialGradient id={g("corn")} cx="0.4" cy="0.34" r="0.7">
            <stop offset="0" stopColor="#fffefa" />
            <stop offset="0.6" stopColor="#fff3d8" />
            <stop offset="1" stopColor="#f2cd8c" />
          </radialGradient>
        </defs>
        {SCENES[id]?.(u)}
      </svg>
    </span>
  );
}
