import { APP_KEY, VISITED_KEY } from "../foundation/firstVisit";
import type { Role } from "./server";

/*
 * One computer, several students. What a student saves lies in this browser under plain names, and
 * every page reads it there. When another account signs in, all of it is put away under the account
 * it belongs to, and what the newcomer had saved is laid out. Nothing is ever thrown away here, and
 * nothing leaves the device.
 */
export const OWNER_KEY = "focus-buddy-account-v1";
const SHELF = "focus-buddy-shelf-v1/";
/** What belongs to the device and not to a person. */
const DEVICE: readonly string[] = [OWNER_KEY, VISITED_KEY, "focus-buddy-dev"];

/** Whose things are laid out in this browser. */
export type Owner = { id: string; role: Role | "guest" };
/** A student without an account. All guests of one browser share what they save in it. */
export const GUEST: Owner = { id: "khach", role: "guest" };

const shelfOf = (id: string) => `${SHELF}${id}/`;
const isPersonal = (key: string) => APP_KEY.test(key) && !key.startsWith(SHELF) && !DEVICE.includes(key);
const keysOf = (storage: Storage) => Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((key) => key !== null);

export function readOwner(storage: Storage = localStorage): Owner | null {
  try {
    const saved = JSON.parse(storage.getItem(OWNER_KEY) ?? "null") as Partial<Owner> | null;
    if (typeof saved?.id !== "string" || !saved.id) return null;
    return { id: saved.id, role: saved.role === "teacher" || saved.role === "guest" ? saved.role : "student" };
  } catch {
    return null;
  }
}

/** Moves one value; false when there is no room for it. Where both copies do not fit at once, the old one goes first. */
function move(storage: Storage, from: string, to: string): boolean {
  const value = storage.getItem(from);
  if (value === null) return true;
  try {
    storage.setItem(to, value);
  } catch {
    storage.removeItem(from);
    try {
      storage.setItem(to, value);
      return true;
    } catch {
      storage.setItem(from, value);
      return false;
    }
  }
  storage.removeItem(from);
  return true;
}

/** What lies here may be looked at without an account: it belongs to guests, or to nobody yet. */
export const openToGuests = (storage: Storage = localStorage): boolean => (readOwner(storage)?.role ?? "guest") === "guest";

/** What only work of one's own leaves behind; opening pages writes a good deal more. */
export function guestHasWork(storage: Storage = localStorage): boolean {
  if (readOwner(storage)?.role !== "guest") return false;
  const read = (key: string) => {
    try {
      return JSON.parse(storage.getItem(key) ?? "null") as { focus_sessions?: unknown[]; consent?: { granted?: boolean } } | null;
    } catch {
      return null;
    }
  };
  return Boolean(read("focus-buddy-demo-v2")?.focus_sessions?.length || read("focus-buddy-research-v1")?.consent?.granted || storage.getItem("focus-buddy-letters-v1"));
}

let bringing = false;
/** Makes an account. With `on`, what this person did here as a guest becomes the account's instead of staying with the guests. */
export async function bringAlong(on: boolean, make: () => Promise<void>): Promise<void> {
  bringing = on;
  try {
    await make();
  } finally {
    bringing = false;
  }
}

/**
 * Lays out what one account has saved in this browser. "changed": other things lay here before, so
 * the pages have to be read anew. "kept": what lay here has become this account's. "full": there was
 * no room to put things away; all is as it was, and this account cannot be opened here.
 *
 * Every step can be repeated: a browser that is closed halfway goes on the next time.
 */
export function layOut(who: Owner, storage: Storage = localStorage): "same" | "kept" | "changed" | "full" {
  try {
    const owner = readOwner(storage);
    // What was saved before anybody had a name here goes to whoever comes first, a guest included.
    const kept = !owner || (bringing && owner.id === GUEST.id && who.role === "student");
    let changed = false;
    if (owner && owner.id !== who.id && !kept) {
      const away: string[] = [];
      for (const key of keysOf(storage).filter(isPersonal)) {
        if (move(storage, key, shelfOf(owner.id) + key)) away.push(key);
        else {
          for (const back of away) move(storage, shelfOf(owner.id) + back, back);
          return "full";
        }
      }
      changed = away.length > 0;
    }
    storage.setItem(OWNER_KEY, JSON.stringify(who));
    const own = shelfOf(who.id);
    for (const key of keysOf(storage).filter((one) => one.startsWith(own))) changed = move(storage, key, key.slice(own.length)) || changed;
    return changed ? "changed" : kept ? "kept" : "same";
  } catch {
    // Where the browser keeps nothing, nothing can get mixed up either.
    return "same";
  }
}
