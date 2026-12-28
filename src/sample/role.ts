import type { User } from "@supabase/supabase-js";
import type { SchoolClass } from "../teacher/teacher";

/*
 * A look round with made-up data, for judges and visitors: the site as a student has it after seven
 * weeks, or as a teacher has it with a class. Nobody has to make an account for it, and once it is
 * open it needs no network. While it is on, this tab keeps everything in a store of its own (store.ts),
 * so it never mixes with what a real person has saved in this browser.
 */
export type SampleRole = "student" | "teacher";

/** A link to this page opens the look round for anybody, with or without an account. */
export const SAMPLE_PATH = "/xem-thu";
/** Kept with the tab: closing it ends the look round. */
const ROLE = "focus-buddy-sample-role";
/** What the made-up server knows by now (server.ts), kept with the tab too. */
export const SAMPLE_SERVER = "focus-buddy-sample-server";
/** Photos taken during a look round lie apart from real ones (src/work/photos.ts). */
export const SAMPLE_PHOTOS = "focus-buddy-work-sample";
export const SAMPLE_IDS: Record<SampleRole, string> = { student: "mau-hoc-sinh", teacher: "mau-thay-co" };

/** Whether this tab shows made-up data, and through whose eyes. */
export function sampleRole(): SampleRole | null {
  try {
    const kept = sessionStorage.getItem(ROLE);
    return kept === "student" || kept === "teacher" ? kept : null;
  } catch {
    return null;
  }
}
export function keepRole(role: SampleRole | null): void {
  if (role) sessionStorage.setItem(ROLE, role);
  else sessionStorage.removeItem(ROLE);
}

/** Codes that begin like this belong to nobody. A real one never does, and no real class takes one in. */
export const SAMPLE_CODE = "FB-MAU";

export const STUDENT_NAME = "Nguyễn Minh Anh";
export const TEACHER_NAME = "Phạm Thu Hà";
export const CLASSES: readonly SchoolClass[] = [
  { id: "mau8a000", name: "8A" },
  { id: "mau9b000", name: "9B" },
];

/** The account the pages see. It exists nowhere else. */
export function sampleUser(role: SampleRole): User {
  const student = role === "student";
  return {
    id: SAMPLE_IDS[role],
    aud: "authenticated",
    app_metadata: {},
    created_at: "2026-09-01T00:00:00Z",
    is_anonymous: false,
    email: student ? "minhanh8a@hocsinh.focus-buddy.invalid" : "thay-co@focus-buddy.invalid",
    user_metadata: student ? { student: { name: STUDENT_NAME } } : { teacher: { name: TEACHER_NAME, school: "Trường mẫu", classes: CLASSES } },
  };
}
