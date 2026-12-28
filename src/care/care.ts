import { ACCESSORIES, type BuddyAccessory } from "../data";

/*
 * Taking care of Buddy. A whole session of 20 minutes lifts all three needs a little by itself, and
 * gives one turn that lifts the need of the student's choice a lot. The bars sink slowly, but never
 * below a quarter: Buddy gets sleepy, not ill or cross, and says nothing about days without a
 * session. Three sessions a week keep Buddy well. Buddy also grows with the number of whole
 * sessions, and that never goes back.
 */
export const CARE_PATH = "/cham-buddy";
export const CARE_KEY = "focus-buddy-care-v1";

export type Need = "an" | "doc" | "dao";
export const NEEDS: readonly { id: Need; bar: string; act: string; done: string }[] = [
  { id: "an", bar: "No bụng", act: "Cho ăn", done: "vừa ăn một bữa ngon" },
  { id: "doc", bar: "Tò mò", act: "Đọc sách", done: "vừa đọc xong một trang" },
  { id: "dao", bar: "Thư thái", act: "Đi dạo", done: "vừa đi dạo một vòng" },
];
const IDS = NEEDS.map((need) => need.id);

const START = 60;
/** What a turn gives to its one need, and what a whole session gives to all of them. */
export const GAIN = 34;
export const EACH = 8;
export const A_DAY = 7;
export const FLOOR = 25;
const DAY_MS = 86_400_000;
/** As far back as a turn can still be seen in a bar. */
const KEEP = 60;

export type Care = {
  /** When the care began, and how many whole sessions there were by then that give nothing any more. */
  since: number;
  base: number;
  /** All turns ever used, and the latest of them. */
  count: number;
  given: readonly { at: number; need: Need }[];
};

/** Whoever starts has a turn to try it with, and two after having sat through some sessions. */
export const newCare = (whole: number, now = Date.now()): Care => ({ since: now, base: whole - (whole >= 2 ? 2 : 1), count: 0, given: [] });

export function parseCare(raw: string | null): Care | null {
  try {
    const kept = JSON.parse(raw ?? "null") as Partial<Care> | null;
    if (!kept || ![kept.since, kept.base, kept.count].every(Number.isFinite) || !Array.isArray(kept.given)) return null;
    const given = kept.given.filter((one) => one && Number.isFinite(one.at) && IDS.includes(one.need)).sort((a, b) => a.at - b.at);
    return { since: kept.since!, base: kept.base!, count: Math.max(kept.count!, given.length), given };
  } catch {
    return null;
  }
}

/** How full one bar is, from 25 to 100. `ends` says when the whole sessions ended. */
export function barOf(care: Care, need: Need, ends: readonly number[], now = Date.now()): number {
  let value = START;
  let last = care.since;
  const sink = (to: number) => Math.max(FLOOR, value - ((to - last) / DAY_MS) * A_DAY);
  const lifts = [...care.given.filter((one) => one.need === need).map((one) => ({ at: one.at, by: GAIN })), ...ends.map((at) => ({ at, by: EACH }))]
    // A clock that was put forward once must not lift the bars for good.
    .filter(({ at }) => at >= care.since && at <= now)
    .sort((a, b) => a.at - b.at);
  for (const { at, by } of lifts) {
    value = Math.min(100, sink(at) + by);
    last = at;
  }
  return Math.round(sink(Math.max(now, last)));
}
/** The three of them together. */
export const healthOf = (care: Care, ends: readonly number[], now = Date.now()): number =>
  Math.round(IDS.reduce((sum, need) => sum + barOf(care, need, ends, now), 0) / IDS.length);
export const turnsLeft = (care: Care, whole: number): number => Math.max(0, whole - care.base - care.count);
export const spend = (care: Care, need: Need, now = Date.now()): Care => ({ ...care, count: care.count + 1, given: [...care.given, { at: now, need }].slice(-KEEP) });

export type Mood = "sleepy" | "fine" | "bright";
export const moodOf = (all: number): Mood => (all < 42 ? "sleepy" : all < 72 ? "fine" : "bright");

/** Its name in the middle of a sentence. */
export const wearName = (id: BuddyAccessory): string => (ACCESSORIES.find((one) => one.id === id)?.name ?? "").toLocaleLowerCase("vi");

export type Level = { at: number; wear: BuddyAccessory; thing: string };
/** Whole sessions for each level, what Buddy can wear from then on, and what comes into the room (`Room` draws it). */
export const LEVELS: readonly Level[] = [
  { at: 0, wear: "none", thing: "" },
  { at: 1, wear: "glasses", thing: "giá sách" },
  { at: 3, wear: "satchel", thing: "chậu cây nhỏ" },
  { at: 6, wear: "beanie", thing: "đèn đứng" },
  { at: 10, wear: "headphones", thing: "bức tranh" },
  { at: 15, wear: "beret", thing: "bàn học" },
  { at: 21, wear: "sprout", thing: "đồng hồ" },
  { at: 28, wear: "star", thing: "đệm ngồi" },
  { at: 36, wear: "bow", thing: "dây đèn" },
  { at: 45, wear: "flower", thing: "chậu cây lớn" },
  { at: 55, wear: "wizard", thing: "kính thiên văn" },
  { at: 66, wear: "crown", thing: "quả địa cầu" },
];
export function growthOf(whole: number): { level: number; next: Level | null; share: number } {
  const level = LEVELS.filter((one) => whole >= one.at).length;
  const next = LEVELS[level] ?? null;
  const from = LEVELS[level - 1].at;
  return { level, next, share: next ? (whole - from) / (next.at - from) : 1 };
}
