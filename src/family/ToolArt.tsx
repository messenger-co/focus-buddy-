import type { ScreenTool } from "../research/store";
import type { ReactNode } from "react";
import Picture, { Shade, type Url } from "../ui/scene/Picture";
import { INK, Phone, Rules } from "../ui/scene/parts";
import "./tool-art.css";

const Table = ({ u, y = 104 }: { u: Url; y?: number }) => (
  <>
    <rect x="-400" y={y} width="1000" height="300" fill={u("wood")} />
    <rect x="-400" y={y} width="1000" height="2.6" fill="#fff" fillOpacity="0.36" />
  </>
);

/** A ring of the day on a phone: one arc for each kind of app. */
const ring = [
  { colour: "#4c7bf3", from: 0, share: 0.38 },
  { colour: "#2fc0a4", from: 0.41, share: 0.24 },
  { colour: "#ffa24d", from: 0.68, share: 0.29 },
];
const AppRow = ({ y, colour, w, x = -21 }: { y: number; colour: string; w: number; x?: number }) => (
  <>
    <rect x={x} y={y} width="9" height="9" rx="2.8" fill={colour} />
    <Rules d={`M${x + 15} ${y + 4.5}h${w}`} color="#7f97dc" width={4} />
  </>
);
/** A moon on a dark round plate: the hours of sleep. */
const Moon = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} cy="3" fill={INK} fillOpacity="0.2" />
    <circle r={r} fill="#22387a" />
    <path transform={`scale(${r / 20})`} d="M9.5 5.5A12 12 0 1 1-3.5-11 10 10 0 0 0 9.5 5.5Z" fill="#ffe3a3" />
    <circle cx={r * 0.42} cy={r * -0.42} r={r * 0.08} fill="#fff" />
  </g>
);
const Watch = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} cy="3" fill={INK} fillOpacity="0.2" />
    <rect x={-r * 0.2} y={-r * 1.28} width={r * 0.4} height={r * 0.4} rx={r * 0.1} fill="#8a4f24" />
    <circle r={r} fill={INK} />
    <circle r={r * 0.76} fill="#fff" />
    <path d={`M0 0V${-r * 0.76}A${r * 0.76} ${r * 0.76} 0 0 1 ${r * 0.66} ${r * 0.38}Z`} fill="#ffbf3c" />
    <path className="ta-hand" d={`M0 0 ${r * 0.44} ${r * 0.25}`} stroke={INK} strokeWidth={r * 0.17} strokeLinecap="round" />
    <circle r={r * 0.12} fill={INK} />
  </g>
);

/** On the phone itself: the day by app, a timer for an app, the hours of sleep. */
const wellbeing = (u: Url) => (
  <>
    <Table u={u} />
    <Shade u={u} x={74} y={110} r={42} h={6} />
    <Phone u={u} x={74} y={110} h={104} r={-3}>
      <circle cy="-70" r="16" fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="6.5" />
      <g transform="translate(0 -70) rotate(-90)">
        {ring.map((arc, i) => (
          <circle
            key={arc.colour}
            className="ta-arc"
            style={{ transitionDelay: `${i * 0.1}s` }}
            r="16"
            fill="none"
            stroke={arc.colour}
            strokeWidth="6.5"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${arc.share} 1`}
            strokeDashoffset={-arc.from}
          />
        ))}
      </g>
      <AppRow y={-46} colour="#4c7bf3" w={25} />
      <AppRow y={-33} colour="#2fc0a4" w={18} />
      <AppRow y={-20} colour="#ffa24d" w={21} />
    </Phone>
    <Watch x={138} y={48} r={20} />
    <Moon x={150} y={88} r={16} />
  </>
);

const WEEK = [26, 34, 22, 38, 30, 16, 12];
/** On iPhone and iPad: the week as columns, a limit for an app. */
const screenTime = (u: Url) => (
  <>
    <Table u={u} />
    <Shade u={u} x={92} y={111} r={74} h={6} />
    <rect x="26" y="20" width="118" height="89" rx="10" fill={INK} />
    <rect x="32" y="26" width="106" height="77" rx="5" fill="#f1f5ff" />
    <Rules d="M42 38h38" color="#9db4e4" width={5} />
    <path d="M42 92h86" stroke="#c3cfe8" strokeWidth="2" />
    {WEEK.map((h, i) => (
      <rect key={i} className="ta-bar" style={{ transitionDelay: `${i * 0.05}s` }} x={43 + i * 12.4} y={91 - h} width="8" height={h} rx="2.5" fill={i > 4 ? "#2fc0a4" : "#4c7bf3"} />
    ))}
    <Shade u={u} x={157} y={111} r={24} h={5} />
    <Phone u={u} x={157} y={111} h={72} r={4}>
      <g transform="translate(0 -42)">
        <path d="M-9-13H9c0 8-6 9-6 13s6 5 6 13H-9c0-8 6-9 6-13s-6-5-6-13Z" fill="#fff" fillOpacity="0.92" />
        <path d="M-6-7H6C5-3 2-2 1 1h-2C-2-2-5-3-6-7ZM-7 12c1-4 4-5 7-5s6 1 7 5Z" fill="#ffb42a" />
      </g>
      <Rules d="M-10-14h20" color="#7f97dc" width={4} />
    </Phone>
  </>
);

/** The parent's phone and the child's phone, on one thread: how long, how much, until when. */
const familyLink = (u: Url) => (
  <>
    <Table u={u} />
    <path className="ta-thread" d="M66 44C88 12 118 14 137 52" fill="none" stroke="#ffb42a" strokeWidth="5" strokeLinecap="round" pathLength={1} />
    <Shade u={u} x={54} y={111} r={34} h={6} />
    <Phone u={u} x={54} y={111} h={92} r={-4}>
      <circle cx="0" cy="-68" r="8" fill="#ffd9b8" />
      <path d="M-14-47c1-9 7-12 14-12s13 3 14 12Z" fill="#ffd9b8" />
      <Rules d="M-15-34h30" color="#fff" width={5} />
      <Rules d="M-15-34h19" color="#ffb42a" width={5} />
      <Rules d="M-15-22h20" color="#7f97dc" width={4.4} />
    </Phone>
    <Shade u={u} x={146} y={111} r={26} h={5} />
    <Phone u={u} x={146} y={111} h={68} r={5}>
      <circle cx="0" cy="-49" r="6" fill="#ffd9b8" />
      <path d="M-10-33c1-7 5-9 10-9s9 2 10 9Z" fill="#ffd9b8" />
      <Rules d="M-10-22h20" color="#fff" width={4.4} />
      <Rules d="M-10-22h13" color="#ffb42a" width={4.4} />
    </Phone>
    <Watch x={102} y={42} r={17} />
  </>
);

/** Several devices behind one shield. */
const qustodio = (u: Url) => (
  <>
    <Table u={u} />
    <Shade u={u} x={76} y={111} r={70} h={6} />
    <rect x="26" y="26" width="100" height="70" rx="8" fill={INK} />
    <rect x="32" y="32" width="88" height="58" rx="4" fill="#f1f5ff" />
    <Rules d="M42 45h34" color="#9db4e4" width={5} />
    <rect x="42" y="57" width="60" height="7" rx="3.5" fill="#d7e1f8" />
    <rect className="ta-bar" x="42" y="57" width="42" height="7" rx="3.5" fill="#e2572f" />
    <rect x="42" y="71" width="60" height="7" rx="3.5" fill="#d7e1f8" />
    <rect className="ta-bar" x="42" y="71" width="24" height="7" rx="3.5" fill="#2fc0a4" />
    <path d="M12 96h128l-6 9a5 5 0 0 1-4 2H22a5 5 0 0 1-4-2Z" fill={u("steel")} />
    <Phone u={u} x={172} y={111} h={58} r={5} />
    <g className="ta-shield">
      <path d="M146 24c8 6 17 9 27 9 1 29-7 47-27 59-20-12-28-30-27-59 10 0 19-3 27-9Z" fill={INK} fillOpacity="0.24" transform="translate(-2 5)" />
      <path d="M146 24c8 6 17 9 27 9 1 29-7 47-27 59-20-12-28-30-27-59 10 0 19-3 27-9Z" fill="#c63d24" />
      <path d="M146 24c8 6 17 9 27 9 1 29-7 47-27 59Z" fill="#fff" fillOpacity="0.16" />
      <circle cx="146" cy="55" r="14" fill="#fff" />
      <path d="M146 55v-8M146 55l6 4" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
    </g>
  </>
);

const ART: Record<ScreenTool, { behind: string; draw: (u: Url) => ReactNode }> = {
  digitalWellbeing: { behind: "linear-gradient(170deg, #e4f8ec, #8bd3ae)", draw: wellbeing },
  screenTime: { behind: "linear-gradient(170deg, #eaf1ff, #a9c0f4)", draw: screenTime },
  familyLink: { behind: "linear-gradient(170deg, #ffece3, #f5a98f)", draw: familyLink },
  qustodio: { behind: "linear-gradient(170deg, #fff1cb, #ffc956)", draw: qustodio },
};

/** What each screen-time tool does, drawn as things. No maker's screen is copied. */
export default function ToolArt({ tool }: { tool: ScreenTool }) {
  const { behind, draw } = ART[tool];
  return (
    <Picture behind={behind} view="0 0 200 124" className="ta">
      {draw}
    </Picture>
  );
}
