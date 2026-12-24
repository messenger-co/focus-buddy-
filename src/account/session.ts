import type { User } from "@supabase/supabase-js";
import { SESSION_KEY } from "../cloudConfig";
import { APP_KEY } from "../foundation/firstVisit";

/** Somebody with an account. A guest of the discussion room is nobody. */
export const realUser = (user: User | null | undefined): User | null => (user?.email && !user.is_anonymous ? user : null);

/**
 * Who is signed in on this device, read straight from the browser. It is known at the first paint,
 * and also without a network, when a session that has run out cannot be renewed.
 */
export function storedUser(): User | null {
  if (!SESSION_KEY) return null;
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null") as { user?: User } | null;
    return typeof saved?.user?.id === "string" ? realUser(saved.user) : null;
  } catch {
    return null;
  }
}

/** Signs out on this device alone, for when the server cannot be told. */
export function forgetSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* Without storage nothing was kept. */
  }
}

/** The pages hold what they have read, so another account needs them to start from nothing. */
export function startAnew(): void {
  try {
    // Hints this tab has already shown to the one before.
    for (const key of Object.keys(sessionStorage)) if (key.startsWith("fb-")) sessionStorage.removeItem(key);
    // The next one's things lie here now. This page saves once more as it goes, and that is not to land among them.
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (!APP_KEY.test(key)) write.call(this, key, value);
    };
  } catch {
    /* Then a hint is not shown again. */
  }
  window.location.reload();
}
