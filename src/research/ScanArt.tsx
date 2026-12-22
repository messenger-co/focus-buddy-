import type { ReactNode } from "react";
import { INK, lines, Rules, Sheet } from "../ui/scene/parts";
import Picture, { Shade, type Url } from "../ui/scene/Picture";
import { useAppCode } from "./HeldUp";
import "./scan-art.css";

const TICK = "l4 4 7.5-8.5";

function Phone({ u, x, y, r, children }: { u: Url; x: number; y: number; r: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-37" y="-62" width="74" height="132" rx="14" fill={INK} fillOpacity="0.2" transform="translate(-3 6)" />
      <rect x="-37" y="-64" width="74" height="132" rx="14" fill={u("screen")} />
      <rect x="-32" y="-59" width="64" height="122" rx="10" fill={u("cover")} />
      {children}
    </g>
  );
}

/** One step of taking in a student's results: the code on the phone, the camera on it, the words it turns into. */
export function ScanStep({ step }: { step: 1 | 2 | 3 }) {
  const { size, d } = useAppCode();
  const code = (x: number, y: number, w: number) => (
    <>
      <rect x={x} y={y} width={w} height={w} rx={w / 9} fill="#fff" />
      <svg x={x} y={y} width={w} height={w} viewBox={`1 1 ${size - 2} ${size - 2}`} shapeRendering="crispEdges">
        <path d={d} fill={INK} />
      </svg>
    </>
  );
  if (step === 1)
    return (
      <Picture className="sca" behind="radial-gradient(circle at 74% 12%, #fff4d2, #c9dbff 56%, #a9c2f8)">
        {(u) => (
          <>
            <Shade u={u} x={98} y={158} r={64} />
            <g className="sca-up">
              <Phone u={u} x={100} y={88} r={-7}>
                <Rules d={lines(-22, -47, [30, 18], 9)} color="#fff" width={4.5} />
                {code(-26, -28, 52)}
                <Rules d={lines(-22, 38, [44, 34], 10)} color="#c5d5ff" width={4.5} />
              </Phone>
            </g>
          </>
        )}
      </Picture>
    );
  if (step === 2)
    return (
      <Picture className="sca" behind="radial-gradient(circle at 78% 10%, #ffe7a8, #3d68dd 62%, #21409f)">
        {(u) => (
          <>
            <Shade u={u} x={100} y={160} r={80} />
            <path className="sca-cone" d="M146 62 18 34v104Z" fill="#ffe08a" />
            <g transform="translate(62 90) rotate(-4)">{code(-36, -36, 72)}</g>
            <path
              className="sca-mark"
              d="M16 60V48c0-6 4-10 10-10h12M92 38h10c6 0 10 4 10 10v12M112 120v12c0 6-4 10-10 10H92M38 142H26c-6 0-10-4-10-10v-12"
              fill="none"
              stroke="#ffbf3c"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <g transform="translate(154 92) rotate(8)">
              <rect x="-29" y="-58" width="58" height="124" rx="13" fill={INK} fillOpacity="0.28" transform="translate(-4 6)" />
              <rect x="-29" y="-60" width="58" height="124" rx="13" fill={u("steel")} />
              <rect x="-23" y="-54" width="27" height="40" rx="9" fill="#dfe6f7" />
              <circle cx="-9.5" cy="-43" r="8" fill={INK} />
              <circle cx="-9.5" cy="-25" r="8" fill={INK} />
              <circle cx="-7" cy="-45.5" r="2.4" fill="#8fabff" />
              <circle cx="-7" cy="-27.5" r="2.4" fill="#8fabff" />
              <circle className="sca-lamp" cx="14" cy="-44" r="4" fill="#ffd873" />
            </g>
          </>
        )}
      </Picture>
    );
  return (
    <Picture className="sca" behind="radial-gradient(circle at 80% 8%, #fff8e2, #ffdf9a 58%, #f6bd5c)">
      {(u) => (
        <>
          <Shade u={u} x={106} y={160} r={78} />
          <Sheet u={u} x={104} y={104} w={104} h={96} r={9} fill="#dbe4f7" />
          <Sheet u={u} x={108} y={99} w={104} h={98} r={4} fill="#eaf0fc" />
          <Sheet u={u} x={112} y={92} w={106} h={104} r={-3}>
            <Rules d={lines(-39, -35, [54])} color={INK} width={6} />
            <path className="sca-words" pathLength={1} d={`M-24-14h${62}M-24 6h${50}M-24 26h${58}`} stroke="#9fb0d2" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <path d={`M-41-14${TICK}M-41 6${TICK}M-41 26${TICK}`} fill="none" stroke="#0f8a67" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </Sheet>
          {/* Squares of the code on their way into the lines of the sheet. */}
          <g className="sca-bits" fill={INK}>
            {[
              [8, 66, 12],
              [28, 58, 8],
              [16, 90, 8],
              [34, 78, 10],
              [8, 112, 7],
              [32, 102, 7],
            ].map(([x, y, w], i) => (
              <rect key={i} x={x} y={y} width={w} height={w} rx="1.5" style={{ animationDelay: `${i * 0.16}s` }} />
            ))}
          </g>
        </>
      )}
    </Picture>
  );
}

/** How each sheet lies on the pile: a little to the side, a little turned. */
const LIE = [
  [0, 0],
  [3, 2.5],
  [-3, -2],
  [2, -3.5],
  [-2, 3],
  [4, 1],
  [-4, -1.5],
] as const;
const PILE = 12;

/** The tray on the teacher's desk: a sheet for each student read so far, and the newest one drops on top. */
export function PaperTray({ count, fresh }: { count: number; fresh?: number }) {
  const shown = Math.min(count, PILE);
  return (
    <svg className="sca-tray" viewBox="0 0 224 178" aria-hidden="true">
      <defs>
        <radialGradient id="sca-shade">
          <stop offset="0" stopColor="#0d1b3e" stopOpacity="0.4" />
          <stop offset="1" stopColor="#0d1b3e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sca-top" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#e3eafb" />
          <stop offset="0.7" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient id="sca-left" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#1c3f9e" />
          <stop offset="1" stopColor="#3f6fe8" />
        </linearGradient>
        <linearGradient id="sca-right" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#86a9ff" />
          <stop offset="1" stopColor="#3f6fe8" />
        </linearGradient>
      </defs>
      <ellipse cx="106" cy="146" rx="106" ry="25" fill="url(#sca-shade)" />
      <path d="M6 112 118 62l100 42-114 50Z" fill="#17317f" />
      <path d="M6 112V88L118 38v24Z" fill="url(#sca-left)" />
      <path d="M118 62V38l100 42v24Z" fill="url(#sca-right)" />
      <path d="M6 88 118 38l100 42" fill="none" stroke="#c9d8ff" strokeWidth="2.4" strokeLinejoin="round" />
      {Array.from({ length: shown }, (_, i) => {
        const [dx, turn] = LIE[i % LIE.length];
        const top = i === shown - 1;
        return (
          <g key={i} transform={`translate(${dx} ${-i * 5.2}) rotate(${turn} 112 108)`}>
            <g className={top && fresh ? "sca-drop" : undefined} key={top ? `top-${fresh}` : "under"}>
              <path d="M22 111v5l84 34 96-42v-5Z" fill="#aebbdc" />
              <path d="M22 111 118 69l84 34-96 42Z" fill="url(#sca-top)" />
              {top && (
                <>
                  <path d="M72 100 128 76" stroke="#14264d" strokeWidth="6" strokeLinecap="round" />
                  <path d="M87 113 150 86M104 120 160 96M121 127 174 104.5" stroke="#b6c4e2" strokeWidth="5" strokeLinecap="round" />
                </>
              )}
            </g>
          </g>
        );
      })}
      <path d="M6 112v11l98 44v-13Z" fill="#1b3c98" />
      <path d="M104 154v13l114-51v-12Z" fill="#4a79ee" />
      <path d="M6 112l98 42 114-50" fill="none" stroke="#a9c2ff" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}
