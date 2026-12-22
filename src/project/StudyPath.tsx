import { useState, type CSSProperties } from "react";
import { STUDY_STEPS } from "./report";

/** The first day the bar shows, and how many days it runs: the whole of September, October and November. */
const START = Date.UTC(2026, 8, 1);
const DAYS = 91;
const MONTHS = [
  { name: "Tháng 9", days: 30 },
  { name: "Tháng 10", days: 31 },
  { name: "Tháng 11", days: 30 },
] as const;

/** "01/10 – 20/11/2026" as the day the step starts on and how many days it takes. */
export function span(dates: string): { from: number; days: number } {
  const [from, to] = dates.split("–").map((part) => {
    const [day, month] = part.trim().split("/").map(Number);
    return (Date.UTC(2026, month - 1, day) - START) / 86_400_000;
  });
  return { from, days: to - from + 1 };
}

/**
 * The study's five steps on a calendar strip of its three months, so the seven
 * weeks of the programme are seen as the long part they were. The strip is a
 * picture: every date on it is written in the list under it.
 */
export default function StudyPath() {
  const [near, setNear] = useState<number | null>(null);
  return (
    <div className="pth" data-near={near ?? undefined}>
      <div className="pth-year" data-reveal="open" aria-hidden="true">
        <div className="pth-months">
          {MONTHS.map((m) => (
            <span key={m.name} style={{ flexGrow: m.days }}>
              {m.name}
            </span>
          ))}
        </div>
        <div className="pth-bar">
          {STUDY_STEPS.map((s, i) => {
            const { from, days } = span(s.dates);
            return (
              <i
                key={s.dates}
                data-main={i === 2 || undefined}
                data-near={near === i || undefined}
                style={{ left: `${(from / DAYS) * 100}%`, width: `${(days / DAYS) * 100}%`, "--d": i } as CSSProperties}
                onPointerEnter={() => setNear(i)}
                onPointerLeave={() => setNear(null)}
              >
                {i === 2 ? "3: suốt 7 tuần" : i + 1}
              </i>
            );
          })}
        </div>
      </div>
      <ol data-reveal="" className="reveal-stagger">
        {STUDY_STEPS.map((s, i) => (
          <li
            key={s.dates}
            data-main={i === 2 || undefined}
            data-near={near === i || undefined}
            style={{ "--d": i } as CSSProperties}
            onPointerEnter={() => setNear(i)}
            onPointerLeave={() => setNear(null)}
          >
            <span className="pth-no" aria-hidden="true">
              {i + 1}
            </span>
            <span className="pj-date">
              <span className="ui-sr">Bước {i + 1}: </span>
              {s.dates.replace("/2026", "")}
            </span>
            <h3 className="ui-h4">{s.title}</h3>
            <p>{s.plain}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
