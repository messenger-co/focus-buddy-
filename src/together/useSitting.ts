import { useEffect, useState } from "react";
import { AccountError } from "../account/server";
import { isPaperTask } from "../golden/prefix";
import type { FocusSession } from "../state";
import { sitDown, standUp } from "../streak/server";

/** The session the server has been told of, until it has been told of its end. */
const KEY = "focus-buddy-sitting-v1";
export const LIGHTS_CHANGED = "focus-buddy-lights-change";
/** When this page last heard that a session has lit something. */
let litAt = 0;
export const justLit = (): boolean => Date.now() - litAt < 120_000;
const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
function write(id: string | null): void {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    // Then the end of this session cannot be told, and it lights nothing.
  }
}
/** A page that was opened again in the middle must not begin the session anew. */
const JUST_BEGUN_MS = 15_000;

/** Tells the server when a session on paper begins and ends, for the picture of the class. `on`: the student is in one. */
export function useSitting(sessions: readonly FocusSession[], on: boolean): void {
  const active = sessions.find((one) => one.status === "active" && isPaperTask(one.task_id));
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!on) return;
    const known = read();
    if (active) {
      if (known === active.id || Date.now() - Date.parse(active.started_at) > JUST_BEGUN_MS) return;
      write(active.id);
      sitDown().catch(() => write(null));
      return;
    }
    if (!known) return;
    write(null);
    const whole = sessions.find((one) => one.id === known)?.status === "completed";
    let again: (() => void) | undefined;
    standUp(whole).then(
      (lit) => {
        if (lit < 1) return;
        litAt = Date.now();
        window.dispatchEvent(new Event(LIGHTS_CHANGED));
      },
      (reason: unknown) => {
        // Without a network it is told as soon as there is one.
        if (!whole || !(reason instanceof AccountError) || reason.code !== "offline") return;
        write(known);
        again = () => setRound((n) => n + 1);
        window.addEventListener("online", again, { once: true });
      },
    );
    return () => {
      if (again) window.removeEventListener("online", again);
    };
  }, [active?.id, on, round]);
}
