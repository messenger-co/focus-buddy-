import { useEffect, useRef, useState } from "react";
import { accountError, type AccountError, type Field } from "./account";

/**
 * Sends one form at a time and keeps what came of it: busy, a problem with the field it belongs
 * to, or the good news. The keyboard moves to the field that has to be filled in again.
 */
export function useSend() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<AccountError | null>(null);
  const [done, setDone] = useState("");
  const fields = useRef<Partial<Record<Field, HTMLInputElement | null>>>({});
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /** True once `work` is through; false when it met a problem, or another one is still under way. */
  const send = async (work: () => Promise<unknown>, good = ""): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setProblem(null);
    setDone("");
    try {
      await work();
      if (alive.current) setDone(good);
      return true;
    } catch (reason) {
      const met = accountError(reason);
      if (alive.current) {
        setProblem(met);
        if (met.field) fields.current[met.field]?.focus();
      }
      return false;
    } finally {
      if (alive.current) setBusy(false);
    }
  };
  return {
    busy,
    problem,
    done,
    send,
    clear: () => {
      setProblem(null);
      setDone("");
    },
    /** What is wrong with one field, if that is where the problem is. */
    at: (field: Field) => (problem?.field === field ? problem.message : undefined),
    hold: (field: Field) => (input: HTMLInputElement | null) => {
      fields.current[field] = input;
    },
  };
}
