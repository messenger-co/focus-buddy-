import { useSyncExternalStore } from "react";

/** Whether the clock fills the screen just now. After a reload it does not: only a press can bring a page back to full screen. */
let full = false;
const listeners = new Set<() => void>();

export function setFullView(next: boolean): void {
  if (full === next) return;
  full = next;
  listeners.forEach((listen) => listen());
}
export const readFullView = (): boolean => full;
export const useFullView = (): boolean =>
  useSyncExternalStore((listen) => {
    listeners.add(listen);
    return () => listeners.delete(listen);
  }, readFullView);

/** The browser needs a moment to give the screen over once the start is pressed. */
export const FULL_VIEW_GRACE_MS = 5000;
