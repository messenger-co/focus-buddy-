import { useSyncExternalStore } from "react";

const query = () => window.matchMedia?.("(min-width: 1240px)");
const listen = (tell: () => void) => {
  const wide = query();
  wide?.addEventListener?.("change", tell);
  return () => wide?.removeEventListener?.("change", tell);
};
/** There is room for a third column beside the rooms and the talk. */
export const useWide = (): boolean => useSyncExternalStore(listen, () => query()?.matches ?? false, () => false);
