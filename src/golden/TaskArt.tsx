import { type ReactNode } from "react";
import CardArt from "../challenges/CardArt";
import { handwriting } from "../ui/desk/handwriting";
import Picture, { Shade, type Url } from "../ui/scene/Picture";
import "./task-art.css";

const INK = "#14264d";
const RULE = "#c3cfe8";

/** What each kind of task lies on: one colour of light for a kind. */
const BEHIND = {
  read: "linear-gradient(170deg, #eaf1ff, #b4c9f6)",
  look: "linear-gradient(170deg, #e4f8ec, #90d6b3)",
  keep: "linear-gradient(170deg, #fff1cb, #ffc956)",
  think: "linear-gradient(170deg, #ffece3, #f5b19a)",
} as const;

/** A sheet of paper, its middle at x, y. */
function Sheet({ u, x, y, w, h, r = 0, fill, children }: { u: Url; x: number; y: number; w: number; h: number; r?: number; fill?: string; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x={-w / 2 - 1} y={-h / 2 + 5} width={w + 2} height={h} rx="6" fill={INK} fillOpacity="0.2" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="5" fill={fill ?? u("page")} />
      {children}
    </g>
  );
}

const lines = (x: number, y: number, widths: readonly number[], gap = 10) => widths.map((w, i) => `M${x} ${y + i * gap}h${w}`).join("");
const Rules = ({ d, color = RULE, width = 4 }: { d: string; color?: string; width?: number }) => (
  <path d={d} stroke={color} strokeWidth={width} strokeLinecap="round" fill="none" />
);

/** A pencil with its point at x, y. */
function Pencil({ x, y, r = 38, len = 74, color = "#ffbf3c" }: { x: number; y: number; r?: number; len?: number; color?: string }) {
  return (
    <g className="tk-pencil" style={{ transformOrigin: `${x}px ${y}px` }}>
      <g transform={`translate(${x} ${y}) rotate(${r})`}>
        <path d="M0 0-6-15H6Z" fill="#f6d9ad" />
        <path d="M0 0-2.3-5.7H2.3Z" fill={INK} />
        <path d={`M-6-15h12v${15 - len}H-6Z`} fill={color} />
        <path d={`M1.5-15H6v${15 - len}H1.5Z`} fill={INK} fillOpacity="0.16" />
        <path d={`M-6 ${-len}h12v-7H-6Z`} fill="#c2cde6" />
        <path d={`M-6 ${-len - 7}h12v-6a4 4 0 0 0-4-4h-4a4 4 0 0 0-4 4Z`} fill="#ff8a6f" />
      </g>
    </g>
  );
}

function Lens({ u, x, y, r = 30 }: { u: Url; x: number; y: number; r?: number }) {
  return (
    <g className="tk-lens">
      <path d={`M${x + r * 0.74} ${y + r * 0.74}l${r * 0.86} ${r * 0.86}`} stroke="#8a4f24" strokeWidth="11" strokeLinecap="round" />
      <path d={`M${x + r * 0.74} ${y + r * 0.74}l6 6`} stroke={INK} strokeWidth="11" />
      <circle cx={x} cy={y} r={r} fill={u("glass")} stroke={INK} strokeWidth="6.5" />
      <path d={`M${x + r * 0.2} ${y - r * 0.66}a${r * 0.72} ${r * 0.72} 0 0 1 ${r * 0.48} ${r * 0.48}`} fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
    </g>
  );
}

/** An open book, its spine at x. */
function Book({ u, x, y, children }: { u: Url; x: number; y: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 74c-20-9-50-10-74-3V8C-50 0-20 2 0 11 20 2 50 0 74 8v63c-24-7-54-6-74 3Z" fill={INK} fillOpacity="0.2" transform="translate(0 5)" />
      <path d="M0 74c-20-9-50-10-76-2V6h152v66c-26-8-56-7-76 2Z" fill={u("cover")} />
      <path d="M0 8C-18-3-46-5-70 2v63c24-7 52-5 70 5Z" fill={u("page")} />
      <path d="M0 8C18-3 46-5 70 2v63C46 58 18 60 0 70Z" fill={u("page")} />
      <path d="M0 8c-8-5-18-8-28-9v63c10 1 20 4 28 8Z" fill={INK} fillOpacity="0.07" />
      {children}
    </g>
  );
}

const Letter = ({ x, y, size, color = INK, children }: { x: number; y: number; size: number; color?: string; children: string }) => (
  <text x={x} y={y} textAnchor="middle" fill={color} style={{ font: `640 ${size}px var(--f)`, letterSpacing: "-0.03em" }}>
    {children}
  </text>
);

const SCENES: Record<string, readonly [keyof typeof BEHIND, (u: Url) => ReactNode]> = {
  "doc-y-chinh": [
    "read",
    (u) => (
      <>
        <g className="tk-rise">
          <Sheet u={u} x={148} y={27} w={42} h={52} r={9} fill="#ffcf5c">
            <Letter x={0} y={2} size={30}>
              ?
            </Letter>
          </Sheet>
        </g>
        <Book u={u} x={100} y={40}>
          <path d="M-58 17c12-3 26-3 40 0M-58 33c12-3 26-3 40 0M-58 49c12-3 26-3 36-1" stroke="#ffcf5c" strokeWidth="9" strokeLinecap="round" fill="none" className="tk-mark" pathLength={1} />
          <path d="M-58 17c12-3 26-3 40 0M-58 33c12-3 26-3 40 0M-58 49c12-3 26-3 36-1" stroke={INK} strokeOpacity="0.55" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M16 19c14-4 28-4 42-1M16 31c14-4 28-4 42-1M16 43c14-4 28-4 42-1M16 55c12-3 20-3 30-2" stroke={RULE} strokeWidth="3.4" strokeLinecap="round" fill="none" />
        </Book>
      </>
    ),
  ],
  "doc-cornell": [
    "read",
    (u) => (
      <>
        <Sheet u={u} x={94} y={70} w={104} h={120} r={-4}>
          <path d="M-52 34H52v21a5 5 0 0 1-5 5h-94a5 5 0 0 1-5-5Z" fill="#ffdf93" />
          <path d="M-20-60v94M-52 34H52" stroke="#e8674b" strokeWidth="2.6" />
          <Rules d={lines(-10, -44, [50, 42, 50, 34, 48, 40], 12.5)} width={3.6} />
          <Rules d={lines(-43, -44, [14, 0, 12, 0, 15], 12.5)} color="#3f6de6" width={4.4} />
          <Rules d="M-42 47h66" color={INK} width={3.6} />
        </Sheet>
        <Pencil x={132} y={92} />
      </>
    ),
  ],
  "doc-tom-tat": [
    "read",
    (u) => (
      <>
        <g transform="translate(76 78) rotate(-7)">
          <rect x="-54" y="-42" width="108" height="92" rx="7" fill={INK} fillOpacity="0.2" transform="translate(0 6)" />
          <path d="M-54-36a6 6 0 0 1 6-6h96a6 6 0 0 1 6 6v84h-102a6 6 0 0 1-6-6Z" fill="#fff" />
          <path d="M-48 38h102M-48 42.5h102" stroke={RULE} strokeWidth="1.6" />
          <path d="M-54-36a6 6 0 0 1 6-6h96a6 6 0 0 1 6 6v68h-98a10 10 0 0 0-10 10Z" fill={u("red")} />
          <rect x="-28" y="-22" width="58" height="22" rx="4" fill="#fff" fillOpacity="0.88" />
          <Rules d="M-18-11h38" color="#c63d24" width={4} />
        </g>
        <g className="tk-rise">
          <Sheet u={u} x={138} y={72} w={72} h={90} r={7}>
            {[-31, -15.5, 0, 15.5, 31].map((y, i) => (
              <g key={y}>
                <circle cx="-25" cy={y} r="4.6" fill="#ffbf3c" />
                <Rules d={`M-13 ${y}h${[36, 28, 38, 30, 22][i]}`} width={4.2} color="#9fb0d3" />
              </g>
            ))}
          </Sheet>
        </g>
      </>
    ),
  ],
  "doc-so-do": [
    "read",
    (u) => (
      <Sheet u={u} x={100} y={70} w={150} h={112} r={-3}>
        <path d="M0 0-46-30M0 0l48-28M0 0-44 32M0 0l46 32M48-28l0 0" stroke="#9fb0d3" strokeWidth="3.6" className="tk-links" pathLength={1} />
        {[
          [-46, -31, "#3f6de6"],
          [48, -29, "#1f9d78"],
          [-44, 32, "#ee6a4f"],
          [46, 33, "#14264d"],
        ].map(([x, y, c]) => (
          <g key={String(c)} className="tk-node">
            <rect x={Number(x) - 21} y={Number(y) - 12} width="42" height="24" rx="12" fill={String(c)} />
            <Rules d={`M${Number(x) - 9} ${y}h18`} color="#fff" width={3.8} />
          </g>
        ))}
        <rect x="-29" y="-16" width="58" height="32" rx="16" fill={u("gold")} />
        <Rules d="M-14 0h28" color={INK} width={4.4} />
      </Sheet>
    ),
  ],
  "quan-sat-15": [
    "look",
    (u) => (
      <>
        <g transform="translate(96 74) rotate(24)">
          <path d="M-66 8C-52-34 4-52 66-16 40 44-26 52-66 8Z" fill={INK} fillOpacity="0.16" transform="translate(2 7)" />
          <path d="M-66 8C-52-34 4-52 66-16 40 44-26 52-66 8Z" fill={u("leaf")} />
          <path d="M-84 16-66 8C-24-4 22-14 58-14M-38 1c4-12 10-20 20-26M-10-6c6-12 14-20 26-24M-26-2c8 10 16 16 28 20M4-9c8 10 16 14 28 16" fill="none" stroke="#d9f7e5" strokeOpacity="0.8" strokeWidth="3" strokeLinecap="round" />
        </g>
        <Lens u={u} x={118} y={62} r={33} />
        <g className="tk-bug">
          <circle cx="116" cy="66" r="9" fill="#e24a30" />
          <path d="M116 57v18M110.5 63h.1M121.5 63h.1M111.5 70h.1M120.5 70h.1" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M109.5 60a8 8 0 0 1 13 0c-2-6-11-6-13 0Z" fill={INK} />
        </g>
      </>
    ),
  ],
  "quan-sat-hinh": [
    "look",
    (u) => (
      <>
        {[
          [58, -5],
          [143, 4],
        ].map(([x, r], i) => (
          <Sheet key={x} u={u} x={x} y={66} w={76} h={84} r={r}>
            <rect x="-31" y="-35" width="62" height="54" rx="4" fill="#cfe4ff" />
            <circle cx="14" cy="-18" r="7.5" fill="#ffc53d" />
            <path d="M-31 19V-2c10-12 18-12 26 0 8-14 18-14 26-4l10 8v17Z" fill="#2fa580" />
            {i === 0 && <path d="M-16 19V6M-16 8l-8-8a11 11 0 1 1 16 0Z" fill="#0d6e4e" stroke="#0d6e4e" strokeWidth="2.6" strokeLinejoin="round" />}
            <Rules d="M-22 30h44" width={3.8} />
          </Sheet>
        ))}
        <circle className="tk-ring" cx="42" cy="66" r="19" fill="none" stroke="#e24a30" strokeWidth="4.5" />
        <circle className="tk-ring" cx="128" cy="65" r="19" fill="none" stroke="#e24a30" strokeWidth="4.5" strokeDasharray="7 7" />
      </>
    ),
  ],
  "quan-sat-khoa-hoc": [
    "look",
    (u) => (
      <>
        <path d="M-300 116h800v400h-800Z" fill="#57b98f" />
        <Shade u={u} x={84} y={124} r={36} />
        <Shade u={u} x={146} y={124} r={16} h={4} />
        <g className="tk-grow">
          <path d="M84 78c0-16-1-26 1-44" fill="none" stroke="#1d8150" strokeWidth="5" strokeLinecap="round" />
          <path d="M84 56C78 40 62 32 46 36c2 16 18 27 38 20Z" fill="#23a066" />
          <path d="M85 40c4-17 19-26 36-23-1 17-17 30-36 23Z" fill="#5fd096" />
        </g>
        <path d="M58 76h52l-7 44a6 6 0 0 1-6 5H71a6 6 0 0 1-6-5Z" fill="#d9774b" />
        <path d="M92 76h18l-7 44a6 6 0 0 1-6 5h-8Z" fill={INK} fillOpacity="0.12" />
        <rect x="53" y="70" width="62" height="13" rx="5" fill="#ee8d61" />
        <rect x="135" y="14" width="22" height="110" rx="4" fill={u("gold")} />
        <path d="M135 26h9M135 36h6M135 46h9M135 56h6M135 66h9M135 76h6M135 86h9M135 96h6M135 106h9" stroke={INK} strokeWidth="2.4" />
      </>
    ),
  ],
  "nho-tu-vung": [
    "keep",
    (u) => (
      <>
        <g className="tk-fan-a">
          <Sheet u={u} x={62} y={76} w={62} h={84} r={-15} fill="#fff">
            <Rules d={lines(-18, -4, [36, 24], 12)} />
          </Sheet>
        </g>
        <g className="tk-fan-b">
          <Sheet u={u} x={138} y={76} w={62} h={84} r={15} fill="#fff">
            <Rules d={lines(-18, -4, [36, 24], 12)} />
          </Sheet>
        </g>
        <Sheet u={u} x={100} y={66} w={72} h={96}>
          <Letter x={0} y={6} size={38} color="#2554d8">
            Aa
          </Letter>
          <Rules d="M-20 26h40" width={4.6} color="#ffbf3c" />
        </Sheet>
      </>
    ),
  ],
  "nho-the-giay": [
    "keep",
    (u) => (
      <>
        <Sheet u={u} x={92} y={88} w={104} h={66} r={-9} fill="#dfe8fb" />
        <Sheet u={u} x={94} y={82} w={104} h={66} r={-3} fill="#f1f5ff" />
        <Sheet u={u} x={96} y={76} w={104} h={66} r={3}>
          <Letter x={0} y={14} size={40} color="#2554d8">
            ?
          </Letter>
        </Sheet>
        <g className="tk-turn">
          <Sheet u={u} x={146} y={46} w={62} h={58} r={20} fill={u("cover")}>
            <path d="m-13 1 9 9L14-9" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          </Sheet>
        </g>
      </>
    ),
  ],
  "nho-goi-lai": [
    "keep",
    (u) => (
      <>
        <g transform="translate(58 72) rotate(-9)">
          <rect x="-42" y="-48" width="84" height="104" rx="7" fill={INK} fillOpacity="0.2" transform="translate(0 5)" />
          <rect x="-42" y="-48" width="84" height="104" rx="7" fill={u("cover")} />
          <path d="M-42-41a7 7 0 0 1 7-7h7v104h-7a7 7 0 0 1-7-7Z" fill={INK} fillOpacity="0.28" />
          <rect x="-16" y="-30" width="44" height="22" rx="4" fill="#fff" fillOpacity="0.9" />
        </g>
        <Sheet u={u} x={136} y={70} w={86} h={104} r={5}>
          <path className="tk-write" d={[-30, -12, 6].map((y, i) => handwriting(7 + i * 9, -32, y, 30 - i * 8, 1.5)).join("")} fill="none" stroke="#2b49a0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
        </Sheet>
        <Pencil x={146} y={90} r={42} len={62} />
      </>
    ),
  ],
  "tu-duy-3-bai": [
    "think",
    (u) => (
      <>
        <path d="M-300 118h800v400h-800Z" fill="#e58f74" />
        <Shade u={u} x={100} y={124} r={84} />
        {[
          [26, 82, 42, "#fff"],
          [76, 56, 68, "#fff"],
          [126, 28, 96, "#ffc53d"],
        ].map(([x, y, h, c], i) => (
          <g key={i} className="tk-step">
            <rect x={x} y={y} width="50" height={h} rx="6" fill={String(c)} />
            <path d={`M${Number(x) + 34} ${y}h10a6 6 0 0 1 6 6v${Number(h) - 12}a6 6 0 0 1-6 6h-10Z`} fill={INK} fillOpacity="0.08" />
            {i < 2 ? (
              <Letter x={Number(x) + 22} y={Number(y) + 29} size={24}>
                {String(i + 1)}
              </Letter>
            ) : (
              <path d="m140 52 8 8 15-17" fill="none" stroke={INK} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
            )}
          </g>
        ))}
      </>
    ),
  ],
  "tu-duy-tim-loi": [
    "think",
    (u) => (
      <>
        <Sheet u={u} x={92} y={70} w={122} h={104} r={-4}>
          <Letter x={-6} y={-22} size={20}>
            4 × 7 = 28
          </Letter>
          <Letter x={-6} y={9} size={20}>
            9 × 6 = 56
          </Letter>
          <Letter x={-6} y={40} size={20}>
            8 × 5 = 40
          </Letter>
          <ellipse className="tk-circle" cx="35" cy="2" rx="21" ry="15.5" fill="none" stroke="#e24a30" strokeWidth="4.5" pathLength={1} />
        </Sheet>
        <Pencil x={146} y={80} r={36} len={66} color="#e8553b" />
      </>
    ),
  ],
  "tu-duy-ra-de": [
    "think",
    (u) => (
      <>
        <Sheet u={u} x={94} y={70} w={104} h={116} r={-5}>
          <Rules d={lines(-36, -40, [72, 50], 12)} />
          <g className="tk-ask">
            <Letter x={-2} y={38} size={62} color="#2554d8">
              ?
            </Letter>
          </g>
        </Sheet>
        <Pencil x={124} y={92} r={40} />
      </>
    ),
  ],
  "ke-hoach-thiet-bi": [
    "think",
    (u) => (
      <>
        <Sheet u={u} x={86} y={72} w={120} h={104} r={-3} fill="#fff">
          <path d="M-60-47a5 5 0 0 1 5-5H55a5 5 0 0 1 5 5v18H-60Z" fill="#e24a30" />
          <path d="M-36-58v13M36-58v13" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          {Array.from({ length: 21 }, (_, i) => (
            <rect key={i} x={-51 + (i % 7) * 15} y={-19 + Math.floor(i / 7) * 21} width="11.5" height="15" rx="3.5" fill={[8, 9, 11, 12].includes(i) ? "#ffc53d" : "#dfe7f8"} className={i === 12 ? "tk-day" : undefined} />
          ))}
        </Sheet>
        <g transform="translate(154 80) rotate(10)" className="tk-phone">
          <rect x="-19" y="-36" width="38" height="78" rx="9" fill={INK} fillOpacity="0.22" transform="translate(0 4)" />
          <rect x="-19" y="-38" width="38" height="78" rx="9" fill={u("cover")} />
          <circle cx="-8" cy="-27" r="4.2" fill={INK} />
          <circle cx="3" cy="-27" r="4.2" fill={INK} />
        </g>
      </>
    ),
  ],
  "y-nghi-de-sau": [
    "think",
    (u) => (
      <>
        <path d="M-300 116h800v400h-800Z" fill="#e58f74" />
        <Shade u={u} x={100} y={124} r={66} />
        <Sheet u={u} x={74} y={64} w={40} h={56} r={-12} fill="#fff">
          <Rules d={lines(-11, -16, [22, 15], 10)} width={3.6} />
        </Sheet>
        <Sheet u={u} x={126} y={62} w={40} h={56} r={10} fill="#ffdf93">
          <Rules d={lines(-11, -16, [22, 15], 10)} width={3.6} color="#c99a3a" />
        </Sheet>
        <g className="tk-drop">
          <Sheet u={u} x={101} y={36} w={42} h={52} r={-3} fill="#fff">
            <Rules d={lines(-12, -13, [24, 16, 20], 10)} width={3.8} color="#6f92ee" />
          </Sheet>
        </g>
        <path d="M44 70h112l-6 50a6 6 0 0 1-6 5H56a6 6 0 0 1-6-5Z" fill={u("wood")} />
        <path d="M44 70h112l-1.5 12h-109Z" fill={INK} fillOpacity="0.16" />
        <rect x="74" y="90" width="52" height="20" rx="5" fill="#fff5e4" />
        <Rules d="M85 100h30" color="#a4683a" width={4.4} />
      </>
    ),
  ],
};

/** The picture of one task: the things on the table while it is done. The 11 challenges bring their own. */
export default function TaskArt({ id, className }: { id: string; className?: string }) {
  if (id.startsWith("thu-thach-")) return <CardArt id={id.slice("thu-thach-".length)} className={className} />;
  const [light, scene] = SCENES[id] ?? SCENES["doc-y-chinh"];
  return (
    <Picture behind={BEHIND[light]} view="0 0 200 140" className={className}>
      {scene}
    </Picture>
  );
}
