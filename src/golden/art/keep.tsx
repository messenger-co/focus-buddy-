import { handwriting } from "../../ui/desk/handwriting";
import { Shade } from "../../ui/scene/Picture";
import { INK, Letter, Pencil, Rules, Sheet } from "../../ui/scene/parts";
import { At, BLUE, BOLT, Dot, Drawn, DROP, Floor, GOLD, GREEN, Head, HEART, LEAF, RED, type Scene, SKY, WOOD } from "./things";

/** Six things that stand for a word, each about 24 wide with its middle at 0, 0. */
const SIGNS = [
  <g key="sun">
    <path d="M0-16v5M0 11v5M-16 0h5M11 0h5M-11.300-11.300l3.500 3.500M7.800 7.800l3.500 3.500M11.300-11.300 7.800-7.800M-7.800 7.800l-3.500 3.500" stroke="#f0a21c" strokeWidth="3.400" strokeLinecap="round" />
    <circle r="7.500" fill={GOLD} />
  </g>,
  <path key="drop" d={DROP} fill={BLUE} />,
  <path key="leaf" d={LEAF} transform="translate(-9 15) scale(.95)" fill={GREEN} />,
  <path key="hill" d="M-17 13-5-9 3 3l5-7L18 13Z" fill="#23418f" stroke="#23418f" strokeWidth="2" strokeLinejoin="round" />,
  <path key="bolt" d={BOLT} transform="scale(1.1)" fill="#f0a21c" stroke="#f0a21c" strokeWidth="2" strokeLinejoin="round" />,
  <path key="heart" d={HEART} transform="translate(0 -1) scale(1.050)" fill={RED} />,
];

/** The road from home to school. */
const WAY = "M44 116C88 126 126 120 117 103S70 92 80 79s46-6 80-15";

/** Remembering: pictures of what is put away and found again. */
export const KEEP: Record<string, Scene> = {
  "nho-duong-den-truong": (u) => (
    <>
      <path d="M-300 74C-120 58 10 84 100 66S300 58 500 70v400h-800Z" fill="#8ed0ab" />
      <path d="M-300 104C-120 92 30 112 120 100s200-6 380 0v400h-800Z" fill="#6cbd92" />
      <path d={WAY} fill="none" stroke={INK} strokeOpacity="0.16" strokeWidth="17" strokeLinecap="round" transform="translate(0 3)" />
      <path d={WAY} fill="none" stroke="#fff" strokeWidth="15" strokeLinecap="round" />
      <Drawn d={WAY} color="#f0a21c" width={4} />
      <Shade u={u} x={34} y={116} r={26} h={5} />
      <path d="M16 90h36v25H16Z" fill="#fff" />
      <path d="M10 92 34 70l24 22Z" fill={RED} stroke={RED} strokeWidth="3" strokeLinejoin="round" />
      <path d="M29 115v-14h10v14Z" fill={WOOD} />
      <At x={0} y={17}>
        <Shade u={u} x={160} y={50} r={34} h={5} />
        <path d="M130 22h60v28h-60Z" fill="#fff" />
        <path d="M126 24 136 12h48l10 12Z" fill={u("cover")} />
        <path d="M138 30h8v8h-8ZM174 30h8v8h-8ZM154 50V34h12v16Z" fill="#8fa6de" />
        <path d="M160 12V-5" stroke={INK} strokeWidth="2.600" />
        <path d="M161-5h15l-4 5 4 5h-15Z" fill={RED} />
      </At>
      {[
        [110, 96, BLUE],
        [84, 72, GOLD],
      ].map(([x, y, fill]) => (
        <g key={x} className="tk-node">
          <path d={`M${x} ${y}c-10-12-12-16-12-21a12 12 0 0 1 24 0c0 5-2 9-12 21Z`} fill={String(fill)} />
          <circle cx={x} cy={Number(y) - 21} r="4.600" fill="#fff" />
        </g>
      ))}
    </>
  ),
  "nho-thuoc-tho": (u) => (
    <>
      <Sheet u={u} x={100} y={72} w={140} h={120} r={-2}>
        {[
          [-40, -52, 40, 0, 0],
          [-18, -4, 0, 0, 0],
          [4, -52, 40, 18, 24],
          [26, -52, 18, 0, 0],
        ].map(([y, x, w, x2, w2]) => (
          <Rules key={y} d={(w ? `M${x} ${y}h${w}` : "") + (w2 ? `M${x2} ${y}h${w2}` : "")} width={5} color="#7d90bd" />
        ))}
        <Rules d="M-52-18h38M30-18h22M12 26h36M-52 48h30" width={5} color="#7d90bd" />
        <g fill="#fff3cf" stroke="#f0a21c" strokeWidth="2.400" strokeDasharray="5 4">
          <rect x="-7" y="-27" width="30" height="18" rx="5" />
          <rect x="-28" y="17" width="32" height="18" rx="5" />
          <rect x="-16" y="39" width="34" height="18" rx="5" />
        </g>
      </Sheet>
      <g className="tk-drop">
        <At x={109} y={33} r={4}>
          <rect x="-17" y="-9" width="34" height="21" rx="5" fill={INK} fillOpacity="0.22" />
          <rect x="-17" y="-12" width="34" height="21" rx="5" fill={BLUE} />
          <Rules d="M-8-1.500H8" color="#fff" width={4.400} />
        </At>
      </g>
    </>
  ),
  "nho-quen-roi-nho": (u) => (
    <>
      <Shade u={u} x={118} y={130} r={44} />
      <Sheet u={u} x={52} y={74} w={66} h={94} r={-9}>
        <Rules d="M-21-30h40M-21-17h32" color="#5f739f" width={4.400} />
        <Rules d="M-21-4h42M-21 9h26" color="#a9b8da" width={4.400} />
        <Rules d="M-21 22h36M-21 35h20" color="#e2e9f8" width={4.400} />
      </Sheet>
      <At x={122} y={70} move="tk-flip">
        <path d="M-27-46h54C27-20 7-14 7 0s20 20 20 46h-54C-27 20-7 14-7 0s-20-20-20-46Z" fill="#fff" fillOpacity="0.62" stroke="#fff" strokeWidth="3" />
        <path d="M-19-25h38C14-14 5-10 3 0h-6C-5-10-14-14-19-25Z" fill={GOLD} />
        <path d="M-23 45C-20 28-9 24 0 18c9 6 20 10 23 27Z" fill="#f0a21c" />
        <path d="M0 0v22" stroke={GOLD} strokeWidth="3" />
        <rect x="-35" y="-57" width="70" height="12" rx="5" fill={WOOD} />
        <rect x="-35" y="45" width="70" height="12" rx="5" fill={WOOD} />
        <path d="M-28-54h56M-28 48h56" stroke="#fff" strokeOpacity="0.32" strokeWidth="3" strokeLinecap="round" />
      </At>
    </>
  ),
  "nho-hom-nay": (u) => (
    <>
      <At x={100} y={96}>
        <path d="M-84 4a84 84 0 0 1 168 0Z" fill={INK} fillOpacity="0.16" />
        <path d="M0 0V-82A82 82 0 0 0-82 0Z" fill="#7cc0f7" />
        <path d="M0 0V-82A82 82 0 0 1 82 0Z" fill="#23418f" />
        <path d="M-82 0a82 82 0 0 1 24-58L0 0Z" fill="#ffd9a6" />
        <path d="M82 0a82 82 0 0 0-24-58L0 0Z" fill="#14264d" />
        <circle cx="-30" cy="-45" r="13" fill={GOLD} />
        <path d="M-30-64v-4M-30-22v-4M-49-45h-4M-7-45h-4M-43.500-58.500l-3-3M-16.500-31.500l3 3M-16.500-58.500l3-3M-43.500-31.500l-3 3" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
        <path d="M46-52a14 14 0 1 0 13 21 12 12 0 0 1-13-21Z" fill="#fff4d2" />
        <circle cx="22" cy="-62" r="2" fill="#fff" />
        <circle cx="66" cy="-14" r="2" fill="#fff" />
        <circle cx="34" cy="-18" r="1.700" fill="#fff" />
        <g transform="rotate(38)">
          <g className="tk-sway">
            <path d="M0 0v-70" stroke="#fff" strokeWidth="4.600" strokeLinecap="round" />
          </g>
        </g>
        <circle r="8" fill="#fff" />
      </At>
      <Sheet u={u} x={100} y={114} w={176} h={30}>
        <Rules d="M-76 0h30M-34 0h26M44 0h32" width={5.600} color={BLUE} />
        <rect x="4" y="-8" width="28" height="16" rx="5" fill="none" stroke={RED} strokeWidth="2.800" strokeDasharray="5 4" />
      </Sheet>
    </>
  ),
  "nho-ve-lai-hinh": (u) => (
    <>
      <Sheet u={u} x={96} y={70} w={150} h={122} r={-2}>
        <path d="M14 0C16 24 12 38 6 56" fill="none" stroke={GREEN} strokeWidth="5" strokeLinecap="round" />
        <path d={LEAF} transform="translate(10 42) scale(-.8 .7)" fill={GREEN} />
        <path d={LEAF} transform="translate(13 36) scale(.8 .7)" fill="none" stroke="#9fb0d3" strokeWidth="3" strokeDasharray="5 5" />
        <g transform="translate(14 -16)">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <ellipse
              key={i}
              cy="-22"
              rx="10.500"
              ry="17"
              transform={`rotate(${180 + i * 51.4})`}
              fill={i < 4 ? "#ff8a6f" : "none"}
              stroke={i < 4 ? "#e2572f" : "#9fb0d3"}
              strokeWidth={i < 4 ? 1.6 : 2.8}
              strokeDasharray={i < 4 ? undefined : "5 5"}
            />
          ))}
          <circle r="10" fill={GOLD} />
        </g>
        <path d="M-24-20h-20M-8 36h-30" stroke="#9fb0d3" strokeWidth="2.400" />
        <Rules d="M-68-24h20M-68-15h14M-64 32h22M-64 41h14" color="#5f739f" width={4} />
      </Sheet>
      <Pencil className="tk-pencil" x={142} y={74} r={42} len={54} />
    </>
  ),
  "nho-dong-tu": (u) => (
    <At x={6} y={4} s={0.94}>
      <Shade u={u} x={100} y={124} r={84} />
      <g className="tk-step">
        <Sheet u={u} x={36} y={84} w={62} h={64} r={-6}>
          <Letter x={0} y={8} size={25} color="#2554d8">
            go
          </Letter>
        </Sheet>
      </g>
      <g className="tk-step">
        <Sheet u={u} x={99} y={80} w={76} h={72} fill={GOLD}>
          <Letter x={0} y={8} size={24}>
            went
          </Letter>
        </Sheet>
      </g>
      <g className="tk-step">
        <Sheet u={u} x={165} y={84} w={68} h={64} r={6}>
          <Letter x={1} y={8} size={22} color="#2554d8">
            gone
          </Letter>
        </Sheet>
      </g>
      <Drawn d="M42 40C54 20 78 18 90 33" color={INK} />
      <Drawn d="M108 33C120 18 146 20 156 38" color={INK} />
      <Head x={95} y={40} r={56} s={0.95} />
      <Head x={161} y={45} r={62} s={0.95} />
    </At>
  ),
  "nho-trang-cong-thuc": (u) => (
    <>
      <Sheet u={u} x={92} y={70} w={146} h={122} r={-3}>
        <rect x="-60" y="-13" width="86" height="25" rx="6" fill="#ffe39a" />
        <Letter x={-10} y={-29} size={23}>
          a² + b² = c²
        </Letter>
        <Letter x={-17} y={7.500} size={23}>
          v = s : t
        </Letter>
        <Letter x={-15} y={43} size={23} color="#d13e25">
          S = a × h
        </Letter>
        <path d="M42-6v22h24Z" fill={SKY} stroke={BLUE} strokeWidth="3" strokeLinejoin="round" />
      </Sheet>
      <Pencil className="tk-pencil" x={136} y={116} r={44} len={56} color="#ff7a5e" />
    </>
  ),
  "nho-truc-thoi-gian": (u) => (
    <Sheet u={u} x={100} y={70} w={176} h={112} r={-1}>
      <Drawn d="M-78 6H70" color={INK} width={5} />
      <Head x={82} y={6} />
      {[
        [-58, -1, BLUE],
        [-22, 1, "#f0a21c"],
        [14, -1, GREEN],
        [50, 1, RED],
      ].map(([x, way, fill]) => (
        <g key={x} className="tk-node">
          <path d={`M${x} 6v${Number(way) * 16}`} stroke={String(fill)} strokeWidth="3.400" />
          <rect x={Number(x) - 16} y={way === 1 ? 20 : -40} width="33" height="28" rx="5" fill={String(fill)} />
          <Rules d={`M${Number(x) - 9} ${way === 1 ? 30 : -30}h19M${Number(x) - 9} ${way === 1 ? 39 : -21}h12`} color="#fff" width={3.600} />
          <circle cx={x} cy="6" r="8" fill="#fff" stroke={String(fill)} strokeWidth="5" />
        </g>
      ))}
    </Sheet>
  ),
  "nho-day-lai": (u) => (
    <>
      <Shade u={u} x={100} y={131} r={66} />
      <path d="M58 100 46 134M142 100l12 34" stroke="#8a5427" strokeWidth="7" strokeLinecap="round" />
      <rect x="22" y="14" width="156" height="96" rx="6" fill={INK} fillOpacity="0.2" />
      <rect x="22" y="9" width="156" height="96" rx="6" fill={u("wood")} />
      <rect x="29" y="16" width="142" height="82" rx="3" fill="#1c5245" />
      <circle cx="62" cy="54" r="13" fill="none" stroke={GOLD} strokeWidth="3.600" />
      <path d="M62 33v-6M62 81v-6M41 54h-6M89 54h-6M47 39l-4-4M77 69l4 4M77 39l4-4M47 69l-4 4" stroke={GOLD} strokeWidth="3.200" strokeLinecap="round" />
      <path className="tk-write" d={[42, 62, 82].map((y, i) => handwriting(41 + i * 6, 100, y, [160, 152, 134][i], 1.5)).join("")} fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
      <path d="M34 103h132v7H34Z" fill="#8a5427" />
      <path d="M112 100h17" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <rect x="138" y="95" width="20" height="9" rx="2" fill={RED} />
    </>
  ),
  "nho-ban-do-trong": () => (
    <>
      <path d="M18 38 60 24l40 14 40-14 42 14v90l-42-14-40 14-40-14-42 14Z" fill={INK} fillOpacity="0.18" />
      <path d="M18 32 60 18v90l-42 14ZM100 32l40-14v90l-40 14Z" fill="#fff" />
      <path d="M60 18l40 14v90l-40-14ZM140 18l42 14v90l-42-14Z" fill="#e3ebfd" />
      <path d="M36 62c4-14 20-18 32-16 14 2 18-8 34-8 18 0 20 12 36 12 14 0 26 4 26 16 0 14-16 14-20 24-6 14-22 10-34 12-16 2-22-8-38-8-20 0-40-16-36-32Z" fill="#9fdab8" />
      <path d="M70 47c6 10-4 18 4 26s22 4 28 14 4 10 8 18" fill="none" stroke="#5da9ee" strokeWidth="5" strokeLinecap="round" />
      <path d="m118 62 8-13 8 13ZM131 65l7-11 7 11Z" fill="#4f9a72" stroke="#4f9a72" strokeWidth="2" strokeLinejoin="round" />
      <g className="tk-node">
        <path d="M56 78c-8-10-10-13-10-17a10 10 0 0 1 20 0c0 4-2 7-10 17Z" fill={RED} />
        <circle cx="56" cy="61" r="4" fill="#fff" />
      </g>
      <g className="tk-node">
        <path d="M144 92c-8-10-10-13-10-17a10 10 0 0 1 20 0c0 4-2 7-10 17Z" fill={RED} />
        <circle cx="144" cy="75" r="4" fill="#fff" />
      </g>
      <circle className="tk-ring" cx="100" cy="68" r="12" fill="#fff" stroke={INK} strokeWidth="3" strokeDasharray="5 4" />
      <Letter x={100} y={74.500} size={18}>
        ?
      </Letter>
      <path d="m164 98 5 12-5-3.500-5 3.500Z" fill={INK} transform="translate(0 -6)" />
    </>
  ),
  "nho-chu-thanh-hinh": (u) => (
    <>
      {SIGNS.map((sign, i) => (
        <g key={i} className="tk-node">
          <Sheet u={u} x={44 + (i % 3) * 56} y={i < 3 ? 38 : 100} w={46} h={52} r={[-4, 2, 5, 3, -3, -5][i]}>
            {sign}
          </Sheet>
        </g>
      ))}
    </>
  ),
  "nho-ngoi-nha": (u) => (
    <>
      <Floor y={122} fill="#eeb23f" />
      <Shade u={u} x={100} y={126} r={74} />
      <path d="M40 58h120v68H40Z" fill="#fff" />
      <path d="M45 62h53v28H45Z" fill="#cfe0ff" />
      <path d="M102 62h53v28h-53Z" fill="#ffe1d5" />
      <path d="M45 94h53v28H45Z" fill="#fff0c4" />
      <path d="M102 94h53v28h-53Z" fill="#cdeedd" />
      <path d="M50 90v-9a4 4 0 0 1 4-4h26v13ZM50 82h30" fill={BLUE} />
      <path d="M128 90V76m-9 0h18l-4-9h-10Z" fill="#f0a21c" stroke="#8a5427" strokeWidth="2.600" />
      <path d="M54 122v-13h26v13M54 109h26" fill="none" stroke={WOOD} strokeWidth="4" />
      <path d="M120 122h16l-2-9h-12Z" fill={RED} />
      <path d={LEAF} transform="translate(127 113) scale(.42)" fill={GREEN} />
      <path d={LEAF} transform="translate(128 113) scale(-.42 .42)" fill={GREEN} />
      <path d="M28 60 100 10l72 50-6 7L100 21 34 67Z" fill={INK} fillOpacity="0.16" transform="translate(0 4)" />
      <path d="M46 58 100 21l54 37Z" fill="#ffe8dd" />
      <path d="M28 58 100 8l72 50-7 8L100 21 35 66Z" fill={u("red")} />
      {[
        [90, 71, "1"],
        [147, 71, "2"],
        [90, 103, "3"],
        [147, 103, "4"],
      ].map(([x, y, n]) => (
        <g key={n} className="tk-node">
          <Dot x={Number(x)} y={Number(y)} r={9.5} fill={INK} ink="#fff">
            {String(n)}
          </Dot>
        </g>
      ))}
    </>
  ),
  "nho-nguoc": (u) => (
    <>
      <Shade u={u} x={100} y={126} r={88} />
      {[1, 2, 3, 4].map((n, i) => (
        <g key={n} className="tk-node">
          <Sheet u={u} x={34 + i * 44} y={92} w={40} h={58} r={[-3, 2, -2, 3][i]} fill={n === 1 ? GOLD : undefined}>
            <Letter x={0} y={1} size={27} color={n === 1 ? INK : "#2554d8"}>
              {String(n)}
            </Letter>
            <Rules d="M-11 14h22" color={n === 1 ? "#a8730c" : undefined} width={4} />
          </Sheet>
        </g>
      ))}
      <Drawn d="M166 54C154 14 62 8 41 44" color={RED} width={7} />
      <Head x={34} y={58} r={114} s={1.35} color={RED} />
    </>
  ),
};
