import { useEffect, type RefObject } from "react";

/** Less than this is a browser's own bar sliding in or out, not a keyboard. */
const KEYBOARD = 120;

/**
 * On a phone the keyboard lies over the page instead of making it smaller, and the browser pushes the
 * page up to show the field. While somebody writes, the open room is fitted into what can be seen, so
 * its name, the last messages and the field all stay in sight (`--seen-top`, `--seen-height` in
 * discussion.css).
 */
export function useKeyboard(box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const view = window.visualViewport;
    const el = box.current;
    if (!view || !el) return;
    let open = false;
    const fit = () => {
      // Zooming in with two fingers makes the view smaller as well.
      const now = view.scale < 1.05 && window.innerHeight - view.height > KEYBOARD && el.contains(document.activeElement);
      if (now) {
        el.style.setProperty("--seen-top", `${Math.round(view.offsetTop)}px`);
        el.style.setProperty("--seen-height", `${Math.round(view.height)}px`);
      }
      if (now === open) return;
      open = now;
      el.toggleAttribute("data-typing", now);
      // What was said last stays over the field.
      const log = el.querySelector<HTMLElement>(".tl-log");
      if (now && log) log.scrollTop = log.scrollHeight;
    };
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, [box]);
}
