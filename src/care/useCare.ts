import { useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { barOf, CARE_KEY, growthOf, healthOf, moodOf, NEEDS, newCare, parseCare, spend, turnsLeft, type Care, type Need } from "./care";
import { CareContext } from "./context";

const CHANGED = "focus-buddy-care-change";
const read = () => {
  try {
    return localStorage.getItem(CARE_KEY);
  } catch {
    return null;
  }
};
const listen = (tell: () => void) => {
  window.addEventListener(CHANGED, tell);
  window.addEventListener("storage", tell);
  return () => {
    window.removeEventListener(CHANGED, tell);
    window.removeEventListener("storage", tell);
  };
};
function write(care: Care): boolean {
  try {
    localStorage.setItem(CARE_KEY, JSON.stringify(care));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}

export function useCare() {
  const { name, ends } = useContext(CareContext);
  const whole = ends.length;
  const raw = useSyncExternalStore(listen, read, () => null);
  const kept = useMemo(() => parseCare(raw), [raw]);
  // The care begins with the first look at it.
  useEffect(() => {
    if (!kept) write(newCare(whole));
  }, [kept, whole]);
  const care = kept ?? newCare(whole);
  const all = healthOf(care, ends);
  return {
    name,
    whole,
    bars: Object.fromEntries(NEEDS.map(({ id }) => [id, barOf(care, id, ends)])) as Record<Need, number>,
    all,
    /** The same without the latest session: where the bar stood before it. */
    before: healthOf(care, ends.slice(0, -1)),
    mood: moodOf(all),
    turns: turnsLeft(care, whole),
    growth: growthOf(whole),
    /** Uses one turn. False when there is none, or when the browser keeps nothing. */
    give: (need: Need): boolean => {
      const now = parseCare(read()) ?? care;
      return turnsLeft(now, whole) > 0 && write(spend(now, need));
    },
  };
}
