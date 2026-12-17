/**
 * "Buddy rút lui": the app's supports switch off one at a time as the weeks
 * go by, so that by week 7 the student runs the 20 minutes without the app
 * guiding them; the app is left as the logbook. Week 1 starts on the day of
 * the student's first Golden session. The student can switch any support back
 * on (or off early) at any time, and the schedule is shown in full on screen.
 */
export const SUPPORTS = [
  {
    id: "reminder",
    offFrom: 3,
    vi: "Buddy nhắc chuẩn bị",
    on: "Buddy nhắc chuẩn bị giấy bút và bật Không làm phiền; hướng dẫn theo thiết bị mở sẵn.",
    off: "Buddy không nhắc nữa; hướng dẫn Không làm phiền thu gọn, cần thì em mở ra.",
  },
  {
    id: "clock",
    offFrom: 5,
    vi: "App canh giờ",
    on: "App tự dừng phiên ở phút 20 và báo hết giờ nếu em đã bật chuông.",
    off: "Em tự canh 20 phút bằng đồng hồ thật rồi bấm “Em đã xong”; app chỉ ghi lại thời gian thật.",
  },
  {
    id: "suggestion",
    offFrom: 7,
    vi: "App gợi ý bài",
    on: "App đề xuất một nhiệm vụ kèm lý do theo quy tắc.",
    off: "Em tự chọn bài trước; gợi ý của app chỉ hiện khi em bấm xem.",
  },
] as const;

export type SupportId = (typeof SUPPORTS)[number]["id"];
export type SupportOverrides = Partial<Record<SupportId, boolean>>;
export type Supports = Record<SupportId, boolean>;

export const SUPPORT_IDS: readonly SupportId[] = SUPPORTS.map((s) => s.id);

/** A self-timed session that is never stopped ends on its own after this many minutes. */
export const SELF_TIMED_CAP_MINUTES = 40;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const dayNumber = (day: string) => Math.floor(Date.parse(day + "T00:00:00Z") / 86_400_000);

/** 1 from the first day, 2 from day 8, and so on; 1 before any session has started. */
export function participationWeek(since: string | null, today: string): number {
  if (!since || !DAY.test(since) || !DAY.test(today)) return 1;
  return Math.max(1, Math.floor((dayNumber(today) - dayNumber(since)) / 7) + 1);
}

/** Which supports are on: this week's schedule, unless the student chose otherwise. */
export function supportsFor(week: number, overrides: SupportOverrides = {}): Supports {
  return Object.fromEntries(SUPPORTS.map((s) => [s.id, overrides[s.id] ?? week < s.offFrom])) as Supports;
}

/** The day week 1 started: the saved start, else the first saved research session. */
export function sinceDay(saved: string | null, researchDays: readonly string[]): string | null {
  const days = [saved, ...researchDays].filter((d): d is string => !!d && DAY.test(d));
  return days.length ? days.reduce((a, b) => (a < b ? a : b)) : null;
}

/** This week and the supports on today, from the saved start, the research log and the student's choices. */
export function supportsToday(
  saved: string | null,
  researchDays: readonly string[],
  overrides: SupportOverrides,
  today: string,
): { since: string | null; week: number; supports: Supports } {
  const since = sinceDay(saved, researchDays);
  const week = participationWeek(since, today);
  return { since, week, supports: supportsFor(week, overrides) };
}

export function readOverrides(value: unknown): SupportOverrides {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const v = value as Record<string, unknown>;
  return Object.fromEntries(
    SUPPORT_IDS.filter((id) => typeof v[id] === "boolean").map((id) => [id, v[id] as boolean]),
  ) as SupportOverrides;
}
