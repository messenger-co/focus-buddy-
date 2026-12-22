import { useId, type CSSProperties } from "react";
import "./scene.css";

/** The colour of a solution, as in data-tone. */
export type Tone = "detox" | "trace" | "golden" | "family";

const at = (i: number) => ({ "--n": i }) as CSSProperties;
const polar = (cx: number, cy: number, r: number, degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  return [Number((cx + Math.cos(a) * r).toFixed(1)), Number((cy + Math.sin(a) * r).toFixed(1))] as const;
};

/** The 24 hours of the challenge, one dot each, along the way the sun goes. */
const HOURS = Array.from({ length: 24 }, (_, i) => polar(160, 214, 140, 200 + (i * 140) / 23));
/** Seven days of the journal, one step a day: where each print falls on the page. */
const STEPS = [
  [92, 198, 34],
  [122, 197, 48],
  [128, 164, 42],
  [159, 160, 52],
  [168, 127, 44],
  [198, 122, 56],
  [208, 90, 46],
] as const;

/** A day outdoors: the sun and the moon cross 24 hours over the hills and the river of Ninh Bình. */
function Day({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-sun`}>
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.34" stopColor="#ffe08a" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9ff0cf" stopOpacity="0.75" />
          <stop offset="1" stopColor="#1f9d78" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <g className="lsc-hours">
        {HOURS.map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={i % 6 ? 2 : 3.6} style={at(i)} />
        ))}
      </g>
      <g className="lsc-orbit">
        <circle cx="94" cy="90" r="46" fill={`url(#${id}-sun)`} />
        <circle cx="94" cy="90" r="17" fill="#ffe6a3" />
        <path d="M263 104a17 17 0 1 0 11 27 14 14 0 0 1-11-27Z" fill="#eafff5" />
      </g>
      <path fill="#2fa580" fillOpacity="0.75" d="M-10 190c16-6 20-46 38-48 14-2 20 26 32 28 10-20 18-54 38-56 18-2 24 38 36 48 10-8 16-28 30-30 16-2 22 26 34 32 12-14 22-46 42-46 16 0 22 32 34 40 12-6 20-14 32-12 14 2 18 18 30 24v50H-10Z" />
      <path fill="#0b6e52" d="M-10 206c18-4 28-34 50-36 18-2 24 20 38 26 12-10 26-38 48-38 20 0 28 28 44 34 12-6 24-20 42-20 18 0 26 16 40 22 14-6 28-14 42-10 14 4 24 12 36 14v30H-10Z" />
      <path fill={`url(#${id}-water)`} d="M-10 204c80 8 260 8 340 0v44H-10Z" />
      <path d="M34 218h46M118 226h34M226 217h54M58 234h70M196 236h84" stroke="#e8fff5" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
      <g className="lsc-boat">
        <path d="M156 214c16 7 42 7 58 0-5 9-14 13-29 13s-24-4-29-13Z" fill="#03251c" />
        <path d="M178 215l4-15h7l4 15Z" fill="#03251c" />
        <path d="m172 202 13.5-9 13.5 9Z" fill="#ffe6a3" />
        <path d="m196 203 14 22" stroke="#03251c" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </>
  );
}

/** The journal: one page, one footprint a day, and the five things the student rates. */
function Journal({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-page`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dbe5ff" />
        </linearGradient>
        <filter id={`${id}-blur`} x="-20%" y="-20%" width="140%" height="150%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <rect x="62" y="58" width="196" height="222" rx="12" fill="#071a56" fillOpacity="0.55" filter={`url(#${id}-blur)`} transform="rotate(-7 160 160)" />
      <rect x="66" y="42" width="192" height="222" rx="12" fill="#a9bffb" transform="rotate(4 160 160)" />
      <g transform="rotate(-7 160 160)">
        <rect x="64" y="42" width="192" height="222" rx="12" fill={`url(#${id}-page)`} />
        <path d="M64 78h192M64 98h192M64 118h192M64 138h192M64 158h192M64 178h192M64 198h192M64 218h192" stroke="#2554d8" strokeOpacity="0.15" />
        <path d="M86 42v222" stroke="#e58a78" strokeOpacity="0.7" strokeWidth="1.6" />
        <g className="lsc-five">
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              style={at(i)}
              transform={`translate(${103 + i * 17} 62) scale(0.56)`}
              d="M0-13 3.8-4.7 12.9-3.7 6.1 2.4 8 11.4 0 6.9-8 11.4-6.1 2.4-12.9-3.7-3.8-4.700Z"
            />
          ))}
        </g>
      </g>
      <g className="lsc-steps">
        {STEPS.map(([x, y, turn], i) => (
          <g key={y} transform={`translate(${x} ${y}) rotate(${turn}) scale(${i % 2 ? 0.86 : -0.86} 0.86)`}>
            <g style={at(i)} data-last={i === 6 || undefined}>
              <path d="M-6.8 7.400C-7.5 5-8.1 3.3-8.5 1-10-7-8.2-21.5.5-21.5 8.7-21.5 10-12 8.6-4 8 0 7.3 3.8 7 7.400z" />
              <path d="M-6.2 12.800H6.800c.1 1 .1 2 .1 3 0 7.6-12.9 7.6-12.9 0 0-1-.1-2-.2-3z" />
            </g>
          </g>
        ))}
      </g>
    </>
  );
}

/** Twenty minutes under the lamp: the ring on the wall, a notebook, the phone face down. */
function Lamp({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf0" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fffbe6" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-shade`} x1="0" x2="1">
          <stop offset="0" stopColor="#0d1b3e" />
          <stop offset="0.4" stopColor="#34508c" />
          <stop offset="1" stopColor="#0d1b3e" />
        </linearGradient>
        <linearGradient id={`${id}-desk`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d98510" />
          <stop offset="1" stopColor="#f0a21f" />
        </linearGradient>
      </defs>
      <g className="lsc-ring">
        <circle cx="96" cy="92" r="46" />
        <circle className="lsc-ring-fill" cx="96" cy="92" r="46" pathLength={1} />
        <text x="96" y="104" textAnchor="middle">
          20
        </text>
      </g>
      <path d="M-10 178h340v70H-10Z" fill={`url(#${id}-desk)`} />
      <path d="M-10 178h340" stroke="#fff0c4" strokeOpacity="0.8" strokeWidth="1.6" />
      <path className="lsc-cone" d="M-24 18h48l92 196h-232Z" transform="translate(222 74) rotate(35)" fill={`url(#${id}-cone)`} />
      <path d="M26 216 48 189h34l-16 27Z" fill="#7a4a06" fillOpacity="0.45" transform="translate(-5 5)" />
      <path d="M26 214c-3 0-4-2-2.5-4L42 189c1.5-2 3-3 6-3h28c4 0 5 2 3.5 5L66 210c-1.5 3-3 4-6 4Z" fill="#14264d" />
      <path d="m48 192 6-1-2 4-6 1Z" fill="#5b78b8" />
      <path d="M108 226 126 188l50 4 48-5 16 38-65 5Z" fill="#7a4a06" fillOpacity="0.45" transform="translate(-7 6)" />
      <path d="M106 224 126 186l49 4 47-5 17 38-64 5Z" fill="#14264d" />
      <path d="M112 219 129 187c14-2 32-1 46 4l-1 32c-20-6-42-7-62-4Z" fill="#fffdf6" />
      <path d="M175 191c14-6 30-8 46-6l13 34c-20-3-42-1-60 4Z" fill="#fff6df" />
      <path d="M126 201c14-2 28-1 40 2M121 210c16-2 31-1 44 2M184 201c12-3 24-4 36-3M184 210c14-3 27-4 40-3" stroke="#2b49a0" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" fill="none" />
      <ellipse cx="268" cy="196" rx="34" ry="7" fill="#7a4a06" fillOpacity="0.4" />
      <path d="M238 189c0-6 13-10 30-10s30 4 30 10v3c0 6-13 9-30 9s-30-3-30-9Z" fill={`url(#${id}-shade)`} />
      <path d="M268 184 292 116 230 66" fill="none" stroke="#14264d" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="292" cy="116" r="7" fill="#34508c" />
      <g transform="translate(222 74) rotate(35)">
        <path d="M-7-26h14l2.5 9c12 4 22 17 24 35-11 5-56 5-67 0 2-18 12-31 24-35Z" fill={`url(#${id}-shade)`} />
        <ellipse className="lsc-bulb" cx="0" cy="18.5" rx="30" ry="6.5" />
      </g>
    </>
  );
}

/** Three houses with their lights on, and the one road between them. */
function Houses({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-dusk`}>
          <stop offset="0" stopColor="#ffc08a" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ff9a63" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2df" />
          <stop offset="1" stopColor="#ffd0a6" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="196" rx="210" ry="104" fill={`url(#${id}-dusk)`} />
      <path fill="#9c2c17" d="M-10 196c20-6 26-44 46-46 18-2 24 24 38 28 12-16 26-52 50-54 22-2 30 38 46 48 14-6 24-34 44-34 18 0 26 26 40 30 14-6 26-18 42-16 12 2 20 12 34 18v78H-10Z" />
      <path fill="#5c190b" d="M-10 204c80-10 260-10 340 0v44H-10Z" />
      <g>
        <path d="M62 116V92" stroke="#5c190b" strokeWidth="2.6" strokeLinecap="round" />
        <path className="lsc-flag" d="M63 93c6-3 10 3 18 0v11c-8 3-12-3-18 0Z" fill="#ffcf66" />
        <path d="M16 156h92v50H16Z" fill="#ffcfa6" />
        <path d="M12 157h100l-6-9H18Z" fill="#7c2414" />
        <path d="M42 130h40v76H42Z" fill={`url(#${id}-wall)`} />
        <path d="m36 133 26-19 26 19Z" fill="#7c2414" />
        <g className="lsc-win">
          <circle cx="62" cy="141" r="5.5" style={at(0)} />
          {[22, 90].map((x, i) => (
            <path key={x} style={at(1 + i * 2)} d={`M${x} 166h12v13h-12ZM${x} 185h12v13h-12Z`} />
          ))}
          <path style={at(2)} d="M50 154h24v16H50Z" />
          <path style={at(3)} d="M55 206v-20a7 7 0 0 1 14 0v20Z" />
        </g>
      </g>
      <g>
        <path d="M130 142h64v64h-64Z" fill={`url(#${id}-wall)`} />
        <path d="m118 146 44-40 44 40Z" fill="#7c2414" />
        <path d="M184 114v18l12 10v-28Z" fill="#7c2414" />
        <g className="lsc-win">
          <circle cx="162" cy="130" r="5.5" style={at(4)} />
          <path style={at(5)} d="M138 156h30v22h-30Z" />
          <path style={at(6)} d="M176 206v-34h13v34Z" />
        </g>
        <path d="M146 178v-5a5 5 0 0 1 10 0v5ZM157 178v-3a4 4 0 0 1 8 0v3ZM151 160.500a3.5 3.5 0 1 0 0 .1ZM161 166a3 3 0 1 0 0 .1Z" fill="#7c2414" />
      </g>
      <g>
        <path d="M228 118h58v88h-58Z" fill={`url(#${id}-wall)`} />
        <path d="M222 112h70v8h-70ZM232 162h50v4h-50Z" fill="#7c2414" />
        <g className="lsc-win">
          <path style={at(7)} d="M236 128h42v26h-42Z" />
          <path style={at(8)} d="M236 176h18v16h-18Z" />
          <path style={at(9)} d="M263 206v-32h14v32Z" />
        </g>
        <path d="M250 154v-4a6 6 0 0 1 12 0v4ZM256 142a4 4 0 1 0 0 .1ZM238 152h38v2h-38Z" fill="#7c2414" />
        <circle cx="236" cy="108" r="6" fill="#9c2c17" />
        <circle cx="247" cy="106" r="8" fill="#b43a22" />
      </g>
      <circle cx="210" cy="194" r="11" fill="#8f2814" />
      <circle cx="118" cy="198" r="8" fill="#8f2814" />
      <path className="lsc-road" d="M-10 216c70-7 270-7 340 0" pathLength={1} />
    </>
  );
}

/**
 * A lit picture of each solution, in its own colour: a day on the river, the
 * footprint journal, twenty minutes under the lamp, the three houses at dusk.
 * Each has one small movement that plays when its card is reached for.
 */
export function SolutionScene({ tone, className = "" }: { tone: Tone; className?: string }) {
  const id = `lsc${useId().replaceAll(":", "")}`;
  return (
    <svg className={`lsc ${className}`.trim()} viewBox="0 0 320 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-scene={tone}>
      {tone === "detox" && <Day id={id} />}
      {tone === "trace" && <Journal id={id} />}
      {tone === "golden" && <Lamp id={id} />}
      {tone === "family" && <Houses id={id} />}
    </svg>
  );
}
