const KEY = "focus-buddy-answer-shown";

/** True once for every session, for as long as the tab is open: a reload in the break does not open its answer again. */
export function firstLook(session: string): boolean {
  try {
    if (sessionStorage.getItem(KEY) === session) return false;
    sessionStorage.setItem(KEY, session);
  } catch {
    /* Without storage it may come up once more. */
  }
  return true;
}
