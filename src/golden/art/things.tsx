import type { ReactNode } from "react";
import { INK, Letter, Rules } from "../../ui/scene/parts";
import type { Url } from "../../ui/scene/Picture";

/** One task picture, drawn in a field 200 wide and 140 high. */
export type Scene = (u: Url) => ReactNode;

/** The two blues, the gold, the green and the red of the app, flat. */
export const BLUE = "#3f6de6";
export const SKY = "#8fb2ff";
export const GOLD = "#ffc53d";
export const GREEN = "#1f9d78";
export const RED = "#e24a30";
export const WOOD = "#a4683a";

/** Things set down at x, y, turned and sized. With `move`, what is inside moves about that point. */
export function At({ x, y, r = 0, s = 1, move, children }: { x: number; y: number; r?: number; s?: number; move?: string; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})${r ? ` rotate(${r})` : ""}${s === 1 ? "" : ` scale(${s})`}`}>
      {move ? <g className={move}>{children}</g> : children}
    </g>
  );
}

/** The table or the ground, running on past the picture on both sides. */
export const Floor = ({ y = 118, fill }: { y?: number; fill: string }) => <path d={`M-300 ${y}h800v400h-800Z`} fill={fill} />;

/** A closed book seen from the front, its middle at x, y. */
export function Cover({ u, x, y, w = 74, h = 96, r = 0, fill = "cover", children }: { u: Url; x: number; y: number; w?: number; h?: number; r?: number; fill?: string; children?: ReactNode }) {
  const left = -w / 2;
  const top = -h / 2;
  return (
    <At x={x} y={y} r={r}>
      <rect x={left} y={top + 6} width={w + 2} height={h} rx="7" fill={INK} fillOpacity="0.22" />
      <path d={`M${left} ${top + h - 18}h${w}v12a6 6 0 0 1-6 6h${8 - w + 6}a8 8 0 0 1-8-8Z`} fill="#dfe7f7" />
      <path d={`M${left + 4} ${top + h - 5}h${w - 5}`} stroke="#b9c6e4" strokeWidth="1.6" />
      <path d={`M${left} ${top + 8}a8 8 0 0 1 8-8h${w - 14}a6 6 0 0 1 6 6v${h - 15}h${8 - w}a8 8 0 0 0-8 6Z`} fill={u(fill)} />
      <path d={`M${left} ${top + 8}a8 8 0 0 1 8-8h5v${h - 9}h-5a8 8 0 0 0-8 6Z`} fill={INK} fillOpacity="0.26" />
      {children}
    </At>
  );
}

/** A speech bubble, its middle at x, y; its tail hangs at the foot, on the left (-1) or on the right (1). */
export function Bubble({ x, y, w, h, fill = "#fff", tail = -1, children }: { x: number; y: number; w: number; h: number; fill?: string; tail?: -1 | 1; children?: ReactNode }) {
  const at = tail * (w / 2 - 17);
  const shape = (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="11" />
      <path d={`M${at - 8} ${h / 2 - 5}h16l${tail * 8 - 8} 17Z`} />
    </>
  );
  return (
    <At x={x} y={y}>
      <g fill={INK} fillOpacity="0.18" transform="translate(0 4)">
        {shape}
      </g>
      <g fill={fill}>{shape}</g>
      {children}
    </At>
  );
}

/** A paper label with its right end at x: a word, or a line of writing. */
export function Tag({ x, y, w = 46, fill, ink = "#fff", children }: { x: number; y: number; w?: number; fill: string; ink?: string; children?: string }) {
  return (
    <At x={x - w / 2} y={y}>
      <rect x={-w / 2} y={-8.5} width={w} height={21} rx="5" fill={INK} fillOpacity="0.2" />
      <rect x={-w / 2} y={-11} width={w} height={21} rx="5" fill={fill} />
      {children ? (
        <Letter x={0} y={4.2} size={15} color={ink}>
          {children}
        </Letter>
      ) : (
        <Rules d={`M${-w / 2 + 10} -0.5h${w - 20}`} color={ink} width={4} />
      )}
    </At>
  );
}

/** A numbered dot. */
export const Dot = ({ x, y, r = 9, fill = GOLD, ink = INK, children }: { x: number; y: number; r?: number; fill?: string; ink?: string; children: string }) => (
  <>
    <circle cx={x} cy={y} r={r} fill={fill} />
    <Letter x={x} y={y + r * 0.46} size={r * 1.32} color={ink}>
      {children}
    </Letter>
  </>
);

/** The head of an arrow, its point at x, y, looking along `r` degrees (0 is to the right). */
export const Head = ({ x, y, r = 0, s = 1, color = INK }: { x: number; y: number; r?: number; s?: number; color?: string }) => (
  <path d="M0 0-13-7.500-10 0-13 7.500Z" transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} fill={color} stroke={color} strokeWidth="2" strokeLinejoin="round" />
);

/** A ruler lying along x, its upper left corner at 0, 0. */
export function Ruler({ u, w = 150, h = 26 }: { u: Url; w?: number; h?: number }) {
  const ticks = Array.from({ length: Math.floor((w - 10) / 7) + 1 }, (_, i) => `M${5 + i * 7} 0v${i % 5 ? 6 : 11}`).join("");
  return (
    <>
      <rect x="-1" y="5" width={w + 2} height={h} rx="4" fill={INK} fillOpacity="0.2" />
      <rect width={w} height={h} rx="4" fill={u("gold")} />
      <path d={ticks} stroke={INK} strokeWidth="1.900" strokeOpacity="0.8" />
      <path d={`M8 ${h - 7}h${w - 16}`} stroke="#fff" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
    </>
  );
}

/** A clock face. */
export function Clock({ x, y, r = 24, hour = 120, minute = 0 }: { x: number; y: number; r?: number; hour?: number; minute?: number }) {
  return (
    <At x={x} y={y} s={r / 24}>
      <circle cy="3" r="24" fill={INK} fillOpacity="0.2" />
      <circle r="22" fill="#fff" stroke={INK} strokeWidth="5" />
      <path d="M0-16v3M0 13v3M-16 0h3M13 0h3" stroke="#9fb0d3" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M0 2V-8" stroke={INK} strokeWidth="4" strokeLinecap="round" transform={`rotate(${hour})`} />
      <path d="M0 3V-13" stroke={RED} strokeWidth="3" strokeLinecap="round" transform={`rotate(${minute})`} />
      <circle r="2.600" fill={INK} />
    </At>
  );
}

/** A flower with five petals, about 20 wide. */
export const Blossom = ({ x, y, s = 1, fill = "#ff9c82", heart = GOLD }: { x: number; y: number; s?: number; fill?: string; heart?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[0, 72, 144, 216, 288].map((a) => (
      <circle key={a} cx="0" cy="-6.200" r="5.200" fill={fill} transform={`rotate(${a})`} />
    ))}
    <circle r="3.400" fill={heart} />
  </g>
);

/** A cloud, about 40 wide, its middle at 0, 0. */
export const CLOUD = "M-17 9a8.500 8.500 0 0 1-.5-17A12.500 12.500 0 0 1 6-11a10 10 0 0 1 14 9.500A5.500 5.500 0 0 1 18 9Z";
/** A drop, its point up, about 26 high. */
export const DROP = "M0-14C5-6 9.500-1.500 9.500 4a9.500 9.500 0 0 1-19 0C-9.500-1.500-5-6 0-14Z";
/** A leaf that points up and to the right, its foot at 0, 0. */
export const LEAF = "M0 0C-6-16 4-30 22-32 24-14 16 0 0 0Z";
export const HEART = "M0 11C-9 5.500-12.500 1.500-12.500-4A7 7 0 0 1 0-8 7 7 0 0 1 12.500-4C12.500 1.500 9 5.500 0 11Z";
export const BOLT = "M4-15-9 3h8l-3 12L9-3H1Z";

/** A line that is drawn when the card is reached for. */
export const Drawn = ({ d, color = BLUE, width = 4.4 }: { d: string; color?: string; width?: number }) => (
  <path className="tk-links" d={d} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" pathLength={1} />
);

/** The name under which a picture may keep a clip path of its own. */
export const clipId = (u: Url, name: string) => u(name).slice(5, -1);
