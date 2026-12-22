import { useMemo, type CSSProperties } from "react";
import { BookOpen } from "lucide-react";
import { readAppTime } from "../foundation/appTime";
import { elapsedMs, MINUTE } from "../focus3/model";
import { vietnamDay, type FocusSession } from "../state";
import { Fold } from "../ui/Fold";
import { isPaperTask } from "./prefix";
import { SELF_TIMED_CAP_MINUTES } from "./supports";

const DAY_MS = 86_400_000;

/**
 * Milliseconds on paper per Vietnam day: the measured time of Golden sessions
 * and of countdown sessions started with a paper mission.
 */
export function paperMsByDay(sessions: readonly FocusSession[], now: number): Record<string, number> {
  const days: Record<string, number> = {};
  for (const s of sessions) {
    if (!isPaperTask(s.task_id)) continue;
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

export const PAPER_SCREEN_METHOD =
  "Phút trên giấy là số phút đồng hồ chạy trong các phiên làm nhiệm vụ trên giấy: phiên 5 bước và phiên đếm ngược đã chọn nhiệm vụ. Phút trên màn hình là lúc trang Focus Buddy đang mở trước mặt em và em có chạm, gõ, cuộn hoặc di chuột trong 2 phút gần nhất; trong các phiên trên giấy thì không tính. App chỉ đo trên máy này, không gửi đi đâu, không đưa vào hồ sơ nghiên cứu và không thấy các ứng dụng khác.";

/** Whole minutes on paper and on screen, today and over the last seven days. */
export function paperScreenMinutes(
  sessions: readonly FocusSession[],
  now: number,
  screen: Record<string, number>,
) {
  const today = vietnamDay(now);
  const week = lastSevenDays(today);
  const paper = paperMsByDay(sessions, now);
  return {
    today: { paper: minutes(paper, [today]), screen: minutes(screen, [today]) },
    week: { paper: minutes(paper, week), screen: minutes(screen, week) },
  };
}

/** The screen counter, re-read once per 15-second slot (it writes no more often than that). */
export function useScreenTime(now: number): Record<string, number> {
  const slot = Math.floor(now / 15_000);
  return useMemo(() => readAppTime(), [slot]);
}

/** Minutes on paper beside minutes on screen, as two bars: measured on this device only. */
export default function PaperScreen({ sessions, now }: { sessions: readonly FocusSession[]; now: number }) {
  const { today, week } = paperScreenMinutes(sessions, now, useScreenTime(now));
  const most = Math.max(today.paper, today.screen, 1);
  const rows = [
    { id: "paper", name: "Trên giấy", minutes: today.paper },
    { id: "screen", name: "Trên màn hình Focus Buddy", minutes: today.screen },
  ];
  return (
    <Fold
      icon={
        <span className="ui-row-icon" aria-hidden="true">
          <BookOpen size={23} />
        </span>
      }
      title="Giấy và màn hình hôm nay"
      note={`${today.paper} phút trên giấy, ${today.screen} phút trên màn hình.`}
    >
      <div className="pb">
        <dl>
          {rows.map((r) => (
            <div key={r.id} data-kind={r.id} style={{ "--w": r.minutes / most } as CSSProperties}>
              <dt>{r.name}</dt>
              <dd>
                <strong>{r.minutes}</strong> phút
              </dd>
            </div>
          ))}
        </dl>
        <p className="ui-p">
          7 ngày qua: {week.paper} phút trên giấy, {week.screen} phút trên màn hình.
        </p>
        <details className="ui-why">
          <summary>Đo thế nào?</summary>
          <p>{PAPER_SCREEN_METHOD}</p>
        </details>
      </div>
    </Fold>
  );
}
