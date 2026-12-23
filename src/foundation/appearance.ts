import { useSyncExternalStore } from "react";
import { applyMotion } from "./systemMotion";
/** `normal` follows the computer's own setting; `enhanced` plays the motion even where that is switched off. */
export type MotionChoice = "off" | "minimal" | "normal" | "enhanced";
export type FontScale = "compact" | "normal" | "large";
export type FontStyle = "editorial" | "magazine" | "classic";
export interface Appearance {
  motion: MotionChoice;
  backdrop: "plain" | "grid" | "stars" | "leaves";
  accent: number | null;
  widgets: string[];
  fontScale: FontScale;
  fontStyle: FontStyle;
}
const key = "focus-buddy-appearance-v3",
  event = "focus-buddy-appearance";
const defaults: Appearance = {
  motion: "normal",
  backdrop: "plain",
  accent: null,
  widgets: ["habits", "missions", "friend", "mood", "assistant"],
  fontScale: "normal",
  fontStyle: "editorial",
};
export function parseAppearance(raw: string | null): Appearance {
  try {
    const a = JSON.parse(raw ?? "null");
    if (!a) return defaults;
    const savedWidgets = Array.isArray(a.widgets)
      ? [
          ...new Set<string>(
            a.widgets.filter((w: string) => defaults.widgets.includes(w)),
          ),
        ]
      : defaults.widgets;
    const widgets =
      Array.isArray(a.widgets) &&
      a.widgetsVersion !== 2 &&
      !savedWidgets.includes("habits")
        ? ["habits", ...savedWidgets]
        : savedWidgets;
    return {
      motion: ["off", "minimal", "normal", "enhanced"].includes(a.motion)
        ? a.motion
        : "normal",
      backdrop: ["plain", "grid", "stars", "leaves"].includes(a.backdrop)
        ? a.backdrop
        : "plain",
      accent:
        Number.isInteger(a.accent) && a.accent >= 0 && a.accent < 360
          ? a.accent
          : null,
      widgets,
      fontScale: ["compact", "normal", "large"].includes(a.fontScale)
        ? a.fontScale
        : "normal",
      fontStyle: ["editorial", "magazine", "classic"].includes(a.fontStyle)
        ? a.fontStyle
        : "editorial",
    };
  } catch {
    return defaults;
  }
}
let fallback: string | null = null;
function snapshot() {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function subscribe(f: () => void) {
  window.addEventListener(event, f);
  window.addEventListener("storage", f);
  return () => {
    window.removeEventListener(event, f);
    window.removeEventListener("storage", f);
  };
}
/** The saved choices, for code that runs before the first page is drawn. */
export const readAppearance = () => parseAppearance(snapshot());
export function useAppearance() {
  return parseAppearance(useSyncExternalStore(subscribe, snapshot, () => null));
}
export function updateAppearance(change: Partial<Appearance>) {
  const next = { ...readAppearance(), ...change };
  const raw = JSON.stringify({ ...next, widgetsVersion: 2 });
  try {
    localStorage.setItem(key, raw);
  } catch {
    /* Bộ nhớ tạm dùng được trong phiên. */
  }
  fallback = raw;
  applyMotion(next.motion);
  document.documentElement.dataset.fontScale = next.fontScale;
  document.documentElement.dataset.fontStyle = next.fontStyle;
  window.dispatchEvent(new Event(event));
}
export function resetAppearance() {
  updateAppearance(defaults);
}
