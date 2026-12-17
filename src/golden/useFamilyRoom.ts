import { useSyncExternalStore } from "react";
import { supabase } from "../cloud";
import { createFamilyRoom, supabaseRoomTransport, type FamilyRoom, type Role } from "./familyRoom";

const rooms: Partial<Record<Role, FamilyRoom>> = {};

const storage = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

/** Family rooms need the app's Realtime server; without it the feature says so instead of pretending. */
export const familyRoomAvailable = Boolean(supabase);

/** One room per role on this device; a saved room reopens on first use after a reload. */
export function familyRoom(role: Role): FamilyRoom {
  return (rooms[role] ??= createFamilyRoom(role, supabase ? supabaseRoomTransport(supabase) : null, storage()));
}

export function useFamilyRoom(role: Role) {
  const room = familyRoom(role);
  const state = useSyncExternalStore(room.subscribe, room.getState);
  return [state, room] as const;
}

/** Tests: close and forget the rooms so each test starts clean. */
export function resetFamilyRooms() {
  for (const role of Object.keys(rooms) as Role[]) {
    rooms[role]?.leave();
    delete rooms[role];
  }
}
