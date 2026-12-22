import { useId, type CSSProperties } from "react";
import { handwriting } from "../ui/desk/handwriting";

const at = (i: number) => ({ "--n": i }) as CSSProperties;

/** One stretch of water twice as wide as the picture, so it can slide by without a seam. */
const swell = (y: number, height: number, length: number) => {
  let d = `M-320 ${y}`;
  for (let x = -320; x < 640; x += length) d += `q${length / 4} ${-height} ${length / 2} 0t${length / 2} 0`;
  return `${d}V200H-320Z`;
};

/** The pull of the phone as a wave: it rises, and it goes by. */
function Wave() {
  return (
    <>
      <path className="hm-wave" style={at(0)} d={swell(84, 34, 160)} fill="#a5e3cb" />
      <path className="hm-wave" style={at(1)} d={swell(104, 30, 160)} fill="#4bbf97" />
      <g className="hm-raft">
        <path d="M130 90h64l-9 15h-46Z" fill="#14264d" />
        <path d="M161 88V46" stroke="#14264d" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M165 48c18 8 27 20 29 35h-29ZM157 56c-12 7-18 16-20 27h20Z" fill="#ffbf3c" />
      </g>
      <path className="hm-wave" style={at(2)} d={swell(122, 24, 160)} fill="#0a7a5b" />
    </>
  );
}

/** One big task taken apart into steps small enough to begin. */
function Pieces() {
  return (
    <>
      <g className="hm-block">
        <rect x="38" y="42" width="84" height="84" rx="16" fill="#14264d" />
        <path d="M58 70h44M58 86h44M58 102h26" stroke="#fff" strokeOpacity="0.85" strokeWidth="5" strokeLinecap="round" />
      </g>
      <path className="hm-split" d="M132 84c18 0 16-46 38-46M132 84h38M132 84c18 0 16 46 38 46" pathLength={1} />
      {[38, 84, 130].map((y, i) => (
        <g key={y} className="hm-piece" style={at(i)}>
          <rect x="176" y={y - 18} width="112" height="36" rx="12" fill="#fff" />
          <circle cx="196" cy={y} r="9" fill={i ? "#ffe2a1" : "#ffbf3c"} />
          {i === 0 && <path d="m191.5 0 3.5 3.5 6-6.5" transform={`translate(0 ${y})`} fill="none" stroke="#0d1b3e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
          <path d={`M214 ${y}h${[56, 44, 50][i]}`} stroke="#c2cbdf" strokeWidth="5" strokeLinecap="round" />
        </g>
      ))}
    </>
  );
}

/** The letter to oneself, sealed for seven weeks. */
function Letter({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-env`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ffe9d9" />
        </linearGradient>
      </defs>
      <path d="M92 74 160 34l68 40v68H92Z" fill="#d9826a" />
      <g className="hm-sheet">
        <rect x="104" y="44" width="112" height="88" rx="6" fill="#fffdf6" />
        {[62, 78].map((y, i) => (
          <path key={y} d={handwriting(41 + i * 5, 116, y, 204 - i * 16, 1.05)} fill="none" stroke="#2b49a0" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </g>
      <path d="M92 74v72a7 7 0 0 0 7 7h122a7 7 0 0 0 7-7V74l-68 45Z" fill={`url(#${id}-env)`} />
      <path d="M95 150 148 111M225 150l-53-39" stroke="#efc3ad" strokeWidth="2" strokeLinecap="round" />
      <g className="hm-seal">
        <circle cx="160" cy="119" r="16" fill="#c63d24" />
        <circle cx="160" cy="119" r="11" fill="none" stroke="#ffd9cd" strokeOpacity="0.8" strokeWidth="1.8" />
        <path d="M155.5 114h9.5l-6 10.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  );
}

/** The picture on each "Khi em cần" card. Each one moves when its card is reached for. */
export default function NeedArt({ need }: { need: "urge" | "stuck" | "letter" }) {
  const id = `need${useId().replaceAll(":", "")}`;
  return (
    <svg className="hm-art" viewBox="0 0 320 168" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {need === "urge" && <Wave />}
      {need === "stuck" && <Pieces />}
      {need === "letter" && <Letter id={id} />}
    </svg>
  );
}
