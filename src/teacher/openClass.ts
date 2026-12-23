import { cleanClasses, type SchoolClass, type Teacher } from "./teacher";

const KEY = "focus-buddy-class-open-v1";
/** Names the class in the address of the results page. */
export const CLASS_PARAM = "lop";
/** The value of that name for results that belong to no class. */
export const NO_CLASS = "chua-xep";

/** The class this computer is collecting for, and the account it belongs to. */
export type OpenClass = SchoolClass & { teacher: string };

/**
 * Kept with its name, so that a code read by the phone's own camera goes to the right class at
 * once: the page it opens does not know the account yet.
 */
export function readOpenClass(): OpenClass | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as { teacher?: unknown } | null;
    const [one] = cleanClasses([raw]);
    return one && typeof raw?.teacher === "string" ? { ...one, teacher: raw.teacher } : null;
  } catch {
    return null;
  }
}

export function writeOpenClass(one: OpenClass | null): void {
  try {
    if (one) localStorage.setItem(KEY, JSON.stringify(one));
    else localStorage.removeItem(KEY);
  } catch {
    /* Without storage the class has to be picked again on every visit. */
  }
}

/** Which class the results page shows. Null: the results that belong to no class. */
export function openClassFor(teacher: Teacher | null, known: boolean, asked: string | null, kept: OpenClass | null): SchoolClass | null {
  if (asked === NO_CLASS) return null;
  if (!known) return kept;
  if (!teacher) return null;
  const id = asked ?? (kept?.teacher === teacher.id ? kept.id : null);
  // Nothing asked and nothing kept: the first class, not the pile of results without one.
  if (!id) return teacher.classes[0] ?? null;
  return teacher.classes.find((one) => one.id === id) ?? null;
}
