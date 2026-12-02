import { useCallback, useSyncExternalStore } from "react";
import {
  emptyResearch,
  readResearch,
  RESEARCH_EVENT,
  RESEARCH_KEY,
  writeResearch,
  type ResearchData,
} from "./store";

let cachedRaw: string | null | undefined;
let cached: ResearchData = emptyResearch();
const fallback = emptyResearch();

function snapshot(): ResearchData {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(RESEARCH_KEY);
  } catch {
    return cached;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = readResearch();
  }
  return cached;
}
function subscribe(notify: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === RESEARCH_KEY || e.key === null) notify();
  };
  window.addEventListener(RESEARCH_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(RESEARCH_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}

/** Shared research records for every component in this tab. */
export function useResearch() {
  const data = useSyncExternalStore(subscribe, snapshot, () => fallback);
  const update = useCallback((change: (old: ResearchData) => ResearchData) => {
    const next = change(snapshot());
    if (!writeResearch(next))
      throw new Error(
        "Trình duyệt không cho lưu dữ liệu. Hãy kiểm tra bộ nhớ hoặc chế độ riêng tư.",
      );
    return next;
  }, []);
  return [data, update] as const;
}
