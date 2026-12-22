import type { CSSProperties, ReactNode } from "react";
import Picture, { Shade, type Url } from "../ui/scene/Picture";
import { Book, INK, lines, Rules, Sheet } from "../ui/scene/parts";
import { RULES_NO, RULES_YES } from "./familyText";
import "./rule-art.css";

/** The table or the floor of a room, running on past the picture. */
const Table = ({ u, y, fill }: { u: Url; y: number; fill?: string }) => (
  <>
    <rect x="-400" y={y} width="1000" height="400" fill={fill ?? u("wood")} />
    <rect x="-400" y={y} width="1000" height="3.5" fill="#fff" fillOpacity="0.32" />
  </>
);

/** A phone standing on the point x, y: from the front its screen, from behind its camera. */
function Phone({ u, x, y, h = 60, r = 0, back, children }: { u: Url; x: number; y: number; h?: number; r?: number; back?: string; children?: ReactNode }) {
  const w = h * 0.54;
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x={-w / 2} y={-h} width={w} height={h} rx={h * 0.13} fill={back ?? INK} />
      {back ? (
        <>
          <path d={`M${w * 0.12} ${-h}h${w * 0.38 - h * 0.13}a${h * 0.13} ${h * 0.13} 0 0 1 ${h * 0.13} ${h * 0.13}V${-h * 0.3}Z`} fill="#fff" fillOpacity="0.18" />
          <rect x={-w * 0.36} y={-h * 0.92} width={w * 0.36} height={w * 0.36} rx={w * 0.11} fill={INK} fillOpacity="0.55" />
          <circle cx={-w * 0.18} cy={-h * 0.92 + w * 0.18} r={w * 0.09} fill="#a9c2ff" />
        </>
      ) : (
        <rect x={-w / 2 + h * 0.055} y={-h * 0.93} width={w - h * 0.11} height={h * 0.86} rx={h * 0.085} fill={u("screen")} />
      )}
      {children}
    </g>
  );
}

/** A bowl whose rim is at x, y. */
const Bowl = ({ x, y, w, food, band }: { x: number; y: number; w: number; food: string; band: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M${-w} 0c0 ${w * 0.62} ${w * 0.38} ${w * 0.86} ${w * 0.62} ${w * 0.88}h${w * 0.76}c${w * 0.24}-${w * 0.02} ${w * 0.62}-${w * 0.26} ${w * 0.62}-${w * 0.88}Z`} fill="#fff" />
    <path d={`M${-w * 0.95} ${w * 0.26}h${w * 1.9}l${-w * 0.1} ${w * 0.17}h${-w * 1.7}Z`} fill={band} />
    <ellipse rx={w} ry={w * 0.27} fill="#e4ebfb" />
    <ellipse rx={w * 0.84} ry={w * 0.2} fill={food} />
  </g>
);

const Steam = ({ x, y, n }: { x: number; y: number; n: number }) => (
  <path
    className="ru-steam"
    style={{ "--n": n } as CSSProperties}
    d={`M${x} ${y}c-6-7 6-11 0-19s6-10 1-16`}
    fill="none"
    stroke="#fff"
    strokeOpacity="0.85"
    strokeWidth="3.6"
    strokeLinecap="round"
  />
);

/** Studying: the book in the lamplight, the phone put away in the drawer. */
const study = (u: Url) => (
  <>
    <Table u={u} y={84} />
    <rect x="-400" y="95" width="1000" height="300" fill="#8a5226" />
    <rect x="-400" y="95" width="1000" height="5" fill="#5d3313" />
    <path d="M136 26 40 84h122Z" fill="#fffbe3" fillOpacity="0.75" className="ru-beam" />
    <ellipse cx="98" cy="87" rx="62" ry="7" fill="#fff0b8" fillOpacity="0.85" className="ru-beam" />
    <g transform="translate(94 40) scale(.65)">
      <Book u={u} x={0} y={0}>
        <Rules d={lines(-56, 17, [42, 48, 36, 44], 11) + lines(16, 17, [44, 36, 46], 11)} width={4.6} />
      </Book>
    </g>
    <Shade u={u} x={170} y={89} r={20} h={5} />
    <path d="M155 88a15 8 0 0 1 30 0Z" fill="#8f2a17" />
    <path d="M170 84 182 47 148 18" fill="none" stroke="#c63d24" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="182" cy="47" r="5" fill="#8f2a17" />
    <path d="M161 9 125 30c-3-12 3-23 13-28 8-4 18-1 23 7Z" fill="#d9482c" />
    <path d="M128 29c1 7 10 6 14 0s6-8 3-10Z" fill="#fff6cf" />
    <path d="M40 98h112l10 15H30Z" fill="#3a1d08" />
    <g className="ru-stow">
      <path d="M72 100h40a5 5 0 0 1 5 4l3 16H64l3-16a5 5 0 0 1 5-4Z" fill="#4a6bd0" />
      <path d="M77 103h11a2 2 0 0 1 2 2.3l-.6 3.7a2 2 0 0 1-2 1.7H76a2 2 0 0 1-2-2.3l.8-3.7A2 2 0 0 1 77 103Z" fill={INK} fillOpacity="0.7" />
    </g>
    <path d="M26 112h140v40H26Z" fill="#cf9455" />
    <path d="M26 112h140v4.5H26Z" fill="#fff" fillOpacity="0.34" />
    <rect x="84" y="121" width="24" height="7" rx="3.5" fill="#ffe08a" />
  </>
);

/** Dinner: everyone's bowls on the tray, the phones left in the basket. */
const dinner = (u: Url) => (
  <>
    <Table u={u} y={86} />
    <ellipse cx="78" cy="106" rx="72" ry="19" fill={INK} fillOpacity="0.2" transform="translate(0 5)" />
    <ellipse cx="78" cy="106" rx="72" ry="18" fill="#c9862f" />
    <ellipse cx="78" cy="103" rx="69" ry="16" fill="#f5c469" />
    <Bowl x={80} y={83} w={21} food="#8ecb63" band="#0a7a5b" />
    <Bowl x={39} y={92} w={16} food="#fff8e8" band="#2554d8" />
    <Bowl x={119} y={92} w={16} food="#fff8e8" band="#2554d8" />
    <path d="M23 92c4-9 12-11 17-11s12 3 15 11Z" fill="#fff8e8" />
    <path d="M103 92c4-9 12-11 17-11s12 3 15 11Z" fill="#fff8e8" />
    <Bowl x={79} y={103} w={15} food="#f0813f" band="#c63d24" />
    <path d="m128 74 22 30M122 75l22 31" stroke="#8a4f24" strokeWidth="3" strokeLinecap="round" />
    <Steam x={70} y={74} n={0} />
    <Steam x={88} y={72} n={1} />
    <Shade u={u} x={176} y={104} r={26} h={6} />
    <Phone u={u} x={168} y={92} h={46} r={-8} back="#35539f" />
    <Phone u={u} x={185} y={92} h={44} r={9} back="#c63d24" />
    <path d="M151 70h50l-6 31a5 5 0 0 1-5 4h-28a5 5 0 0 1-5-4Z" fill="#b06a30" />
    <path d="M153 80h46M155 90h42M164 70l3 35M176 70v35M188 70l-3 35" stroke="#e2a566" strokeWidth="2.6" />
    <path d="M149 67h54v6h-54Z" fill="#8a4f24" />
  </>
);

/** Watching short videos: the sand runs out, and that is the end of it. */
const enough = (u: Url) => (
  <>
    <Table u={u} y={110} />
    <Shade u={u} x={134} y={114} r={34} h={7} />
    <Phone u={u} x={134} y={113} h={96} r={5}>
      <rect x="-16" y="-80" width="32" height="38" rx="6" fill="#ff8a6f" />
      <path d="M-5-68 8-61-5-54Z" fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      <rect className="ru-next" x="-16" y="-37" width="32" height="24" rx="6" fill="#5d78c2" />
    </Phone>
    <Shade u={u} x={70} y={114} r={34} h={7} />
    <path d="M50 28h42c0 24-15 28-15 40s15 17 15 40H50c0-23 15-28 15-40S50 52 50 28Z" fill="#fff" fillOpacity="0.62" />
    <path d="M57 46h28c-3 10-10 14-11 20h-6c-1-6-8-10-11-20Z" fill={u("gold")} />
    <path className="ru-sand" d="M71 66v34" stroke="#ffbf3c" strokeWidth="3.5" strokeDasharray="4 3" />
    <path d="M54 107c2-12 11-18 17-18s15 6 17 18Z" fill={u("gold")} />
    <path d="M56 33c1 12 5 17 9 22M59 100c1-9 3-13 6-17" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    <rect x="42" y="18" width="58" height="11" rx="5" fill="#a4683a" />
    <rect x="42" y="106" width="58" height="11" rx="5" fill="#a4683a" />
    <path d="M47 20.5h48M47 108.5h48" stroke="#e2a566" strokeWidth="3" strokeLinecap="round" />
  </>
);

/** Bedtime: the moon in the window, the bed made, the phone charging far away on the shelf. */
const bedtime = (u: Url) => (
  <>
    <Table u={u} y={118} fill="#22387a" />
    <rect x="58" y="12" width="58" height="52" rx="6" fill="#0c1a44" />
    <circle cx="95" cy="32" r="21" fill={u("sun")} fillOpacity="0.7" />
    <path d="M102 36a12 12 0 1 1-13-15 10 10 0 0 0 13 15Z" fill="#ffe9a8" />
    <g fill="#fff" className="ru-stars">
      <circle cx="70" cy="24" r="1.7" />
      <circle cx="78" cy="45" r="1.4" />
      <circle cx="109" cy="52" r="1.5" />
    </g>
    <path d="M58 12h58v52H58ZM87 12v52M58 38h58" fill="none" stroke="#a9bdf3" strokeWidth="4.5" strokeLinejoin="round" />
    <rect x="52" y="63" width="70" height="7" rx="3" fill="#a9bdf3" />
    <rect x="8" y="78" width="38" height="6" rx="3" fill="#a4683a" />
    <Phone u={u} x={27} y={78} h={34} />
    <circle className="ru-stars" cx="27" cy="52" r="2.6" fill="#4be39a" />
    <path d="M32 78c2 18 0 28-6 40" fill="none" stroke="#7f97dc" strokeWidth="2.4" />
    <rect x="183" y="58" width="11" height="68" rx="5" fill="#8a4f24" />
    <rect x="58" y="96" width="130" height="22" rx="8" fill="#e4ebfb" />
    <path d="M64 116h9v12h-9ZM176 116h9v12h-9Z" fill="#6b3a18" />
    <rect x="144" y="80" width="40" height="22" rx="10" fill="#fff" />
    <path d="M54 92c26-9 62-10 96-2v28a6 6 0 0 1-6 6H60a6 6 0 0 1-6-6Z" fill="#4c7bf3" />
    <path d="M136 87.5c5 .7 10 1.5 14 2.5v28a6 6 0 0 1-6 6h-8Z" fill="#bcd0ff" />
    <path className="ru-breathe" d="M66 104c18-6 40-7 60-4" fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="4" strokeLinecap="round" />
  </>
);

/** Personal details stay behind the shield. */
const safe = (u: Url) => (
  <>
    <Table u={u} y={112} />
    <Shade u={u} x={80} y={115} r={52} h={7} />
    <Sheet u={u} x={78} y={72} w={104} h={72} r={-7}>
      <rect x="-52" y="-36" width="104" height="15" rx="5" fill="#2554d8" />
      <circle cx="-31" cy="-4" r="9" fill="#9db4e4" />
      <path d="M-46 21c1-11 7-15 15-15s14 4 15 15Z" fill="#9db4e4" />
      <Rules d={lines(-6, -6, [44, 36, 26], 12)} width={5} />
    </Sheet>
    <g className="ru-guard">
      <path d="M142 26c10 8 22 11 34 11 1 36-9 60-34 74-25-14-35-38-34-74 12 0 24-3 34-11Z" fill={INK} fillOpacity="0.24" transform="translate(-3 6)" />
      <path d="M142 26c10 8 22 11 34 11 1 36-9 60-34 74-25-14-35-38-34-74 12 0 24-3 34-11Z" fill={u("leaf")} />
      <path d="M142 26c10 8 22 11 34 11 1 36-9 60-34 74Z" fill="#fff" fillOpacity="0.14" />
      <path d="M131 66v-7a11 11 0 0 1 22 0v7" fill="none" stroke="#fff" strokeWidth="5.5" />
      <rect x="125" y="64" width="34" height="27" rx="6" fill={u("gold")} />
      <circle cx="142" cy="75" r="4" fill={INK} />
      <path d="M142 76v7" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
    </g>
  </>
);

const BLOCKS = ["#2554d8", "#2554d8", "#12a594", "#2554d8", "#ffbf3c", "#12a594", "#2554d8", "#2554d8", "#ffbf3c", "#12a594", "#2554d8", "#ffbf3c", "#12a594", "#ff8a6f", "#ff8a6f"];
/** The week on the wall: a place for study, for play and for the phone. */
const plan = (u: Url) => (
  <>
    <Table u={u} y={122} />
    <Sheet u={u} x={78} y={66} w={118} h={92}>
      <path d="M-59-41a5 5 0 0 1 5-5H54a5 5 0 0 1 5 5v14H-59Z" fill="#c63d24" />
      <path d="M-34-52v12M0-52v12M34-52v12" stroke="#e4ebfb" strokeWidth="5" strokeLinecap="round" />
      {BLOCKS.map((colour, i) => (
        <rect key={i} className="ru-block" style={{ "--n": i } as CSSProperties} x={-51 + (i % 5) * 21} y={-19 + Math.floor(i / 5) * 20} width="17" height="15" rx="4" fill={colour} />
      ))}
    </Sheet>
    <circle cx="168" cy="54" r="27" fill={INK} fillOpacity="0.2" transform="translate(-2 5)" />
    <circle cx="168" cy="54" r="27" fill="#fff" stroke={INK} strokeWidth="6" />
    <path d="M168 35v4M168 69v4M149 54h4M183 54h4" stroke="#9db0dc" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M168 54v-9" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
    <path className="ru-hand" d="M168 54 180 47" stroke="#c63d24" strokeWidth="3.6" strokeLinecap="round" />
    <circle cx="168" cy="54" r="3.4" fill={INK} />
  </>
);

/** Going online for one thing: the question first, then the search. */
const purpose = (u: Url) => (
  <>
    <Table u={u} y={106} />
    <Shade u={u} x={84} y={112} r={76} h={8} />
    <rect x="28" y="22" width="112" height="80" rx="9" fill={INK} />
    <rect x="34" y="28" width="100" height="68" rx="5" fill="#f1f5ff" />
    <rect x="42" y="36" width="84" height="17" rx="8.5" fill="#fff" stroke="#9db4e4" strokeWidth="2" />
    <circle cx="53" cy="44" r="3.8" fill="none" stroke="#2554d8" strokeWidth="2.6" />
    <path d="m56 47 3 3" stroke="#2554d8" strokeWidth="2.8" strokeLinecap="round" />
    <path className="ru-type" d="M64 44.5h48" pathLength={1} stroke={INK} strokeWidth="4" strokeLinecap="round" />
    <rect x="42" y="61" width="26" height="25" rx="5" fill="#8fd6b4" />
    <path d="M44 84 53 71l6 7 4-4 5 6v4a2 2 0 0 1-2 2H44Z" fill="#0a7a5b" />
    <Rules d={lines(76, 66, [48, 40, 30], 9)} width={4.4} />
    <path d="M14 100h140l-7 10a5 5 0 0 1-4 2H25a5 5 0 0 1-4-2Z" fill={u("steel")} />
    <g className="ru-note">
      <Sheet u={u} x={170} y={78} w={46} h={48} r={7} fill="#ffd873">
        <circle r="14" fill="none" stroke="#c63d24" strokeWidth="5" />
        <circle r="4.5" fill="#c63d24" />
      </Sheet>
    </g>
  </>
);

/** Outside: a book on the grass, a ball, a kite in the wind. */
const outside = (u: Url) => (
  <>
    <circle cx="36" cy="30" r="40" fill={u("sun")} />
    <circle cx="36" cy="30" r="13" fill="#ffe08a" />
    <path d="M-400 96c60-6 90-34 150-34s80 26 140 26 70-30 130-32 80 24 140 26 80-28 140-26 70 30 130 34v120H-400Z" fill="#8fd6b4" />
    <Table u={u} y={92} fill="#3fae7d" />
    <g className="ru-kite">
      <path d="M150 12 172 38 146 62 130 32Z" fill={u("red")} />
      <path d="M150 12 146 62M130 32l42 6" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.2" />
      <path d="M146 62c-6 8 5 12-2 20s-4 10-10 14" fill="none" stroke="#c63d24" strokeWidth="2.8" strokeLinecap="round" />
    </g>
    <Shade u={u} x={64} y={113} r={46} h={6} />
    <g transform="translate(64 78) scale(.56)">
      <Book u={u} x={0} y={0}>
        <Rules d={lines(-56, 17, [42, 48, 36], 13) + lines(16, 17, [44, 36, 46], 13)} width={5} />
      </Book>
    </g>
    <Shade u={u} x={150} y={122} r={24} h={5} />
    <g className="ru-ball">
      <circle cx="150" cy="104" r="19" fill="#fff" />
      <path d="m150 95 8.5 6-3.2 10h-10.6l-3.2-10Z" fill={INK} />
      <path d="M150 95v-9.5M158.5 101l9-3M155.3 111l5.5 7.5M144.7 111l-5.5 7.5M141.5 101l-9-3" stroke={INK} strokeWidth="2.6" />
      <path d="M169 104a19 19 0 0 1-38 0 24 24 0 0 0 38 0Z" fill="#14264d" fillOpacity="0.16" />
    </g>
  </>
);

/** Talking over tea. */
const talk = (u: Url) => (
  <>
    <Table u={u} y={100} />
    <g className="ru-say" style={{ "--n": 0 } as CSSProperties}>
      <path d="M22 14h62a9 9 0 0 1 9 9v20a9 9 0 0 1-9 9H54L41 64l1-12H22a9 9 0 0 1-9-9V23a9 9 0 0 1 9-9Z" fill="#fff" />
      <Rules d="M26 27h50M26 39h34" color="#9db4e4" width={5} />
    </g>
    <g className="ru-say" style={{ "--n": 1 } as CSSProperties}>
      <path d="M116 24h62a9 9 0 0 1 9 9v18a9 9 0 0 1-9 9h-20l1 12-13-12h-30a9 9 0 0 1-9-9V33a9 9 0 0 1 9-9Z" fill="#ffd873" />
      <Rules d="M120 37h50M120 48h30" color="#8f4f0a" width={5} />
    </g>
    <Shade u={u} x={100} y={118} r={34} h={6} />
    <path d="M126 92c14-8 16 14 0 17" fill="none" stroke="#2554d8" strokeWidth="6" />
    <path d="M75 95c-10 0-12-10-19-13l4-5c10 3 12 9 18 10Z" fill="#4c7bf3" />
    <path d="M73 98c0-13 12-20 27-20s27 7 27 20-9 20-14 20H87c-5 0-14-7-14-20Z" fill={u("cover")} />
    <path d="M84 79c4-6 28-6 32 0Z" fill="#1c3f9e" />
    <circle cx="100" cy="72" r="4.5" fill="#ffbf3c" />
    <path d="M104 86c8 1 13 5 14 11" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="4" strokeLinecap="round" />
    <Bowl x={40} y={104} w={14} food="#d79a3a" band="#c63d24" />
    <Bowl x={160} y={104} w={14} food="#d79a3a" band="#c63d24" />
  </>
);

/** The parents' phones are in the box first; the student's follows. */
const together = (u: Url) => (
  <>
    <Table u={u} y={112} />
    <Shade u={u} x={100} y={120} r={82} h={9} />
    <path d="M30 70h140v20H30Z" fill="#6b3a18" />
    <Phone u={u} x={58} y={108} h={72} back="#35539f" />
    <Phone u={u} x={100} y={108} h={76} back="#0a7a5b" />
    <g className="ru-last">
      <Phone u={u} x={142} y={104} h={58} back="#ffa51f" />
    </g>
    <path d="M24 78h152l-5 38a6 6 0 0 1-6 5H35a6 6 0 0 1-6-5Z" fill="#c98a4c" />
    <path d="M24 78h152l-1 6H25Z" fill="#fff" fillOpacity="0.32" />
    <path d="M100 109c-9-6-13-10-13-15.5a6.8 6.8 0 0 1 13-3 6.8 6.8 0 0 1 13 3c0 5.5-4 9.5-13 15.5Z" fill="#8a4f24" fillOpacity="0.6" />
  </>
);

const ART: readonly { behind: string; draw: (u: Url) => ReactNode }[] = [
  { behind: "linear-gradient(170deg, #fff4da, #ffcf87)", draw: study },
  { behind: "linear-gradient(170deg, #ffe9df, #f4a88c)", draw: dinner },
  { behind: "linear-gradient(170deg, #eaf1ff, #a9c0f4)", draw: enough },
  { behind: "linear-gradient(170deg, #4463ba, #1a2d6b)", draw: bedtime },
  { behind: "linear-gradient(170deg, #e4f8ec, #8fd6b4)", draw: safe },
  { behind: "linear-gradient(170deg, #fff4da, #ffcf7d)", draw: plan },
  { behind: "linear-gradient(170deg, #eaf1ff, #a9c0f4)", draw: purpose },
  { behind: "linear-gradient(180deg, #a9dcff, #eefaf0)", draw: outside },
  { behind: "linear-gradient(170deg, #ffe9df, #f4a88c)", draw: talk },
  { behind: "linear-gradient(170deg, #fff4da, #f7c27c)", draw: together },
];
const RULES = [...RULES_NO, ...RULES_YES];

/** The room in which this Family Digital Rule is kept: one small lit picture for each of the ten. */
export default function RuleArt({ rule }: { rule: string }) {
  const { behind, draw } = ART[Math.max(0, RULES.indexOf(rule))];
  return (
    <Picture behind={behind} view="0 0 200 134" className="ru">
      {draw}
    </Picture>
  );
}
