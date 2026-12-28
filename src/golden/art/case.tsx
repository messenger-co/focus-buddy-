import { INK, Letter, lines, Rules, Sheet } from "../../ui/scene/parts";
import { At, BLUE, Cover, Floor, GOLD, GREEN, RED, type Scene, WOOD } from "./things";

/** The old bronze bell, hanging from 0, 0. */
export const Bell = ({ s = 1 }: { s?: number }) => (
  <g transform={`scale(${s})`}>
    <path d="M0-6v10" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    <path d="M-7 5c-9 5-10 17-12 27-1 6-5 9-9 12h56c-4-3-8-6-9-12-2-10-3-22-12-27a8 8 0 0 0-14 0Z" fill="#e9a32a" />
    <path d="M-7 5c-9 5-10 17-12 27-1 6-5 9-9 12h16c2-14 2-32 9-42a8 8 0 0 0-4 3Z" fill="#fff" fillOpacity="0.3" />
    <path d="M-20 33h40" stroke="#b57410" strokeWidth="3.4" />
    <circle cy="50" r="6" fill="#8a5510" />
  </g>
);

/** "Quả chuông không người kéo": one thing out of every part. No digit of the lock is shown. */
export const CASE: Record<string, Scene> = {
  "vu-an-1": () => (
    <>
      <path d="M-300 0h800v140h-800Z" fill="#1d3563" />
      <path d="M-300 96C-160 70-60 104 20 84s130-34 180-16 200 30 300 16v80h-800Z" fill="#294a86" />
      <path d="M24 140 86 44l22 10-22 86Z" fill="#ffe7a6" fillOpacity="0.5" />
      <path d="M58 140V34h84v106h-14V54H72v86Z" fill="#7d4a2a" />
      <path d="M46 38 100 8l54 30Z" fill="#c4512f" />
      <path d="M46 38h108" stroke="#8f3418" strokeWidth="5" strokeLinecap="round" />
      <At x={100} y={50} move="tk-tilt">
        <Bell s={0.95} />
      </At>
      <Floor y={128} fill="#152a50" />
    </>
  ),
  "vu-an-2": (u) => (
    <>
      <Floor y={104} fill="#b98a57" />
      <path d="M100-20c2 26-6 40 0 58" fill="none" stroke="#e5c48f" strokeWidth="6" strokeLinecap="round" />
      <Sheet u={u} x={102} y={80} w={98} h={82} r={-5} fill="#fff6dc">
        <Letter x={0} y={-10} size={21}>
          X M Q
        </Letter>
        <Letter x={0} y={14} size={21}>
          U Y C I R
        </Letter>
        <Rules d="M-24 26h48" color="#d9b98a" width={3.4} />
      </Sheet>
      <circle cx="100" cy="42" r="6" fill={RED} />
    </>
  ),
  "vu-an-3": (u) => (
    <>
      <Floor y={108} fill="#a9774b" />
      <Cover u={u} x={100} y={68} w={82} h={104} r={-6} fill="cover">
        <rect x="-41" y="-52" width="82" height="86" rx="7" fill={GREEN} />
        <rect x="-41" y="-52" width="9" height="86" fill={INK} fillOpacity="0.24" />
        <rect x="-22" y="-34" width="50" height="34" rx="4" fill="#fff6dc" />
        <Letter x={3} y={-12} size={17}>
          1986
        </Letter>
      </Cover>
      <At x={152} y={96} r={24}>
        <Rules d="M-18 0h36" color={GOLD} width={7} />
      </At>
    </>
  ),
  "vu-an-4": (u) => (
    <>
      <Floor y={112} fill="#6fae7f" />
      <Sheet u={u} x={100} y={70} w={118} h={108} r={4} fill="#fff9e8">
        <Rules d="M-44-40v84M-26-40v84M-8-40v84M10-40v84M28-40v84M46-40v84M-52-30h104M-52-12h104M-52 6h104M-52 24h104" color="#cfdcf2" width={1.6} />
        <path d="M-30-26c14-6 28 0 26 10s-22 10-28 4-6-11 2-14Z" fill="#7fb4ee" />
        <path d="M-6 28v12h26V4h14V-28" fill="none" stroke={RED} strokeWidth="4" strokeDasharray="7 6" strokeLinejoin="round" />
        <path d="m28-34 12 12M40-34 28-22" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
        <circle cx="-6" cy="28" r="5" fill={INK} />
      </Sheet>
    </>
  ),
  "vu-an-5": () => (
    <>
      <Floor y={104} fill="#8a5a35" />
      <path d="M44 56c0-18 24-26 56-26s56 8 56 26v12H44Z" fill="#6d7f9c" />
      <path d="M40 64h120v46a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8Z" fill="#54657f" />
      <path d="M40 64h120v9H40Z" fill={INK} fillOpacity="0.3" />
      <rect x="60" y="78" width="80" height="28" rx="6" fill={INK} />
      {[70, 90, 110, 130].map((x) => (
        <g key={x} transform={`translate(${x} 92)`}>
          <rect x="-8" y="-10" width="16" height="20" rx="3" fill="#fff6dc" />
          <circle r="3" fill={INK} />
        </g>
      ))}
    </>
  ),
  "vu-an-6": (u) => (
    <>
      <Floor y={110} fill="#a9774b" />
      <Sheet u={u} x={100} y={68} w={128} h={94} r={-4} fill="#fff">
        <path d="M-56-39h112v66H-56Z" fill="#bcd6f3" />
        <path d="M-56-2c14-26 26-26 36-8 10-24 24-24 36-2 8-10 22-12 40-2v14H-56Z" fill="#7ba08a" />
        <path d="M-56 4h112v23H-56Z" fill="#6c9ad6" />
        <path d="M-34 8c10 12 58 12 68 0-4 0-8 2-14 2h-40c-6 0-10-2-14-2Z" fill="#7a4524" />
        <path d="M-12 9v-9c0-9 24-9 24 0v9Z" fill="#c99455" />
        <path d="m24-8 12 22" stroke="#7a4524" strokeWidth="3" strokeLinecap="round" />
      </Sheet>
    </>
  ),
  "vu-an-7": (u) => (
    <>
      <Floor y={106} fill={WOOD} />
      {[
        [84, 78, -11],
        [116, 74, 9],
        [100, 72, -2],
      ].map(([x, y, r]) => (
        <Sheet key={r} u={u} x={x} y={y} w={98} h={64} r={r} fill="#fff6dc">
          <path d="m-49-32 49 34 49-34" fill="none" stroke="#dcc08d" strokeWidth="3" strokeLinejoin="round" />
        </Sheet>
      ))}
      <path d="M100 38v70M52 72l96-3" stroke={RED} strokeWidth="4" />
      <circle cx="100" cy="71" r="7" fill={RED} />
      <Rules d={lines(66, 92, [22], 0)} color={BLUE} width={3.4} />
    </>
  ),
};
