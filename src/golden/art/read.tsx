import { handwriting } from "../../ui/desk/handwriting";
import { Shade } from "../../ui/scene/Picture";
import { Book, INK, Letter, lines, Pencil, Rules, Sheet } from "../../ui/scene/parts";
import { At, Blossom, BLUE, Bubble, Cover, Dot, Drawn, Floor, GOLD, GREEN, RED, type Scene, Tag } from "./things";

/** A theatre mask, its middle at 0, 0: a character without being anybody. */
const Mask = ({ fill, ink, sad }: { fill: string; ink: string; sad?: boolean }) => (
  <>
    <path d="M-31-27C-12-36 12-36 31-27 36 0 23 31 0 38-23 31-36 0-31-27Z" fill={INK} fillOpacity="0.2" transform="translate(0 5)" />
    <path d="M-31-27C-12-36 12-36 31-27 36 0 23 31 0 38-23 31-36 0-31-27Z" fill={fill} />
    <path d="M0-33.700C11-33.700 22-31 31-27 36 0 23 31 0 38 14 20 14-14 0-33.700Z" fill={INK} fillOpacity="0.1" />
    {sad ? (
      <>
        <path d="M-20-3c3-6 10-8 14-5-1 5-9 8-14 5ZM20-3c-3-6-10-8-14-5 1 5 9 8 14 5Z" fill={ink} />
        <path d="M-12 21c4-11 20-11 24 0" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
      </>
    ) : (
      <>
        <path d="M-21-5c4-7 12-7 15 0-4 3-11 3-15 0ZM21-5c-4-7-12-7-15 0 4 3 11 3 15 0Z" fill={ink} />
        <path d="M-15 10c9 4 21 4 30 0-2 11-8 16-15 16s-13-5-15-16Z" fill={ink} />
      </>
    )}
  </>
);

/** Reading: paper, books and what is asked of them. */
export const READ: Record<string, Scene> = {
  "doc-dat-ten-doan": (u) => (
    <>
      <Sheet u={u} x={118} y={70} w={104} h={124} r={2}>
        {[-46, -8, 30].map((y, i) => (
          <Rules key={y} d={lines(-34, y, [[68, 74, 50], [74, 60, 70], [66, 74, 42]][i], 9.6)} width={3.800} />
        ))}
      </Sheet>
      <Tag x={86} y={36} w={56} fill={BLUE} />
      <Tag x={84} y={74} w={56} fill={GREEN} />
      <g className="tk-slide" style={{ "--tx": "9px" } as object}>
        <Tag x={74} y={112} w={56} fill={GOLD} ink={INK} />
      </g>
    </>
  ),
  "doc-doan-tiep": (u) => (
    <>
      <At x={14} y={17} s={0.86}>
        <Book u={u} x={100} y={58}>
          <path d="M-58 19c12-3 26-3 40 0M-58 32c12-3 26-3 40 0M-58 45c12-3 26-3 40 0M-58 58c12-3 20-3 28-2" stroke="#9fb0d3" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M16 19c14-4 28-4 42-1M16 32c10-3 16-3 22-2" stroke="#9fb0d3" strokeWidth="4" strokeLinecap="round" fill="none" />
        </Book>
      </At>
      <Drawn d="M122 86C104 62 78 60 62 38" color={GREEN} />
      <Drawn d="M124 84C122 62 118 50 112 32" color={RED} />
      <Drawn d="M127 86C138 66 152 62 158 44" />
      {(
        [
          [58, 30, GREEN],
          [111, 20, RED],
          [162, 34, BLUE],
        ] as const
      ).map(([x, y, fill]) => (
        <g key={x} className="tk-node">
          <Dot x={x} y={y} r={14} fill={fill} ink="#fff">
            ?
          </Dot>
        </g>
      ))}
    </>
  ),
  "doc-moi-trang-mot-cau": (u) => (
    <>
      {[-32, -16, 0, 16, 32].map((a, i) => (
        <g key={a} className={i < 2 ? "tk-fan-a" : i > 2 ? "tk-fan-b" : undefined}>
          <g transform={`rotate(${a} 100 176)`}>
            <Sheet u={u} x={100} y={70} w={50} h={78}>
              <Rules d={lines(-16, -25, [32, 26], 9)} width={3.400} />
              <Rules d="M-16 0h32" color={["#1f9d78", "#3f6de6", "#f0a21c", "#e24a30", "#14264d"][i]} width={5.200} />
              <Rules d={lines(-16, 13, [30, 20], 9)} width={3.400} />
            </Sheet>
          </g>
        </g>
      ))}
    </>
  ),
  "doc-bai-sap-hoc": (u) => (
    <>
      <Book u={u} x={96} y={50}>
        <path d="M-58 19c12-3 26-3 40 0M-58 31c12-3 26-3 32-1" stroke="#c3cfe8" strokeWidth="4" strokeLinecap="round" fill="none" />
        <Drawn d="M-54 54C-42 40-26 42-16 50s22 10 30-2 14-20 32-20" color="#f0a21c" width={6} />
        <circle cx="-54" cy="54" r="6.500" fill={INK} />
      </Book>
      <g className="tk-rise">
        <path d="M144 80V20" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <path d="M146 18h36l-9 11.500 9 11.500h-36Z" fill={RED} />
        <path d="M146 18h10v23h-10Z" fill="#fff" fillOpacity="0.18" />
      </g>
    </>
  ),
  "doc-hoi-tac-gia": (u) => (
    <>
      <Cover u={u} x={68} y={74} w={76} h={98} r={-7}>
        <rect x="-20" y="-30" width="48" height="24" rx="4" fill="#fff" fillOpacity="0.92" />
        <Rules d="M-11-18h30" color={BLUE} width={4.600} />
        <Rules d="M-6 26h24" color="#fff" width={4} />
      </Cover>
      <g className="tk-ask" style={{ transformOrigin: "140px 50px" }}>
        <Bubble x={140} y={44} w={64} h={48}>
          <Letter x={0} y={13} size={36} color="#2554d8">
            ?
          </Letter>
        </Bubble>
      </g>
      <Bubble x={152} y={104} w={46} h={34} fill={GOLD} tail={-1}>
        <Letter x={0} y={8.500} size={24}>
          ?
        </Letter>
      </Bubble>
    </>
  ),
  "doc-tu-la": (u) => (
    <>
      <Shade u={u} x={98} y={128} r={58} />
      <g className="tk-rise">
        <Sheet u={u} x={86} y={34} w={34} h={42} fill="#ffcf5c">
          <Letter x={0} y={0} size={21}>
            ?
          </Letter>
        </Sheet>
      </g>
      {[BLUE, GREEN, "#f0a21c", "#8fb2ff", "#14264d"].map((fill, i) => (
        <rect key={fill} x="132" y={44 + i * 15.5} width="18" height="12" rx="4" fill={fill} />
      ))}
      <path d="M118 38h20v82a6 6 0 0 1-6 6h-14Z" fill="#f4f7ff" />
      <path d="M124 42v80M130 42v80" stroke="#c3cfe8" strokeWidth="2" />
      <rect x="46" y="34" width="78" height="92" rx="7" fill={u("red")} />
      <path d="M46 41a7 7 0 0 1 7-7h6v92h-6a7 7 0 0 1-7-7Z" fill={INK} fillOpacity="0.28" />
      <rect x="68" y="50" width="46" height="30" rx="4" fill="#fff" fillOpacity="0.94" />
      <Letter x={91} y={72} size={20} color="#c63d24">
        A–Z
      </Letter>
      <Rules d="M78 100h26" color="#ffd9cd" width={4.400} />
    </>
  ),
  "doc-su-that-y-kien": (u) => (
    <>
      <Sheet u={u} x={98} y={70} w={150} h={118} r={-2}>
        <Rules d="M-62-43h84" color={INK} width={10} />
        <rect x="34" y="-50" width="30" height="24" rx="3" fill="#8fb2ff" />
        <path d="M34-29 45-40l7 7 5-5 7 9a3 3 0 0 1-3 3H37a3 3 0 0 1-3-3Z" fill="#23418f" />
        <Rules d={lines(-62, -24, [52, 0, 54, 46, 0, 30], 13)} width={4} />
        <Rules d={lines(10, -11, [52, 44, 0, 50, 28], 13)} width={4} />
        <Rules d="M-62-11h48" color="#5f739f" width={4} />
        <Drawn d="M-62-3.500h48" />
        <Rules d="M-62 28h50" color="#5f739f" width={4} />
        <Drawn d="M-62 35.500h50" />
        <Rules d="M10 15h46" color="#5f739f" width={4} />
        <path d="M10 22.500h50" stroke={RED} strokeWidth="4.400" strokeLinecap="round" strokeDasharray="6 8" />
      </Sheet>
      <Pencil className="tk-pencil" x={162} y={92} r={36} len={52} color="#ff7a5e" />
    </>
  ),
  "doc-tho-cham": (u) => (
    <>
      <circle cx="146" cy="50" r="52" fill={u("sun")} />
      <circle cx="146" cy="50" r="25" fill="#fff4d2" />
      <Sheet u={u} x={72} y={76} w={92} h={110} r={-5}>
        <Rules d="M-20-36h40M-27-23h54M-17-10h34" color="#7d90bd" width={4.200} />
        <Rules d="M-24 14h48M-16 27h32M-22 40h44" color="#7d90bd" width={4.200} />
      </Sheet>
      <At x={204} y={22} move="tk-sway">
        <path d="M0 0C-26 2-44 18-64 24c-16 5-26 4-38 12M-44 17c-4 12-12 18-22 24M-20 6c2 12-2 22-8 30" fill="none" stroke="#7a4a2b" strokeWidth="4.600" strokeLinecap="round" />
        <Blossom x={-20} y={5} s={0.95} />
        <Blossom x={-46} y={17} s={1.15} />
        <Blossom x={-78} y={27} s={0.95} />
        <Blossom x={-28} y={36} s={0.85} />
        <Blossom x={-66} y={42} s={1.05} />
        <circle cx="-102" cy="36" r="4.600" fill="#ff7a5e" />
      </At>
    </>
  ),
  "doc-bang-so-lieu": (u) => (
    <>
      <Sheet u={u} x={96} y={70} w={146} h={112} r={-2}>
        <path d="M-62-46h124v22H-62Z" fill={BLUE} />
        <Rules d="M-52-35h16M-14-35h16M28-35h22" color="#fff" width={4.600} />
        <path d="M-62-24H62M-62-4H62M-62 16H62M-62 36H62M-24-46v92M18-46v92" stroke="#c3cfe8" strokeWidth="2" />
        <path d="M-23-3h40v18h-40Z" fill="#ffd772" />
        <Rules d="M-52-14h18M-52 6h14M-52 26h20M-12-14h16M-12 26h12M30-14h20M30 6h14M30 26h18" width={4.200} />
        <Rules d="M-12 6h18" color={INK} width={5} />
        <ellipse className="tk-circle" cx="-3" cy="6" rx="29" ry="16" fill="none" stroke={RED} strokeWidth="4.400" pathLength={1} />
      </Sheet>
      <Pencil className="tk-pencil" x={126} y={90} r={40} len={62} color="#ff7a5e" />
    </>
  ),
  "doc-hai-nhan-vat": (u) => (
    <>
      <path d="M30 46C16 40 12 24 22 12M172 60c14-8 16-24 8-36" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" />
      <g className="tk-fan-a">
        <At x={66} y={62} r={-9} s={1.28}>
          <Mask fill={u("cover")} ink="#fff" />
        </At>
      </g>
      <g className="tk-fan-b">
        <At x={136} y={78} r={9} s={1.28}>
          <Mask fill={u("gold")} ink={INK} sad />
        </At>
      </g>
    </>
  ),
  "doc-huong-dan": (u) => (
    <>
      <Floor y={116} fill="#97b2ef" />
      <Sheet u={u} x={60} y={64} w={82} h={104} r={-4}>
        {[
          [-32, BLUE],
          [0, "#f0a21c"],
          [32, GREEN],
        ].map(([y, fill], i) => (
          <g key={y}>
            <Dot x={-24} y={Number(y)} r={10} fill={String(fill)} ink="#fff">
              {String(i + 1)}
            </Dot>
            <Rules d={`M-8 ${Number(y) - 4}h36M-8 ${Number(y) + 6}h${[24, 30, 18][i]}`} width={3.600} />
          </g>
        ))}
      </Sheet>
      <Shade u={u} x={142} y={124} r={42} />
      <At x={142} y={100} s={1.1} move="tk-rise">
        <path d="M0-42 23-4h-46Z" fill="#eef3ff" />
        <path d="M0-42 23-4H0Z" fill="#c3d2f6" />
        <path d="M-42-10 0 4v20h-26Z" fill="#fff" />
        <path d="M42-10 0 4v20h26Z" fill="#a9bff0" />
      </At>
    </>
  ),
  "doc-ke-lai": (u) => (
    <>
      <Sheet u={u} x={92} y={70} w={138} h={112} r={-3}>
        <g fill={GOLD}>
          <path d="M-56-20c0-14 6-23 17-27l3 6c-6 3-9 7-9 12a9 9 0 1 1-11 9Z" />
          <path d="M-29-20c0-14 6-23 17-27l3 6c-6 3-9 7-9 12a9 9 0 1 1-11 9Z" />
        </g>
        <path className="tk-write" d={[-18, 8, 34].map((y, i) => handwriting(23 + i * 7, i ? -54 : 4, y, [56, 50, 22][i], 1.7)).join("")} fill="none" stroke="#2b49a0" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
      </Sheet>
      <At x={154} y={96} r={10} s={0.92} move="tk-sway">
        <Mask fill={u("red")} ink="#fff" />
      </At>
    </>
  ),
  "doc-khung-xuong": (u) => (
    <>
      <Shade u={u} x={100} y={126} r={78} />
      <path d="M36 112h128v7H36ZM28 119h144v7H28Z" fill="#fff" />
      <path d="M28 124.500h144v1.500H28Z" fill={INK} fillOpacity="0.2" />
      {[60, 100, 140].map((x) => (
        <g key={x} className="tk-step">
          <rect x={x - 11} y="60" width="22" height="52" fill={u("steel")} />
          <path d={`M${x - 5} 64v44M${x + 1} 64v44M${x + 7} 64v44`} stroke={INK} strokeOpacity="0.14" strokeWidth="2.400" />
          <path d={`M${x - 14} 58h28v6h-28ZM${x - 14} 108h28v5h-28Z`} fill="#fff" />
        </g>
      ))}
      <path d="m137 72 6 9-7 7 6 10" fill="none" stroke={RED} strokeWidth="3.400" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M38 48h124v10H38Z" fill="#eef3ff" />
      <path d="M30 48 100 8l70 40Z" fill={u("cover")} />
      <path d="M100 8l70 40h-70Z" fill={INK} fillOpacity="0.14" />
      <Rules d="M80 36h40" color="#fff" width={5.400} />
    </>
  ),
  "doc-40-chu": (u) => (
    <>
      <Shade u={u} x={102} y={126} r={80} />
      <g className="tk-step">
        <Sheet u={u} x={46} y={70} w={66} h={106} r={-3}>
          <Letter x={0} y={-26} size={25} color="#7d90bd">
            100
          </Letter>
          <Rules d={lines(-23, -10, [46, 40, 46, 34, 44, 24], 10.500)} width={3.800} />
        </Sheet>
      </g>
      <g className="tk-step">
        <Sheet u={u} x={108} y={82} w={54} h={82} r={1}>
          <Letter x={0} y={-15} size={24} color={BLUE}>
            60
          </Letter>
          <Rules d={lines(-18, -1, [36, 30, 36, 18], 10.500)} width={3.800} />
        </Sheet>
      </g>
      <g className="tk-step">
        <Sheet u={u} x={160} y={94} w={48} h={58} r={4} fill={GOLD}>
          <Letter x={0} y={-2} size={25}>
            40
          </Letter>
          <Rules d={lines(-14, 11, [28, 18], 9.500)} width={3.800} color="#a8730c" />
        </Sheet>
      </g>
    </>
  ),
};
