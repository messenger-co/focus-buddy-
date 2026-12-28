import { useContext, useMemo, useSyncExternalStore } from "react";
import { useShowing } from "../foundation/reader";
import { CaseContext } from "./done";
import { CASE_IDS, EPISODES, type Episode } from "./episodes";

export const CASE_KEY = "focus-buddy-case-v1";
const CHANGED = "focus-buddy-case-change";
/** The parts solved without looking at the answer, by the day it happened. */
type Solved = Record<string, string>;
function parse(raw: string | null): Solved {
  try {
    const kept = JSON.parse(raw ?? "null") as unknown;
    return kept && typeof kept === "object" ? Object.fromEntries(Object.entries(kept).filter(([id, at]) => CASE_IDS.includes(id) && typeof at === "string")) : {};
  } catch {
    return {};
  }
}
const read = () => {
  try {
    return localStorage.getItem(CASE_KEY);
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
export function noteSolved(id: string): void {
  const solved = parse(read());
  if (solved[id]) return;
  try {
    localStorage.setItem(CASE_KEY, JSON.stringify({ ...solved, [id]: new Date().toISOString() }));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGED));
}

export type CaseState = {
  /** A teacher looks round freely. */
  teaching: boolean;
  done: (one: Episode) => boolean;
  open: (one: Episode) => boolean;
  solved: (one: Episode) => boolean;
  /** The part to work on now; undefined when the story is over. */
  next: Episode | undefined;
  count: number;
};
export function useCase(): CaseState {
  const finished = useContext(CaseContext);
  const teaching = useShowing();
  const raw = useSyncExternalStore(listen, read, () => null);
  return useMemo(() => {
    const solved = parse(raw);
    const done = (one: Episode) => finished.has(one.id);
    return {
      teaching,
      done,
      open: (one) => teaching || one.no === 1 || done(one) || finished.has(EPISODES[one.no - 2].id),
      solved: (one) => Boolean(solved[one.id]),
      next: EPISODES.find((one) => !done(one)),
      count: finished.size,
    };
  }, [finished, teaching, raw]);
}
