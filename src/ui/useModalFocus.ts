import { useEffect, useRef, type RefObject } from "react";

const REACHABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, a[href], [tabindex="0"]';

/** The dialogs that are open, the last one on top: only that one hears the keyboard. */
const open: RefObject<HTMLElement | null>[] = [];

/**
 * What every dialog owes the keyboard: the focus goes into it, stays in it while it is open, Escape
 * closes it, and afterwards the focus is back where it was. The page behind does not scroll.
 */
export function useModalFocus(box: RefObject<HTMLElement | null>, close: () => void): void {
  const closing = useRef(close);
  closing.current = close;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    box.current?.focus();
    open.push(box);
    const keys = (e: KeyboardEvent) => {
      if (open[open.length - 1] !== box) return;
      if (e.key === "Escape") closing.current();
      if (e.key !== "Tab") return;
      const nodes = box.current?.querySelectorAll<HTMLElement>(REACHABLE);
      if (!nodes?.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", keys);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", keys);
      // Not before this press has reached every listener: the dialog under this one would close with it.
      window.setTimeout(() => open.splice(open.indexOf(box), 1));
      document.body.style.overflow = old;
      previous?.focus();
    };
  }, [box]);
}
