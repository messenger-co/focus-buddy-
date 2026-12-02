import { useEffect, type RefObject } from "react";

const FOCUSABLE = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "summary",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/**
 * Keyboard focus for a modal dialog. While `open`, focus moves into the dialog (to `initial`,
 * or else its first control), Tab and Shift+Tab wrap around inside it, and when the dialog
 * closes focus goes back to whatever had it before, usually the button that opened it.
 * Escape and any other keys stay with each dialog.
 */
export function useDialogFocus(
  dialog: RefObject<HTMLElement | null>,
  {
    open = true,
    initial,
  }: { open?: boolean; initial?: RefObject<HTMLElement | null> } = {},
) {
  useEffect(() => {
    const root = dialog.current;
    if (!open || !root) return;
    const previous =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Walk every descendant and filter, so the controls come in document order whatever the
    // selector engine does with the comma-separated list.
    const controls = () =>
      Array.from(root.querySelectorAll<HTMLElement>("*")).filter((el) => el.matches(FOCUSABLE));
    (initial?.current ?? controls()[0] ?? root).focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = controls();
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!root.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && (active === first || active === root)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [dialog, initial, open]);
}
