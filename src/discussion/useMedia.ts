import { useCallback, useSyncExternalStore } from "react";

/** Whether the window fits the query, now and each time that changes. `unsure` is for a browser that cannot say. */
export function useMedia(query: string, unsure: boolean): boolean {
  const listen = useCallback(
    (tell: () => void) => {
      const list = window.matchMedia?.(query);
      list?.addEventListener?.("change", tell);
      return () => list?.removeEventListener?.("change", tell);
    },
    [query],
  );
  return useSyncExternalStore(
    listen,
    () => window.matchMedia?.(query)?.matches ?? unsure,
    () => unsure,
  );
}
