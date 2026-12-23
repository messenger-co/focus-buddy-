import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motionAllowed } from "../foundation/motion";
import { weekdayShort } from "../research/labels";
import Lantern from "../research/Lantern";

/** The minutes that light a lantern all the way, as on "Tiến trình". */
const WHOLE = 20;

/**
 * What the session leaves behind: the last seven days as lanterns on the river
 * under the clock. When a session has only just ended, its light leaves the ring,
 * comes down to the water and lights the lantern of today.
 */
export default function WeekLights({ days, fresh }: { days: { day: string; minutes: number }[]; fresh: boolean }) {
  const [lit, setLit] = useState(() => !fresh || !motionAllowed());
  const spark = useRef<HTMLSpanElement>(null);
  const goal = useRef<HTMLLIElement>(null);
  const today = days[days.length - 1];
  const shining = days.filter((d) => d.minutes).length;

  useLayoutEffect(() => {
    if (lit) return;
    const stage = spark.current?.closest<HTMLElement>(".fc-stage");
    const dial = stage?.querySelector(".fc-dial");
    if (!spark.current?.animate || !stage || !dial || !goal.current) return setLit(true);
    const box = stage.getBoundingClientRect();
    const middle = (el: Element, down: number) => {
      const r = el.getBoundingClientRect();
      return [r.left - box.left + r.width / 2, r.top - box.top + r.height * down] as const;
    };
    const [x0, y0] = middle(dial, 0.5);
    const [x1, y1] = middle(goal.current, 0.36);
    const at = (x: number, y: number, size: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${size})`;
    // Out of the ring sideways first, then down: a light carried on the air, not a stone.
    const steps = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      const x = x0 + (x1 - x0) * (1 - (1 - t) ** 1.7);
      const y = y0 + (y1 - y0) * t ** 2.1;
      return { transform: at(x, y, 1.5 - 0.7 * t), opacity: i ? 1 : 0 };
    });
    const flight = spark.current.animate(steps, { duration: 1500, delay: 950, easing: "cubic-bezier(0.45, 0, 0.4, 1)", fill: "backwards" });
    flight.onfinish = () => setLit(true);
    return () => {
      flight.onfinish = null;
      flight.cancel();
    };
    // Only the arrival is played: the light that has landed stays.
  }, [lit]);

  return (
    <>
      <span ref={spark} className="fc-spark" aria-hidden="true" />
      <div className="fc-week">
        <ol aria-label="Bảy ngày qua">
          {days.map((d, i) => {
            const now = i === days.length - 1;
            const minutes = now && !lit ? 0 : d.minutes;
            return (
              <li key={d.day} ref={now ? goal : undefined} data-today={now || undefined} style={{ "--n": i } as CSSProperties}>
                <Lantern share={minutes ? minutes / WHOLE : null} />
                <small aria-hidden="true">{now ? "Nay" : weekdayShort(d.day)}</small>
                <span className="ui-sr">{`${now ? "Hôm nay" : weekdayShort(d.day)}: ${d.minutes ? `${d.minutes} phút` : "chưa có phiên"}`}</span>
              </li>
            );
          })}
        </ol>
        <div>
          <strong>Đèn hôm nay đã sáng</strong>
          <span>
            {today.minutes} phút hôm nay{shining > 1 ? `, ${shining} trên 7 ngày có đèn` : ""}
          </span>
          <Link className="ui-link" to="/hanh-trinh">
            Xem ở Tiến trình
            <ArrowRight size={17} className="ui-go" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </>
  );
}
