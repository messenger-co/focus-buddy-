import { clock } from "../campaign/detoxTime";
import { vietnamDayKey } from "../foundation/engagement";
import { dm, weekday } from "../research/labels";
import type { DiscordMessage } from "./discordTypes";

/** Messages one person wrote close together: one name, one picture, one time. */
export interface Run {
  key: string;
  own: boolean;
  system: boolean;
  first: DiscordMessage;
  items: DiscordMessage[];
}
export interface Day {
  day: string;
  runs: Run[];
}
const NEAR = 5 * 60_000;
const dayOf = (iso: string) => vietnamDayKey(Date.parse(iso) || 0);

export function groupMessages(messages: DiscordMessage[], isOwn: (msg: DiscordMessage) => boolean): Day[] {
  const days: Day[] = [];
  for (const msg of messages) {
    const day = dayOf(msg.createdAt);
    let group = days.at(-1);
    if (!group || group.day !== day) days.push((group = { day, runs: [] }));
    const own = isOwn(msg);
    const run = group.runs.at(-1);
    const last = run?.items.at(-1);
    if (
      run &&
      last &&
      run.own === own &&
      (own || (last.authorId === msg.authorId && last.alias === msg.alias)) &&
      Date.parse(msg.createdAt) - Date.parse(last.createdAt) < NEAR
    )
      run.items.push(msg);
    else group.runs.push({ key: msg.id, own, system: msg.authorId.startsWith("system-"), first: msg, items: [msg] });
  }
  return days;
}

const yesterday = (now: number) => vietnamDayKey(now - 86_400_000);

/** "Hôm nay", "Hôm qua", or "Thứ Hai, 21/12". */
export function dayLabel(day: string, now = Date.now()) {
  if (day === vietnamDayKey(now)) return "Hôm nay";
  if (day === yesterday(now)) return "Hôm qua";
  return `${weekday(day)}, ${dm(day)}`;
}

/** When a room last heard something, short enough for the end of a row. */
export function whenShort(iso: string, now = Date.now()) {
  const day = dayOf(iso);
  if (day === vietnamDayKey(now)) return clock(iso);
  if (day === yesterday(now)) return "Hôm qua";
  return dm(day);
}

/** The name that fits under a small picture: "Lê Hà My 8A" is "Hà My", "Nguyễn Hoàng Phúc" is "Phúc". */
export function shortName(alias: string): string {
  const words = alias.replace(/\s+\d{1,2}\s?\p{L}?\d?$/u, "").split(/\s+/);
  const two = words.slice(-2).join(" ");
  return two.length > 8 ? words.at(-1)! : two;
}

/** "THCS" is saved for a student who did not name a class. */
export const classLabel = (name: string) => (name === "THCS" ? "THCS Đồng Giao" : `Lớp ${name}`);

const SEEN_KEY = "focus-buddy-discussion-seen-v1";
type Seen = Record<string, string>;

/** When each room was last read here. The first visit counts everything so far as read. */
export function readSeen(now = Date.now()): Seen {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SEEN_KEY) || "null");
    if (saved && typeof saved === "object" && !Array.isArray(saved)) return saved as Seen;
  } catch {
    /* nothing saved */
  }
  return saveSeen({ since: new Date(now).toISOString() });
}

function saveSeen(seen: Seen): Seen {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    /* kept for this visit only */
  }
  return seen;
}

export const markSeen = (seen: Seen, room: string, at: string): Seen =>
  (seen[room] ?? "") >= at ? seen : saveSeen({ ...seen, [room]: at });

export const isNews = (seen: Seen, room: string, msg: DiscordMessage | undefined) =>
  !!msg && msg.createdAt > (seen[room] ?? seen.since ?? "");
