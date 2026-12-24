import { handwriting } from "../../ui/desk/handwriting";
import { Shade } from "../../ui/scene/Picture";
import { INK, Letter, lines, Pencil, Rules, Sheet } from "../../ui/scene/parts";
import { At, Blossom, BLUE, BOLT, Bubble, clipId, CLOUD, Cover, Dot, Drawn, DROP, Floor, GOLD, GREEN, Head, LEAF, RED, type Scene, SKY, Tag, WOOD } from "./things";

/** The star in the middle of a bronze drum: 14 rays. */
const RAYS = Array.from({ length: 14 }, (_, i) => {
  const at = (r: number, turn: number) => `${(r * Math.sin((turn * Math.PI) / 14)).toFixed(1)} ${(-r * Math.cos((turn * Math.PI) / 14)).toFixed(1)}`;
  return `${i ? "L" : "M"}${at(22, i * 2)}L${at(8, i * 2 + 1)}`;
}).join("") + "Z";
/** Short strokes round the drum, at each of `n` places between two rings. */
const teeth = (n: number, from: number, to: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n;
    const p = (r: number) => `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
    return `M${p(from)}L${p(to)}`;
  }).join("");

/** Study by subject, each in the light its subject has. */
export const STUDY: Record<string, readonly ["read" | "look" | "keep" | "think" | "land", Scene]> = {
  "toan-loi-van": [
    "read",
    (u) => (
      <Sheet u={u} x={100} y={70} w={172} h={116} r={-1}>
        {[0, 1, 2].map((i) => (
          <rect key={i} x={-72 + i * 28} y="-34" width="26" height="24" rx="4" fill={BLUE} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} className={i > 2 ? "tk-node" : undefined}>
            <rect x={-72 + i * 28} y="6" width="26" height="24" rx="4" fill={i > 2 ? "#ffe39a" : GOLD} stroke={i > 2 ? "#f0a21c" : "none"} strokeWidth="2.400" strokeDasharray="4 4" />
          </g>
        ))}
        <path d="M14-44v84" stroke={INK} strokeOpacity="0.4" strokeWidth="2.600" strokeDasharray="4 5" />
        <path d="M14-16c0 8 6 8 14 8h4c6 0 8 0 8-6 0 6 2 6 8 6h4c8 0 14 0 14-8" fill="none" stroke={RED} strokeWidth="3.800" strokeLinecap="round" transform="translate(0 6)" />
        <Letter x={41} y={-20} size={27} color="#d13e25">
          ?
        </Letter>
        <Rules d="M-70 44h44M-14 44h22" width={4.400} />
      </Sheet>
    ),
  ],
  "toan-can-bep": [
    "read",
    (u) => (
      <>
        <Floor y={118} fill="#97b2ef" />
        <Shade u={u} x={100} y={126} r={62} />
        <ellipse cx="78" cy="42" rx="15" ry="18" fill="#fff4e2" />
        <ellipse cx="122" cy="42" rx="15" ry="18" fill="#f6dcbc" />
        <ellipse cx="100" cy="38" rx="16" ry="20" fill="#fffaf0" />
        <path d="M95 26a12 13 0 0 0-6 10" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <path d="M44 54h112c-4 10-16 15-32 15H76c-16 0-28-5-32-15Z" fill={u("steel")} />
        <path d="M44 54h112l-1.500 3H45.500Z" fill="#fff" />
        <path d="M92 68h16v8H92Z" fill="#7c8db8" />
        <path d="M62 76h76a8 8 0 0 1 8 6l8 38a6 6 0 0 1-6 7H52a6 6 0 0 1-6-7l8-38a8 8 0 0 1 8-6Z" fill={u("red")} />
        <circle cx="100" cy="102" r="20" fill="#fff" />
        <path d="M100 86v4M86.200 94l3.400 2M113.800 94l-3.400 2M84 110l3.800-1.500M116 110l-3.800-1.500" stroke="#9fb0d3" strokeWidth="2.800" strokeLinecap="round" />
        <At x={100} y={104} r={26} move="tk-sway">
          <path d="M0 3V-13" stroke={INK} strokeWidth="3.600" strokeLinecap="round" />
          <circle r="3.400" fill={INK} />
        </At>
      </>
    ),
  ],
  "toan-hai-cach": [
    "read",
    (u) => (
      <Sheet u={u} x={100} y={70} w={174} h={116} r={-1}>
        <Drawn d="M-64 22C-62-26-30-50 2-42S34-14 58-14" width={7} />
        <Drawn d="M-64 22h30v22H4V18h28V-14h26" color="#f0a21c" width={7} />
        <circle cx="-64" cy="22" r="9" fill={INK} />
        <circle cx="-64" cy="22" r="3.400" fill="#fff" />
        <g className="tk-node">
          <path d="M58-10v-36" stroke={INK} strokeWidth="4.600" strokeLinecap="round" />
          <path d="M60-47h24l-6 9 6 9H60Z" fill={RED} />
        </g>
        <circle cx="58" cy="-12" r="6" fill={INK} />
        <Dot x={-16} y={-44} r={10} fill={BLUE} ink="#fff">
          1
        </Dot>
        <Dot x={-16} y={44} r={10} fill="#f0a21c" ink="#fff">
          2
        </Dot>
      </Sheet>
    ),
  ],
  "toan-dinh-li": [
    "read",
    (u) => (
      <>
        <Sheet u={u} x={92} y={74} w={150} h={112} r={-2}>
          <path d="M-54 38V-34L34 38Z" fill={SKY} fillOpacity="0.6" stroke={BLUE} strokeWidth="5" strokeLinejoin="round" />
          <path d="M-54 25h13v13" fill="none" stroke={BLUE} strokeWidth="3.600" />
          <path d="M8 38A28 28 0 0 1 12.500 21" fill="none" stroke={RED} strokeWidth="4" strokeLinecap="round" />
          <path d="M-14-8l7-9M-10-4l7-9" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <Drawn d="M40-34C54-22 62-4 60 14" color={RED} width={3.6} />
        </Sheet>
        <At x={144} y={24} r={6} s={0.9} move="tk-sway">
          <path d="M-3 10-20 84" stroke="#8fa1c9" strokeWidth="7" strokeLinecap="round" />
          <path d="M-20 84-23 96" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M3 10 22 78" stroke="#c2cde6" strokeWidth="7" strokeLinecap="round" />
          <path d="M20 70 26 92" stroke={GOLD} strokeWidth="8" strokeLinecap="round" />
          <path d="M26 92l2 7" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <circle cy="6" r="9" fill={u("gold")} />
          <path d="M0-3v-9" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        </At>
      </>
    ),
  ],
  "van-thu-tay": [
    "think",
    (u) => (
      <>
        <Shade u={u} x={100} y={128} r={72} />
        <path d="M34 58 100 14l66 44v62a7 7 0 0 1-7 7H41a7 7 0 0 1-7-7Z" fill="#b53720" />
        <g className="tk-rise">
          <rect x="50" y="22" width="100" height="84" rx="4" fill="#fff" />
          <path d={[41, 59, 77].map((y, i) => handwriting(61 + i * 5, 60, y, [140, 126, 134][i], 1.2)).join("")} fill="none" stroke="#2b49a0" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <path d="M34 60v60a7 7 0 0 0 7 7h118a7 7 0 0 0 7-7V60l-57 36a17 17 0 0 1-18 0Z" fill="#f4795c" />
        <path d="M166 60v60a7 7 0 0 1-7 7H41c-1.800 0-3.500-.7-4.700-1.900L91 96a17 17 0 0 0 18 0Z" fill="#fff" fillOpacity="0.15" />
        <g className="tk-ring">
          <circle cx="100" cy="100" r="13" fill={GOLD} />
          <Blossom x={100} y={100.5} s={0.86} fill="#fff" heart="#e24a30" />
        </g>
      </>
    ),
  ],
  "van-dan-y": [
    "think",
    (u) => (
      <>
        {[
          [28, 104, BLUE, undefined],
          [70, 112, GOLD, "#fff3cf"],
          [112, 104, GREEN, undefined],
        ].map(([y, x, fill, paper], i) => (
          <g key={i} className={i === 1 ? "tk-slide" : undefined} style={{ "--tx": "-10px" } as object}>
            <Sheet u={u} x={Number(x)} y={Number(y)} w={150} h={34} fill={paper as string | undefined}>
              <Dot x={-56} y={0} r={11} fill={String(fill)} ink={i === 1 ? INK : "#fff"}>
                {String(i + 1)}
              </Dot>
              <Rules d={`M-36-5h${[74, 84, 66][i]}`} color="#5f739f" width={5} />
              <Rules d={`M-36 7h26M0 7h${[34, 26, 40][i]}`} width={4} />
            </Sheet>
          </g>
        ))}
        <path d="M18 48V92" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <path d="m11 54 7-9 7 9M11 86l7 9 7-9" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  ],
  "van-ba-lan-sua": [
    "think",
    (u) => (
      <>
        <Sheet u={u} x={94} y={70} w={150} h={122} r={-3}>
          <path
            d={[-40, -4, 22, 48].map((y, i) => handwriting(71 + i * 9, -62, y, [30, 54, 60, 10][i], 1.35)).join("")}
            fill="none"
            stroke="#8294bd"
            strokeWidth="2.300"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Drawn d="M-40-44h34M-60 18h32" color={RED} width={4.6} />
          <path d="m20-10 6-8 6 8" fill="none" stroke={RED} strokeWidth="3.600" strokeLinecap="round" strokeLinejoin="round" />
          <path d={handwriting(98, 12, -26, 62, 1.35)} fill="none" stroke={RED} strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />
        </Sheet>
        <Pencil className="tk-pencil" x={128} y={106} r={44} len={62} color="#e8553b" />
      </>
    ),
  ],
  "van-hoi-thoai": [
    "think",
    () => (
      <>
        <g className="tk-apart-a">
          <Bubble x={80} y={42} w={124} h={54} fill={BLUE} tail={-1}>
            <Rules d="M-46-11h88M-46 3h66" color="#fff" width={5.400} />
          </Bubble>
        </g>
        <g className="tk-apart-b">
          <Bubble x={128} y={96} w={108} h={48} fill="#fff" tail={1}>
            <Rules d="M-38-8h74M-38 5h46" color="#8294bd" width={5.400} />
          </Bubble>
        </g>
      </>
    ),
  ],
  "anh-ta-can-phong": [
    "keep",
    (u) => (
      <>
        <Floor y={118} fill="#eeb23f" />
        <Shade u={u} x={84} y={125} r={62} />
        <path d="M34 74h10l-3 50h-8ZM124 74h10l1 50h-8Z" fill="#8a5427" />
        <path d="M22 62h124a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5v-5a5 5 0 0 1 5-5Z" fill={u("wood")} />
        <g className="tk-rise">
          <circle cx="62" cy="45" r="17" fill={u("cover")} />
          <circle cx="68" cy="38" r="4.600" fill="#fff" fillOpacity="0.7" />
        </g>
        <circle cx="84" cy="107" r="17" fill={u("red")} />
        <circle cx="90" cy="100" r="4.600" fill="#fff" fillOpacity="0.7" />
        <Tag x={138} y={42} w={42} fill={BLUE}>
          on
        </Tag>
        <Tag x={190} y={106} w={62} fill={RED}>
          under
        </Tag>
      </>
    ),
  ],
  "anh-doi-cau": [
    "keep",
    (u) => (
      <>
        <Drawn d="M100 70 48 36M100 70l52-34M100 70l-52 34M100 70l52 34" color={INK} width={4} />
        <Sheet u={u} x={100} y={68} w={78} h={40}>
          <Letter x={0} y={8} size={25}>
            play
          </Letter>
        </Sheet>
        {[
          [36, 28, "not", BLUE, "#fff"],
          [164, 28, "?", RED, "#fff"],
          [36, 112, "-ed", GREEN, "#fff"],
          [164, 112, "will", INK, "#fff"],
        ].map(([x, y, word, fill, ink]) => (
          <g key={word} className="tk-node">
            <At x={Number(x)} y={Number(y)}>
              <rect x="-29" y="-13" width="58" height="32" rx="8" fill={INK} fillOpacity="0.2" />
              <rect x="-29" y="-17" width="58" height="32" rx="8" fill={String(fill)} />
              <Letter x={0} y={6} size={21} color={String(ink)}>
                {String(word)}
              </Letter>
            </At>
          </g>
        ))}
      </>
    ),
  ],
  "anh-nhat-ky": [
    "keep",
    (u) => (
      <>
        <Shade u={u} x={96} y={128} r={58} />
        <path d="M84 118l-4 20 8-5 6 6 2-20Z" fill={RED} />
        <Cover u={u} x={90} y={68} w={92} h={112} r={-5} fill="leaf">
          <rect x="-24" y="-34" width="58" height="34" rx="5" fill="#fff" fillOpacity="0.95" />
          <Letter x={5} y={-12} size={14.5} color="#0f7f56">
            My day
          </Letter>
          <path d="M34-56v104" stroke={INK} strokeOpacity="0.55" strokeWidth="5" />
        </Cover>
        <Pencil className="tk-pencil" x={146} y={122} r={12} len={74} color="#ff7a5e" />
      </>
    ),
  ],
  "anh-dien-cho-trong": [
    "keep",
    (u) => (
      <>
        <Sheet u={u} x={100} y={54} w={164} h={88} r={-1}>
          <Rules d="M-68-26h34M8-26h58M-68-4h20M-4-4h70M-68 18h54M26 18h32" color="#7d90bd" width={5} />
          <g fill="#fff3cf" stroke="#f0a21c" strokeWidth="2.400" strokeDasharray="5 4">
            <rect x="-26" y="-36" width="28" height="19" rx="5" />
            <rect x="-40" y="-14" width="28" height="19" rx="5" />
            <rect x="-6" y="8" width="28" height="19" rx="5" />
          </g>
        </Sheet>
        <g className="tk-rise">
          <Tag x={76} y={116} w={42} fill={BLUE}>
            is
          </Tag>
        </g>
        <Tag x={126} y={118} w={42} fill={GREEN}>
          the
        </Tag>
        <Tag x={174} y={115} w={40} fill={RED}>
          at
        </Tag>
      </>
    ),
  ],
  "khtn-giot-nuoc": [
    "look",
    (u) => (
      <>
        <path d="M-300 110c60-10 90 8 150 0s90-10 150 0 60 8 100 0 60-8 100 0 90 8 150 0 90-8 150 0v400h-800Z" fill="#3f93dc" />
        <path d="M-300 124c80-8 120 8 200 0s120-8 200 0 120 8 200 0 120-8 200 0v400h-800Z" fill="#2a6fc0" />
        <path d={CLOUD} transform="translate(52 36) scale(1.9)" fill="#fff" />
        <g fill={BLUE}>
          <path d={DROP} transform="translate(38 68) scale(.4)" />
          <path d={DROP} transform="translate(54 74) scale(.4)" />
          <path d={DROP} transform="translate(70 68) scale(.4)" />
        </g>
        <g className="tk-rise">
          <path d={DROP} transform="translate(118 74) scale(2.300)" fill={INK} fillOpacity="0.14" />
          <path d={DROP} transform="translate(118 70) scale(2.300)" fill={u("water")} />
          <path d="M106 84c1 7 5 10 10 12" fill="none" stroke="#fff" strokeWidth="4.600" strokeLinecap="round" />
        </g>
        <Drawn d="M156 104C178 84 172 42 142 28" color="#fff" width={5.4} />
        <Head x={132} y={24} r={204} s={1.05} color="#fff" />
        <Drawn d="M52 88v14" color="#fff" width={5.4} />
        <Head x={52} y={113} r={90} s={1.05} color="#fff" />
      </>
    ),
  ],
  "khtn-luoi-thuc-an": [
    "look",
    () => (
      <>
        <Drawn d="M52 92C62 84 66 80 74 78M108 66C120 58 124 54 132 48M56 108C96 118 136 104 152 72" color={INK} width={4.4} />
        <Head x={82} y={74} r={-24} s={0.95} />
        <Head x={140} y={42} r={-38} s={0.95} />
        <Head x={156} y={64} r={-64} s={0.95} />
        <g className="tk-node">
          <path d={LEAF} transform="translate(14 126) scale(1.65)" fill="#0f7f56" />
          <path d="M17 122C28 104 36 94 48 78M27 106l-3-12M35 96l-1-12M29 104l12-2M37 94l10-2" stroke="#d9f7e5" strokeOpacity="0.85" strokeWidth="2.600" strokeLinecap="round" fill="none" />
        </g>
        <g className="tk-node">
          <g fill="#f0a21c">
            <circle cx="82" cy="86" r="9" />
            <circle cx="93" cy="80" r="10" />
            <circle cx="106" cy="84" r="11" />
          </g>
          <circle cx="110" cy="81" r="2.400" fill={INK} />
          <path d="M110 74c1-6 4-9 8-10M104 74c0-6 1-9 4-12" stroke={INK} strokeWidth="2.400" strokeLinecap="round" fill="none" />
          <path d="M80 95v5M92 90v7M104 95v5" stroke="#a8650c" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g className="tk-node">
          <path d="M126 42c2-18 18-30 36-24 3-6 12-7 16-1l10 4-10 4c1 16-12 29-30 27-5 0-9-1-12-3l-22 8 8-13c1-1 2-2 4-2Z" fill={BLUE} />
          <path d="M132 40c10-8 24-8 32 0-8 8-22 9-32 0Z" fill="#23418f" />
          <circle cx="172" cy="21" r="2.800" fill="#fff" />
          <path d="M150 52v10M158 51v10" stroke="#e2700f" strokeWidth="3" strokeLinecap="round" />
        </g>
      </>
    ),
  ],
  "khtn-thiet-ke-thi-nghiem": [
    "look",
    (u) => (
      <>
        <Floor y={118} fill="#57b98f" />
        <Shade u={u} x={70} y={126} r={46} />
        <Shade u={u} x={150} y={126} r={32} h={6} />
        <path d="M58 22h24v32l26 58a10 10 0 0 1-9 14H41a10 10 0 0 1-9-14l26-58Z" fill="#fff" fillOpacity="0.6" />
        <path d="M46 82h48l12 28a9 9 0 0 1-8 13H42a9 9 0 0 1-8-13Z" fill={u("water")} />
        <path d="M53 20h34" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <path d="M64 32v22L46 94" fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <g className="tk-rise" fill="#fff" fillOpacity="0.85">
          <circle cx="72" cy="104" r="4.600" />
          <circle cx="84" cy="94" r="3.200" />
          <circle cx="66" cy="90" r="2.800" />
        </g>
        <path d="M122 62h60v9h-60ZM122 118h60v8h-60ZM125 71h5v47h-5ZM174 71h5v47h-5Z" fill={WOOD} />
        <path d="M137 36h12v66a6 6 0 0 1-12 0ZM156 36h12v66a6 6 0 0 1-12 0Z" fill="#fff" fillOpacity="0.72" />
        <path d="M137 74h12v28a6 6 0 0 1-12 0Z" fill={RED} />
        <path d="M156 56h12v46a6 6 0 0 1-12 0Z" fill={GOLD} />
        <path d="M122 62h60v9h-60Z" fill="#8a5427" />
        <path d="M134.500 35h17M153.500 35h17" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  ],
  "khtn-dien-trong-nha": [
    "look",
    (u) => (
      <>
        <circle className="tk-glow" cx="82" cy="54" r="66" fill={u("sun")} />
        <path d="M82 108c0 22 24 24 48 22 20-2 24-10 24-24" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <path d="M82 14c-22 0-37 16-37 35 0 13 7 20 13 27 4 5 6 9 6 13h36c0-4 2-8 6-13 6-7 13-14 13-27 0-19-15-35-37-35Z" fill="#fff0b8" />
        <path d="M82 14c22 0 37 16 37 35 0 13-7 20-13 27-4 5-6 9-6 13h-9c10-20 14-56-9-75Z" fill="#f0a21c" fillOpacity="0.28" />
        <path d="M72 88V62l-7-10 10 5 7-8 7 8 10-5-7 10v26" fill="none" stroke="#e2700f" strokeWidth="3.600" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M64 88h36v6H64ZM66 96h32v6H66ZM70 104h24v4a5 5 0 0 1-5 5H75a5 5 0 0 1-5-5Z" fill="#8fa1c9" />
        <path d="M58 40c3-7 8-11 15-12" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <path d="M144 66v-14M164 66v-14" stroke="#8fa1c9" strokeWidth="6" strokeLinecap="round" />
        <path d="M134 66h40v16a18 18 0 0 1-12 17v7h-16v-7a18 18 0 0 1-12-17Z" fill={u("cover")} />
        <path d={BOLT} transform="translate(154 82) scale(.92)" fill={GOLD} />
      </>
    ),
  ],
  "su-phong-van": [
    "land",
    (u) => (
      <>
        <path d="M44 26h100v90H44Z" fill="#fff3d6" />
        <path d="M44 26h100v12H44ZM44 104h100v12H44Z" fill={INK} fillOpacity="0.1" />
        <Rules d={lines(58, 50, [72, 60, 70, 48], 13)} width={4.600} color="#d3b485" />
        <rect x="32" y="14" width="124" height="16" rx="8" fill={u("wood")} />
        <rect x="32" y="112" width="124" height="16" rx="8" fill={u("wood")} />
        <path d="M26 22h8M154 22h8M26 120h8M154 120h8" stroke="#6b3f1c" strokeWidth="8" strokeLinecap="round" />
        <At x={166} y={121} r={-28}>
          <g className="tk-sway">
            <path d="M-8.500-46h17L5 6a5 5 0 0 1-10 0Z" fill={INK} />
            <path d="M-11-54h22v9h-22Z" fill={GOLD} />
            <circle cy="-72" r="21" fill={u("steel")} />
            <path d="M-20-72h40M0-92v40M-15-86c10 8 20 8 30 0M-15-58c10-8 20-8 30 0" fill="none" stroke={INK} strokeOpacity="0.3" strokeWidth="2.400" />
            <circle cy="-72" r="21" fill="none" stroke={INK} strokeOpacity="0.4" strokeWidth="3" />
          </g>
        </At>
      </>
    ),
  ],
  "su-mot-ngay-xua": [
    "land",
    (u) => (
      <>
        <circle cx="100" cy="76" r="63" fill={INK} fillOpacity="0.2" />
        <circle cx="100" cy="70" r="63" fill="#8a5a24" />
        <At x={100} y={70} move="tk-spin">
          <circle r="60" fill="#c08a3e" />
          <circle r="60" fill={u("sun")} fillOpacity="0.4" />
          <g fill="none" stroke="#6b4216" strokeWidth="2.600">
            <circle r="54" />
            <circle r="46" />
            <circle r="32" />
            <circle r="26" />
          </g>
          <path d={teeth(48, 47.5, 52.5)} stroke="#6b4216" strokeWidth="2.200" />
          <path d={RAYS} fill="#6b4216" />
          <circle r="5" fill="#f3d391" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path key={a} d="M-13-37c6-4 10-4 14-1l11-4-6 6c0 5-5 7-10 6l-8 3 3-5Z" fill="#6b4216" transform={`rotate(${a})`} />
          ))}
        </At>
      </>
    ),
  ],
  "dia-que-em": [
    "land",
    (u) => (
      <>
        <circle cx="152" cy="34" r="36" fill={u("sun")} />
        <circle cx="152" cy="34" r="12" fill="#fff6d8" />
        <path d="M-300 104C-160 96-60 100-34 92c14-4 16-44 34-46s18 26 30 28 12-44 30-46 20 40 32 44 10-24 24-24 16 26 30 28 14-14 26-14 14 14 34 18 200 6 294 14v400h-800Z" fill="#7fb7a0" />
        <path d="M-300 112C-120 104-40 108-14 102c14-4 12-34 28-34s16 26 30 30 14-16 28-16 12 18 30 20 22-28 38-28 16 24 28 28 60 4 332 8v400h-800Z" fill="#3e8f78" />
        <path d="M-300 104h800v400h-800Z" fill="#8fcbe9" />
        <path d="M-20 112h44M66 114h30M150 111h40M10 130h40M110 132h50" stroke="#fff" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" />
        <g className="tk-slide">
          <path d="M66 112h64c-5 10-13 13-22 13H88c-9 0-17-3-22-13Z" fill="#7a4a2b" />
          <path d="M80 112c0-14 6-18 18-18s18 4 18 18Z" fill="#e0a85a" />
          <path d="M86 112c0-8 1-13 3-17M98 112V94M110 112c0-8-1-13-3-17" stroke="#a4683a" strokeWidth="2.200" fill="none" />
        </g>
      </>
    ),
  ],
  "dia-hai-vung": [
    "land",
    (u) => (
      <>
        <Shade u={u} x={100} y={131} r={44} />
        <path d="M76 126h48a4 4 0 0 1 4 4v3H72v-3a4 4 0 0 1 4-4ZM95 112h10v16H95Z" fill={WOOD} />
        <path d="M66 18A58 58 0 1 0 146 98" fill="none" stroke={u("gold")} strokeWidth="6" strokeLinecap="round" />
        <circle cx="100" cy="62" r="49" fill={u("sea")} />
        <clipPath id={clipId(u, "ball")}>
          <circle cx="100" cy="62" r="49" />
        </clipPath>
        <g clipPath={u("ball")}>
          <path d="M54 42c8-14 28-19 40-12 5 4-2 10-9 11 7 4 5 13-4 16-9 3-11 13-20 11-10-1-14-15-7-26Z" fill="#46bd7d" />
          <path d="M110 34c12-5 30 2 36 13 5 8 0 13-9 11-6-2-10 5-4 11 4 9-2 22-13 22-10 0-9-13-15-20-7-8-4-31 5-37Z" fill="#46bd7d" />
          <path d="M66 82c9-4 22 0 28 7 6 6 2 15-6 19-9 5-22 0-26-9-3-6-1-14 4-17Z" fill="#46bd7d" />
          <path d="M100 13a49 49 0 1 0 49 49 57 57 0 0 1-80 19c-20-14-22-44-3-62 9-5 21-7 34-6Z" fill="#0a2c66" fillOpacity="0.24" />
        </g>
        <Drawn d="M72 46C86 18 112 20 126 52" color="#fff" width={3.8} />
        {[
          [72, 50, RED],
          [126, 56, GOLD],
        ].map(([x, y, fill]) => (
          <g key={x} className="tk-node">
            <path d={`M${x} ${y}c-9-11-11-14-11-19a11 11 0 0 1 22 0c0 5-2 8-11 19Z`} fill={String(fill)} />
            <circle cx={x} cy={Number(y) - 19} r="4.200" fill="#fff" />
          </g>
        ))}
      </>
    ),
  ],
  "tinh-huong-ba-cach": [
    "think",
    (u) => (
      <>
        <Floor y={122} fill="#e58f74" />
        <Shade u={u} x={100} y={126} r={34} />
        <rect x="94" y="8" width="12" height="118" rx="4" fill={u("wood")} />
        <g className="tk-node">
          <path d="M82 16h66l16 14-16 14H82a5 5 0 0 1-5-5V21a5 5 0 0 1 5-5Z" fill={u("cover")} />
          <Rules d="M90 30h46" color="#fff" width={5} />
        </g>
        <g className="tk-node">
          <path d="M118 50H52L36 64l16 14h66a5 5 0 0 0 5-5V55a5 5 0 0 0-5-5Z" fill={u("gold")} />
          <Rules d="M64 64h46" color="#7a5a10" width={5} />
        </g>
        <g className="tk-node">
          <path d="M82 84h58l16 14-16 14H82a5 5 0 0 1-5-5V89a5 5 0 0 1 5-5Z" fill={u("red")} />
          <Rules d="M90 98h38" color="#fff" width={5} />
        </g>
      </>
    ),
  ],
};
