/*
 * The site asks everybody to sign in. Should the server of the accounts be down or switched off, that
 * would lock the whole site, so a visitor may then go on without an account until the tab is closed.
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
