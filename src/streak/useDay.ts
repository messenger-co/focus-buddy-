import { useCallback, useEffect, useRef, useState } from "react";
import type { Student } from "../account/student";
import { openedLetter, readDay, type Day } from "./server";

/** How often a page that is looked at asks for new letters. */
const EVERY_MS = 60_000;
/** Coming back to the tab asks at once, unless it was asked a moment ago. */
const SOON_MS = 15_000;

/**
 * The student's day: it is counted by opening the site, and asked for again while the page is
 * looked at, so that a letter arrives without a reload and a day that begins at midnight counts too.
 * Null until the server has answered; what is known stays when it does not answer later on.
 */
export function useDay(student: Student | null) {
  const id = student?.id ?? null;
  const [day, setDay] = useState<Day | null>(null);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const asked = useRef(0);
  const current = useRef(id);
  current.current = id;

  const refresh = useCallback(async () => {
    if (!id) return;
    asked.current = Date.now();
    try {
      const next = await readDay();
      if (current.current === id) setDay(next);
    } catch {
      /* No network, or a server without this part yet: the page goes on without it. */
    }
  }, [id]);

  useEffect(() => {
    setDay(null);
    if (!id) return;
    void refresh();
    const again = () => {
      if (document.visibilityState === "visible" && Date.now() - asked.current > SOON_MS) void refresh();
    };
    const timer = window.setInterval(again, EVERY_MS);
    document.addEventListener("visibilitychange", again);
    window.addEventListener("online", again);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", again);
      window.removeEventListener("online", again);
    };
  }, [id, refresh]);

  /** A letter the student has read. If the server does not hear of it, the letter comes once more on the next visit. */
  const markOpened = useCallback((letter: string) => {
    setOpened((now) => new Set(now).add(letter));
    openedLetter(letter).catch(() => {});
  }, []);

  return { day, letters: day?.letters.filter((one) => !opened.has(one.id)) ?? [], refresh, markOpened };
}
