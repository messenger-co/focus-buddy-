import type { CSSProperties, ReactNode } from "react";

/** Daisies, the flowers most often seen on a teacher's desk: how far each leans, how tall it is, when it sways. */
const FLOWERS: readonly { lean: number; tall: number; big: number; wait: number }[] = [
  { lean: -24, tall: 104, big: 0.86, wait: -1.2 },
  { lean: -10, tall: 128, big: 1, wait: -3.1 },
  { lean: 5, tall: 112, big: 1.06, wait: -0.2 },
  { lean: 18, tall: 132, big: 0.94, wait: -4.4 },
  { lean: 31, tall: 98, big: 0.8, wait: -2.3 },
];
const PETALS = Array.from({ length: 13 }, (_, i) => (i * 360) / 13);

function Vase() {
  return (
    <span className="tc-vase" aria-hidden="true">
      {FLOWERS.map(({ lean, tall, big, wait }) => (
        <i key={lean} style={{ "--lean": `${lean}deg`, "--wait": `${wait}s`, height: tall } as CSSProperties}>
          <svg viewBox={`0 0 60 ${tall}`} width="60" height={tall}>
            <path d={`M30 ${tall}C27 ${tall * 0.7} 33 ${tall * 0.46} 30 26`} fill="none" stroke="#3f8f5b" strokeWidth="3.4" strokeLinecap="round" />
            <path d={`M30 ${tall * 0.66}c10-3 15-10 16-17-9 0-15 7-16 17Z`} fill="#57ad74" />
            <g transform={`translate(30 26) scale(${big})`}>
              {PETALS.map((turn) => (
                <ellipse key={turn} cx="0" cy="-15" rx="4.3" ry="9.6" fill={turn > 180 ? "#dfe7fb" : "#ffffff"} transform={`rotate(${turn})`} />
              ))}
              <circle r="7.6" fill="#f3a01c" />
              <circle cx="1.6" cy="-1.8" r="5.2" fill="#ffd262" />
            </g>
          </svg>
        </i>
      ))}
      <svg className="tc-pot" viewBox="0 0 84 78">
        <path d="M17 4h50c-3 8-3 13 4 23 9 13 8 32-6 44H19C5 59 4 40 13 27c7-10 7-15 4-23Z" fill="#f3f7ff" />
        <path d="M52 4h15c-3 8-3 13 4 23 9 13 8 32-6 44H50c10-14 12-32 4-46-4-8-4-13-2-21Z" fill="#c4d2f4" />
        <path d="M8 44c12 5 22-5 34 0s22 5 34-1" fill="none" stroke="#2554d8" strokeWidth="4" strokeLinecap="round" />
        <path d="M12 56c10 3 20-4 30 0s20 3 29-1" fill="none" stroke="#8fabff" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/** The sign on the desk. It takes the name while it is being typed. */
function NamePlate({ name, school }: { name: string; school: string }) {
  const typed = name.length + school.length;
  return (
    <span className="tc-plate" data-beat={typed ? 1 + (typed % 2) : undefined} aria-hidden="true">
      <strong data-empty={!name || undefined} style={{ "--len": Math.max(name.length, 1) } as CSSProperties}>
        {name || "Tên thầy cô"}
      </strong>
      <span data-empty={!school || undefined}>{school || "Trường"}</span>
    </span>
  );
}

/** The front of a classroom: the board on the wall, and under it the teacher's desk with the name plate. */
export default function TeacherRoom({
  name,
  school,
  board,
  form,
  children,
}: {
  name: string;
  school: string;
  /** What is written on the board. */
  board: ReactNode;
  /** The sheet of paper beside it, while there is no account yet. */
  form?: ReactNode;
  /** What lies on the desk. */
  children?: ReactNode;
}) {
  return (
    <section className="tc-room" data-still="" data-form={form ? "" : undefined}>
      <div className="tc-wall">
        <i className="tc-light" aria-hidden="true" />
        <div className="tc-frame">
          <div className="tc-board" data-tone="detox" data-ground="deep">
            {board}
          </div>
          <span className="tc-tray" aria-hidden="true">
            <i />
            <i />
            <i />
            <b />
          </span>
        </div>
      </div>
      <div className="tc-desk" data-ground="wood">
        <div className="tc-stand">
          <Vase />
          <NamePlate name={name.trim()} school={school.trim()} />
        </div>
        {children}
      </div>
      {form && (
        <div className="tc-paper" data-ground="paper" data-tone="trace">
          {form}
        </div>
      )}
    </section>
  );
}
