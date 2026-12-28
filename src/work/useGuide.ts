import { useCallback, useEffect, useState } from "react";
import type { Guide } from "../golden/guides";

type Book = typeof import("../golden/guides");
let kept: Book | null = null;

/** Called while a session is still to come or running: whoever gets stuck may well be offline. */
export const fetchGuides = (): Promise<Book> => import("../golden/guides").then((book) => (kept = book));

/** How to do a task of the app, or, without one, a task that the student has set themselves. `failed`: it could not be fetched, and `again` asks once more. */
export function useGuide(id: string | undefined): { guide: Guide | null; failed: boolean; again: () => void } {
  const [book, setBook] = useState(kept);
  const [failed, setFailed] = useState(false);
  const again = useCallback(() => {
    setFailed(false);
    fetchGuides().then(setBook, () => setFailed(true));
  }, []);
  useEffect(() => {
    if (!kept) again();
  }, [again]);
  return { guide: book && (id ? (book.GUIDES[id] ?? book.OWN_TASK) : book.OWN_TASK), failed, again };
}
