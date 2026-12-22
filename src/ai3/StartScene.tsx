import type { ReactNode } from "react";
import Picture, { Shade } from "../ui/scene/Picture";
import { INK, Lens, Letter, lines, Pencil, Rules } from "../ui/scene/parts";
import { Form } from "../research/StepPicture";
import "./start-scene.css";

const TICK = "l4 4.4 8-9.4";

/** What the assistant does, on its desk: one big task becomes three small ones, done one after another. */
export function SplitTask() {
  return (
    <svg className="spl" viewBox="0 0 520 140" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="spl-desk" x1="1" y1="0" x2="0" y2="0.4">
          <stop offset="0" stopColor="#c98a4c" />
          <stop offset="0.5" stopColor="#8f5227" />
          <stop offset="1" stopColor="#5a2e11" />
        </linearGradient>
        <radialGradient id="spl-pool" cx="0.62" cy="0.3" r="0.6">
          <stop offset="0" stopColor="#ffe6a6" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffe6a6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="spl-page" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#d5dff7" />
          <stop offset="0.65" stopColor="#ffffff" />
        </linearGradient>
        <radialGradient id="spl-shade">
          <stop offset="0" stopColor="#1c0b00" stopOpacity="0.55" />
          <stop offset="1" stopColor="#1c0b00" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M-10 98h540v52H-10Z" fill="url(#spl-desk)" />
      <path d="M-10 98h540" stroke="#f0bd80" strokeOpacity="0.7" strokeWidth="2" />
      <ellipse cx="300" cy="116" rx="236" ry="40" fill="url(#spl-pool)" />

      <ellipse cx="122" cy="117" rx="50" ry="7" fill="url(#spl-shade)" />
      <g className="spl-big" transform="translate(122 66) rotate(-5)">
        <rect x="-37" y="-50" width="74" height="100" rx="8" fill="url(#spl-page)" />
        <Rules d={lines(-24, -34, [40])} color={INK} width={6} />
        <Rules d={lines(-24, -18, [48, 42, 48, 36, 46, 28], 11)} color="#aebbd8" width={4.5} />
      </g>
      {[206, 262, 318].map((x, i) => (
        <g key={x} className="spl-step" data-n={i + 1}>
          <ellipse cx={x} cy="119" rx="30" ry="5.5" fill="url(#spl-shade)" />
          <g transform={`translate(${x} 86)`}>
            <rect x="-24" y="-31" width="48" height="62" rx="9" fill="url(#spl-page)" />
            <rect className="spl-now" x="-24" y="-31" width="48" height="62" rx="9" fill="none" stroke="#ffbf3c" strokeWidth="4" />
            <circle cx="0" cy="-10" r="12.5" fill="#dfe7fb" />
            <Letter x={0} y={-4.4} size={16}>
              {String(i + 1)}
            </Letter>
            <Rules d="M-13 13h26M-13 22h17" color="#aebbd8" width={4} />
            <g className="spl-done">
              <circle cx="0" cy="-10" r="12.5" fill="#0f8a67" />
              <path d={`M-6-10${TICK}`} fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
}

export type StarterId = "task" | "report" | "read" | "corn";

const CORN = "M-9 3a8 8 0 0 1 3-13A9 9 0 0 1 10-8a8 8 0 0 1 2 13 8 8 0 0 1-11 5A8 8 0 0 1-9 3Z";

const ART: Record<StarterId, { behind: string; draw: (u: (name: string) => string) => ReactNode }> = {
  task: {
    behind: "linear-gradient(170deg, #fff1cb, #ffc956)",
    draw: (u) => (
      <>
        <Shade u={u} x={100} y={154} r={66} />
        <circle cx="98" cy="92" r="62" fill={INK} fillOpacity="0.2" />
        <circle cx="100" cy="86" r="62" fill={INK} />
        <circle cx="100" cy="86" r="51" fill={u("page")} />
        {/* A third of the round: 20 minutes. */}
        <path className="ast-slice" d="M100 86V38a48 48 0 0 1 41.6 72Z" fill={u("gold")} />
        <path d="M100 40v8M146 86h-8M100 132v-8M54 86h8" stroke="#aebbd8" strokeWidth="5" strokeLinecap="round" />
        <path className="ast-hand" d="M100 86V46" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <circle cx="100" cy="86" r="8" fill={INK} />
      </>
    ),
  },
  report: {
    behind: "linear-gradient(170deg, #eaf1ff, #a9c2f6)",
    draw: (u) => (
      <>
        <Form u={u} x={94} y={82} r={-4} ticks={3} />
        <Pencil x={138} y={132} r={34} len={72} />
      </>
    ),
  },
  read: {
    behind: "linear-gradient(170deg, #ffece3, #f3a88e)",
    draw: (u) => (
      <>
        <Shade u={u} x={100} y={152} r={68} />
        <g transform="translate(98 82) rotate(-6)">
          <path d="M-46-58h86a10 10 0 0 1 10 10v104a10 10 0 0 1-10 10h-86Z" fill={INK} fillOpacity="0.22" transform="translate(-2 6)" />
          <path d="M-46 48h94v10a8 8 0 0 1-8 8h-86Z" fill="#fff" />
          <path d="M-46 54h92M-46 60h90" stroke="#cfd9ee" strokeWidth="2" />
          <path d="M-46-58h86a10 10 0 0 1 10 10v98h-96Z" fill={u("red")} />
          <path d="M-46-58h13V50h-13Z" fill="#7c1a0c" fillOpacity="0.5" />
          <rect x="-24" y="-40" width="62" height="42" rx="7" fill="#fff" />
          <Letter x={7} y={-22} size={16}>
            Ngữ
          </Letter>
          <Letter x={7} y={-6} size={16}>
            văn
          </Letter>
          <path d="M-14 24c8-9 20-9 24 0 4-9 16-9 22 0" fill="none" stroke="#ffd873" strokeWidth="4.5" strokeLinecap="round" />
        </g>
        <Pencil x={148} y={136} r={20} len={78} color="#4c7bf3" />
      </>
    ),
  },
  corn: {
    behind: "radial-gradient(circle at 72% 14%, #3d6ae0, #142a68 78%)",
    draw: (u) => (
      <>
        {(
          [
            [34, 44, 0.9],
            [168, 34, 0.8],
            [30, 122, 0.8],
            [172, 104, 0.7],
          ] as const
        ).map(([x, y, s]) => (
          <path key={x} d={CORN} transform={`translate(${x} ${y}) scale(${s})`} fill="#fff1d2" fillOpacity="0.7" />
        ))}
        <g className="ast-corn">
          <path d={CORN} transform="translate(80 66) scale(1.5)" fill={u("corn")} />
          <path d={CORN} transform="translate(110 78) scale(1.4)" fill={u("corn")} />
          <path d={CORN} transform="translate(86 96) scale(1.4)" fill={u("corn")} />
        </g>
        <Lens u={u} x={92} y={80} r={46} />
      </>
    ),
  },
};

/** One way to begin, as a picture beside its words. */
export function StarterArt({ id }: { id: StarterId }) {
  const { behind, draw } = ART[id];
  return (
    <Picture behind={behind} className="ast">
      {draw}
    </Picture>
  );
}
