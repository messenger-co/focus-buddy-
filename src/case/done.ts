import { createContext } from "react";
import { bankTask } from "../golden/openLine";
import type { FocusSession } from "../state";
import { isPart } from "./path";

/** The parts of the story whose 20 minutes this student has sat through, as the clock has kept them. */
export function caseDone(sessions: readonly FocusSession[]): ReadonlySet<string> {
  const done = new Set<string>();
  for (const one of sessions) {
    const task = one.status === "completed" ? bankTask(one) : null;
    if (isPart(task)) done.add(task);
  }
  return done;
}
export const CaseContext = createContext<ReadonlySet<string>>(new Set());
