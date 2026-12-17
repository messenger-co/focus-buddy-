import { useMemo } from "react";
import { readAppTime } from "../foundation/appTime";
import { elapsedMs, MINUTE } from "../focus3/model";
import { vietnamDay, type FocusSession } from "../state";
import { GOLDEN_PREFIX } from "./prefix";
import { SELF_TIMED_CAP_MINUTES } from "./supports";

const DAY_MS = 86_400_000;

/** Milliseconds on paper per Vietnam day: the measured time of Golden sessions. */
export function paperMsByDay(sessions: readonly FocusSession[], now: number): Record<string, number> {
  const days: Record<string, number> = {};
  for (const s of sessions) {
    if (!s.task_id?.startsWith(GOLDEN_PREFIX)) continue;
    const cap = s.mode === "stopwatch" ? SELF_TIMED_CAP_MINUTES * MINUTE : Infinity;
    const day = vietnamDay(Date.parse(s.started_at));
    days[day] = (days[day] ?? 0) + Math.min(elapsedMs(s, now), cap);
  }
  return days;
}

/** Today and the six days before it, as Vietnam days. */
export function lastSevenDays(today: string): string[] {
  const t = Date.parse(today + "T00:00:00Z");
  return Array.from({ length: 7 }, (_, i) => new Date(t - i * DAY_MS).toISOString().slice(0, 10));
}

const minutes = (byDay: Record<string, number>, days: readonly string[]) =>
  Math.round(days.reduce((sum, d) => sum + (byDay[d] ?? 0), 0) / MINUTE);

/** "Tỉ lệ giấy / màn hình": two numbers, measured on this device only. */
export default function PaperScreen({ sessions, now }: { sessions: readonly FocusSession[]; now: number }) {
  const today = vietnamDay(now);
  const week = lastSevenDays(today);
  // The screen counter writes every 15 seconds; reading it more often adds nothing.
  const slot = Math.floor(now / 15_000);
  const screen = useMemo(() => readAppTime(), [slot]);
  const paper = paperMsByDay(sessions, now);
  return (
    <section className="gf-paper-screen" aria-labelledby="gf-paper-screen-title">
      <h3 id="gf-paper-screen-title">Giấy và màn hình hôm nay</h3>
      <dl>
        <div>
          <dt>Trên giấy</dt>
          <dd>
            <strong>{minutes(paper, [today])}</strong> phút
          </dd>
        </div>
        <div>
          <dt>Trên màn hình Focus Buddy</dt>
          <dd>
            <strong>{minutes(screen, [today])}</strong> phút
          </dd>
        </div>
      </dl>
      <p className="muted">
        7 ngày qua: {minutes(paper, week)} phút trên giấy, {minutes(screen, week)} phút trên màn hình.
      </p>
      <details className="gf-privacy">
        <summary>Đo thế nào?</summary>
        <p>
          Phút trên giấy là số phút đồng hồ chạy trong các phiên Giờ vàng. Phút trên màn hình là lúc trang Focus Buddy đang mở trước mặt em và em có chạm, gõ, cuộn hoặc di chuột trong 2 phút gần nhất; trong phiên Giờ vàng thì không tính. App chỉ đo trên máy này, không gửi đi đâu, không đưa vào hồ sơ nghiên cứu và không thấy các ứng dụng khác.
        </p>
      </details>
    </section>
  );
}
