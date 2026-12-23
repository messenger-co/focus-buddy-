import type { MotionChoice } from "./appearance";

/**
 * A computer can have animations switched off for everything (on Windows: "Animation
 * effects"), and this site then stands still as well. A student who answers "play them
 * here" is taken at their word: the choice `enhanced` wins over the computer's setting,
 * in the scripts (`prefersLessMotion`) and in every style sheet (`playStyles`).
 */

/** True when the computer, not the site's own setting, asks for less movement. */
export const systemAsksLess = () => window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

/** The site's motion was asked for on a computer that has it switched off. */
export const playsAnyway = (choice: MotionChoice) => choice === "enhanced" && systemAsksLess();

/** What each media rule said before it was answered. */
const asked = new Map<MediaList, string>();
let arrivals: MutationObserver | null = null;

/** The same condition for a computer that does not mind movement. */
export const answered = (condition: string) =>
  condition
    .replace(/\(prefers-reduced-motion:\s*no-preference\)/g, "(min-width: 0px)")
    .replace(/\(prefers-reduced-motion(:\s*reduce)?\)/g, "(max-width: 0px)");

type Holder = { readonly cssRules: CSSRuleList };
function answer(holder: Holder) {
  for (const rule of Array.from(holder.cssRules)) {
    const media = (rule as Partial<CSSMediaRule>).media;
    if (media?.mediaText.includes("prefers-reduced-motion")) {
      asked.set(media, media.mediaText);
      media.mediaText = answered(media.mediaText);
    }
    if ((rule as Partial<Holder>).cssRules) answer(rule as unknown as Holder);
  }
}
function open(sheet: CSSStyleSheet | null) {
  try {
    if (sheet) answer(sheet);
  } catch {
    // A style sheet from another address cannot be read; it keeps to the computer's setting.
  }
}

/** Plays (or gives back to the computer's setting) the motion in every style sheet, also those that come with later pages. */
function playStyles(on: boolean) {
  if (!on) {
    arrivals?.disconnect();
    arrivals = null;
    asked.forEach((text, media) => (media.mediaText = text));
    asked.clear();
    return;
  }
  if (arrivals) return;
  Array.from(document.styleSheets).forEach(open);
  arrivals = new MutationObserver((changes) => {
    for (const { addedNodes } of changes)
      for (const node of Array.from(addedNodes)) {
        if (node instanceof HTMLStyleElement) open(node.sheet);
        else if (node instanceof HTMLLinkElement && node.rel === "stylesheet") {
          if (node.sheet) open(node.sheet);
          else node.addEventListener("load", () => open(node.sheet), { once: true });
        }
      }
  });
  arrivals.observe(document.head, { childList: true });
}

/** Puts the student's choice into force; called before the first page is drawn and whenever it changes. */
export function applyMotion(choice: MotionChoice) {
  document.documentElement.dataset.motion = choice;
  playStyles(playsAnyway(choice));
}
