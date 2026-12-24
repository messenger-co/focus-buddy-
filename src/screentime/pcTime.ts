import { useSyncExternalStore } from "react";
import { vietnamDay } from "../state";

/*
 * How long this computer is in use. The browser asks the student for permission (Idle Detection,
 * Chrome and Edge) and then tells the page two things: whether somebody has touched the mouse or
 * the keyboard lately, and whether the screen is locked. No app names, no content. It counts while
 * a page of this site is open, in the background too; what happens while it is closed is not seen.
 * https://developer.mozilla.org/docs/Web/API/Idle_Detection_API
 */

interface Detector extends EventTarget {
  readonly userState: "active" | "idle" | null;
  readonly screenState: "locked" | "unlocked" | null;
  start(options: { threshold: number; signal: AbortSignal }): Promise<void>;
}
type DetectorKind = { new (): Detector; requestPermission(): Promise<"granted" | "denied"> };
const kind = () => (window as unknown as { IdleDetector?: DetectorKind }).IdleDetector;

export const PC_TIME_KEY = "focus-buddy-pc-time-v1";
/** After this long without a touch nobody is counted as sitting there any more. */
export const PC_IDLE_MS = 5 * 60_000;
const TICK_MS = 30_000;
/** A background page may be called only once a minute; a longer silence means that the computer slept. */
const MAX_STEP_MS = 3 * 60_000;
const KEEP_DAYS = 30;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** "ask": not decided. "later": put off. "on": counting is wanted. "off": stopped by the student. */
export type PcChoice = "ask" | "later" | "on" | "off";
export type PcTime = { choice: PcChoice; days: Record<string, number>; counting: boolean; blocked: boolean };

/** A phone puts a page in the background to sleep, so it could never count there. */
export const isPhone = (): boolean =>
  /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const canCount = (): boolean => !isPhone() && typeof kind() === "function" && "locks" in navigator;

function read(): Pick<PcTime, "choice" | "days"> {
  try {
    const raw = JSON.parse(localStorage.getItem(PC_TIME_KEY) ?? "{}") as { choice?: unknown; days?: Record<string, unknown> };
    return {
      choice: raw.choice === "later" || raw.choice === "on" || raw.choice === "off" ? raw.choice : "ask",
      days: Object.fromEntries(
        Object.entries(raw.days ?? {}).filter((row): row is [string, number] => DAY.test(row[0]) && typeof row[1] === "number" && row[1] >= 0 && row[1] <= 86_400_000),
      ),
    };
  } catch {
    return { choice: "ask", days: {} };
  }
}

let now: PcTime = { ...read(), counting: false, blocked: false };
const listeners = new Set<() => void>();
const tell = (next: Partial<PcTime>) => {
  now = { ...now, ...next };
  listeners.forEach((listen) => listen());
};
function save(change: (kept: ReturnType<typeof read>) => ReturnType<typeof read>) {
  // Another tab may have written since.
  const next = change(read());
  const kept = Object.keys(next.days).sort().slice(-KEEP_DAYS);
  const tidy = { choice: next.choice, days: Object.fromEntries(kept.map((day) => [day, Math.round(next.days[day])])) };
  try {
    localStorage.setItem(PC_TIME_KEY, JSON.stringify(tidy));
  } catch {
    /* No room: the count lives as long as the page. */
  }
  tell(tidy);
}
const choose = (choice: PcChoice) => save((kept) => ({ ...kept, choice }));

export function usePcTime(): PcTime {
  return useSyncExternalStore((listen) => {
    const other = (event: StorageEvent) => event.key === PC_TIME_KEY && tell(read());
    listeners.add(listen);
    window.addEventListener("storage", other);
    return () => {
      listeners.delete(listen);
      window.removeEventListener("storage", other);
    };
  }, () => now);
}

/** Opens the browser's own question. Has to be called from a press. */
export async function allowPcTime(): Promise<boolean> {
  const detector = kind();
  if (!detector) return false;
  const answer = await detector.requestPermission().catch(() => "denied" as const);
  tell({ blocked: answer !== "granted" });
  if (answer === "granted") choose("on");
  return answer === "granted";
}
export const postponePcTime = () => choose("later");
export const stopPcTime = () => choose("off");

export type Use = { user: Detector["userState"]; screen: Detector["screenState"] };
/** Adds up the stretches in which the computer is in use, by the state each of them began with. */
export function createPcCounter(clock: () => number, add: (day: string, ms: number) => void) {
  let last = clock();
  let using = false;
  const settle = () => {
    const at = clock();
    const step = Math.min(MAX_STEP_MS, Math.max(0, at - last));
    if (using && step) add(vietnamDay(at - step), step);
    last = at;
  };
  return {
    settle,
    hear({ user, screen }: Use) {
      settle();
      using = user === "active" && screen === "unlocked";
    },
  };
}

/** Counts until `signal` says stop. With several tabs open only one of them counts, and another takes over when it closes. */
export async function countPcTime(signal: AbortSignal): Promise<void> {
  const Detects = kind();
  if (!Detects) return;
  try {
    await navigator.locks.request(PC_TIME_KEY, { signal }, async () => {
      const detector = new Detects();
      const counter = createPcCounter(Date.now, (day, ms) => save((kept) => ({ ...kept, days: { ...kept.days, [day]: (kept.days[day] ?? 0) + ms } })));
      const hear = () => counter.hear({ user: detector.userState, screen: detector.screenState });
      detector.addEventListener("change", hear);
      await detector.start({ threshold: PC_IDLE_MS, signal });
      hear();
      tell({ counting: true, blocked: false });
      const timer = window.setInterval(counter.settle, TICK_MS);
      window.addEventListener("pagehide", counter.settle);
      await new Promise<void>((done) => signal.addEventListener("abort", () => done(), { once: true }));
      window.clearInterval(timer);
      window.removeEventListener("pagehide", counter.settle);
      counter.settle();
    });
  } catch (reason) {
    // The permission was taken back in the browser's settings.
    if ((reason as { name?: string } | null)?.name === "NotAllowedError") tell({ blocked: true });
  } finally {
    tell({ counting: false });
  }
}
