import { useCallback, useEffect, useState } from "react";

type Answers = typeof import("../golden/answers").ANSWERS;
let kept: Answers | null = null;

/** Called while the session is still to come or running: when it ends, the device may well be offline. */
export const fetchAnswers = (): Promise<Answers> => import("../golden/answers").then(({ ANSWERS }) => (kept = ANSWERS));

/** The reference answer of one of the app's own tasks. `failed`: it could not be fetched, and `again` asks once more. */
export function useAnswer(id: string | undefined): { answer: Answers[string] | null; failed: boolean; again: () => void } {
  const [all, setAll] = useState(kept);
  const [failed, setFailed] = useState(false);
  const again = useCallback(() => {
    setFailed(false);
    fetchAnswers().then(setAll, () => setFailed(true));
  }, []);
  useEffect(() => {
    if (id && !kept) again();
  }, [id, again]);
  return { answer: (id && all?.[id]) || null, failed, again };
}
