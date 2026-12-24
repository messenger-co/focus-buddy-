import { useCallback, useEffect, useState } from "react";
import { readClasses, readSent, type CodedClass, type SentLetter } from "../streak/server";
import type { Teacher } from "./teacher";

const EVERY_MS = 30_000;

export type Classes = {
  /** Null until the server has answered. */
  all: CodedClass[] | null;
  /** Letters of every class, the newest first. */
  sent: SentLetter[];
  problem: string;
  load: () => Promise<void>;
};

/** What the server holds about the teacher's classes, asked again while the page is looked at: students join, and send photos, at any time. */
export function useClasses(teacher: Teacher): Classes {
  const [all, setAll] = useState<CodedClass[] | null>(null);
  const [sent, setSent] = useState<SentLetter[]>([]);
  const [problem, setProblem] = useState("");
  const listed = teacher.classes.map((one) => `${one.id}${one.name}`).join();
  const load = useCallback(async () => {
    try {
      const [classes, letters] = await Promise.all([readClasses(), readSent()]);
      setAll(classes);
      setSent(letters);
      setProblem("");
    } catch (reason) {
      setProblem(reason instanceof Error ? reason.message : "Chưa mở được phần này.");
    }
  }, []);
  // The account is the list of classes; the codes follow it.
  useEffect(() => {
    if (listed) void load();
  }, [load, listed]);
  useEffect(() => {
    if (!listed) return;
    const timer = window.setInterval(() => document.visibilityState === "visible" && void load(), EVERY_MS);
    return () => window.clearInterval(timer);
  }, [load, listed]);
  return { all, sent, problem, load };
}
