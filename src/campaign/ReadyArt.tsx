import type { CSSProperties } from "react";
import Picture, { Shade, type Url } from "../ui/scene/Picture";
import { INK, lines, Pencil, Rules, Sheet } from "../ui/scene/parts";
import "./ready-art.css";

const VIEW = "0 0 320 180";
const step = (i: number) => ({ "--i": i }) as CSSProperties;

/** One notice on the phone's screen: the colour of the app it comes from. */
const NOTICES = ["#f0613f", "#2f7be6", "#ffb92e"] as const;

/** What flies out of the phone: a message, a video, a heart. Each comes from the phone and goes back into it. */
const PINGS = [
  { x: 82, y: 62, tx: 66, ty: 26 },
  { x: 70, y: 122, tx: 78, ty: -26 },
  { x: 244, y: 124, tx: -76, ty: -26 },
] as const;

function Ping({ i }: { i: number }) {
  if (i === 0)
    return (
      <>
        <path d="M-27-19h54a9 9 0 0 1 9 9v18a9 9 0 0 1-9 9H-4l-13 11 1-11h-11a9 9 0 0 1-9-9v-18a9 9 0 0 1 9-9Z" fill="#fff" />
        <g fill="#0a7a5b">
          <circle cx="-14" r="4.400" />
          <circle r="4.400" />
          <circle cx="14" r="4.400" />
        </g>
      </>
    );
  if (i === 1)
    return (
      <>
        <rect x="-27" y="-20" width="54" height="40" rx="12" fill="#2f7be6" />
        <path d="M-7-10 12 0-7 10Z" fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      </>
    );
  return (
    <>
      <circle r="23" fill="#f0613f" />
      <path d="M0 11C-9 5-12 1-12-4a6.500 6.500 0 0 1 12-3.500A6.500 6.500 0 0 1 12-4c0 5-3 9-12 15Z" fill="#fff" />
    </>
  );
}

/** The phone on the evening it is left alone: its notices go in, its screen goes dark, the bell stops. */
const quiet = (u: Url) => (
  <g className="ry-still">
    <Shade u={u} x={160} y={164} r={70} h={11} />
    <g className="ry-phone">
      <rect x="121" y="17" width="78" height="146" rx="16" fill={INK} fillOpacity="0.24" transform="translate(0 6)" />
      <rect x="121" y="15" width="78" height="146" rx="16" fill={INK} />
      <rect x="126" y="21" width="68" height="134" rx="11" fill="#dcebff" />
      <rect className="ry-night" x="126" y="21" width="68" height="134" rx="11" fill={u("screen")} />
      <rect x="147" y="25" width="26" height="6" rx="3" fill={INK} />
      {NOTICES.map((colour, i) => (
        <g key={colour} className="ry-notice" style={step(i)}>
          <rect x="131" y={44 + i * 30} width="58" height="25" rx="7" fill="#fff" />
          <rect x="135.500" y={49 + i * 30} width="15" height="15" rx="4.500" fill={colour} />
          <Rules d={lines(156, 53.5 + i * 30, [[26, 16], [22, 26], [27, 18]][i], 7)} width={3.6} />
        </g>
      ))}
      <g className="ry-rest">
        <path d="M172 76a16.500 16.500 0 1 1-17.500-19.500A13.500 13.500 0 0 0 172 76Z" fill="#ffe3a3" />
        <g fill="#fff">
          <circle cx="141" cy="58" r="1.600" />
          <circle cx="178" cy="52" r="1.300" />
          <circle cx="180" cy="96" r="1.500" />
        </g>
        <Rules d="M146 112h28M152 121h16" color="#8fa6de" width={4} />
      </g>
    </g>
    {PINGS.map((p, i) => (
      <g key={p.x} transform={`translate(${p.x} ${p.y})`}>
        <g className="ry-ping" style={{ "--i": i, "--tx": `${p.tx}px`, "--ty": `${p.ty}px` } as CSSProperties}>
          <g className="ry-bob" style={step(i)}>
            <g transform="translate(0 5)" opacity="0.18" fill={INK}>
              <ellipse cy="20" rx="24" ry="5" />
            </g>
            <Ping i={i} />
          </g>
        </g>
      </g>
    ))}
    <g transform="translate(244 58)">
      <g className="ry-rings" fill="none" stroke="#0a7a5b" strokeWidth="4.500" strokeLinecap="round">
        <path d="M-32-12a26 26 0 0 0-3 22M32-12a26 26 0 0 1 3 22" />
      </g>
      <g className="ry-bell">
        <path d="M-7 20a7.500 7.500 0 0 0 14 0Z" fill="#b8730c" />
        <path d="M0-25c-3 0-5 2-5 5-9 2-14 9-14 19 0 9-2 12-6 16-2 2-1 5 2 5h46c3 0 4-3 2-5-4-4-6-7-6-16 0-10-5-17-14-19 0-3-2-5-5-5Z" fill={u("gold")} />
        <path d="M8-13c4 3 5 7 5 13" fill="none" stroke="#fff4cf" strokeWidth="4" strokeLinecap="round" />
      </g>
      <path className="ry-slash" d="M-25 25 25-27" pathLength={1} fill="none" stroke="#e6f8ee" strokeWidth="13" strokeLinecap="round" />
      <path className="ry-slash" d="M-25 25 25-27" pathLength={1} fill="none" stroke="#e24a30" strokeWidth="6" strokeLinecap="round" />
    </g>
  </g>
);

const STACK = [
  { x: 92, y: 124, w: 84, h: 18, fill: "#e2572f", band: "#ffb8a0" },
  { x: 98, y: 107, w: 74, h: 17, fill: "#2f7be6", band: "#bcd6ff" },
  { x: 94, y: 92, w: 78, h: 15, fill: "#ffb92e", band: "#fff0c4" },
] as const;

/** The desk before the evening's homework: places drawn for the paper things, which the things then fill. */
const paper = (u: Url) => (
  <>
    <rect x="-300" y="142" width="920" height="120" fill={u("wood")} />
    <rect x="-300" y="142" width="920" height="4" fill="#f2c48b" />
    <path d="M252 46 118 142h180Z" fill="#fff3c4" fillOpacity="0.5" />
    <ellipse cx="196" cy="148" rx="112" ry="13" fill="#ffe9a8" fillOpacity="0.75" />
    <g>
      <Shade u={u} x={288} y={150} r={26} h={6} />
      <path d="M270 148a18 9 0 0 1 36 0Z" fill="#0b4b3c" />
      <path d="M288 144 300 86 262 44" fill="none" stroke="#0a6b51" strokeWidth="6.500" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="300" cy="86" r="5.500" fill="#0b4b3c" />
      <path d="M276 34 238 56c-3-13 3-25 14-30 9-4 19-1 24 8Z" fill="#0a7a5b" />
      <path d="M267 28c5 1 8 3 9 6l-14 8Z" fill="#49c295" />
      <path d="M241 55c1 7 10 6 14 1s7-9 4-11Z" fill="#fff6cf" />
    </g>
    <g className="ry-place" fill="#fff" fillOpacity="0.28" stroke="#0a7a5b" strokeOpacity="0.5" strokeWidth="2.200" strokeDasharray="6 5.500" strokeLinecap="round">
      <rect x="92" y="93" width="84" height="49" rx="6" />
      <rect x="190" y="112" width="58" height="30" rx="5" />
    </g>
    <g className="ry-away">
      <Shade u={u} x={49} y={150} r={30} h={6} />
      <rect x="29" y="78" width="40" height="70" rx="9" fill={INK} />
      <rect x="32.500" y="82" width="33" height="62" rx="6" fill="#dcebff" />
      <rect x="36" y="88" width="26" height="9" rx="4.500" fill="#fff" />
      <circle cx="41.500" cy="92.500" r="2.400" fill="none" stroke="#5d74ad" strokeWidth="1.600" />
      <Rules d={lines(38, 105, [21, 15, 21, 12], 9)} color="#9db4e4" width={4} />
    </g>
    <g className="ry-put" style={step(0)}>
      <Shade u={u} x={134} y={144} r={52} h={6} />
    </g>
    {STACK.map((b, i) => (
      <g key={b.y} className="ry-put" style={step(i)}>
        <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="4.500" fill={b.fill} />
        <rect x={b.x + b.w - 9} y={b.y + 3} width="9" height={b.h - 6} fill="#fffaf0" />
        <path d={`M${b.x + 12} ${b.y}v${b.h}M${b.x + 19} ${b.y}v${b.h}`} stroke={b.band} strokeWidth="3" />
      </g>
    ))}
    <g className="ry-put" style={step(3)}>
      <Sheet u={u} x={218} y={128} w={62} h={28} r={-2}>
        <Rules d={lines(-23, -6, [44, 34, 40], 7)} width={3.2} />
      </Sheet>
    </g>
    <g className="ry-put" style={step(4)}>
      <Pencil x={214} y={137} r={66} len={48} color="#e2572f" />
    </g>
  </>
);

const ART = {
  quiet: { behind: "linear-gradient(168deg, #e6f8ee, #9adcbd)", draw: quiet },
  paper: { behind: "linear-gradient(168deg, #f2fbe9, #b4e3c4)", draw: paper },
} as const;

export type ReadyId = keyof typeof ART;

/**
 * The two things to do before the 24 hours, drawn as they are now and as they
 * will be: the picture changes when the line under it is ticked (`.ui-pick[data-on]`).
 */
export default function ReadyArt({ id }: { id: ReadyId }) {
  const { behind, draw } = ART[id];
  return (
    <Picture behind={behind} view={VIEW} className="ry">
      {draw}
    </Picture>
  );
}
