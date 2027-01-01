import { useLayoutEffect, type RefObject } from "react";

/**
 * What the frame round the page (header, footer, tabs, Buddy, the light behind it all) has to
 * know about the page inside it, written on the root as attributes for the style sheets.
 *
 * `.app:has(…)` would say the same in one line, but a `:has()` on the root makes the browser
 * work out the styles of the whole page again each time a digit changes somewhere in it.
 */
const SIGNS = {
  /** A dialog or the menu owns the screen. */
  "data-modal": '[aria-modal="true"]',
  /** A session fills the screen, so the tabs step aside. */
  "data-alone": '.fc[data-expanded], .gf-zen, .us-stage[data-phase="ride"]',
  "data-ride": '.us-stage[data-phase="ride"]',
  /** A second Buddy already sits with the student. */
  "data-mate": ".fc-mate",
  "data-talk": ".tl[data-open]",
  "data-chat": ".tl",
  "data-fetching": ".route-loading:not([data-small])",
  /** The page ends on a night field, so the evening after it is night too. */
  "data-nightfall": '[data-ends="night"]',
} as const;
const WATCHED = ["aria-modal", "data-ends", "data-expanded", "data-open", "data-phase", "data-small", "data-tone"];

function write(node: Element, name: string, value: string | null) {
  if (node.getAttribute(name) === value) return;
  if (value === null) node.removeAttribute(name);
  else node.setAttribute(name, value);
}

const holdsPiece = (nodes: NodeList) => Array.prototype.some.call(nodes, (node: Node) => node.nodeType === 1);
/** New pieces of a page have arrived; a number that counts only brings new text. */
export const bringsPieces = (changes: MutationRecord[]) => changes.some(({ addedNodes }) => holdsPiece(addedNodes));
/** Only pieces that come, go or change state can change a sign. */
const matters = ({ type, addedNodes, removedNodes }: MutationRecord) => type === "attributes" || holdsPiece(addedNodes) || holdsPiece(removedNodes);

export function usePageSigns(root: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const app = root.current;
    if (!app) return;
    const read = () => {
      for (const [name, selector] of Object.entries(SIGNS)) write(app, name, app.querySelector(selector) ? "" : null);
      write(app, "data-wash", app.querySelector(".ui-page[data-tone]")?.getAttribute("data-tone") ?? null);
      write(document.documentElement, "data-ride", app.getAttribute("data-ride"));
    };
    read();
    // Told before the next frame is drawn, so nothing is ever seen without its sign.
    const watch = new MutationObserver((changes) => {
      if (changes.some(matters)) read();
    });
    watch.observe(app, { subtree: true, childList: true, attributes: true, attributeFilter: WATCHED });
    return () => {
      watch.disconnect();
      document.documentElement.removeAttribute("data-ride");
    };
  }, [root]);
}
