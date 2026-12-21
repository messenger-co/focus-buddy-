/**
 * "90 giây với cơn muốn lướt": a short observation exercise for the moment a
 * student wants to open short videos or social media. The student rates the
 * urge (1–10) before and after staying with it for up to 90 seconds. The
 * ratings are the student's own and stay in this browser; they are not part
 * of the research record, the export or the QR summary.
 */
export const URGE_KEY = "focus-buddy-urge-sos-v1";
export const URGE_SECONDS = 90;
export const URGE_MAX_ENTRIES = 60;
export const URGE_SCALE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export type UrgeWhat = "video" | "social" | "game" | "chat" | "other";
export const URGE_WHAT: Record<UrgeWhat, string> = {
  video: "Video ngắn",
  social: "Mạng xã hội",
  game: "Trò chơi",
  chat: "Tin nhắn",
  other: "Thứ khác",
};

export type UrgeEntry = {
  at: string;
  what: UrgeWhat | null;
  before: number;
  after: number;
  /** Seconds the student stayed, up to URGE_SECONDS; fewer when stopped early. */
  seconds: number;
};

/** One prompt for each 15 seconds of the exercise. */
export const URGE_PROMPTS: readonly string[] = [
  "Ngồi yên. Để ý xem cơn muốn lướt đang nằm ở đâu: ở tay, ở ngực hay trong đầu.",
  "Gọi tên nó trong đầu: “Mình đang muốn lướt.” Chỉ gọi tên, không cần làm theo.",
  "Thở ra chậm hơn hít vào: hít vào đếm 4, thở ra đếm 6.",
  "Cảm giác có thể mạnh lên một chút. Em không cần thắng nó, chỉ cần quan sát.",
  "Nghĩ tới việc em định làm trước khi cơn muốn lướt kéo đến.",
  "Sắp hết 90 giây. Lát nữa em sẽ tự quyết định.",
];

export const promptAt = (seconds: number) =>
  URGE_PROMPTS[Math.min(URGE_PROMPTS.length - 1, Math.max(0, Math.floor(seconds / 15)))];

const isRating = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 10;

function isEntry(value: unknown): value is UrgeEntry {
  if (!value || typeof value !== "object") return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.at === "string" &&
    !Number.isNaN(Date.parse(e.at)) &&
    (e.what === null || (typeof e.what === "string" && e.what in URGE_WHAT)) &&
    isRating(e.before) &&
    isRating(e.after) &&
    Number.isInteger(e.seconds) &&
    (e.seconds as number) >= 0 &&
    (e.seconds as number) <= URGE_SECONDS
  );
}

/** Saved entries, oldest first. Anything malformed is dropped. */
export function readUrges(): UrgeEntry[] {
  try {
    const raw = localStorage.getItem(URGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isEntry).slice(-URGE_MAX_ENTRIES) : [];
  } catch {
    return [];
  }
}

/** Adds one entry, keeps the newest URGE_MAX_ENTRIES and saves when storage allows. */
export function addUrge(list: readonly UrgeEntry[], entry: UrgeEntry): UrgeEntry[] {
  const next = [...list, entry].slice(-URGE_MAX_ENTRIES);
  try {
    localStorage.setItem(URGE_KEY, JSON.stringify(next));
  } catch {
    /* Storage blocked: the result still shows on screen. */
  }
  return next;
}

export function clearUrges(): UrgeEntry[] {
  try {
    localStorage.removeItem(URGE_KEY);
  } catch {
    /* Nothing to clear. */
  }
  return [];
}

/** How many times the exercise was finished, and in how many the student rated the urge lower afterwards. */
export function urgeStats(list: readonly UrgeEntry[]) {
  return { times: list.length, eased: list.filter((e) => e.after < e.before).length };
}

/**
 * The drawn wave, as SVG path data over a width × height box: a smooth swell
 * that rises, crests a little before the middle and settles. It illustrates
 * staying with a feeling; it is not a measurement of the student.
 */
export function wavePath(width: number, height: number, upTo = 1, samples = 60): string {
  const points: string[] = [];
  const last = Math.max(1, Math.round(samples * Math.min(1, Math.max(0, upTo))));
  for (let i = 0; i <= last; i++) {
    const x = i / samples;
    points.push(`${(x * width).toFixed(1)} ${waveY(x, height).toFixed(1)}`);
  }
  return "M" + points.join(" L");
}

export function waveY(x: number, height: number) {
  const crest = Math.exp(-(((x - 0.42) / 0.2) ** 2));
  return height - 8 - crest * (height - 22);
}
