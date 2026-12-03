/**
 * First visit: someone opening Focus Buddy for the first time lands on the
 * project introduction instead of the student home page. Returning visitors,
 * and anyone who opens a direct link to a page, are left where they are.
 */
export const VISITED_KEY = "focus-buddy-visited-v1";
export const LANDING_ROUTE = "/gioi-thieu-du-an";

/** Keys the app already writes; any of them means this browser has used the app before. */
const APP_KEY = /^(focus-buddy|fb3?-|buddy)/;

/**
 * Reads and records the visit. True only for a browser that has neither the
 * visit mark nor any saved app data. Storage errors (private mode, blocked
 * storage) count as "not first", so nobody is redirected by accident.
 */
export function takeFirstVisit(storage: Storage = window.localStorage): boolean {
  try {
    if (storage.getItem(VISITED_KEY)) return false;
    let returning = false;
    for (let i = 0; i < storage.length; i++) {
      if (APP_KEY.test(storage.key(i) ?? "")) {
        returning = true;
        break;
      }
    }
    storage.setItem(VISITED_KEY, "1");
    return !returning;
  } catch {
    return false;
  }
}

/** The hash route a first visit should start on, or null to stay put. */
export function landingHash(hash: string, firstVisit: boolean): string | null {
  const atHome = hash === "" || hash === "#" || hash === "#/";
  return firstVisit && atHome ? `#${LANDING_ROUTE}` : null;
}
