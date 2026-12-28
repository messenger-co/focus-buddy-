import { LANDING_ROUTE } from "../foundation/firstVisit";
import { keepRole, SAMPLE_PHOTOS, SAMPLE_SERVER, type SampleRole } from "./role";
import { keepStanding } from "./stops";
import { emptySample } from "./store";

/** The pages hold what they have read, so somebody else's eyes need them to start anew. */
function openAnew(to: string): void {
  window.history.replaceState(null, "", `#${to}`);
  window.location.reload();
}

function clear(): void {
  emptySample();
  sessionStorage.removeItem(SAMPLE_SERVER);
  keepStanding(null);
  if (typeof indexedDB !== "undefined") indexedDB.deleteDatabase(SAMPLE_PHOTOS);
}

/** Starts a look round from the beginning. False when this browser keeps nothing, not even for the tab. */
export async function enterSample(role: SampleRole = "student", to = "/"): Promise<boolean> {
  try {
    const { fillSample } = await import("./fill");
    clear();
    const now = Date.now();
    fillSample("student", now);
    fillSample("teacher", now);
    keepRole(role);
  } catch {
    try {
      clear();
      keepRole(null);
    } catch {
      // Then nothing was kept either.
    }
    return false;
  }
  openAnew(to);
  return true;
}

/** The other one's screen, with all that has been done on both. */
export function switchSample(role: SampleRole, to: string): void {
  keepRole(role);
  openAnew(to);
}

/** Back to the site as it is for this browser. What was only made up is thrown away. */
export function leaveSample(to = LANDING_ROUTE): void {
  keepRole(null);
  clear();
  openAnew(to);
}
