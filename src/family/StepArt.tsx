const PAPER = "#fffdf6";
const INK = "#14264d";

/** A notice board with the campaign's poster on it. */
function Board() {
  return (
    <>
      <rect x="18" y="16" width="124" height="88" rx="9" fill="#a8622c" />
      <rect x="25" y="23" width="110" height="74" rx="4" fill="#e8b277" />
      <g className="fh-lift">
        <rect x="58" y="29" width="46" height="60" rx="3" fill={PAPER} />
        <path d="M81 60c-7 3-14-3-11-9-5-6 3-13 9-10 5-6 15 0 12 7 6 4 1 13-5 12-1 2-3 1-5 0Z" fill="#ffd978" />
        <path d="M65 70h32M65 77h21" stroke="#b9c3da" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="81" cy="31" r="3.4" fill="#c63d24" />
      </g>
      <rect x="31" y="34" width="20" height="25" rx="2" fill="#ffe2a1" />
      <rect x="111" y="42" width="18" height="22" rx="2" fill="#bfe6d6" />
      <circle cx="41" cy="36" r="2.4" fill="#2554d8" />
      <circle cx="120" cy="44" r="2.4" fill="#2554d8" />
    </>
  );
}

/** The rules on paper, ticked and signed by everyone at home. */
function Rules() {
  return (
    <>
      <g className="fh-lift">
        <rect x="36" y="12" width="78" height="98" rx="5" fill={PAPER} />
        {[30, 47, 64].map((y) => (
          <g key={y}>
            <circle cx="51" cy={y} r="6" fill="#0a7a5b" />
            <path d={`m48.2 ${y} 2 2.2 3.8-4.2`} fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M63 ${y}h${y === 47 ? 30 : 38}`} stroke="#b9c3da" strokeWidth="4" strokeLinecap="round" />
          </g>
        ))}
        <path d="M49 95c5-9 9-11 9-6s-5 8-2 8 6-9 10-9-3 8 1 8 4-5 8-5 1 4 5 4 6-3 9-4" fill="none" stroke="#2b49a0" strokeWidth="1.9" strokeLinecap="round" />
      </g>
      <g transform="rotate(38 118 72)">
        <path d="M114 34h9v58h-9Z" fill="#ffbf3c" />
        <path d="M114 92h9l-4.5 11Z" fill="#f2d3a4" />
        <path d="m117 98 1.5 5 1.5-5Z" fill={INK} />
        <path d="M114 28h9v7h-9Z" fill="#e58b75" />
      </g>
    </>
  );
}

/** The phone's own clock of screen time, and the assistant that plans with you. */
function Tools() {
  return (
    <>
      <rect x="40" y="10" width="56" height="102" rx="11" fill={INK} />
      <rect x="45" y="16" width="46" height="90" rx="6" fill="#f4f7ff" />
      <circle cx="68" cy="46" r="15" fill="none" stroke="#dbe4f7" strokeWidth="6" />
      <path className="fh-turn" d="M68 31a15 15 0 1 1-13 22.5" fill="none" stroke="#2554d8" strokeWidth="6" strokeLinecap="round" pathLength={1} />
      <path d="M53 76h30M53 85h22M53 94h26" stroke="#b9c3da" strokeWidth="4" strokeLinecap="round" />
      <g className="fh-lift">
        <path d="M94 38h38a9 9 0 0 1 9 9v20a9 9 0 0 1-9 9h-22l-11 10V76h-5a9 9 0 0 1-9-9V47a9 9 0 0 1 9-9Z" fill="#ffbf3c" />
        <path d="M96 52h34M96 62h22" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      </g>
    </>
  );
}

const SOLE = "M0-7c4 0 5 5 4 8-1 2-1 4-4 4s-3-2-4-4c-1-3 0-8 4-8ZM-2.5 7h5c1 4-1 6-2.5 6s-3.5-2-2.5-6Z";

/** The diary the student fills in: one footprint a day. */
function Diary() {
  return (
    <>
      <path d="M80 26C66 15 44 15 20 20v80c24-5 46-5 60 6 14-11 36-11 60-6V20c-24-5-46-5-60 6Z" fill="#c63d24" />
      <path d="M80 28C66 18 46 18 26 22v72c20-4 40-4 54 6Z" fill={PAPER} />
      <path d="M80 28c14-10 34-10 54-6v72c-20-4-40-4-54 6Z" fill="#f3ecdc" />
      <path d="M36 38c12-2 24-1 34 4M36 52c12-2 24-1 34 4M36 66c12-2 24-1 34 4M36 80c12-2 24-1 34 4" fill="none" stroke="#c7cfe2" strokeWidth="3" strokeLinecap="round" />
      {[
        [92, 82, 20],
        [103, 70, 34],
        [106, 52, 14],
        [119, 42, 30],
      ].map(([x, y, turn], i) => (
        <path key={x} className="fh-foot" style={{ animationDelay: `${i * 0.14 + 0.1}s` }} transform={`translate(${x} ${y}) rotate(${turn}) scale(.86)`} d={SOLE} fill="#2554d8" />
      ))}
    </>
  );
}

/** The diary laid beside the phone's numbers, read together. */
function Compare() {
  return (
    <>
      <rect x="22" y="14" width="98" height="92" rx="6" fill={PAPER} />
      <path d="M34 92h74" stroke="#b9c3da" strokeWidth="3" strokeLinecap="round" />
      {[
        [40, 26],
        [58, 38],
        [76, 47],
        [94, 60],
      ].map(([x, h], i) => (
        <rect key={x} className="fh-grow" style={{ animationDelay: `${i * 0.1 + 0.1}s` }} x={x} y={90 - h} width="11" height={h} rx="3.5" fill={i === 3 ? "#c63d24" : "#efa693"} />
      ))}
      <g className="fh-lift">
        <path d="m121 85 19 19" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <circle cx="106" cy="70" r="23" fill="#fff" fillOpacity="0.42" stroke={INK} strokeWidth="6" />
        <path d="M94 62a14 14 0 0 1 11-7" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </g>
    </>
  );
}

const ART = [Board, Rules, Tools, Diary, Compare];

/** One small picture for each of the five things the three houses do together. */
export default function StepArt({ step }: { step: number }) {
  const Art = ART[step];
  return (
    <svg className="fh-art" viewBox="0 0 160 120" aria-hidden="true">
      <Art />
    </svg>
  );
}
