import { useEffect, useSyncExternalStore } from "react";

let held = 0;
const heard = new Set<() => void>();
const change = (by: number) => {
  held += by;
  heard.forEach((tell) => tell());
};

/** For sheets and viewers that somebody is reading: nothing else may come up by itself over them. */
export function useHoldsAttention(): void {
  useEffect(() => {
    change(1);
    return () => change(-1);
  }, []);
}

/** Whether such a sheet or viewer is open. */
export function useAttentionHeld(): boolean {
  return useSyncExternalStore(
    (tell) => {
      heard.add(tell);
      return () => heard.delete(tell);
    },
    () => held > 0,
    () => false,
  );
}
