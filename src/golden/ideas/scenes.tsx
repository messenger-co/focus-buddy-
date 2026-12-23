import { type CSSProperties, type ReactNode } from "react";
import { handwriting } from "../../ui/desk/handwriting";
import Picture, { Shade, type Url } from "../../ui/scene/Picture";

const INK = "#14264d";
const RULE = "#c3cfe8";
/** The wall of the student's room in the evening, lit from the lamp above. */
const WALL = "radial-gradient(76% 70% at 50% 6%, rgb(255 212 132 / 0.42), transparent), linear-gradient(180deg, #243c80, #14265a 64%)";
/** Room under the subject for the words that lie on the picture. */
const VIEW = "0 0 200 160";
const move = (transform: string) => ({ transform }) as CSSProperties;

function Desk({ y = 98 }: { y?: number }) {
  return (
    <>
      <path d={`M-300 ${y}h800v400h-800Z`} fill="#8b5731" />
      <path d={`M-300 ${y}h800v3h-800Z`} fill="#dca467" />
      <ellipse cx="100" cy={y + 18} rx="128" ry="30" fill="#ffd891" fillOpacity="0.26" />
    </>
  );
}

function Page({ x, y, w, h, r = 0, u, children }: { x: number; y: number; w: number; h: number; r?: number; u: Url; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x={-w / 2 - 1} y={-h / 2 + 5} width={w + 2} height={h} rx="6" fill="#0a1330" fillOpacity="0.32" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="5" fill={u("page")} />
      {children}
    </g>
  );
}

/** The same wall on the next day. */
const DAY = "radial-gradient(64% 72% at 88% 4%, rgb(255 240 200 / 0.9), transparent), linear-gradient(180deg, #4f86d4, #a5c8f3 66%)";
/** The page the student writes on lies a little turned; its lines are in its own coordinates. */
const PAGE = { x: 88, y: 66, turn: -3 };
const LAST = 34;
const FULL = [handwriting(12, -58, -22, 58, 0.92), handwriting(27, -58, 6, 54, 0.92)];
/** The last line, word by word: three are written when the time is up, the rest the next day. */
const WORDS = handwriting(8, -58, LAST, 58, 0.92).split(new RegExp(`(?=M[-\\d.]+ ${LAST}c)`));
const LEFT_OPEN = WORDS.slice(0, 3).join("");
const REST = WORDS.slice(3).join("");
const penOn = (x: number) => {
  const rad = (PAGE.turn * Math.PI) / 180;
  return `translate(${(PAGE.x + x * Math.cos(rad) - LAST * Math.sin(rad)).toFixed(1)}px, ${(PAGE.y + x * Math.sin(rad) + LAST * Math.cos(rad)).toFixed(1)}px)`;
};
const OPEN_AT = penOn(Number(/M([-\d.]+)/.exec(WORDS[3])![1]) - 2);
/** Where the pen is: writing, laid down when the time is up, back at the open sentence, then at its end. */
const PEN_AT = [OPEN_AT, "translate(112px, 146px) rotate(-26deg)", OPEN_AT, penOn(58)] as const;

/** The pen stops in the middle of a line when the time is up; the next day it goes on from there. */
export function HalfLineScene({ step }: { step: number }) {
  return (
    <Picture behind={step > 1 ? DAY : WALL} view={VIEW}>
      {(u) => (
        <>
          <Desk y={102} />
          <Shade u={u} x={88} y={132} r={78} />
          <Page u={u} x={PAGE.x} y={PAGE.y} w={138} h={112} r={PAGE.turn}>
            <path d="M-60-19h120M-60 9h120M-60 37h120" stroke="#cdd8f1" strokeWidth="1.2" />
            <g fill="none" stroke="#2b49a0" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              {[...FULL, LEFT_OPEN].map((d) => (
                <path key={d} d={d} />
              ))}
              <path className="idea-rest" data-on={step === 3 || undefined} d={REST} pathLength={1} />
            </g>
          </Page>
          <g className="idea-buzz" key={step} data-on={step === 1 || undefined}>
            <path d="M156 100l-5 8M178 100l5 8" stroke="#22366f" strokeWidth="4" strokeLinecap="round" />
            <circle cx="167" cy="84" r="19" fill={u("red")} />
            <circle cx="167" cy="84" r="14" fill={u("page")} />
            <path d="M167 84V73.500M167 84l7 4" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <path className="idea-waves" d="M143 72c-4 6-4 15-1 21M191 72c4 6 4 15 1 21" stroke="#ffd27a" strokeWidth="3" strokeLinecap="round" fill="none" />
          </g>
          <g className="idea-pen" data-step={step} style={move(PEN_AT[step])}>
            <g transform="rotate(33)">
              <path d="M0 0 9-3V3Z" fill="#f0b23c" />
              <path d="M9-3.600H17V3.600H9Z" fill={INK} />
              <path d="M17-4H46A4 4 0 0 1 46 4H17Z" fill={u("cover")} />
              <path d="M19-2H44" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          </g>
        </>
      )}
    </Picture>
  );
}

/** One group of five strokes, the last one across the other four. */
const stroke = (i: number) => {
  const x = -52 + (i % 5) * 5.4;
  const y = -36 + Math.floor(i / 5) * 25;
  return i % 5 < 4 ? `M${x} ${y}l1 15` : `M-55 ${y + 12}l24-9`;
};

/** A stroke in the margin for each time the student wanted the phone. */
export function UrgeScene({ count }: { count: number }) {
  return (
    <Picture behind={WALL} view={VIEW}>
      {(u) => (
        <>
          <Desk />
          <Shade u={u} x={76} y={126} r={70} />
          <Page u={u} x={78} y={66} w={122} h={112} r={-3}>
            <path d="M-26-56V56" stroke="#e8674b" strokeWidth="2.4" />
            <path d="M-14-34h60M-14-20h54M-14-6h62M-14 8h46M-14 22h58M-14 36h36" stroke={RULE} strokeWidth="4" strokeLinecap="round" />
            {Array.from({ length: count }, (_, i) => (
              <path key={i} d={stroke(i)} pathLength={1} className="idea-stroke" stroke="#c4391c" strokeWidth="3.4" strokeLinecap="round" fill="none" />
            ))}
          </Page>
          <g className="idea-buzz" key={count} data-on={count > 0 || undefined}>
            <g transform="translate(164 84) rotate(12)">
              <rect x="-17" y="-32" width="34" height="68" rx="8" fill="#0a1330" fillOpacity="0.4" transform="translate(0 5)" />
              <rect x="-17" y="-34" width="34" height="68" rx="8" fill={u("cover")} />
              <circle cx="-7" cy="-24" r="4" fill={INK} />
              <circle cx="3.5" cy="-24" r="4" fill={INK} />
            </g>
            <path className="idea-waves" d="M140 62c-4 6-5 14-3 21M190 64c5 7 6 15 3 23" stroke="#ffd27a" strokeWidth="3" strokeLinecap="round" fill="none" />
          </g>
        </>
      )}
    </Picture>
  );
}

/** Where the fox stands in weeks 1, 3, 5 and 7: one step further away each time. */
const FOX = ["translate(126px, 48px) scale(1.16)", "translate(136px, 45px) scale(0.78)", "translate(140px, 44px) scale(0.5)", "translate(143px, 45px) scale(0.3)"] as const;

/** The app's three kinds of help, and the fox that walks away as they go out. */
export function StepBackScene({ stage }: { stage: number }) {
  return (
    <Picture behind="linear-gradient(180deg, #16275d, #33519c 58%, #6f7fc0)" view={VIEW}>
      {(u) => (
        <>
          <path d="M-300 82c60-8 90-40 130-42 34-2 50 30 84 36 26-14 40-44 70-44 30 0 44 30 72 36 24-16 36-42 66-42 32 0 46 34 76 44 40-12 80-40 120-36 60 6 120 40 182 48v80h-800Z" fill="#26408a" />
          <path d="M-300 92c120-14 240-12 400-10s280-4 400 10v400h-800Z" fill="#1d6b52" />
          <path d="M149 88c-6 16-44 26-58 112h124c-8-70-52-90-60-112Z" fill="#e9c888" />
          <g className="idea-fox" style={move(FOX[stage])}>
            <g className="idea-hop" key={stage} data-on={stage > 0 || undefined}>
              <ellipse cx="20" cy="65" rx="19" ry="4" fill="#0a1330" fillOpacity="0.34" />
              <path d="M28 62c17 2 22-14 12-27 1 9-7 11-13 15Z" fill="#e0701c" />
              <path d="M40 35c4 5 5 10 4.5 14-3-1-5-3-5.5-6 1-3 1.3-5 1-8Z" fill="#fff6e9" />
              <path d="M9 64c-2-18 2-32 11-32s13 14 11 32Z" fill="#f5872f" />
              <path d="M14.5 40c.5 10 3 17 5.5 17s5-7 5.5-17Z" fill="#fff6e9" />
              <path d="M7.4 7.6 15.6 12.4a12.6 12.6 0 0 1 8.8 0l8.2-4.8c.7-.4 1.5.2 1.4 1l-1 11.6c-.6 7-6.9 12-13 12s-12.4-5-13-12L6 8.6c-.1-.8.7-1.4 1.4-1Z" fill="#f5872f" />
              <path d="M7.3 21.2c4.6-.9 9.6 2.2 12.7 9.2 3.1-7 8.1-10.1 12.7-9.2-1 6.6-6.9 11-12.7 11s-11.7-4.4-12.7-11Z" fill="#fff6e9" />
              <circle cx="14.3" cy="20.4" r="1.7" fill={INK} />
              <circle cx="25.7" cy="20.4" r="1.7" fill={INK} />
              <ellipse cx="20" cy="29.4" rx="2.1" ry="1.5" fill={INK} />
            </g>
          </g>
          {[
            "M0-8.5c-5 0-6.5 4-6.5 8 0 4-2 5-2 5h17s-2-1-2-5c0-4-1.5-8-6.5-8ZM-2.5 7.5h5",
            "M0-8.5a8.5 8.5 0 1 0 .1 0ZM0-4.5V.5l3.5 2",
            "M-6-8.5H3l4 4V8.5H-6ZM-2.5-1h6M-2.5 3.5h6",
          ].map((icon, i) => (
            <g key={icon} transform={`translate(${26 + i * 27} 74)`} className="idea-help" data-off={stage > i || undefined}>
              <circle r="15" fill={u("sun")} className="idea-halo" />
              <circle r="12.5" className="idea-token" />
              <path d={icon} transform="scale(0.72)" className="idea-icon" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ))}
          <Page u={u} x={52} y={112} w={64} h={34} r={-4}>
            <path d="M-22-6h40M-22 4h28" stroke={RULE} strokeWidth="3.6" strokeLinecap="round" />
          </Page>
        </>
      )}
    </Picture>
  );
}

/** A clock with a card in front of it; the card moves aside once the student has guessed. */
export function HiddenClockScene({ open }: { open: boolean }) {
  return (
    <Picture behind={WALL} view={VIEW}>
      {(u) => (
        <>
          <Desk y={102} />
          <Shade u={u} x={100} y={118} r={56} />
          <path d="M78 104l-9 14M122 104l9 14" stroke="#22366f" strokeWidth="8" strokeLinecap="round" />
          <path d="M66 32a17 17 0 0 1 24-13L68 42a17 17 0 0 1-2-10ZM134 32a17 17 0 0 0-24-13l22 23a17 17 0 0 0 2-10Z" fill={u("gold")} />
          <circle cx="100" cy="70" r="44" fill={u("red")} />
          <circle cx="100" cy="70" r="35" fill={u("page")} />
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M100 39v6" transform={`rotate(${i * 30} 100 70)`} stroke={i % 3 ? "#9fb0d3" : INK} strokeWidth="3" strokeLinecap="round" />
          ))}
          <path d="M100 70V41a29 29 0 0 1 25.1 43.5Z" fill="#ffbf3c" fillOpacity="0.85" className="idea-slice" />
          <path d="M100 70V54" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d="M100 70l21 12.2" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <circle cx="100" cy="70" r="4.5" fill={INK} />
          <g className="idea-cover" data-open={open || undefined}>
            <rect x="57" y="35" width="88" height="78" rx="8" fill="#0a1330" fillOpacity="0.34" />
            <rect x="56" y="30" width="88" height="78" rx="8" fill={u("cover")} />
            <rect x="62" y="36" width="76" height="66" rx="5" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
            <text x="100" y="86" textAnchor="middle" fill="#fff" style={{ font: "640 48px var(--f)" }}>
              ?
            </text>
          </g>
        </>
      )}
    </Picture>
  );
}

const CODE = ["4", "8", "2", "1"];

/** The child's phone and the parent's: the same four digits, then both face down. */
export function TogetherScene({ step }: { step: number }) {
  return (
    <Picture behind={WALL} view={VIEW}>
      {(u) => (
        <>
          <Desk y={108} />
          <ellipse className="idea-round" cx="100" cy="66" rx="86" ry="56" pathLength={1} data-on={step === 3 || undefined} />
          <path className="idea-send" d="M80 62h40" pathLength={1} data-on={step === 2 || undefined} />
          {[60, 140].map((x, side) => {
            const shown = side === 0 ? step >= 1 : step >= 2;
            return (
              <g key={x} transform={`translate(${x} 66)`}>
                <Shade u={u} x={0} y={52} r={34} />
                <g className="idea-front" data-down={step === 3 || undefined}>
                  <rect x="-27" y="-47" width="54" height="96" rx="11" fill="#070f28" />
                  <rect x="-23" y="-43" width="46" height="88" rx="8" fill={u("screen")} />
                  <text x="0" y="-26" textAnchor="middle" fill="#cfdcff" style={{ font: "560 10px var(--f)" }}>
                    {side ? "Bố mẹ" : "Con"}
                  </text>
                  {CODE.map((digit, i) => (
                    <g key={digit} transform={`translate(${i % 2 ? 10 : -10} ${i < 2 ? -6 : 19})`}>
                      <rect x="-9" y="-11" width="18" height="22" rx="5" fill={shown ? "#ffcf5c" : "#ffffff"} fillOpacity={shown ? 1 : 0.14} />
                      {shown && (
                        <text className="idea-digit" y="6" textAnchor="middle" fill={INK} style={{ font: "680 16px var(--f)", animationDelay: `${i * 90}ms` }}>
                          {digit}
                        </text>
                      )}
                    </g>
                  ))}
                </g>
                <g className="idea-rear" data-down={step === 3 || undefined}>
                  <rect x="-27" y="-47" width="54" height="96" rx="11" fill={side ? u("red") : u("cover")} />
                  <circle cx="-13" cy="-33" r="6" fill="#0d1b3e" />
                  <circle cx="4" cy="-33" r="6" fill="#0d1b3e" />
                </g>
              </g>
            );
          })}
        </>
      )}
    </Picture>
  );
}

/** Minutes on paper against minutes on the screen, on a pair of scales. */
export function BalanceScene({ paper, screen }: { paper: number; screen: number }) {
  const all = paper + screen;
  const tilt = all ? ((screen - paper) / all) * 13 : 0;
  const rad = (tilt * Math.PI) / 180;
  const pan = (side: -1 | 1) => move(`translate(${(100 + side * 58 * Math.cos(rad)).toFixed(1)}px, ${(34 + side * 58 * Math.sin(rad)).toFixed(1)}px)`);
  return (
    <Picture behind={WALL} view={VIEW}>
      {(u) => (
        <>
          <Desk y={112} />
          <Shade u={u} x={100} y={124} r={44} />
          <path d="M96 30h8v84h-8Z" fill={u("gold")} />
          <path d="M72 122c2-8 12-12 28-12s26 4 28 12Z" fill={u("gold")} />
          <g className="idea-beam" style={{ transform: `rotate(${tilt.toFixed(2)}deg)` }}>
            <path d="M42 34h116" stroke="#ffd873" strokeWidth="7" strokeLinecap="round" />
          </g>
          <circle cx="100" cy="34" r="9" fill={u("gold")} />
          <circle cx="100" cy="34" r="3.5" fill="#8b5731" />
          <g className="idea-pan" style={pan(-1)}>
            <path d="M0 0-25 50H25Z" fill="none" stroke="#ffe3a4" strokeWidth="2" strokeLinejoin="round" />
            <path d="M-19 46v-34a3 3 0 0 1 3-3h32a3 3 0 0 1 3 3v34Z" fill="#c9d6f2" transform="translate(3 2) rotate(4 0 30)" />
            <path d="M-19 48V13a3 3 0 0 1 3-3h32a3 3 0 0 1 3 3v35Z" fill={u("page")} />
            <path d="M-12 19h23M-12 27h18M-12 35h23" stroke={RULE} strokeWidth="3.4" strokeLinecap="round" />
            <path d="M-30 48h60c-3 10-14 14-30 14s-27-4-30-14Z" fill={u("gold")} />
          </g>
          <g className="idea-pan" style={pan(1)}>
            <path d="M0 0-25 50H25Z" fill="none" stroke="#ffe3a4" strokeWidth="2" strokeLinejoin="round" />
            <rect x="-13" y="6" width="26" height="46" rx="6" fill="#070f28" />
            <rect x="-10" y="10" width="20" height="38" rx="3.5" fill="#4c7bf3" />
            <path d="m-3.5 23 9 5.5-9 5.5Z" fill="#fff" />
            <path d="M-30 48h60c-3 10-14 14-30 14s-27-4-30-14Z" fill={u("gold")} />
          </g>
        </>
      )}
    </Picture>
  );
}

/** A drawn square code: three corner marks and a fixed scatter of dots. It holds no data. */
const DOTS = Array.from({ length: 81 }, (_, i) => [i % 9, Math.floor(i / 9)] as const).filter(
  ([x, y]) => !((x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5)) && (x * 7 + y * 5 + x * y) % 3 !== 0,
);
const CORNERS = [
  [0, 0],
  [6, 0],
  [0, 6],
] as const;

/** The student's phone shows the code; the teacher's camera reads it and the result comes out in words. */
export function HandInScene({ read }: { read: boolean }) {
  return (
    <Picture behind={WALL} view={VIEW}>
      {(u) => (
        <>
          <Desk y={112} />
          <Shade u={u} x={56} y={122} r={38} />
          <Shade u={u} x={146} y={122} r={42} />
          <g transform="translate(56 66)">
            <rect x="-34" y="-52" width="68" height="108" rx="12" fill="#070f28" />
            <rect x="-30" y="-48" width="60" height="100" rx="9" fill="#fff" />
            <g transform="translate(-22.5 -32)" fill={INK}>
              {DOTS.map(([x, y]) => (
                <rect key={`${x}-${y}`} x={x * 5} y={y * 5} width="4.6" height="4.6" rx="1" />
              ))}
              {CORNERS.map(([x, y]) => (
                <g key={`${x}${y}`} transform={`translate(${x * 5} ${y * 5})`}>
                  <rect x="1" y="1" width="12.6" height="12.6" rx="3" fill="none" stroke={INK} strokeWidth="2.2" />
                  <rect x="5" y="5" width="4.6" height="4.6" rx="1.2" />
                </g>
              ))}
            </g>
            <path d="M-20 28h40M-14 37h28" stroke={RULE} strokeWidth="4" strokeLinecap="round" />
            <path key={String(read)} className="idea-sweep" data-on={read || undefined} d="M-27-10h54" stroke="#ffb020" strokeWidth="3.4" strokeLinecap="round" />
          </g>
          <g className="idea-slip" data-on={read || undefined}>
            <Page u={u} x={146} y={56} w={72} h={86} r={4}>
              <circle cx="-22" cy="-26" r="8.5" fill="#1f9d78" />
              <path d="m-26-26 3 3 5.5-6" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M-7-29h30M-7-21h20" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
              <path d="M-27-5h52M-27 5h44M-27 15h50M-27 25h30" stroke={RULE} strokeWidth="4" strokeLinecap="round" />
            </Page>
          </g>
          <g transform="translate(150 92) rotate(8)">
            <rect x="-26" y="-20" width="52" height="60" rx="10" fill="#0a1330" fillOpacity="0.35" transform="translate(0 4)" />
            <rect x="-26" y="-20" width="52" height="60" rx="10" fill={u("red")} />
            <circle cx="-12" cy="-6" r="6.5" fill={INK} />
            <circle cx="-12" cy="-6" r="2.6" fill="#5b7ff5" />
            <circle cx="5" cy="-6" r="6.5" fill={INK} />
          </g>
        </>
      )}
    </Picture>
  );
}
