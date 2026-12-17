import { vietnamDay } from "../state";

/**
 * "Tỉ lệ giấy / màn hình": an estimate of how long the student looks at Focus
 * Buddy itself, kept only on this device and never exported. Time counts while
 * the page is visible, the window has focus, no Golden session is running
 * (that time is paper time), and the student touched, typed, scrolled or moved
 * the pointer in the last 2 minutes. Other apps on the device are not seen.
 */
export const APP_TIME_KEY = "focus-buddy-app-time-v1";
export const APP_IDLE_MS = 2 * 60_000;
const TICK_MS = 15_000;
/** A longer gap (the device slept) counts at most this much. */
const MAX_STEP_MS = 30_000;
const KEEP_DAYS = 30;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

type Store = Pick<Storage, "getItem" | "setItem">;

const safeStorage = (): Store | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

/** Milliseconds on screen per Vietnam day. */
export function readAppTime(storage: Store | null = safeStorage()): Record<string, number> {
  try {
    const raw = JSON.parse(storage?.getItem(APP_TIME_KEY) ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(raw).filter(
        (e): e is [string, number] => DAY.test(e[0]) && typeof e[1] === "number" && Number.isFinite(e[1]) && e[1] >= 0,
      ),
    );
  } catch {
    return {};
  }
}

function add(storage: Store | null, day: string, ms: number) {
  if (!storage) return;
  const days = readAppTime(storage);
  days[day] = (days[day] ?? 0) + ms;
  const kept = Object.keys(days).sort().slice(-KEEP_DAYS);
  try {
    storage.setItem(APP_TIME_KEY, JSON.stringify(Object.fromEntries(kept.map((d) => [d, Math.round(days[d])]))));
  } catch {
    /* storage full or blocked: the estimate just stops growing */
  }
}

export type AppTimeEnv = {
  now: () => number;
  visible: () => boolean;
  focused: () => boolean;
  /** True while a Golden session runs: that time belongs to the paper. */
  paused: () => boolean;
  storage: Store | null;
};

/**
 * Counts each interval between ticks by the state at its start, so time spent
 * hidden or idle is never added when the page comes back.
 */
export function createAppTimeCounter(env: AppTimeEnv) {
  let last = env.now();
  let lastInput = last;
  let active = false;
  const evaluate = (now: number) =>
    env.visible() && env.focused() && !env.paused() && now - lastInput <= APP_IDLE_MS;
  const tick = () => {
    const now = env.now();
    const step = Math.min(MAX_STEP_MS, Math.max(0, now - last));
    if (active && step > 0) add(env.storage, vietnamDay(now - step), step);
    last = now;
    active = evaluate(now);
  };
  active = evaluate(last);
  return {
    tick,
    input() {
      lastInput = env.now();
      if (!active) tick();
    },
  };
}

/** Starts counting in this browser tab; returns a function that stops it. */
export function startAppTimeCounter(paused: () => boolean): () => void {
  const counter = createAppTimeCounter({
    now: Date.now,
    visible: () => document.visibilityState === "visible",
    focused: () => document.hasFocus(),
    paused,
    storage: safeStorage(),
  });
  const id = window.setInterval(counter.tick, TICK_MS);
  const inputs = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"] as const;
  document.addEventListener("visibilitychange", counter.tick);
  window.addEventListener("focus", counter.tick);
  window.addEventListener("blur", counter.tick);
  window.addEventListener("pagehide", counter.tick);
  inputs.forEach((type) => window.addEventListener(type, counter.input, { passive: true, capture: true }));
  return () => {
    counter.tick();
    window.clearInterval(id);
    document.removeEventListener("visibilitychange", counter.tick);
    window.removeEventListener("focus", counter.tick);
    window.removeEventListener("blur", counter.tick);
    window.removeEventListener("pagehide", counter.tick);
    inputs.forEach((type) => window.removeEventListener(type, counter.input, { capture: true }));
  };
}
