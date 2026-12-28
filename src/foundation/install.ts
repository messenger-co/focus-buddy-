import { useSyncExternalStore } from "react";

/*
 * Putting the site on the home screen like an app. Browsers that can do it say so with an event of
 * their own, which has to be kept until somebody presses the button; Safari only has its own menu.
 */
type Offer = Event & { prompt: () => Promise<unknown> };
let offer: Offer | null = null;
const tell = new Set<() => void>();
const say = () => tell.forEach((one) => one());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    offer = event as Offer;
    say();
  });
  window.addEventListener("appinstalled", () => {
    offer = null;
    say();
  });
}

/** Opened from the home screen, not in a tab. */
export const installed = (): boolean =>
  typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)")?.matches === true || (navigator as { standalone?: boolean }).standalone === true);
const onApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

export type Installing = "installed" | "ready" | "by-hand" | "no";
const state = (): Installing => (installed() ? "installed" : offer ? "ready" : onApple() ? "by-hand" : "no");
const listen = (one: () => void) => {
  tell.add(one);
  return () => void tell.delete(one);
};
export const useInstalling = (): Installing => useSyncExternalStore(listen, state, () => "no");

export async function install(): Promise<void> {
  const now = offer;
  offer = null;
  await now?.prompt();
  say();
}
