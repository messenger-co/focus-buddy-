/*
 * The site opens on signing in. A student may go on as a guest instead, until the tab is closed: the
 * next visit asks again. That is also the way in while the server of the accounts is down.
 */
const KEY = "focus-buddy-without-account";

export function readPass(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function writePass(on: boolean): void {
  try {
    if (on) sessionStorage.setItem(KEY, "1");
    else sessionStorage.removeItem(KEY);
  } catch {
    /* Then the start screen asks again after a reload. */
  }
}
