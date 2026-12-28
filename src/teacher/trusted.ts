import { useSyncExternalStore } from "react";

/*
 * Anybody can sign up as a teacher, a curious student as well, and that account must not be a way
 * round the 20 minutes. So what a teacher may do ahead of a class, looking at answers, ending a
 * session at once, opening every door and switching on the beta pages, comes with the first student
 * who has joined one of the classes. The number is what the server said last.
 */
const KEY = "focus-buddy-teaches-v1";
const CHANGED = "focus-buddy-teaches-change";

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function noteStudents(teacher: string, count: number): void {
  const next = count > 0 ? teacher : "";
  if (read() === next) return;
  try {
    if (next) localStorage.setItem(KEY, next);
    else localStorage.removeItem(KEY);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGED));
}

const listen = (tell: () => void) => {
  window.addEventListener(CHANGED, tell);
  window.addEventListener("storage", tell);
  return () => {
    window.removeEventListener(CHANGED, tell);
    window.removeEventListener("storage", tell);
  };
};
/** Whether this teacher has students. */
export const useTeaches = (id: string | undefined): boolean => useSyncExternalStore(listen, read, () => "") === id && Boolean(id);
