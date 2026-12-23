import type { ReactNode } from "react";
import Picture, { Shade, type Url } from "../ui/scene/Picture";
import type { ClipArtId } from "./nam";

const INK = "#14264d";
const DAY = "linear-gradient(180deg, #5aa9ee, #cfeaff 72%)";
const DUSK = "linear-gradient(180deg, #2c1a55, #8a3d76 70%)";
const NIGHT = "linear-gradient(180deg, #14245a, #2b4aa0 78%)";
const ROSE = "linear-gradient(180deg, #ff8f8b, #ffd3c4 76%)";
const EMBER = "linear-gradient(180deg, #3a1730, #a8442c 82%)";
const MINT = "linear-gradient(180deg, #0f5c50, #4fc79c 86%)";

const big = (size: number) => ({ font: `700 ${size}px var(--f)`, letterSpacing: "-0.04em" });
const PLAY = "M-7-10 11 0-7 10Z";
const FLAME = "M0 46c-22 0-36-14-36-34 0-22 20-28 16-54 18 6 28 20 28 34 6-4 8-10 8-16 14 10 20 24 20 38 0 19-14 32-36 32Z";
const HEART = "M0 26C-34 6-32-26-13-26-5-26 0-19 0-15c0-4 5-11 13-11 19 0 21 32-13 52Z";

function Ball({ x, y, r, turn = 0 }: { x: number; y: number; r: number; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 20}) rotate(${turn})`}>
      <circle r="20" fill="#f7f9ff" />
      <path d="M0-20A20 20 0 1 1-14.2 14.1C-2 20 14 12 16-2 17-10 10-18 0-20Z" fill="#c6d1ec" fillOpacity="0.55" />
      <path d="M0-7.5 7.1-2.3 4.4 6H-4.4L-7.1-2.3Z" fill={INK} />
      <path d="M0-7.5V-15M7.1-2.3 14.5-5M4.4 6l4.6 6.5M-4.4 6-9 12.5M-7.1-2.3-14.5-5" stroke={INK} strokeWidth="1.7" />
      <path d="M-5.5-19.2 0-15l5.5-4.2A20 20 0 0 0-5.5-19.2ZM19.8-2.5 14.5-5l1.3-7.3a20 20 0 0 1 4 9.8ZM-19.8-2.5-14.5-5l-1.3-7.3a20 20 0 0 0-4 9.8ZM12.8 15.3 9 12.5 2.5 17l.3 2.8a20 20 0 0 0 10-4.5ZM-12.8 15.3-9 12.5-2.5 17l-.3 2.8a20 20 0 0 1-10-4.5Z" fill={INK} />
    </g>
  );
}

const Pitch = () => (
  <>
    <path d="M-300 98h800v500h-800Z" fill="#3b9a54" />
    <path d="M-300 118h800v18h-800ZM-300 158h800v26h-800ZM-300 210h800v36h-800Z" fill="#338c4a" />
  </>
);
const Net = ({ y = 40 }: { y?: number }) => (
  <>
    <path d={`M52 ${y + 10}h96M52 ${y + 24}h96M52 ${y + 38}h96M64 ${y}v58M80 ${y}v58M100 ${y}v58M120 ${y}v58M136 ${y}v58`} stroke="#fff" strokeOpacity="0.5" strokeWidth="1.6" />
    <path d={`M48 ${y + 58}V${y}h104v58`} fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
  </>
);

/** A small upright clip, as it stands in a row or a list. */
const Frame = ({ x, y, w, h, fill, r = 0 }: { x: number; y: number; w: number; h: number; fill: string; r?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x={-w / 2} y={-h / 2 + 4} width={w} height={h} rx="8" fill="#050b20" fillOpacity="0.3" />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="8" fill={fill} />
    <path d={PLAY} transform={`scale(${Math.min(w, h) / 62})`} fill="#fff" fillOpacity="0.92" />
  </g>
);

const Ticks = ({ x, y }: { x: number; y: number }) => (
  <path d={`M${x} ${y}l4 4 8-9M${x + 7} ${y + 3}l1 1 8-9`} fill="none" stroke="#2f7bff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
);

const Fire = ({ x, y, s = 1, children }: { x: number; y: number; s?: number; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d={FLAME} fill="#ff7a2e" />
    <path d={FLAME} transform="translate(1 14) scale(0.66)" fill="#ffc648" />
    {children}
  </g>
);

const ART: Record<ClipArtId, [behind: string, draw: (u: Url) => ReactNode]> = {
  kick: [
    DAY,
    (u) => (
      <>
        <Pitch />
        <Net />
        <path d="M96 126C54 112 50 78 74 58" fill="none" stroke="#fff" strokeWidth="3.4" strokeDasharray="0.5 8" strokeLinecap="round" />
        <Shade u={u} x={104} y={150} r={34} />
        <Ball x={104} y={130} r={22} />
      </>
    ),
  ],
  save: [
    DAY,
    (u) => (
      <>
        <Pitch />
        <Net y={30} />
        <Shade u={u} x={100} y={150} r={44} />
        <Ball x={100} y={92} r={26} turn={24} />
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(${100 + side * 31} 100) scale(${side} 1) rotate(12)`}>
            <path d="M-13 20c-6-14-9-30-5-36 3-4 8-2 9 3l2 9-1-20c0-6 8-7 9-1l2 19 1-20c1-6 9-5 9 1l-1 22 4-13c2-5 9-3 8 3-2 13-4 24-9 33Z" fill="#ffb12e" />
            <path d="M-13 20h31l1 14h-32Z" fill={INK} />
          </g>
        ))}
      </>
    ),
  ],
  score: [
    NIGHT,
    () => (
      <>
        <Pitch />
        <path d="M22 10 60 98H-20ZM178 10l42 88h-80Z" fill="#fff" fillOpacity="0.16" />
        <circle cx="22" cy="12" r="8" fill="#fff" />
        <circle cx="178" cy="12" r="8" fill="#fff" />
        <rect x="42" y="42" width="116" height="62" rx="12" fill="#070f28" />
        <rect x="42" y="42" width="116" height="16" rx="8" fill="#e8492e" />
        <text x="100" y="94" textAnchor="middle" fill="#ffd45e" style={big(34)}>
          2 : 1
        </text>
        <Ball x={100} y={138} r={16} turn={18} />
      </>
    ),
  ],
  row: [
    DUSK,
    () => (
      <>
        <Frame x={18} y={92} w={36} h={64} fill="#5b79e8" r={-6} />
        <Frame x={182} y={92} w={36} h={64} fill="#f0a63a" r={6} />
        <Frame x={52} y={88} w={44} h={80} fill="#e2567a" r={-3} />
        <Frame x={148} y={88} w={44} h={80} fill="#2fae8a" r={3} />
        <Frame x={100} y={84} w={58} h={104} fill="#3f8df0" />
      </>
    ),
  ],
  three: [
    DUSK,
    () => (
      <>
        <circle cx="100" cy="86" r="46" fill="#0b1433" fillOpacity="0.62" />
        <circle cx="100" cy="86" r="46" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="8" />
        <path d="M100 40a46 46 0 1 1-44.5 57.5" fill="none" stroke="#ffc648" strokeWidth="8" strokeLinecap="round" />
        <text x="100" y="104" textAnchor="middle" fill="#fff" style={big(52)}>
          3
        </text>
        <Frame x={100} y={176} w={150} h={48} fill="#e2567a" />
      </>
    ),
  ],
  list: [
    NIGHT,
    () => (
      <>
        {["#e2567a", "#f0a63a", "#2fae8a", "#5b79e8", "#e2567a", "#f0a63a"].map((fill, i) => (
          <g key={i} transform={`translate(0 ${12 + i * 42})`} opacity={1 - i * 0.13}>
            <rect x="26" y="0" width="148" height="34" rx="10" fill="#fff" fillOpacity="0.14" />
            <rect x="32" y="5" width="34" height="24" rx="6" fill={fill} />
            <path d={PLAY} transform="translate(48 17) scale(0.5)" fill="#fff" />
            <path d={`M76 13h${[74, 58, 80, 64, 72, 60][i]}M76 23h${[40, 52, 34, 46, 38, 50][i]}`} stroke="#fff" strokeOpacity="0.72" strokeWidth="4" strokeLinecap="round" />
          </g>
        ))}
      </>
    ),
  ],
  box: [
    "radial-gradient(60% 46% at 50% 44%, #ffdf8c, transparent), linear-gradient(180deg, #241c4e, #5a3a63 80%)",
    (u) => (
      <>
        <path d="M-300 128h800v400h-800Z" fill="#3a2440" />
        <Shade u={u} x={100} y={146} r={74} />
        <path d="M46 84h108l-9-26H55Z" fill="#ffefb0" />
        <path d="M44 76 52 42c1-5 5-8 10-8h76c5 0 9 3 10 8l8 34Z" fill="#a05a2c" transform="rotate(-7 44 76)" />
        <path d="M44 86h112v56a6 6 0 0 1-6 6H50a6 6 0 0 1-6-6Z" fill={u("wood")} />
        <path d="M44 86h112v9H44ZM60 86h9v62h-9ZM131 86h9v62h-9Z" fill="#6d3a18" />
        <rect x="87" y="96" width="26" height="30" rx="6" fill={u("gold")} />
        <circle cx="100" cy="107" r="4" fill={INK} />
        <path d="M100 107v11" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  ],
  curtain: [
    "radial-gradient(46% 50% at 50% 60%, #ffeeb8, transparent), linear-gradient(180deg, #1a1038, #40204c)",
    (u) => (
      <>
        <path d="M-300 134h800v400h-800Z" fill="#7d4a28" />
        <ellipse cx="100" cy="140" rx="56" ry="13" fill="#ffe9a8" fillOpacity="0.8" />
        <g transform="translate(100 128)">
          <path d="M-20 6h40l-5-26h-30Z" fill={INK} />
          <path d="M-30 8c0-4 60-4 60 0s-60 6-60 0Z" fill="#22386f" />
          <path d="M-16-15h32l1 6h-34Z" fill={u("red")} />
        </g>
        <path d="M-300-20H62c2 60-10 118-34 156H-300Z" fill={u("red")} />
        <path d="M500-20H138c-2 60 10 118 34 156H500Z" fill={u("red")} />
        <path d="M30-20c4 58-4 112-20 156M2-20c2 60-4 116-14 156M170-20c-4 58 4 112 20 156M198-20c-2 60 4 116 14 156" fill="none" stroke="#7c1a10" strokeOpacity="0.55" strokeWidth="5" />
      </>
    ),
  ],
  door: [
    "linear-gradient(180deg, #231a3e, #3d2a4c)",
    (u) => (
      <>
        <path d="M-300 142h800v400h-800Z" fill="#4b2f2a" />
        <path d="M112 18h52v124h-52Z" fill="#ffe7a0" />
        <path d="M112 142 74 190h170l-80-48Z" fill="#ffe7a0" fillOpacity="0.4" />
        <path d="M150 18h14v124h-14Z" fill="#ffc34d" />
        <path d="M36 10h84v132H36Z" fill="#7a4424" />
        <path d="M42 18h72v32H42ZM42 58h72v34H42ZM42 100h72v34H42Z" fill="#4a2716" />
        {[
          ["#e8492e", 46, 24, 9], ["#3f8df0", 57, 20, 8], ["#ffbf3c", 67, 26, 11], ["#2fae8a", 80, 22, 8], ["#f3f6ff", 90, 25, 10],
          ["#2fae8a", 46, 64, 11], ["#ffbf3c", 59, 68, 8], ["#e2567a", 69, 63, 9], ["#3f8df0", 86, 66, 12],
          ["#3f8df0", 46, 107, 9], ["#f3f6ff", 57, 104, 10], ["#e8492e", 73, 108, 8], ["#ffbf3c", 84, 105, 9], ["#2fae8a", 96, 109, 8],
        ].map(([fill, x, y, w]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y}h${w}V${(y as number) < 50 ? 50 : (y as number) < 92 ? 92 : 134}h-${w}Z`} fill={fill as string} />
        ))}
        <path d="M120 10v132" stroke="#a96a3c" strokeWidth="4" />
        <Shade u={u} x={76} y={146} r={50} />
      </>
    ),
  ],
  sent: [
    MINT,
    (u) => (
      <>
        <path d="M34 34h118a14 14 0 0 1 14 14v72a14 14 0 0 1-14 14H54l-22 18V48a14 14 0 0 1 2-14Z" fill="#fff" />
        <rect x="48" y="48" width="104" height="58" rx="9" fill={u("cover")} />
        <path d={PLAY} transform="translate(100 77) scale(1.5)" fill="#fff" />
        <path d="M50 120h44" stroke="#b9c7e2" strokeWidth="6" strokeLinecap="round" />
        <Ticks x={134} y={121} />
        <circle cx="38" cy="30" r="17" fill="#ffbf3c" />
        <text x="38" y="37" textAnchor="middle" fill={INK} style={big(19)}>
          A
        </text>
      </>
    ),
  ],
  pair: [
    MINT,
    (u) => (
      <>
        {[62, 138].map((x, i) => (
          <g key={x} transform={`translate(${x} 82) rotate(${i ? 6 : -6})`}>
            <Shade u={u} x={0} y={58} r={32} />
            <rect x="-28" y="-52" width="56" height="106" rx="11" fill="#070f28" />
            <rect x="-24" y="-48" width="48" height="98" rx="8" fill={u("cover")} />
            <path d={PLAY} transform="scale(1.1)" fill="#fff" />
            <path d="M-17 36h34" stroke="#fff" strokeOpacity="0.35" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M-17 36h20" stroke="#ffc648" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        ))}
        <path d="M72 6h76a10 10 0 0 1 10 10v14a10 10 0 0 1-10 10H96l-12 10V40H72a10 10 0 0 1-10-10V16A10 10 0 0 1 72 6Z" fill="#fff" />
        <circle cx="86" cy="23" r="4" fill={INK} />
        <circle cx="110" cy="23" r="4" fill={INK} />
        <circle cx="134" cy="23" r="4" fill={INK} />
      </>
    ),
  ],
  ping: [
    NIGHT,
    () => (
      <>
        <path d="M40 60c-6 12-6 26 0 38M28 52c-9 16-9 38 0 54M160 60c6 12 6 26 0 38M172 52c9 16 9 38 0 54" fill="none" stroke="#8fb0ff" strokeWidth="5" strokeLinecap="round" />
        <rect x="52" y="46" width="96" height="66" rx="16" fill="#fff" />
        <circle cx="74" cy="70" r="13" fill="#ffbf3c" />
        <text x="74" y="76" textAnchor="middle" fill={INK} style={big(15)}>
          A
        </text>
        <path d="M94 65h42M94 77h28M64 96h72" stroke="#b9c7e2" strokeWidth="6" strokeLinecap="round" />
        <circle cx="146" cy="48" r="13" fill="#e8492e" />
        <text x="146" y="54" textAnchor="middle" fill="#fff" style={big(16)}>
          1
        </text>
      </>
    ),
  ],
  hearts: [ROSE, () => <Hearts count="12" />],
  more: [NIGHT, () => <Hearts count="+8" />],
  praise: [
    ROSE,
    () => (
      <>
        <path d="M36 40h128a14 14 0 0 1 14 14v52a14 14 0 0 1-14 14H84l-22 20v-20H36a14 14 0 0 1-14-14V54a14 14 0 0 1 14-14Z" fill="#fff" />
        <circle cx="50" cy="66" r="14" fill="#c9d4ee" />
        <text x="50" y="74" textAnchor="middle" fill={INK} style={big(22)}>
          ?
        </text>
        <path d="M74 60h70M74 74h48M40 98h62" stroke="#d2dbef" strokeWidth="7" strokeLinecap="round" />
        <path d={HEART} transform="translate(152 104) scale(0.95)" fill="#e8492e" />
      </>
    ),
  ],
  flame: [
    EMBER,
    () => (
      <Fire x={100} y={80} s={1.35}>
        <rect x="-26" y="20" width="52" height="30" rx="12" fill="#fff" />
        <text y="43" textAnchor="middle" fill="#a93119" style={big(25)}>
          41
        </text>
      </Fire>
    ),
  ],
  week: [
    EMBER,
    (u) => (
      <>
        <rect x="24" y="36" width="152" height="104" rx="16" fill={u("page")} />
        <path d="M24 60V52a16 16 0 0 1 16-16h120a16 16 0 0 1 16 16v8Z" fill="#e8492e" />
        {Array.from({ length: 7 }, (_, i) => {
          const x = i < 4 ? 46 + i * 36 : 64 + (i - 4) * 36;
          const y = i < 4 ? 82 : 116;
          return i < 6 ? (
            <g key={i}>
              <circle cx={x} cy={y} r="13" fill="#ffb12e" />
              <path d={`M${x - 5.5} ${y}l4 4.5 7.5-8.5`} fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ) : (
            <circle key={i} cx={x} cy={y} r="12" fill="none" stroke="#c4391c" strokeWidth="3" strokeDasharray="5 5" />
          );
        })}
      </>
    ),
  ],
  timer: [
    EMBER,
    () => (
      <>
        <Fire x={100} y={56} s={1.02} />
        <rect x="38" y="108" width="124" height="46" rx="14" fill="#070f28" />
        <text x="100" y="142" textAnchor="middle" fill="#ffc648" style={big(34)}>
          15:00
        </text>
      </>
    ),
  ],
};

function Hearts({ count }: { count: string }) {
  return (
    <>
      <path d={HEART} transform="translate(40 52) rotate(-16) scale(0.62)" fill="#ff6f63" />
      <path d={HEART} transform="translate(164 44) rotate(14) scale(0.76)" fill="#ff6f63" />
      <path d={HEART} transform="translate(156 134) rotate(-10) scale(0.5)" fill="#ff6f63" />
      <path d={HEART} transform="translate(100 88) scale(1.9)" fill="#e8492e" />
      <text x="100" y="100" textAnchor="middle" fill="#fff" style={big(38)}>
        {count}
      </text>
    </>
  );
}

/** What is on the screen for one clip. The same picture fills a small card and the tall phone. */
export default function ClipArt({ id, className }: { id: ClipArtId; className?: string }) {
  const [behind, draw] = ART[id];
  return (
    <Picture behind={behind} className={className}>
      {draw}
    </Picture>
  );
}
