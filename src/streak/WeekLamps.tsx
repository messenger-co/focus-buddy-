import type { CSSProperties } from "react";
import { weekday, weekdayShort } from "../research/labels";
import { vietnamDay } from "../state";
import "./streak.css";

const DAY_MS = 86_400_000;

/** The last seven days as a string of lamps: one is lit for every day of the streak, today at the end. */
export default function WeekLamps({ days, now }: { days: number; now: number }) {
  const lit = Math.min(days, 7);
  return (
    <ol className="stk-week" aria-label={`7 ngày vừa qua: ${lit} ngày em có vào trang liền nhau`}>
      {Array.from({ length: 7 }, (_, i) => {
        const day = vietnamDay(now - (6 - i) * DAY_MS);
        return (
          <li key={day} data-lit={6 - i < lit || undefined} data-today={i === 6 || undefined} style={{ "--i": i } as CSSProperties}>
            <i aria-hidden="true" />
            <span aria-hidden="true" title={weekday(day)}>
              {i === 6 ? "Nay" : weekdayShort(day)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
