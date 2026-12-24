import { useEffect, useRef, type RefObject } from "react";

const REACHABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, a[href], [tabindex="0"]';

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
    const keys = (e: KeyboardEvent) => {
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
      document.body.style.overflow = old;
      previous?.focus();
    };
  }, [box]);
}
