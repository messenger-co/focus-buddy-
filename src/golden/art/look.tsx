import { Shade } from "../../ui/scene/Picture";
import { INK, Letter, lines, Pencil, Rules, Sheet } from "../../ui/scene/parts";
import { At, Blossom, BLUE, Bubble, Clock, clipId, CLOUD, DROP, Floor, GOLD, GREEN, LEAF, RED, Ruler, type Scene, SKY } from "./things";

/** A hand laid flat, drawn in one line from wrist to wrist. */
const HAND =
  "M-21 50C-22 36-28 27-36 16-46 3-36-7-27 3L-17 15C-20 0-24-14-26-28-27-40-15-42-12-31L-7-9C-8-22-8-34-7-45-6-55 5-55 6-45L7-9C10-22 13-32 17-41 21-51 32-46 29-35L20-3C24-12 29-19 34-25 41-33 50-25 45-16 38-3 33 10 29 22 25 33 23 41 23 50";

/** Observing: things of the house and what lies before the window. */
export const LOOK: Record<string, Scene> = {
  "quan-sat-am-thanh": (u) => (
    <Sheet u={u} x={100} y={70} w={150} h={122} r={-2}>
      <g fill="none" stroke="#a9c0f4" strokeWidth="2.800">
        <circle r="17" />
        <circle className="tk-ring" r="34" />
        <circle r="52" strokeDasharray="5 6" />
      </g>
      <circle r="7" fill={INK} />
      <circle cx="-35" cy="-27" r="13" fill={GOLD} />
      <path d="M-37-22v-12l8-2.500v11.500" fill="none" stroke={INK} strokeWidth="2.800" strokeLinejoin="round" />
      <circle cx="-39.500" cy="-22" r="3" fill={INK} />
      <circle cx="-31.500" cy="-25" r="3" fill={INK} />
      <circle cx="36" cy="-14" r="13" fill={RED} />
      <path d="M28.500-9c2-2 2-4 2-7a5.500 5.500 0 0 1 11 0c0 3 0 5 2 7ZM34-6.500a2.500 2.500 0 0 0 4 0" fill="#fff" />
      <circle cx="-20" cy="35" r="13" fill={BLUE} />
      <path d={DROP} transform="translate(-20 36) scale(.62)" fill="#fff" />
      <circle cx="44" cy="35" r="13" fill={GREEN} />
      <path d="M36 37c0-7 6-9 9-7 2-3 6-2 6 1l4 1.500-4 1.500c0 6-6 8-11 6l-5 2 2-4Z" fill="#fff" />
    </Sheet>
  ),
  "quan-sat-ban-tay": (u) => (
    <>
      <Sheet u={u} x={96} y={70} w={124} h={126} r={-3}>
        <path className="tk-write" d={HAND} transform="translate(-4 6)" fill="none" stroke={INK} strokeWidth="4.200" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
        <path d="M-14 24c8-6 18-7 28-3M-12 34c7-3 13-4 20-3" fill="none" stroke="#c3cfe8" strokeWidth="3" strokeLinecap="round" />
      </Sheet>
      <Pencil className="tk-pencil" x={119} y={124} r={42} len={66} />
    </>
  ),
  "quan-sat-bau-troi": (u) => (
    <>
      <rect x="10" y="17" width="180" height="112" rx="10" fill={INK} fillOpacity="0.2" />
      <rect x="10" y="11" width="180" height="112" rx="10" fill="#fff" />
      {[
        [18, "#5da9ee", "#d3ecff", 40, 84],
        [75, "#5da9ee", "#d3ecff", 100, 58],
        [132, "#4b83d6", "#ffd9b8", 162, 55],
      ].map(([x, top, foot, cx, cy], i) => (
        <g key={x}>
          <clipPath id={clipId(u, `pane${i}`)}>
            <rect x={x} y="19" width="50" height="96" rx="5" />
          </clipPath>
          <linearGradient id={clipId(u, `air${i}`)} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={String(top)} />
            <stop offset="1" stopColor={String(foot)} />
          </linearGradient>
          <g clipPath={u(`pane${i}`)}>
            <rect x={x} y="19" width="50" height="96" fill={u(`air${i}`)} />
            {i === 2 && <circle cx="150" cy="88" r="11" fill="#fff1c4" />}
            <g className="tk-slide">
              <path d={CLOUD} transform={`translate(${cx} ${cy}) scale(${1 + i * 0.16})`} fill="#fff" />
              <path d={CLOUD} transform={`translate(${Number(cx) + 16 - i * 12} ${Number(cy) + 26 - i * 6}) scale(.62)`} fill="#fff" fillOpacity="0.72" />
            </g>
          </g>
        </g>
      ))}
    </>
  ),
  "quan-sat-nguoi-lam-viec": (u) => (
    <>
      <Floor y={116} fill="#57b98f" />
      <Shade u={u} x={88} y={124} r={38} />
      <path d="M84 76C80 58 72 48 60 40M88 76V38M92 76c4-16 12-26 24-32" fill="none" stroke="#0f7f56" strokeWidth="4.600" strokeLinecap="round" />
      <path d={LEAF} transform="translate(88 62) scale(.72)" fill="#0f7f56" />
      <path d={LEAF} transform="translate(80 66) scale(-.62 .62)" fill="#23a066" />
      <Blossom x={57} y={36} s={1.45} fill="#fff" />
      <Blossom x={118} y={40} s={1.45} fill="#ffb42a" heart="#c8790c" />
      <g className="tk-rise">
        <Blossom x={88} y={35} s={1.65} fill="#ff7a5e" />
      </g>
      <path d="M70 70h36c-3 11 12 16 12 32 0 13-8 22-15 22H73c-7 0-15-9-15-22 0-16 15-21 12-32Z" fill={u("cover")} />
      <path d="M96 70h10c-3 11 12 16 12 32 0 13-8 22-15 22h-9c12-10 14-34 2-54Z" fill={INK} fillOpacity="0.16" />
      <path d="M66 98c12 6 32 6 44 0" stroke="#fff" strokeOpacity="0.6" strokeWidth="4" strokeLinecap="round" fill="none" />
      <g transform="translate(152 112) rotate(-14)">
        <path d="M-2-2-34-14M-2 2-34 10" stroke="#8fa1c9" strokeWidth="5" strokeLinecap="round" />
        <circle cx="8" cy="-8" r="7" fill="none" stroke={RED} strokeWidth="5" />
        <circle cx="8" cy="8" r="7" fill="none" stroke={RED} strokeWidth="5" />
      </g>
    </>
  ),
  "quan-sat-doan-roi-do": (u) => (
    <>
      <path d="M36 46v46M146 46v46" stroke={INK} strokeOpacity="0.55" strokeWidth="3" strokeDasharray="5 6" strokeLinecap="round" />
      <Pencil x={36} y={42} r={90} len={86} color="#ff7a5e" />
      <path d="M46 70h90" stroke={INK} strokeWidth="3.600" strokeLinecap="round" />
      <path d="m50 63-9 7 9 7M132 63l9 7-9 7" fill="none" stroke={INK} strokeWidth="3.600" strokeLinecap="round" strokeLinejoin="round" />
      <At x={20} y={92} move="tk-slide">
        <Ruler u={u} w={160} h={32} />
      </At>
      <g className="tk-ask" style={{ transformOrigin: "166px 30px" }}>
        <Bubble x={166} y={28} w={40} h={34}>
          <Letter x={0} y={9} size={26} color="#2554d8">
            ?
          </Letter>
        </Bubble>
      </g>
    </>
  ),
  "quan-sat-do-vat-cu": (u) => (
    <>
      <Floor y={118} fill="#57b98f" />
      <Shade u={u} x={100} y={125} r={76} />
      <path d="M146 40 172 6" stroke="#8fa1c9" strokeWidth="4" strokeLinecap="round" />
      <circle cx="172" cy="6" r="3.800" fill="#e3e9f8" />
      <path d="M74 40v-8a6 6 0 0 1 6-6h40a6 6 0 0 1 6 6v8" fill="none" stroke="#6b3f1c" strokeWidth="6" />
      <rect x="28" y="38" width="144" height="84" rx="13" fill={u("wood")} />
      <path d="M28 51a13 13 0 0 1 13-13h118a13 13 0 0 1 13 13v3H28Z" fill="#fff" fillOpacity="0.16" />
      <circle cx="68" cy="82" r="27" fill="#6b3f1c" />
      <path d="M50 70h36M45 78h46M45 86h46M50 94h36" stroke="#d99b5a" strokeWidth="3.400" strokeLinecap="round" />
      <rect x="106" y="54" width="56" height="24" rx="5" fill="#fff3d0" />
      <path d="M113 60v7M121 60v5M129 60v7M137 60v5M145 60v7M153 60v5" stroke="#a4683a" strokeWidth="2.200" strokeLinecap="round" />
      <g className="tk-slide" style={{ "--tx": "16px" } as object}>
        <path d="M126 57v18" stroke={RED} strokeWidth="3.600" strokeLinecap="round" />
      </g>
      <circle cx="119" cy="98" r="11" fill={u("gold")} />
      <circle cx="149" cy="98" r="11" fill={u("gold")} />
      <path d="M119 98v-7M149 98l5-5" stroke="#6b3f1c" strokeWidth="3" strokeLinecap="round" />
      <path d="M36 112l9-7M41 114l6-5" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  "quan-sat-ba-chiec-la": (u) => (
    <Sheet u={u} x={100} y={70} w={172} h={116} r={-1}>
      <g className="tk-node">
        <path d="M-56-24V-44" stroke="#0f7f56" strokeWidth="4" strokeLinecap="round" />
        <path d="M-56 34C-61 24-83 18-83-4-83-20-68-28-56-19-44-28-29-20-29-4-29 18-51 24-56 34Z" fill={u("leaf")} />
        <path d="M-56-18V26M-56-4-72-12M-56-4-40-12M-56 9-70 5M-56 9-42 5" stroke="#d9f7e5" strokeOpacity="0.85" strokeWidth="2.600" strokeLinecap="round" fill="none" />
      </g>
      <g className="tk-node">
        <path d="M0-44C15-24 15 10 0 34-15 10-15-24 0-44Z" fill="#c98d17" />
        <path d="M0-36V44M0-20l7-7M0-20l-7-7M0-4l9-8M0-4l-9-8M0 12l7-7M0 12l-7-7" stroke="#fff0c4" strokeOpacity="0.9" strokeWidth="2.600" strokeLinecap="round" fill="none" />
      </g>
      <g className="tk-node">
        <path d="M56 6V40" stroke="#9c3a1a" strokeWidth="4" strokeLinecap="round" />
        <path d="M56-46 63-29 79-35 75-18 88-9 72-3 74 13 56 6 38 13 40-3 24-9 37-18 33-35 49-29Z" fill="#ef7a45" stroke="#ef7a45" strokeWidth="5" strokeLinejoin="round" />
        <path d="M56 6V-34M56 2 74-10M56 2 38-10M56-6 70-24M56-6 42-24" stroke="#ffe1cd" strokeWidth="2.600" strokeLinecap="round" fill="none" />
      </g>
      <Rules d="M-70 47h28M-14 51h28M42 47h28" width={3.800} />
    </Sheet>
  ),
  "quan-sat-buc-tranh": (u) => (
    <>
      <At x={100} y={11} s={0.95} move="tk-sway">
        <path d="M0 0-56 24M0 0 56 24" stroke={INK} strokeOpacity="0.55" strokeWidth="2.600" />
        <circle r="4.400" fill={INK} />
        <rect x="-73" y="28" width="146" height="100" rx="5" fill={INK} fillOpacity="0.22" />
        <rect x="-73" y="22" width="146" height="100" rx="5" fill={u("gold")} />
        <rect x="-65" y="30" width="130" height="84" rx="2" fill="#b06f12" fillOpacity="0.5" />
        <clipPath id={clipId(u, "art")}>
          <rect x="-61" y="34" width="122" height="76" />
        </clipPath>
        <g clipPath={u("art")}>
          <path d="M-61 34H61v76H-61Z" fill="#ffe3b8" />
          <circle cx="24" cy="56" r="10" fill="#fff8e2" />
          <path d="M-70 88c8-6 10-26 20-30s12 8 16 16 8-2 12-12 14-6 18 8 8 12 14 4 12-18 20-12 10 22 20 26 12 0 20 0v24H-70Z" fill="#5a8fc4" />
          <path d="M-70 96c12-4 16-20 26-18s8 14 16 16 20 0 36-2 22-14 32-10 12 12 30 12v24H-70Z" fill="#2f6b77" />
          <path d="M-61 96H61v16H-61Z" fill="#8fc6e8" />
          <path d="M-22 100h34c-2 5-6 7-10 7h-14c-4 0-8-2-10-7Z" fill="#7a4a2b" />
          <path d="M-6 100v-9h9v9Z" fill="#c8790c" />
        </g>
      </At>
    </>
  ),
  "quan-sat-nuoc-tham": (u) => (
    <>
      <Floor y={118} fill="#57b98f" />
      <Shade u={u} x={90} y={125} r={42} />
      <path d="M62 62h56l-5 57a6 6 0 0 1-6 5.500H73a6 6 0 0 1-6-5.500Z" fill="#fff" fillOpacity="0.5" />
      <path d="M64.500 92h51L113 119a6 6 0 0 1-6 5.500H73a6 6 0 0 1-6-5.500Z" fill={u("water")} />
      <rect x="80" y="14" width="20" height="104" fill="#fff" />
      <g className="tk-fill" style={{ transformOrigin: "90px 118px" }}>
        <rect x="80" y="50" width="20" height="68" fill="#6fb6f5" fillOpacity="0.78" />
        <path d="M80 50c4-4 6 2 10 0s6-4 10 0v5H80Z" fill="#6fb6f5" fillOpacity="0.78" />
      </g>
      <path d="M80 28h7M80 38h11M80 48h7M80 58h11M80 68h7M80 78h11M80 88h7M80 98h11" stroke={INK} strokeOpacity="0.62" strokeWidth="2.200" />
      <path d="M62 62h56" stroke="#fff" strokeWidth="3.400" strokeLinecap="round" />
      <path d="m70 72 3 40" stroke="#fff" strokeOpacity="0.85" strokeWidth="4.600" strokeLinecap="round" />
      <Pencil x={48} y={16} r={90} len={72} color="#ff7a5e" />
      <Clock x={158} y={62} r={23} hour={-52} minute={50} />
    </>
  ),
  "quan-sat-ba-huong": (u) => (
    <g transform="translate(-7 0)">
      <Shade u={u} x={58} y={121} r={50} />
      <path d="M16 54h58v64H16Z" fill={u("cover")} />
      <path d="m16 54 22-22h58L74 54Z" fill={SKY} />
      <path d="m74 54 22-22v62l-22 24Z" fill="#17368c" />
      <path d="M36 118V88h18v30Z" fill={GOLD} />
      <g className="tk-node">
        <Sheet u={u} x={132} y={38} w={48} h={50}>
          <path d="M-16-10h32v20h-32Z" fill={SKY} />
        </Sheet>
      </g>
      <g className="tk-node">
        <Sheet u={u} x={132} y={97} w={48} h={54}>
          <path d="M-16-18h32v36h-32Z" fill={BLUE} />
          <path d="M-5 18V2H5v16Z" fill={GOLD} />
        </Sheet>
      </g>
      <g className="tk-node">
        <Sheet u={u} x={181} y={97} w={38} h={54}>
          <path d="M-9-18H9v36H-9Z" fill="#17368c" />
        </Sheet>
      </g>
    </g>
  ),
  "quan-sat-dem-ben-cua-so": (u) => (
    <Sheet u={u} x={100} y={70} w={160} h={122} r={-2}>
      {[
        [-54, 34, BLUE, 3],
        [-18, 56, "#ffbf3c", 5],
        [18, 44, GREEN, 4],
        [54, 20, RED, 2],
      ].map(([x, h, fill, n], i) => (
        <g key={i}>
          <g className="tk-step">
            <rect x={Number(x) - 12} y={46 - Number(h)} width="24" height={h} rx="3" fill={String(fill)} />
          </g>
          <path
            d={Array.from({ length: Math.min(4, Number(n)) }, (_, k) => `M${Number(x) - 9 + k * 6} ${32 - Number(h)}v-13`).join("") + (Number(n) > 4 ? `M${Number(x) - 14} ${30 - Number(h)}l26-9` : "")}
            stroke={INK}
            strokeWidth="2.800"
            strokeLinecap="round"
          />
        </g>
      ))}
      <path d="M-72 47H72" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    </Sheet>
  ),
  "quan-sat-ban-do-phong": (u) => (
    <>
      <Sheet u={u} x={94} y={66} w={158} h={114} r={-2}>
        <path d={lines(-72, -48, Array(9).fill(144), 12) + Array.from({ length: 13 }, (_, i) => `M${-72 + i * 12}-50v100`).join("")} stroke="#dbe5fa" strokeWidth="1.500" />
        <rect x="-55" y="-34" width="30" height="42" rx="4" fill={SKY} />
        <rect x="-51" y="-30" width="22" height="11" rx="3" fill="#fff" />
        <rect x="14" y="-34" width="40" height="17" rx="3" fill="#ffbf3c" />
        <circle cx="34" cy="-8" r="6.500" fill="#d79a5a" />
        <rect x="44" y="8" width="11" height="28" rx="2.500" fill={GREEN} />
        <path d="M-12 40V16A24 24 0 0 1 12 40" fill="none" stroke={INK} strokeWidth="2.400" strokeDasharray="4 4" />
        <path d="M12 40h46v-79H-60v79h48" fill="none" stroke={INK} strokeWidth="5.500" strokeLinecap="round" strokeLinejoin="round" />
      </Sheet>
      <At x={74} y={112} r={-9} move="tk-slide">
        <Ruler u={u} w={118} h={20} />
      </At>
    </>
  ),
  "quan-sat-con-lac": (u) => (
    <>
      <path d="M-300 14h412v13h-412Z" fill="#a4683a" />
      <path d="M-300 14h412v3h-412Z" fill="#fff" fillOpacity="0.3" />
      <path d="M18 27h13v300H18Z" fill="#8a5427" />
      <path d="M133 99A78 78 0 0 1 64 99" fill="none" stroke={INK} strokeOpacity="0.5" strokeWidth="3" strokeDasharray="5 7" strokeLinecap="round" />
      <At x={98} y={22}>
        <g transform="rotate(26)" opacity="0.32">
          <path d="M0 0v74" stroke={INK} strokeWidth="2.600" />
          <circle cy="82" r="13" fill={RED} />
        </g>
        <g transform="rotate(-26)">
          <g className="tk-swing">
            <path d="M0 0v74" stroke={INK} strokeWidth="2.600" />
            <circle cy="86" r="14" fill={INK} fillOpacity="0.18" />
            <circle cy="82" r="14" fill={u("red")} />
            <circle cx="4.500" cy="77" r="3.800" fill="#fff" fillOpacity="0.7" />
          </g>
        </g>
        <circle r="4.600" fill={INK} />
      </At>
      <Clock x={170} y={44} r={22} hour={100} minute={-30} />
      <g transform="translate(176 76) rotate(90)">
        <Ruler u={u} w={56} h={17} />
      </g>
    </>
  ),
};
