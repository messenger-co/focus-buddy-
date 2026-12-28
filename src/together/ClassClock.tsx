import { useEffect, useState } from "react";
import { Play, Square } from "lucide-react";
import { clockText } from "../focus3/model";
import { playChime, primeChime } from "../focus3/useAmbience";

const WHOLE_MS = 20 * 60_000;
/** Kept with the tab, so that closing the picture and opening it again does not lose the time. */
const KEY = "focus-buddy-class-clock";
function read(id: string): number | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { id?: string; until?: number } | null;
    return kept?.id === id && typeof kept.until === "number" && kept.until > Date.now() - WHOLE_MS ? kept.until : null;
  } catch {
    return null;
  }
}
function keep(id: string, until: number | null): void {
  try {
    if (until) sessionStorage.setItem(KEY, JSON.stringify({ id, until }));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Then it runs only for as long as the picture is open.
  }
}

/** Twenty minutes for a whole class at once, on the wall. The students' own clocks run beside it and decide what counts. */
export default function ClassClock({ id }: { id: string }) {
  const [until, setUntil] = useState(() => read(id));
  const [now, setNow] = useState(Date.now);
  const [rung, setRung] = useState(() => (until ? until <= Date.now() : false));
  const left = until ? until - now : 0;
  const over = until !== null && left <= 0;
  useEffect(() => {
    if (!until || over) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [until, over]);
  useEffect(() => {
    if (!over || rung) return;
    setRung(true);
    playChime(80, 3);
  }, [over, rung]);
  const set = (next: number | null) => {
    keep(id, next);
    setNow(Date.now());
    setRung(false);
    setUntil(next);
  };
  if (until && !over)
    return (
      <div className="cl-clock">
        <strong role="timer">{clockText(left)}</strong>
        <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => set(null)}>
          <Square size={16} aria-hidden="true" />
          Dừng
        </button>
      </div>
    );
  return (
    <div className="cl-clock">
      {over && <strong role="status">Hết giờ, dừng bút</strong>}
      <button
        type="button"
        className="ui-btn"
        data-kind="gold"
        data-size="lg"
        onClick={() => {
          // The bell only rings if a press has woken it.
          primeChime();
          set(Date.now() + WHOLE_MS);
        }}
      >
        <Play size={20} aria-hidden="true" />
        {over ? "Thêm 20 phút" : "Bắt đầu 20 phút"}
      </button>
    </div>
  );
}
