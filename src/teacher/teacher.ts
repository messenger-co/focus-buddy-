import type { User } from "@supabase/supabase-js";

/** The teachers' page: make an account, sign in, keep the list of classes. */
export const TEACHER_PATH = "/thay-co";

export type SchoolClass = { id: string; name: string };

/**
 * All the server holds about a teacher. What students hand in stays on the computer that read it.
 * Anyone may type these words into an account, so nothing in the app or on the server may ever
 * be opened because of them.
 */
export type Teacher = { id: string; email: string; name: string; school: string; classes: SchoolClass[] };

export const LIMITS = { name: 60, school: 80, className: 20, classes: 12 } as const;

/** One line of writing: no stray spaces, no longer than it may be. */
export const oneLine = (text: unknown, most: number): string =>
  typeof text === "string" ? [...text.normalize("NFC").replace(/\s+/gu, " ").trim()].slice(0, most).join("").trim() : "";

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

/** The teacher behind a session; a guest of the discussion room is none. */
export function teacherOf(user: Pick<User, "id" | "email" | "is_anonymous" | "user_metadata"> | null | undefined): Teacher | null {
  if (!user?.email || user.is_anonymous) return null;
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
export const initialOf = ({ name, email }: Pick<Teacher, "name" | "email">): string =>
  ([...(name.split(" ").pop() || email)][0] ?? "").toLocaleUpperCase("vi");
