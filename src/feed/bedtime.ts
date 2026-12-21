/**
 * Bedtime reminder: between 22:00 and 05:00 in Vietnam the app quotes the
 * Family Digital Rule "Không sử dụng thiết bị điện tử trước giờ đi ngủ" once a
 * night. Dismissing it hides it until the next night. Nothing is recorded
 * except the night it was dismissed, in this browser.
 */
export const BEDTIME_KEY = "focus-buddy-bedtime-dismissed-v1";
export const BEDTIME_FROM_HOUR = 22;
export const BEDTIME_TO_HOUR = 5;

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

/** The time in Vietnam as HH:MM. */
export const vnClock = (ms: number) => clock.format(new Date(ms));

export function isBedtime(ms: number) {
  const hour = Number(vnClock(ms).slice(0, 2));
  return hour >= BEDTIME_FROM_HOUR || hour < BEDTIME_TO_HOUR;
}

/** The evening a night belongs to: 01:00 on the 22nd is the night of the 21st. */
export const nightOf = (ms: number) => day.format(new Date(ms - BEDTIME_TO_HOUR * 3_600_000));

export function readDismissedNight(): string | null {
  try {
    return localStorage.getItem(BEDTIME_KEY);
  } catch {
    return null;
  }
}
export function dismissNight(night: string) {
  try {
    localStorage.setItem(BEDTIME_KEY, night);
  } catch {
    /* Storage blocked: the reminder is hidden for this visit only. */
  }
}
