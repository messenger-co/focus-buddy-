import { locale } from "../foundation/language";
import { DETOX_HOURS, type DetoxReason } from "../research/store";

/** The first two are the reasons the report gives for not completing the challenge. */
export const DETOX_REASON_LABELS: Record<DetoxReason, string> = {
  homework: "Buổi tối quen mở điện thoại tra cứu bài tập",
  notifications: "Quên tắt thông báo ứng dụng",
  other: "Lý do khác",
};

export const HOUR = 3_600_000;
const pad = (n: number) => String(n).padStart(2, "0");

/** Value for an <input type="datetime-local"> in the device's time zone. */
export function localInput(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function nextHour(now: number) {
  const d = new Date(now);
  d.setMinutes(60, 0, 0);
  return d.getTime();
}

export const clock = (ms: number | string) => {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** "20:00 thứ Ba, 22/12", for the middle of a sentence. */
export function clockDay(ms: number | string) {
  const d = new Date(ms);
  const day = new Intl.DateTimeFormat(locale, { weekday: "long" }).format(d).replace(/^Thứ/, "thứ");
  return `${clock(ms)} ${day}, ${d.getDate()}/${d.getMonth() + 1}`;
}

/** Hours and minutes left, rounded up to the minute. */
export function split(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 60_000));
  return { hours: Math.floor(total / 60), minutes: total % 60 };
}

export const spanText = (ms: number) => {
  const { hours, minutes } = split(ms);
  return `${hours} giờ ${minutes} phút`;
};

export type QuickStart = { id: string; label: string; at: number };

/** A few start times that need one press: the evening, the morning and the Saturday that come next. */
export function quickStarts(now: number): QuickStart[] {
  const at = (days: number, hour: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d.getTime();
  };
  const tonight = at(0, 20) > now;
  const saturday = (6 - new Date(now).getDay() + 7) % 7 || 7;
  return [
    { id: "evening", label: tonight ? "Tối nay, 20:00" : "Tối mai, 20:00", at: at(tonight ? 0 : 1, 20) },
    { id: "morning", label: "Sáng mai, 6:00", at: at(1, 6) },
    { id: "saturday", label: "Thứ Bảy, 8:00", at: at(saturday, 8) },
  ];
}

/** Whole hours a student had kept when they stopped early; null when the time of stopping is not known. */
export function hoursKept(startAt: string, recordedAt: string): number | null {
  const kept = (Date.parse(recordedAt) - Date.parse(startAt)) / HOUR;
  return kept >= 0 && kept < DETOX_HOURS ? Math.floor(kept) : null;
}
