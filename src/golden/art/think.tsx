import { Shade } from "../../ui/scene/Picture";
import { INK, Lens, Letter, lines, Pencil, Phone, Rules, Sheet } from "../../ui/scene/parts";
import { At, BLUE, Bubble, Drawn, Floor, GOLD, GREEN, Head, LEAF, RED, type Scene, SKY, WOOD } from "./things";

/** A pile of `n` coins standing on the point x, y. */
const Coins = ({ x, y, n }: { x: number; y: number; n: number }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(${x + (i % 2 ? 1.5 : -1)} ${y - i * 8})`}>
        <path d="M-17-8v8a17 5.500 0 0 0 34 0v-8Z" fill="#d98e12" />
        <ellipse cy="-8" rx="17" ry="5.500" fill={i === n - 1 ? "#ffd873" : "#f0b130"} />
      </g>
    ))}
  </>
);

/** Thinking: things that are weighed, taken apart and put in order. */
export const THINK: Record<string, Scene> = {
  "tu-duy-goc-hoc-tap": (u) => (
    <>
      <rect x="8" y="24" width="138" height="102" rx="10" fill={INK} fillOpacity="0.2" />
      <rect x="8" y="18" width="138" height="102" rx="10" fill={u("wood")} />
      <path d="M14 40h126M14 66h126M14 92h126" stroke="#6b3f1c" strokeOpacity="0.2" strokeWidth="2" />
      <circle cx="38" cy="46" r="26" fill={u("sun")} />
      <circle cx="38" cy="46" r="13" fill={GOLD} />
      <circle cx="38" cy="46" r="6" fill="#fff6d8" />
      <g transform="translate(78 78) rotate(-5)">
        <path d="M-34-22h68v48h-68Z" fill={INK} fillOpacity="0.2" transform="translate(0 4)" />
        <path d="M-34-24H0v48h-34Z" fill="#fff" />
        <path d="M0-24h34v48H0Z" fill="#eef3ff" />
        <Rules d={lines(-28, -14, [20, 22, 16], 9) + lines(7, -14, [20, 15], 9)} width={3.200} />
        <path d="M0-24v48" stroke="#c3cfe8" strokeWidth="2.400" />
      </g>
      <Pencil x={98} y={100} r={64} len={30} color="#ff7a5e" />
      <rect x="112" y="28" width="22" height="38" rx="5" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="3" strokeDasharray="5 5" />
      <Drawn d="M128 24C138 6 158 6 168 22" color={INK} width={4} />
      <Head x={172} y={32} r={66} s={0.95} />
      <g className="tk-slide" style={{ "--tx": "7px" } as object}>
        <Phone u={u} x={172} y={98} h={56} r={5} back={INK} />
      </g>
    </>
  ),
  "tu-duy-hop-viec": (u) => (
    <>
      <Floor y={120} fill="#e58f74" />
      <Shade u={u} x={100} y={127} r={68} />
      <path d="M46 62h108l-8 16H54Z" fill="#7d1c0d" />
      <Sheet u={u} x={68} y={52} w={40} h={54} r={-13}>
        <path d={LEAF} transform="translate(-8 0) scale(.72)" fill={GREEN} />
      </Sheet>
      <Sheet u={u} x={134} y={52} w={40} h={54} r={12}>
        <path d="M-6 0v-18l14-4v17" fill="none" stroke={BLUE} strokeWidth="3.600" strokeLinejoin="round" />
        <circle cx="-9.500" cy="0" r="4.600" fill={BLUE} />
        <circle cx="4.500" cy="-4" r="4.600" fill={BLUE} />
      </Sheet>
      <g className="tk-rise">
        <Sheet u={u} x={101} y={45} w={44} h={58} r={-2} fill="#ffe7a8">
          <circle cy="-8" r="13" fill="#fff" stroke={INK} strokeWidth="2.600" />
          <path d="m0-14.500 6 4.400-2.300 7h-7.400l-2.300-7Z" fill={INK} />
        </Sheet>
      </g>
      <path d="M46 70h108v50a7 7 0 0 1-7 7H53a7 7 0 0 1-7-7Z" fill={u("red")} />
      <path d="M46 70h108v8H46Z" fill={INK} fillOpacity="0.14" />
      <rect x="72" y="88" width="56" height="24" rx="5" fill="#fff5e4" />
      <Rules d="M83 100h34" color="#c63d24" width={5} />
    </>
  ),
  "tu-duy-don-dau-oc": (u) => (
    <>
      <Sheet u={u} x={150} y={72} w={84} h={116} r={2}>
        <Rules d={lines(-28, -22, [56, 44, 54, 34, 48], 14)} width={4.200} />
      </Sheet>
      <Drawn
        d="M48 78C22 62 24 30 50 28s40 34 14 44-52-20-30-40 58-8 54 18-38 50-60 34S24 56 44 44s46 8 40 34-40 34-52 16 14-46 40-48 34 24 22 42S70 100 84 80s20-40 40-42h52"
        color={RED}
        width={4.6}
      />
      <Head x={184} y={38} r={0} s={0.9} color={RED} />
    </>
  ),
  "tu-duy-mot-tuan": (u) => (
    <>
      <Sheet u={u} x={100} y={74} w={168} h={116} r={-1}>
        <path d="M-84-53a5 5 0 0 1 5-5H79a5 5 0 0 1 5 5v13H-84Z" fill={RED} />
        <path d="M-62-49h8M-39-49h8M-16-49h8M7-49h8M30-49h8M53-49h8" stroke="#fff" strokeWidth="4" strokeLinecap="round" transform="translate(-13 0)" />
        <path d="M65-49h8" stroke="#ffd9cd" strokeWidth="4" strokeLinecap="round" />
        <path d="M-60-36v88M-36-36v88M-12-36v88M12-36v88M36-36v88M60-36v88" stroke="#dbe4f7" strokeWidth="2" />
        {[
          [0, 20, 32, BLUE],
          [0, -2, 18, GOLD],
          [1, 34, 18, GREEN],
          [2, 12, 40, SKY],
          [3, 26, 26, RED],
          [3, 4, 18, BLUE],
          [4, 34, 18, GOLD],
          [6, 30, 22, GREEN],
        ].map(([day, y, h, fill], i) => (
          <rect key={i} x={-81 + Number(day) * 24} y={y} width="18" height={h} rx="4" fill={String(fill)} />
        ))}
        <rect x="39" y="20" width="18" height="32" rx="4" fill="none" stroke="#9fb0d3" strokeWidth="2.400" strokeDasharray="4 4" />
      </Sheet>
      <g className="tk-drop">
        <rect x="138" y="44" width="20" height="34" rx="4" fill={INK} fillOpacity="0.2" />
        <rect x="138" y="40" width="20" height="34" rx="4" fill="#ff8a3d" />
      </g>
    </>
  ),
  "tu-duy-de-nham": (u) => (
    <Sheet u={u} x={100} y={70} w={172} h={118} r={-1}>
      <g className="tk-apart-a">
        <circle cx="-27" r="46" fill="#5b86f0" />
        <Rules d="M-60-14h22M-62 1h22M-58 16h18" color="#fff" width={4.600} />
      </g>
      <g className="tk-apart-b">
        <circle cx="27" r="46" fill="#ffcf5c" />
        <Rules d="M40-14h20M42 1h20M40 16h16" color="#7a5a10" width={4.600} />
      </g>
      <path d="M0-37.200A46 46 0 0 1 0 37.200 46 46 0 0 1 0-37.200Z" fill={GREEN} />
      <path d="m-8 0 6 6.500L9-6" fill="none" stroke="#fff" strokeWidth="5.500" strokeLinecap="round" strokeLinejoin="round" />
    </Sheet>
  ),
  "tu-duy-nam-lan-vi-sao": (u) => (
    <>
      {["#f9d0be", "#f0a98f", "#de8468", "#bd6148", "#8e3f2c"].map((fill, i) => (
        <path key={fill} d={`M-300 ${28 + i * 20}h800v400h-800Z`} fill={fill} />
      ))}
      <path d="M78 20h44v98a8 8 0 0 1-8 8H86a8 8 0 0 1-8-8Z" fill="#4d1d12" />
      <circle className="tk-glow" cx="100" cy="112" r="30" fill={u("sun")} />
      <path d="M91 14v88M109 14v88" stroke="#f3d3a2" strokeWidth="3.600" strokeLinecap="round" />
      <path d="M91 24h18M91 37h18M91 50h18M91 63h18M91 76h18M91 89h18" stroke="#f3d3a2" strokeWidth="3.200" />
      <g className="tk-ring">
        <path d="m100 104 11 9-11 13-11-13Z" fill={GOLD} stroke="#fff6d8" strokeWidth="2" strokeLinejoin="round" />
      </g>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} className="tk-node">
          <Letter x={i % 2 ? 148 : 52} y={44 + i * 20} size={19} color={i < 2 ? "#8e3f2c" : "#ffe9df"}>
            ?
          </Letter>
        </g>
      ))}
    </>
  ),
  "tu-duy-ra-lenh": (u) => (
    <Sheet u={u} x={100} y={70} w={164} h={128} r={0}>
      <Drawn d="M-22-40v16M-22 10v14M4-6h26M-46 38h-20v-44h14" color={INK} width={3.8} />
      <Head x={-22} y={-20} r={90} s={0.72} />
      <Head x={-22} y={28} r={90} s={0.72} />
      <Head x={36} y={-6} r={0} s={0.72} />
      <Head x={-47} y={-6} r={0} s={0.72} />
      <g className="tk-node">
        <rect x="-46" y="-57" width="48" height="20" rx="10" fill={GOLD} />
        <Rules d="M-33-47h22" color="#7a5a10" width={4} />
      </g>
      <g className="tk-node">
        <path d="M-22-25 6-6-22 13-50-6Z" fill={BLUE} stroke={BLUE} strokeWidth="3" strokeLinejoin="round" />
        <Letter x={-22} y={1.500} size={21} color="#fff">
          ?
        </Letter>
      </g>
      <g className="tk-node">
        <rect x="36" y="-18" width="40" height="24" rx="5" fill={GREEN} />
        <Rules d="M45-6h22" color="#fff" width={4} />
      </g>
      <g className="tk-node">
        <rect x="-46" y="28" width="48" height="22" rx="5" fill={RED} />
        <Rules d="M-34 39h24" color="#fff" width={4} />
      </g>
    </Sheet>
  ),
  "tu-duy-nguyen-nhan": () => (
    <>
      <path d="M-300 80h800v400h-800Z" fill="#cf7f63" />
      <path d="M-300 80h800v5h-800Z" fill="#a95a42" />
      <g fill="none" stroke="#7a4a2b" strokeLinecap="round">
        <path d="M100 58C84 50 66 48 52 40M100 52C94 38 88 28 82 20M100 52C106 38 114 28 120 20M100 58C116 50 134 48 148 40" strokeWidth="5" />
        <path d="M100 84C82 90 64 92 48 104M100 86C94 98 88 108 82 116M100 86C106 98 112 108 118 116M100 84C118 90 136 92 152 104" strokeWidth="5" />
        <path d="M100 48v44" strokeWidth="13" />
      </g>
      {[
        [48, 36, 15],
        [80, 18, 15],
        [120, 18, 15],
        [152, 36, 15],
      ].map(([x, y, r]) => (
        <g key={x} className="tk-node">
          <circle cx={x} cy={y} r={r} fill={GREEN} />
          <circle cx={x + 4} cy={y - 4} r={r * 0.6} fill="#fff" fillOpacity="0.16" />
          <Rules d={`M${x - 7} ${y - 3}h14M${x - 7} ${y + 4}h9`} color="#fff" width={3.400} />
        </g>
      ))}
      {[
        [46, 106],
        [82, 119],
        [118, 119],
        [154, 106],
      ].map(([x, y], i) => (
        <g key={x} className="tk-node">
          <circle cx={x} cy={y} r="12.500" fill={i === 1 ? INK : GOLD} />
          <Rules d={`M${x - 6} ${y}h12`} color={i === 1 ? "#fff" : "#7a5a10"} width={3.800} />
        </g>
      ))}
    </>
  ),
  "tu-duy-tin-don": (u) => (
    <>
      <Bubble x={92} y={58} w={146} h={86}>
        <Rules d="M-56-22h46M-56-7h56M-56 8h40M-56 23h50" color="#9fb0d3" width={5} />
      </Bubble>
      <g className="tk-lens">
        <Lens u={u} x={126} y={62} r={33} />
        <path d="M126 45v19" stroke={RED} strokeWidth="9" strokeLinecap="round" />
        <circle cx="126" cy="78" r="5" fill={RED} />
      </g>
    </>
  ),
  "tu-duy-chi-tieu": (u) => (
    <>
      <Floor y={116} fill="#e58f74" />
      <Shade u={u} x={64} y={124} r={52} />
      <Shade u={u} x={150} y={124} r={34} />
      <Coins x={30} y={120} n={3} />
      <Coins x={68} y={120} n={7} />
      <Coins x={106} y={120} n={5} />
      <path d="M128 60h46v52a10 10 0 0 1-10 10h-26a10 10 0 0 1-10-10Z" fill="#fff" fillOpacity="0.55" />
      <path d="M130 98h42v14a9 9 0 0 1-9 9h-24a9 9 0 0 1-9-9Z" fill="#f0b130" />
      <ellipse cx="151" cy="98" rx="21" ry="5" fill="#ffd873" />
      <path d="M128 60h46" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <path d="M136 70v34" stroke="#fff" strokeOpacity="0.85" strokeWidth="4.600" strokeLinecap="round" />
      <g className="tk-drop">
        <circle cx="152" cy="30" r="17" fill="#d98e12" />
        <circle cx="152" cy="28" r="17" fill="#ffd873" />
        <circle cx="152" cy="28" r="12.500" fill="none" stroke="#d98e12" strokeWidth="2.400" />
        <Letter x={152} y={35} size={19} color="#a8650c">
          đ
        </Letter>
      </g>
    </>
  ),
  "tu-duy-uoc-luong": (u) => (
    <>
      <Floor y={116} fill="#e58f74" />
      <Shade u={u} x={92} y={125} r={50} />
      <path d="M56 40h72v68a16 16 0 0 1-16 16H72a16 16 0 0 1-16-16Z" fill="#fff" fillOpacity="0.55" />
      {[
        [69, 112, BLUE], [86, 113, GOLD], [103, 112, GREEN], [118, 108, RED],
        [66, 96, RED], [82, 98, "#fff"], [98, 97, BLUE], [114, 93, GOLD],
        [70, 80, GOLD], [87, 83, GREEN], [103, 81, "#23418f"], [119, 78, "#fff"],
        [65, 65, GREEN], [80, 67, BLUE], [96, 66, RED], [112, 63, GOLD],
      ].map(([x, y, fill], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="8.800" fill={String(fill)} />
          <circle cx={Number(x) + 2.8} cy={Number(y) - 3} r="2.600" fill="#fff" fillOpacity="0.75" />
        </g>
      ))}
      <path d="M64 52v56" stroke="#fff" strokeOpacity="0.8" strokeWidth="4.600" strokeLinecap="round" />
      <rect x="50" y="22" width="84" height="20" rx="6" fill={u("red")} />
      <path d="M50 34h84v2a6 6 0 0 1-6 6H56a6 6 0 0 1-6-6Z" fill={INK} fillOpacity="0.16" />
      <g className="tk-ask" style={{ transformOrigin: "160px 46px" }}>
        <Bubble x={160} y={46} w={46} h={42}>
          <Letter x={0} y={11} size={31} color="#2554d8">
            ?
          </Letter>
        </Bubble>
      </g>
    </>
  ),
  "tu-duy-cau-do": (u) => (
    <>
      <Shade u={u} x={100} y={124} r={80} />
      <g className="tk-slide" style={{ "--tx": "9px" } as object}>
        <At x={56} y={72} s={1.62} r={-4}>
          <path d="M-24-24h48v14c5-5 15-4 15 10s-10 15-15 10v14h-48V10c5 5 15 4 15-10s-10-15-15-10Z" fill={INK} fillOpacity="0.2" transform="translate(0 4)" />
          <path d="M-24-24h48v14c5-5 15-4 15 10s-10 15-15 10v14h-48V10c5 5 15 4 15-10s-10-15-15-10Z" fill={u("cover")} />
          <Rules d="M-1-8h14M-1 2h16M-1 12h10" color="#fff" width={3.200} />
        </At>
      </g>
      <g className="tk-slide" style={{ "--tx": "-9px" } as object}>
        <At x={150} y={72} s={1.62} r={3}>
          <path d="M-24-24H-7c-5-5-4-15 10-15s15 10 10 15h11v48h-48V10c5 5 15 4 15-10s-10-15-15-10Z" fill={INK} fillOpacity="0.2" transform="translate(0 4)" />
          <path d="M-24-24H-7c-5-5-4-15 10-15s15 10 10 15h11v48h-48V10c5 5 15 4 15-10s-10-15-15-10Z" fill={u("gold")} />
          <Letter x={8} y={11} size={24}>
            ?
          </Letter>
        </At>
      </g>
    </>
  ),
  "tu-duy-hai-ben": (u) => (
    <>
      <Floor y={120} fill="#e58f74" />
      <Shade u={u} x={100} y={125} r={40} />
      <path d="M95 34h10v84H95Z" fill={WOOD} />
      <path d="M72 116h56a6 6 0 0 1 6 6v2H66v-2a6 6 0 0 1 6-6Z" fill="#8a5427" />
      <At x={100} y={30} move="tk-sway">
        <path d="M-64 0H64" stroke={INK} strokeWidth="6.500" strokeLinecap="round" />
        <path d="M-60 2-84 56M-60 2-36 56M60 2 36 56M60 2l24 54" stroke={INK} strokeOpacity="0.5" strokeWidth="2.400" />
        <path d="M-90 56h60c-3 12-14 17-30 17s-27-5-30-17Z" fill={u("steel")} />
        <path d="M30 56h60c-3 12-14 17-30 17S33 68 30 56Z" fill={u("steel")} />
        <rect x="-83" y="22" width="46" height="30" rx="8" fill={BLUE} />
        <path d="M-74 48h13l-11 11Z" fill={BLUE} />
        <Rules d="M-74 32h28M-74 41h18" color="#fff" width={4} />
        <rect x="37" y="22" width="46" height="30" rx="8" fill={GOLD} />
        <path d="M74 48H61l11 11Z" fill={GOLD} />
        <Rules d="M46 32h28M46 41h18" color="#7a5a10" width={4} />
        <circle r="8" fill={GOLD} />
        <circle r="3.400" fill={INK} />
      </At>
    </>
  ),
};
