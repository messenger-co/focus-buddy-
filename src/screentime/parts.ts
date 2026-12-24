/** What a day's total is made of: the phone and the computer, so that one can be put in after the other. */
export type Parts = { phone?: number; pc?: number };
const KEY = "focus-buddy-screen-parts-v1";
const KEEP_DAYS = 14;

const minutes = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 1440 ? value : undefined);
function all(): Record<string, Parts> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, { phone?: unknown; pc?: unknown } | null>;
    return Object.fromEntries(Object.entries(raw).map(([day, row]) => [day, { phone: minutes(row?.phone), pc: minutes(row?.pc) }]));
  } catch {
    return {};
  }
}
export const readParts = (day: string): Parts => all()[day] ?? {};
export function writeParts(day: string, parts: Parts): void {
  try {
    const rows = Object.entries({ ...all(), [day]: parts }).sort(([a], [b]) => a.localeCompare(b));
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(rows.slice(-KEEP_DAYS))));
  } catch {
    /* Then the two have to be added by hand. */
  }
}
/** A day has no more than 24 hours, however many screens there are. */
export const sumOf = (parts: Parts): number => Math.min(1440, (parts.phone ?? 0) + (parts.pc ?? 0));
