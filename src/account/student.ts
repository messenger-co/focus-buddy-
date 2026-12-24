import type { User } from "@supabase/supabase-js";
import { oneLine } from "./text";

/**
 * Students have no e-mail address here, and the sign-in server knows people by nothing else. So a
 * username becomes an address in a domain that can never exist on the internet (RFC 2606): no mail
 * to it will ever reach a stranger. Another ending would lock out every student who has an account.
 */
const STUDENT_HOST = "hocsinh.focus-buddy.invalid";

/** All the server holds about a student, besides the password it keeps scrambled. */
export type Student = { id: string; username: string; name: string };

export const STUDENT_LIMITS = { username: 20, name: 40 } as const;

/** "Minh Anh 8A" becomes "minhanh8a": letters and digits that every keyboard has. */
export const cleanUsername = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("đ", "d")
    .replace(/[^a-z0-9._-]/g, "")
    .replace(/([._-])[._-]+/g, "$1")
    .replace(/^[._-]/, "")
    .slice(0, STUDENT_LIMITS.username)
    .replace(/[._-]$/, "");

export const studentAddress = (username: string): string => `${username}@${STUDENT_HOST}`;

export const isStudentAddress = (email: string): boolean => email.toLowerCase().endsWith(`@${STUDENT_HOST}`);

/** The student behind a session. Guests and teachers are none. */
export function studentOf(user: Pick<User, "id" | "email" | "is_anonymous" | "user_metadata"> | null | undefined): Student | null {
  if (!user?.email || user.is_anonymous || !isStudentAddress(user.email)) return null;
  const username = user.email.split("@")[0];
  const saved = (user.user_metadata as { student?: { name?: unknown } } | undefined)?.student;
  return { id: user.id, username, name: oneLine(saved?.name, STUDENT_LIMITS.name) || username };
}
