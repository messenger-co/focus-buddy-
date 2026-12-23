/** Where the guided session is kept, and the news that it moved on (flow.ts reads and writes the whole of it). */
export const FLOW_KEY = "focus-buddy-golden-flow-v1";
export const GOLDEN_FLOW_EVENT = "focus-buddy-golden-flow";

/** Whether the guided session stands at its 20 minutes of work. For the shell, which needs no more than that. */
export function atWork(): boolean {
  try {
    const flow = JSON.parse(localStorage.getItem(FLOW_KEY) ?? "null") as { stage?: unknown } | null;
    return flow?.stage === "work";
  } catch {
    return false;
  }
}
