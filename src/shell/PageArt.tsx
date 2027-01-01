import type { CSSProperties, ReactNode } from "react";
import Picture, { Shade, type Url } from "../ui/scene/Picture";
import { INK, lines, Rules } from "../ui/scene/parts";
import { CARE_PATH } from "../care/care";
import { CASE_PATH } from "../case/path";
import { DOORS_PATH } from "../doors/doors";
import { NIGHT_FEED_PATH } from "../feed/paths";
import { CLASS_SCAN_PATH } from "../research/paths";
import { MANAGE_PATH } from "../site/line";
import { BOARD_PATH } from "../streak/paths";
import { TEACHER_PATH } from "../teacher/teacher";
import "./page-art.css";

const at = (i: number) => ({ "--n": i }) as CSSProperties;

/** What lies behind each picture: the colour of the place it stands for. */
const BEHIND: Record<string, string> = {
  "/": "linear-gradient(180deg, #2f4f9f, #1a2f69)",
  "/tap-trung-vang": "linear-gradient(165deg, #ffe39a, #ffb12b)",
  "/popcorn-detox": "linear-gradient(180deg, #e3fbf0, #a9e8cd)",
  "/nghien-cuu": "linear-gradient(165deg, #6a92fb, #2148bd)",
  "/thu-thach": "linear-gradient(165deg, #fff0c4, #ffc24d)",
  "/ba-nha-dong-hanh": "linear-gradient(180deg, #ffe2c2, #f79a70)",
  "/hanh-trinh": "linear-gradient(180deg, #203a80, #0b1738)",
  [BOARD_PATH]: "linear-gradient(180deg, #0d1c42, #26407f)",
  "/thao-luan": "linear-gradient(180deg, #14265c, #335096)",
  "/gioi-thieu-du-an": "linear-gradient(165deg, #edf3ff, #b4cbf9)",
  [MANAGE_PATH]: "linear-gradient(180deg, #12224f, #2c4fa8)",
  [CARE_PATH]: "linear-gradient(180deg, #e4eefe, #bcd3fb)",
  [CASE_PATH]: "linear-gradient(180deg, #16265c, #4b5fa0)",
  [DOORS_PATH]: "linear-gradient(180deg, #14265c, #24407f)",
  [NIGHT_FEED_PATH]: "linear-gradient(180deg, #1c2d6b, #4a2f74)",
  [TEACHER_PATH]: "linear-gradient(180deg, #eaf0ff, #b7caf6)",
  [CLASS_SCAN_PATH]: "linear-gradient(165deg, #ffeab4, #ffbe45)",
};

/** The desk by the window, the lamp on. */
const Desk = (u: Url) => (
  <>
    <rect x="13" y="9" width="46" height="41" rx="4" fill={u("screen")} stroke="#9bb2ea" strokeWidth="3" />
    <g className="pa-moon">
      <circle cx="45" cy="22" r="5.5" fill="#ffeebb" />
    </g>
    <path d="M15 48V38c6-1 7-9 12-9s7 7 11 7 5-5 9-5 5 5 10 6v11Z" fill="#16275c" />
    <path d="M-300 65h800v300h-800Z" fill={u("wood")} />
    <path className="pa-cone" d="M77 33 38 78h66L93 26Z" fill="#ffe08a" fillOpacity="0.5" />
    <Shade u={u} x={62} y={80} r={24} h={4} />
    <path d="M40 78 47 68c5-1.5 11-1.5 16 .5 5-2 11-2 16-.5l7 10c-7-1.5-16-1.5-23 1-7-2.5-16-2.5-23-1Z" fill={u("page")} />
    <path d="M63 68.5V79" stroke={INK} strokeOpacity="0.25" strokeWidth="1.4" />
    <Shade u={u} x={104} y={70} r={12} h={3} />
    <path d="M95 69c0-3 4-4.5 9-4.5s9 1.5 9 4.5Z" fill={INK} />
    <path d="M104 66 111 42 88 22" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="111" cy="42" r="3.4" fill="#6d8ad6" />
    <path d="M74 35c0-12 8-19 17-19 3 0 6 2 6 5 0 6-10 15-20 18Z" fill={u("gold")} />
  </>
);

/** The dial of the 20 minutes. */
const Dial = (u: Url) => (
  <>
    <Shade u={u} x={60} y={83} r={34} h={5} />
    <circle cx="60" cy="45" r="36" fill="#fff" />
    <circle cx="60" cy="45" r="28" fill="none" stroke="#ffe6ae" strokeWidth="6" />
    <circle className="pa-arc" cx="60" cy="45" r="28" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" pathLength={1} />
    <text x="60" y="53" textAnchor="middle" fill={INK} style={{ font: "660 23px var(--f)", letterSpacing: "-0.05em" }}>
      20
    </text>
  </>
);

/** A day outdoors: the sun over the hills and the river. */
const Day = (u: Url) => (
  <>
    <g className="pa-sun">
      <circle cx="86" cy="26" r="26" fill={u("sun")} />
      <circle cx="86" cy="26" r="10.5" fill="#ffd45e" />
    </g>
    <path d="M-90 76c8-22 18-30 30-31 14-1 18 16 28 18 8-14 14-26 26-27 14-1 20 20 30 22 6-14 14-32 28-33 15-1 20 24 32 28 7-8 12-14 20-14 12 0 17 15 28 18 9-6 14-18 26-18 16 0 24 22 40 26v40H-90Z" fill="#55c49e" />
    <path d="M-90 80c30-4 44-18 58-18s20 10 32 11c12-1 18-15 32-15s20 14 32 16c12-2 20-10 32-10s22 9 36 11c14-2 26-9 42-9s26 8 36 10v34H-90Z" fill="#157f5c" />
    <path d="M-90 78c80 4 220 4 300 0v50H-90Z" fill="#74d9bd" />
    <path d="M12 85h22M78 84h20M46 88.5h16" stroke="#eafff6" strokeWidth="2" strokeLinecap="round" />
    <g className="pa-boat">
      <path d="M50 79c6 3 16 3 22 0-2 3.6-5.5 5-11 5s-9-1.4-11-5Z" fill="#063d2e" />
      <path d="m55 74 6.5-4.5 6.5 4.5Z" fill="#ffcf5c" />
      <path d="M58 79v-5h7v5" fill="#063d2e" />
    </g>
  </>
);

/** The record: a sheet with what has been done, and the star of the self-rating. */
const Record = (u: Url) => (
  <>
    <g transform="rotate(-7 60 46)">
      <rect x="31" y="14" width="58" height="82" rx="6" fill="#0b2370" fillOpacity="0.4" />
      <rect x="31" y="9" width="58" height="82" rx="6" fill={u("page")} />
      <Rules d={lines(53, 27, [27, 22, 25], 17)} width={4.2} />
      <g className="pa-ticks" fill="none" stroke="#0f8f68" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        {[27, 44, 61].map((y, i) => (
          <path key={y} style={at(i)} pathLength={1} d={`m39.5 ${y} 3 3.2 5.2-6.6`} />
        ))}
      </g>
    </g>
    <g className="pa-star">
      <path d="m92 10 4.7 9.8 10.8 1.4-7.9 7.4 2 10.7L92 34.1l-9.6 5.2 2-10.7-7.9-7.4 10.8-1.4Z" fill={u("gold")} stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
    </g>
  </>
);

/** Three of the challenge cards, held like a hand of cards. */
const Cards = (u: Url) => (
  <>
    {(
      [
        ["pa-left", -20, u("leaf")],
        ["pa-right", 20, u("cover")],
        ["pa-front", 0, u("red")],
      ] as const
    ).map(([name, turn, fill]) => (
      <g key={name} className={name}>
        <g transform={`rotate(${turn} 60 104)`}>
          <rect x="39" y="13" width="42" height="62" rx="7" fill="#7a4a00" fillOpacity="0.22" transform="translate(-1 4)" />
          <rect x="39" y="11" width="42" height="62" rx="7" fill="#fff" />
          <rect x="43.5" y="15.5" width="33" height="53" rx="4" fill={fill} />
        </g>
      </g>
    ))}
    <g className="pa-front">
      <path d="M51 41h18l-2.6 21a2.5 2.5 0 0 1-2.5 2.2h-7.8a2.5 2.5 0 0 1-2.5-2.2Z" fill="#fff" />
      <path d="M55.5 41h3l.4 23.2h-2.2ZM63.5 41h-3v23.2h2.3Z" fill="#e24a30" />
      {[
        [53, 38, 4.6],
        [60, 36, 5.4],
        [67, 38, 4.6],
        [56.5, 31.5, 4.4],
        [63.5, 31, 4.4],
      ].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill={u("corn")} />
      ))}
    </g>
  </>
);

/** Three lamps over a dark hall, the middle one lowest and brightest. */
const Lamps = () => (
  <>
    {(
      [
        [27, 23, 0.62, 0.34],
        [94, 17, 0.54, 0.26],
        [60, 34, 0.9, 0.6],
      ] as const
    ).map(([x, y, big, light]) => (
      <g key={x}>
        <path d={`M${x} -200V${y - 12 * big}`} stroke="#b98350" strokeWidth="2" />
        <path className="pa-cone" d={`M${x - 15 * big} ${y + 13 * big} ${x - 44 * big} 160h${88 * big}L${x + 15 * big} ${y + 13 * big}Z`} fill="#ffd873" fillOpacity={light} />
        <g transform={`translate(${x} ${y}) scale(${big})`}>
          <circle cy="13" r="8" fill="#fffbe6" />
          <path d="M0-14c14 0 23 10 25 25H-25C-23-4-14-14 0-14Z" fill="#ffbf3c" />
          <path d="M0-14c14 0 23 10 25 25H13C11-1 6-10 0-14Z" fill="#7a4a00" fillOpacity="0.2" />
        </g>
      </g>
    ))}
  </>
);

/** Home, school and the neighbourhood, their windows lit. */
const Houses = (u: Url) => (
  <>
    <circle cx="84" cy="66" r="52" fill={u("sun")} />
    <path d="M-90 74c10-20 22-28 34-28s18 14 28 16c8-14 16-26 30-26s20 20 34 22c8-10 14-18 26-18s18 16 30 18c10-8 16-14 28-14 16 0 26 18 44 22v60H-90Z" fill="#cf5a38" />
    <path d="M-300 77h800v200h-800Z" fill="#7c2414" />
    <path d="M12 47h26v30H12Z" fill="#ffe9cf" />
    <path d="m7 49 18-15 18 15Z" fill="#8f2814" />
    <path d="M47 36h28v41H47Z" fill="#fff4e2" />
    <path d="m41 38 20-18 20 18Z" fill="#8f2814" />
    <path d="M84 41h26v36H84Z" fill="#ffe9cf" />
    <path d="M81 36h32v5H81Z" fill="#8f2814" />
    <g className="pa-lights" fill="#ffb21f">
      <path style={at(0)} d="M17 53h6v7h-6Z" />
      <path style={at(1)} d="M27 53h6v7h-6Z" />
      <path style={at(2)} d="M22 77V66h7v11Z" />
      <path style={at(3)} d="M52 43h18v11H52Z" />
      <path style={at(4)} d="M57 77V61h8v16Z" />
      <path style={at(5)} d="M89 47h16v8H89Z" />
      <path style={at(6)} d="M89 61h6v7h-6Z" />
      <path style={at(7)} d="M99 77V61h7v16Z" />
    </g>
  </>
);

/** Paper lanterns on the river, one for every day with a session. */
const River = (u: Url) => (
  <>
    <circle cx="98" cy="15" r="6" fill="#ffeebb" />
    <path d="M-90 52c12-20 24-26 36-26s20 14 32 15c10-12 18-24 32-24s22 20 36 21c10-10 16-16 28-16s20 14 32 16c12-6 20-14 34-14 18 0 28 16 44 20v20H-90Z" fill="#35549f" />
    <path d="M-300 50h800v200h-800Z" fill="#13296a" />
    <g className="pa-float">
      {(
        [
          [24, 60, 0.62],
          [58, 68, 0.84],
          [96, 78, 1.1],
        ] as const
      ).map(([x, y, s], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <circle className="pa-glow" style={at(i)} cx="0" cy="-7" r="24" fill={u("sun")} />
          <path d="M-9 6h18M-5 9.5h10" stroke="#ffcf7a" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M0 2c-9-2-15-8-17-15 6 0 10 2 12 5 0-6 2-10 5-13 3 3 5 7 5 13 2-3 6-5 12-5-2 7-8 13-17 15Z" fill="#ff9b52" />
          <path d="M0 2c-6-2-9-6-9-11 4 1 6 3 6.5 5C-2-8-1-11 0-13 1-11 2-8 2.5-4 3-6 5-8 9-9c0 5-3 9-9 11Z" fill="#ffe6a6" />
        </g>
      ))}
    </g>
  </>
);

/** The school at night: a light in every room somebody is in. */
const School = (u: Url) => (
  <>
    <circle cx="101" cy="14" r="6.5" fill="#ffeebb" />
    <path d="M14 34h92v80H14Z" fill="#2c4a93" />
    <path d="M14 34h92v5H14Z" fill={INK} fillOpacity="0.35" />
    <path d="M12 24h96l7 11H5Z" fill="#c0604a" />
    <path d="M28 24 24 35M44 24l-2 11M60 24v11M76 24l2 11M92 24l4 11" stroke="#7a3227" strokeWidth="1.6" />
    <path d="M14 65h92" stroke="#8fabff" strokeOpacity="0.4" strokeWidth="2" />
    {[
      [24, 44, 1],
      [51, 44, 0],
      [78, 44, 1],
      [24, 71, 0],
      [51, 71, 1],
      [78, 71, 0],
    ].map(([x, y, lit]) => (
      <g key={`${x} ${y}`}>
        <path d={`M${x} ${y}h18v15h-18Z`} fill="#122456" />
        <path className={lit ? "pa-on" : "pa-off"} d={`M${x} ${y}h18v15h-18Z`} fill={u("gold")} />
        <path d={`M${x} ${y}h18v15h-18ZM${x + 9} ${y}v15`} fill="none" stroke="#a9beef" strokeWidth="2" />
      </g>
    ))}
  </>
);

/** The board that presents the project, as it stands in the school yard. */
const Board = (u: Url) => (
  <>
    <Shade u={u} x={60} y={86} r={36} h={4.5} />
    <path d="M42 66 36 86M78 66l6 20" stroke="#8a4f24" strokeWidth="4.6" strokeLinecap="round" />
    <g className="pa-board">
      <rect x="27" y="9" width="66" height="61" rx="5" fill={INK} fillOpacity="0.22" transform="translate(0 3)" />
      <rect x="27" y="7" width="66" height="61" rx="5" fill="#fff" />
      <path d="M31 14a3 3 0 0 1 3-3h52a3 3 0 0 1 3 3v26H31Z" fill="#1f45b8" />
      <path d="M31 40c10-1 13-10 20-10s9 6 15 6 8-9 14-9 6 3 9 4v9Z" fill="#0f2a7a" />
      <g className="pa-kernel">
        <circle cx="61" cy="26" r="13" fill={u("sun")} />
        <circle cx="57" cy="24" r="4.6" fill={u("corn")} />
        <circle cx="64" cy="22.5" r="4.6" fill={u("corn")} />
        <circle cx="66" cy="28.5" r="4.2" fill={u("corn")} />
        <circle cx="59" cy="30" r="4.6" fill={u("corn")} />
      </g>
      <Rules d={lines(35, 49, [50, 34], 9)} width={4} />
    </g>
  </>
);

/** A phone in the dark, the next clips waiting on both sides. */
const NightFeed = (u: Url) => (
  <>
    <circle cx="60" cy="44" r="46" fill={u("sun")} fillOpacity="0.5" />
    <Shade u={u} x={60} y={85} r={34} h={4.5} />
    <g className="pa-left">
      <rect x="16" y="24" width="30" height="46" rx="6" fill="#e2567a" transform="rotate(-9 31 47)" />
    </g>
    <g className="pa-right">
      <rect x="74" y="24" width="30" height="46" rx="6" fill="#2fae8a" transform="rotate(9 89 47)" />
    </g>
    <g className="pa-front">
      <rect x="39" y="7" width="42" height="76" rx="9" fill="#070d22" />
      <rect x="43" y="11" width="34" height="68" rx="6" fill={u("cover")} />
      <path d="M54 35v20l17-10Z" fill="#fff" />
      <path d="M48 72h24" stroke="#fff" strokeOpacity="0.4" strokeWidth="3" strokeLinecap="round" />
      <path d="M48 72h13" stroke="#ffc648" strokeWidth="3" strokeLinecap="round" />
    </g>
  </>
);

/** The board, and the teacher's desk with the name plate. */
const TeacherDesk = (u: Url) => (
  <>
    <rect x="20" y="8" width="80" height="45" rx="5" fill="#9a5d2f" />
    <rect x="24" y="12" width="72" height="37" rx="2.5" fill="#0b4b3c" />
    <g className="pa-ticks" fill="none" stroke="#d9f1e7" strokeWidth="3" strokeLinecap="round">
      <path pathLength={1} style={at(0)} d="M32 23h34" />
      <path pathLength={1} style={at(1)} d="M32 32h22" />
      <path pathLength={1} style={at(2)} d="M76 23h12" />
    </g>
    <path d="M-300 66h800v300h-800Z" fill={u("wood")} />
    <Shade u={u} x={66} y={80} r={32} h={4} />
    <g className="pa-front">
      <path d="M38 80 43 57h48l5 23Z" fill={u("gold")} />
      <path d="M43 77 46 60h42l3 17Z" fill="#15296b" />
      <path d="M54 66h26M59 72h16" stroke="#ffe7ad" strokeWidth="2.6" strokeLinecap="round" />
    </g>
    <path d="M23 66c-1-8-3-12-5-15M25 66c1-9 2-13 5-17" fill="none" stroke="#3f8f5b" strokeWidth="2" strokeLinecap="round" />
    <path d="M19 79c-3-6-1-9 0-14h10c1 5 3 8 0 14Z" fill="#f3f7ff" />
    <g fill="#fff">
      <circle cx="17" cy="49" r="6.4" />
      <circle cx="31" cy="46" r="6.4" />
    </g>
    <g fill="#f3a01c">
      <circle cx="17" cy="49" r="2.6" />
      <circle cx="31" cy="46" r="2.6" />
    </g>
  </>
);

/** A student's phone with the code on it, and the sheet it turns into. */
const Handed = (u: Url) => (
  <>
    <Shade u={u} x={60} y={84} r={40} h={5} />
    <g className="pa-right">
      <rect x="62" y="14" width="42" height="56" rx="4" fill={u("page")} transform="rotate(7 83 42)" />
      <path d="M74 29h20M73 40h20M72 51h13" stroke="#a9b8da" strokeWidth="3.2" strokeLinecap="round" />
    </g>
    <g className="pa-front">
      <rect x="25" y="8" width="42" height="74" rx="8" fill="#14264d" />
      <rect x="29" y="12" width="34" height="66" rx="5" fill={u("cover")} />
      <rect x="32" y="24" width="28" height="28" rx="3" fill="#fff" />
      <path
        d="M35 27h7v7h-7ZM50 27h7v7h-7ZM35 42h7v7h-7ZM45 28h3v4h-3ZM45 35h4v4h-4ZM51 37h6v3h-6ZM36 37h5v3h-5ZM45 42h4v7h-4ZM52 43h5v6h-5Z"
        fill={INK}
      />
      <path d="M36 61h20M36 68h12" stroke="#cfe0ff" strokeWidth="3" strokeLinecap="round" />
    </g>
  </>
);

/** A megaphone, and the people it reaches. */
const Everybody = (u: Url) => (
  <>
    <circle cx="44" cy="40" r="40" fill={u("sun")} fillOpacity="0.35" />
    <g className="pa-right">
      <path d="M70 26c7 6 7 24 0 30M80 18c13 12 13 35 0 47" fill="none" stroke="#ffd47a" strokeWidth="4.6" strokeLinecap="round" />
    </g>
    <g className="pa-front">
      <path d="M22 34h12v16H22a5 5 0 0 1-5-5v-6a5 5 0 0 1 5-5Z" fill="#e24a30" />
      <path d="M33 33 61 17v50L33 51Z" fill="#fff6e9" />
      <path d="M26 50h10l4 16h-9Z" fill="#a8301c" />
    </g>
    {[20, 47, 74, 101].map((x, i) => (
      <g key={x} fill={["#8fabff", "#ffc53d", "#7fe0b8", "#ffb39d"][i]}>
        <circle cx={x} cy="74" r="6.5" />
        <path d={`M${x - 12} 96a12 13 0 0 1 24 0Z`} />
      </g>
    ))}
  </>
);

/** Buddy on the rug in its room, and the bar that says how it is. */
const BuddyRoom = (u: Url) => (
  <>
    <path d="M-300 62h800v300h-800Z" fill={u("wood")} />
    <rect x="9" y="12" width="28" height="28" rx="3" fill="#8fc0fb" stroke="#fff" strokeWidth="3.4" />
    <path d="M23 12v28M9 26h28" stroke="#fff" strokeWidth="2.6" />
    <path d="M86 27h26v3.4H86Z" fill="#8a5a35" />
    <path d="M89 14h5v13h-5Z" fill="#3f6de6" />
    <path d="M95.5 11h5v16h-5Z" fill="#e24a30" />
    <path d="M102 15h5v12h-5Z" fill="#1f9d78" />
    <ellipse cx="60" cy="69" rx="36" ry="7" fill="#6f93ea" />
    <g className="pa-front">
      <g transform="translate(29.5 5) scale(1.52)">
        <path d="M7.4 7.6 15.6 12.400a12.6 12.6 0 0 1 8.8 0l8.2-4.800c.7-.4 1.5.2 1.4 1l-1 11.600c-.6 7-6.9 12-13 12s-12.4-5-13-12L6 8.600c-.1-.8.7-1.4 1.4-1Z" fill="#f5872f" />
        <path d="M7.3 21.200c4.6-.9 9.6 2.2 12.7 9.2 3.1-7 8.1-10.1 12.7-9.2-1 6.6-6.9 11-12.7 11s-11.7-4.4-12.7-11Z" fill="#fff6e9" />
        <circle cx="14.3" cy="20.4" r="1.9" fill={INK} />
        <circle cx="25.7" cy="20.4" r="1.9" fill={INK} />
        <ellipse cx="20" cy="29.4" rx="2.3" ry="1.7" fill={INK} />
      </g>
    </g>
    <rect x="31" y="75" width="58" height="9" rx="4.5" fill="#fff" />
    <rect x="33" y="77" width="54" height="5" rx="2.5" fill="#d5deee" />
    <rect className="pa-fill" x="33" y="77" width="54" height="5" rx="2.5" fill="#1fa67d" />
  </>
);

/** The school bell in the evening mist, its rope hanging loose. */
const Bell = (u: Url) => (
  <>
    <circle cx="94" cy="20" r="26" fill={u("sun")} fillOpacity="0.7" />
    <circle cx="94" cy="20" r="8" fill="#ffeebb" />
    <path d="M-300 74c60-14 110 4 170-6s90-12 140-4 60 12 110 4 90-10 160 2 90 4 140 0v90h-720Z" fill="#101f4a" />
    <path d="M30 86V17M90 86V17" stroke="#6b3f22" strokeWidth="6" strokeLinecap="round" />
    <path d="M20 17h80" stroke="#8a4f24" strokeWidth="8" strokeLinecap="round" />
    <g className="pa-bell">
      <path d="M60 21v8" stroke="#3a2415" strokeWidth="5" />
      <circle cx="60" cy="63.5" r="5" fill="#7c4a12" />
      <path d="M40 60c5-4 5-10 6-18 1-9 6-14 14-14s13 5 14 14c1 8 1 14 6 18Z" fill={u("gold")} />
      <path d="M38 58.500h44" stroke="#c07a16" strokeWidth="4.5" strokeLinecap="round" />
    </g>
  </>
);

/** A door at night with a light behind it. */
const Door = (u: Url) => (
  <>
    <path d="M-300 78h800v300h-800Z" fill="#0b1636" />
    <ellipse cx="60" cy="80" rx="44" ry="7" fill={u("sun")} />
    <path d="M36 80V30a24 24 0 0 1 48 0v50Z" fill="#ffd873" />
    <path d="M31 80V30a29 29 0 0 1 58 0v50h-6V30a23 23 0 0 0-46 0v50Z" fill="#8a4f24" />
    <g className="pa-door">
      <path d="M38 80V30a22 22 0 0 1 44 0v50Z" fill="#2c55c4" />
      <path d="M45 44V31a15 15 0 0 1 30 0v13ZM45 50h30v24H45Z" fill="#1d3f9e" />
      <circle cx="74.5" cy="56" r="5.5" fill={u("gold")} />
      <path d="M74.5 53.500a1.8 1.8 0 0 1 1 3.300l.7 3h-3.400l.7-3a1.8 1.8 0 0 1 1-3.300Z" fill="#3a2415" />
    </g>
  </>
);

const ART: Record<string, (u: Url) => ReactNode> = {
  "/": Desk,
  "/tap-trung-vang": Dial,
  "/popcorn-detox": Day,
  "/nghien-cuu": Record,
  "/thu-thach": Cards,
  "/ba-nha-dong-hanh": Houses,
  "/hanh-trinh": River,
  [BOARD_PATH]: Lamps,
  "/thao-luan": School,
  "/gioi-thieu-du-an": Board,
  [MANAGE_PATH]: Everybody,
  [CARE_PATH]: BuddyRoom,
  [CASE_PATH]: Bell,
  [DOORS_PATH]: Door,
  [NIGHT_FEED_PATH]: NightFeed,
  [TEACHER_PATH]: TeacherDesk,
  [CLASS_SCAN_PATH]: Handed,
};

export const hasPageArt = (to: string) => to in ART;

/**
 * One small lit picture for each page, so a menu can be read by its pictures.
 * Its one movement plays while the link it stands in is reached for.
 */
export default function PageArt({ to }: { to: string }) {
  return (
    <Picture behind={BEHIND[to]} view="0 0 120 90" className="pa">
      {ART[to]}
    </Picture>
  );
}
