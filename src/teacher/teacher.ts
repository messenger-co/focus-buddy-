import type { User } from "@supabase/supabase-js";
import { isStudentAddress } from "../account/student";
import { oneLine } from "../account/text";

/** The teachers' page: make an account, sign in, keep the list of classes. */
export const TEACHER_PATH = "/thay-co";
/** The open register of a class, on that page. */
export const REGISTER_ID = "so-lop";
/** What a register opens to: its students, the photos they sent, the letters, the results read from their codes. */
export const PAGES = ["hoc-sinh", "cung-ngoi", "bai-lam", "thu", "ket-qua"] as const;
export type Page = (typeof PAGES)[number];
/** The name under which the address keeps the open page; the class is kept under CLASS_PARAM (openClass.ts). */
export const PAGE_PARAM = "xem";
/** Where a teacher writes a letter, whichever class is open. */
export const WRITE_PATH = `${TEACHER_PATH}?${PAGE_PARAM}=thu`;

export type SchoolClass = { id: string; name: string };

/**
 * All the server holds about a teacher. What students hand in stays on the computer that read it.
 * Anyone may type these words into an account, so nothing in the app or on the server may ever
 * be opened because of them.
 */
export type Teacher = { id: string; email: string; name: string; school: string; classes: SchoolClass[] };

export const LIMITS = { name: 60, school: 80, className: 20, classes: 12 } as const;

/** "Lớp 8A", "lớp 8a" and "8A" are the same class: the pages write the word "Lớp" themselves. */
export const className = (text: unknown): string => oneLine(text, LIMITS.className + 4).replace(/^lớp\s+/iu, "").slice(0, LIMITS.className).trim();

export const CLASS_ID = /^[a-z0-9]{8}$/;

export function cleanClasses(raw: unknown): SchoolClass[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  return raw
    .flatMap((row: Partial<SchoolClass> | null) => {
      const id = typeof row?.id === "string" && CLASS_ID.test(row.id) ? row.id : "";
      const name = className(row?.name);
      if (!id || !name || seen.has(id)) return [];
      seen.add(id);
      return [{ id, name }];
    })
    .slice(0, LIMITS.classes);
}

/** The teacher behind a session. Guests and students are none. */
export function teacherOf(user: Pick<User, "id" | "email" | "is_anonymous" | "user_metadata"> | null | undefined): Teacher | null {
  if (!user?.email || user.is_anonymous || isStudentAddress(user.email)) return null;
  const saved = (user.user_metadata as { teacher?: { name?: unknown; school?: unknown; classes?: unknown } } | undefined)?.teacher;
  return {
    id: user.id,
    email: user.email,
    name: oneLine(saved?.name, LIMITS.name),
    school: oneLine(saved?.school, LIMITS.school),
    classes: cleanClasses(saved?.classes),
  };
}

/** The letter on the account button: a Vietnamese given name comes last. */
export const initialOf = (name: string, otherwise: string): string =>
  ([...(name.split(" ").pop() || otherwise)][0] ?? "").toLocaleUpperCase("vi");
