import type { ReactNode } from "react";

/** One thing in the room: which level brings it, how it is drawn, and where it stands (x, y, scale) in the wide and in the narrow room. */
type Spot = readonly [x: number, y: number, scale: number];
type Thing = { from: number; wide: Spot; narrow: Spot; draw: (night: boolean) => ReactNode };

/* Every drawing has its foot, or what it hangs or stands by, at 0,0. Further back comes first. */
const THINGS: readonly Thing[] = [
  {
    from: 1,
    wide: [265, 70, 1],
    narrow: [110, 62, 0.62],
    draw: (night) => (
      <>
        <rect x="-115" width="230" height="210" rx="10" fill={night ? "#0c1b38" : "#8fc0fb"} />
        {night ? <circle cx="57" cy="52" r="20" fill="#ffefc0" /> : <circle cx="51" cy="56" r="24" fill="#ffd766" />}
        <path d="M-115 162c30-52 62-52 88-12 20-60 58-60 80-8 22-30 46-26 62 0v58a10 10 0 0 1-10 10h-210a10 10 0 0 1-10-10Z" fill={night ? "#1c3a6d" : "#5aa27f"} />
        <path d="M0 0v210M-115 105h230" stroke={night ? "#8b6a4a" : "#fff"} strokeWidth="9" />
        <rect x="-115" width="230" height="210" rx="10" fill="none" stroke={night ? "#8b6a4a" : "#fff"} strokeWidth="12" />
        <path d="M-131 214h262v14h-262Z" fill={night ? "#7a5a3d" : "#f1e2cf"} />
      </>
    ),
  },
  {
    // A shelf with books.
    from: 2,
    wide: [812, 176, 1],
    narrow: [446, 132, 0.6],
    draw: () => (
      <>
        <path d="M0 0h260v14H0ZM22 14h12v20H22ZM226 14h12v20h-12Z" fill="#8a5a35" />
        {["#3f6de6", "#e24a30", "#1f9d78", "#ffc53d", "#8fb2ff", "#c4512f"].map((color, i) => (
          <rect key={color} x={14 + i * 27} y={-52 - (i % 3) * 8} width="21" height={52 + (i % 3) * 8} rx="3" fill={color} />
        ))}
      </>
    ),
  },
  {
    // A small plant on the shelf.
    from: 3,
    wide: [1032, 176, 1],
    narrow: [578, 132, 0.6],
    draw: () => (
      <>
        <path d="M-20-26h40l-5 26h-30Z" fill="#c4512f" />
        <path d="M0-26c-2-26-20-32-28-30 0 16 12 28 28 30Zm0-6c2-28 20-36 30-34 0 18-12 32-30 34Z" fill="#2f9a6c" />
      </>
    ),
  },
  {
    // A picture.
    from: 5,
    wide: [532, 86, 1],
    narrow: [390, 60, 0.6],
    draw: () => (
      <>
        <rect x="-62" width="124" height="92" rx="6" fill="#fff6dc" stroke="#8a5a35" strokeWidth="8" />
        <path d="M-54 76c18-34 36-34 52-8 12-30 34-30 56 4v12H-54Z" fill="#4a8f77" />
        <circle cx="28" cy="28" r="10" fill="#ffb42a" />
      </>
    ),
  },
  {
    // A clock on the wall.
    from: 7,
    wide: [700, 124, 1],
    narrow: [262, 88, 0.66],
    draw: () => (
      <>
        <circle r="36" fill="#fff" stroke="#23418f" strokeWidth="9" />
        <path d="M0 0v-20M0 0l14 9" stroke="#23418f" strokeWidth="6" strokeLinecap="round" />
      </>
    ),
  },
  {
    // A standing lamp, lit at night.
    from: 4,
    wide: [104, 398, 1],
    narrow: [40, 352, 0.76],
    draw: (night) => (
      <>
        <path d="M-35 0v-14h70V0Z" fill="#6b4630" />
        <path d="M0-14v-152" stroke="#6b4630" strokeWidth="7" />
        <path d="M-42-166h84l-18-54h-48Z" fill="#ffcf70" />
        {night && <path d="M-42-166-86 0H86L42-166Z" fill="#ffcf70" fillOpacity="0.16" />}
      </>
    ),
  },
  {
    // A telescope at the window.
    from: 11,
    wide: [408, 404, 1.1],
    narrow: [134, 356, 0.86],
    draw: () => (
      <>
        <path d="M0-92-22 0M0-92 22 0M0-92V-4" stroke="#6b4630" strokeWidth="7" strokeLinecap="round" />
        <path d="m-52-78 86-40" stroke="#23418f" strokeWidth="22" />
        <path d="m22-112 22-10" stroke="#ffc53d" strokeWidth="27" />
        <path d="m-62-73 12-6" stroke="#ffc53d" strokeWidth="13" />
      </>
    ),
  },
  {
    // A desk with a notebook.
    from: 6,
    wide: [946, 404, 1],
    narrow: [532, 352, 0.68],
    draw: () => (
      <>
        <path d="M-90-88h14V0h-14ZM76-88h14V0H76Z" fill="#7a4f2e" />
        <path d="M-115-104h230v16h-230Z" fill="#8a5a35" />
        <path d="m-88-104 9-12h64l9 12Z" fill="#fff6dc" />
        <path d="m-72-110h44" stroke="#2554d8" strokeWidth="4" />
      </>
    ),
  },
  {
    // A globe on the desk.
    from: 12,
    wide: [1016, 300, 1],
    narrow: [576, 281, 0.68],
    draw: () => (
      <>
        <path d="M-24 0h48v-8h-48ZM-4-8h8v-16h-8Z" fill="#6b4630" />
        <circle cy="-56" r="32" fill="#6f9cf0" />
        <path d="M-25-70c13-10 24-4 28 6s-11 15-8 24-17 2-20-11-4-15 0-19ZM10-81c11 2 19 11 20 21-10 2-17-4-21-10s-4-11 1-11Z" fill="#3f9f6f" />
        <path d="M-27-80a37 37 0 1 0 50-4" fill="none" stroke="#8a5a35" strokeWidth="6" strokeLinecap="round" />
      </>
    ),
  },
  {
    // A big plant on the floor.
    from: 10,
    wide: [1128, 420, 1],
    narrow: [574, 436, 0.7],
    draw: () => (
      <>
        <g fill="#2f9a6c">
          <path d="M-3-60c-46-6-66-44-62-76 34 4 62 32 62 76Z" />
          <path d="M3-60c46-6 64-42 60-74-34 4-60 30-60 74Z" />
          <path d="M0-66c-26-36-20-82 2-108 22 28 26 74-2 108Z" fill="#3bb481" />
        </g>
        <path d="M-34-62h68L25 0h-50Z" fill="#c4512f" />
        <path d="M-39-72h78v16h-78Z" fill="#d9674a" />
      </>
    ),
  },
  {
    // A cushion to sit on.
    from: 8,
    wide: [262, 462, 1],
    narrow: [84, 446, 0.72],
    draw: () => (
      <>
        <path d="M-75 0H75c10 0 18-9 18-20S83-42 71-42H-71c-12 0-22 11-22 22S-85 0-75 0Z" fill="#c63d24" />
        <path d="M-62-30c14-10 110-10 124 0" stroke="#e7694f" strokeWidth="6" fill="none" strokeLinecap="round" />
      </>
    ),
  },
];

/** Buddy's room. It starts with a window and a rug, and every level brings one more thing. A phone gets a room of its own shape, so that nothing in it is cut off. */
export default function Room({ level, night, narrow = false }: { level: number; night: boolean; narrow?: boolean }) {
  const [w, h, ground] = narrow ? [620, 480, 344] : [1200, 520, 380];
  const wall = night ? "#1c3462" : "#d5e4fd";
  const boards = night ? "#3c281e" : "#c98f59";
  const rug = narrow ? 0.62 : 1;
  const bulbs = narrow ? 7 : 12;
  // The string of lights hangs in even bows from the ceiling.
  const hang = (x: number) => 8 + Math.abs(Math.sin((x / w) * Math.PI * (narrow ? 2 : 3))) * (narrow ? 26 : 40);
  return (
    <svg className="ca-room" data-shape={narrow ? "narrow" : "wide"} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d={`M0 0h${w}v${ground}H0Z`} fill={wall} />
      <path d={`M0 ${ground}h${w}v${h - ground}H0Z`} fill={night ? "#4a3226" : "#d9a06a"} />
      <path d={`M0 ${ground}h${w}v9H0Z`} fill={boards} />
      <path d={`M0 ${ground + 46}h${w}M0 ${ground + 94}h${w}`} stroke={boards} strokeWidth="3" />
      <g transform={`translate(${w / 2} ${narrow ? 432 : 452}) scale(${rug})`}>
        <ellipse rx="250" ry="42" fill={night ? "#2f4f91" : "#6f93ea"} />
        <ellipse rx="196" ry="30" fill="none" stroke="#ffd27a" strokeWidth="5" />
      </g>
      {THINGS.filter((thing) => level >= thing.from).map((thing) => {
        const [x, y, scale] = narrow ? thing.narrow : thing.wide;
        return (
          <g key={thing.from} data-new={(thing.from > 1 && thing.from === level) || undefined} transform={`translate(${x} ${y}) scale(${scale})`}>
            {thing.draw(night)}
          </g>
        );
      })}
      {level >= 9 && (
        <g>
          <path d={`M0 ${hang(0)}${Array.from({ length: 60 }, (_, i) => `L${((i + 1) / 60) * w} ${hang(((i + 1) / 60) * w).toFixed(1)}`).join("")}`} stroke="#7a5a3d" strokeWidth="3" fill="none" />
          {Array.from({ length: bulbs }, (_, i) => ((i + 0.5) / bulbs) * w).map((x, i) => (
            <circle key={x} cx={x} cy={hang(x) + 8} r={narrow ? 6 : 9} fill={i % 2 ? "#ffd27a" : "#ffb42a"} />
          ))}
        </g>
      )}
    </svg>
  );
}
