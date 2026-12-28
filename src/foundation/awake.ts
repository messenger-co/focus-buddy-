import { useEffect, useSyncExternalStore } from "react";

/**
 * Keeps the screen on. A phone that is left alone goes to sleep after half a minute, and its pages
 * with it: a session would be over without a sound, and a page that waits would wait for ever.
 */

/** "refused": the browser does not keep the screen on, so it may go dark, and then no bell rings. */
type Awake = "off" | "held" | "refused";
let state: Awake = "off";
const heard = new Set<() => void>();
const say = (next: Awake) => {
  if (state === next) return;
  state = next;
  heard.forEach((tell) => tell());
};

let lock: WakeLockSentinel | null = null;
let asking = false;
/** Parts of the page that need the screen now, and the press that is about to start one. */
let holders = 0;
let pressed = false;
let unclaimed = 0;
const wanted = () => holders > 0 || pressed;

async function ask() {
  if (!wanted() || asking || document.visibilityState !== "visible" || (lock && !lock.released)) return;
  if (!navigator.wakeLock) return say("refused");
  asking = true;
  try {
    const got = await navigator.wakeLock.request("screen");
    if (!wanted()) return void got.release().catch(() => {});
    lock = got;
    say("held");
    // Taken back while the page is in sight, for example by the battery saver.
    got.addEventListener("release", () => {
      if (wanted() && lock === got && document.visibilityState === "visible") say("refused");
    });
  } catch {
    if (wanted()) say("refused");
  } finally {
    asking = false;
  }
}

function letGo() {
  if (wanted()) return;
  const held = lock;
  lock = null;
  if (held && !held.released) void held.release().catch(() => {});
  say("off");
}

/** Called by the press that starts a session: Safari only gives the screen to a press, and the session itself begins a little later. */
export function primeAwake(): void {
  pressed = true;
  void ask();
  window.clearTimeout(unclaimed);
  // In case nothing started after all.
  unclaimed = window.setTimeout(() => {
    pressed = false;
    letGo();
  }, 15_000);
}

/** Keeps the screen on while `on`. The browser takes it back whenever the page is out of sight, so it is asked for again on return and, for Safari, at the next touch. */
export function useStayAwake(on: boolean): void {
  useEffect(() => {
    if (!on) return;
    holders++;
    pressed = false;
    window.clearTimeout(unclaimed);
    const again = () => void ask();
    again();
    document.addEventListener("visibilitychange", again);
    document.addEventListener("click", again, true);
    return () => {
      document.removeEventListener("visibilitychange", again);
      document.removeEventListener("click", again, true);
      holders--;
      letGo();
    };
  }, [on]);
}

/** Whether the screen is kept on just now, or was until the page went out of sight. */
export const isAwake = (): boolean => state === "held";

export const useAwake = (): Awake =>
  useSyncExternalStore(
    (tell) => {
      heard.add(tell);
      return () => heard.delete(tell);
    },
    () => state,
    () => "off",
  );

/** Said beside a running clock when nobody can promise the bell. */
export const MAY_SLEEP = "Máy này có thể tự tắt màn hình, khi đó chuông không kêu. Em nhìn thêm đồng hồ trong phòng nhé.";
