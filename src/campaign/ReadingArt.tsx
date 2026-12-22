import Picture, { Shade } from "../ui/scene/Picture";
import { Pencil } from "../ui/scene/parts";

const LEAF = "M0 0C-13-12-17-32-6-58-1-70 4-75 8-78 17-55 17-22 0 0Z";
const VEIN = "M0 0C-1-26 2-52 7-70";
/** Leaves of the plant from the back to the front: turn, size, and light or shade. */
const LEAVES = [
  [-62, 0.8, false],
  [58, 0.84, false],
  [-34, 1, false],
  [30, 1.02, true],
  [-8, 1.12, true],
  [-80, 0.56, true],
  [82, 0.6, true],
] as const;

/** What stands at the quiet end of the shelf: a globe and a plant. */
export function ShelfThings() {
  return (
    <Picture behind="none" view="0 0 250 230" className="rs-things">
      {(u) => (
        <>
          <Shade u={u} x={76} y={222} r={50} h={8} />
          <path d="M44 222c0-9 14-14 32-14s32 5 32 14Z" fill="#7a431d" />
          <path d="M71 210v-24h10v24Z" fill="#a4683a" />
          <path d="M34 98a56 56 0 1 0 84-11" fill="none" stroke="#c98a4b" strokeWidth="7" strokeLinecap="round" />
          <circle cx="78" cy="132" r="46" fill={u("sea")} />
          <g fill="#58c48c">
            <path d="M55 101c13-7 28-9 35-2 4 5-4 8-3 14s9 6 6 13-13 3-18 9-3 14-11 13c-9-2-6-13-11-19s-13-3-14-10c1-7 8-13 16-18Z" />
            <path d="M103 128c6-4 13-3 18 0 2 12-1 23-8 32-8 0-9-7-7-13s-9-13-3-19Z" />
          </g>
          <path d="M96 98c11 6 18 15 20 27" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" />
          <Shade u={u} x={184} y={222} r={42} h={8} />
          <g>
            {LEAVES.map(([turn, size, lit]) => (
              <g key={turn} transform={`translate(184 164) rotate(${turn}) scale(${size * 1.32})`}>
                <path d={LEAF} fill={lit ? "#35b77d" : "#137a55"} />
                <path d={VEIN} fill="none" stroke={lit ? "#a9ecc9" : "#3aa87a"} strokeWidth="2" strokeLinecap="round" />
              </g>
            ))}
          </g>
          <path d="M154 166h60l-7 50a8 8 0 0 1-8 7h-30a8 8 0 0 1-8-7Z" fill={u("red")} />
          <rect x="149" y="156" width="70" height="17" rx="6" fill="#ff9c82" />
        </>
      )}
    </Picture>
  );
}

/** The journal before the student has joined: closed, with its pencil beside it. */
export function ClosedBook() {
  return (
    <Picture behind="none" view="0 0 300 250" className="rb-book">
      {() => (
        <g transform="rotate(-8 140 125)">
          <rect x="58" y="34" width="152" height="196" rx="10" fill="#1c0a00" fillOpacity="0.42" transform="translate(-10 14)" />
          <rect x="60" y="30" width="154" height="196" rx="7" fill="#e9e1cf" />
          <path d="M209 38v180M205 38v180M201 38v180" stroke="#c9bfa6" strokeWidth="1.400" />
          <path d="M58 24h142a9 9 0 0 1 9 9v178a9 9 0 0 1-9 9H58a10 10 0 0 1-10-10V34a10 10 0 0 1 10-10Z" fill="#0a7a5b" />
          <path d="M58 24h12v196H58a10 10 0 0 1-10-10V34a10 10 0 0 1 10-10Z" fill="#064d3a" />
          <path d="M70 24h8v196h-8Z" fill="#fff" fillOpacity="0.14" />
          <path d="M209 33v90C178 100 140 60 122 24h78a9 9 0 0 1 9 9Z" fill="#fff" fillOpacity="0.1" />
          <rect x="93" y="42" width="98" height="160" rx="7" fill="none" stroke="#ffd67c" strokeWidth="2.600" />
          <path d="M142 118c-9-6-22-8-33-6V76c12-2 24 0 33 7 9-7 21-9 33-7v36c-11-2-24 0-33 6Z" fill="none" stroke="#ffd67c" strokeWidth="4" strokeLinejoin="round" />
          <path d="M142 83v35" stroke="#ffd67c" strokeWidth="4" strokeLinecap="round" />
          <path d="M116 146h52M124 160h36" stroke="#ffd67c" strokeWidth="4.500" strokeLinecap="round" />
          <path d="M172 220h16v30l-8-8-8 8Z" fill="#e2572f" />
          <g transform="translate(262 206)">
            <g transform="translate(-7 11)" opacity="0.35">
              <path d="M-14-24 14-120" stroke="#1c0a00" strokeWidth="13" strokeLinecap="round" />
            </g>
            <Pencil x={-14} y={0} r={16} len={118} />
          </g>
        </g>
      )}
    </Picture>
  );
}
