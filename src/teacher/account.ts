import { AccountError, ask, checkedName } from "../account/server";
import { oneLine } from "../account/text";
import { className, cleanClasses, LIMITS, teacherOf, type SchoolClass, type Teacher } from "./teacher";

/** Changes the account from what the server holds now, so that a class added on another computer is not lost. */
async function change(next: (now: Teacher) => Pick<Teacher, "name" | "school" | "classes">): Promise<void> {
  await ask(async (server) => {
    const { data, error } = await server.getUser();
    if (error) throw error;
    const now = teacherOf(data.user);
    if (!now) throw { code: "session_expired" };
    const { name, school, classes } = next(now);
    const saved = await server.updateUser({ data: { teacher: { name, school, classes: cleanClasses(classes) } } });
    if (saved.error) throw saved.error;
  });
}

export async function saveProfile(typed: { name: string; school: string }): Promise<void> {
  const name = checkedName(typed.name);
  await change((now) => ({ ...now, name, school: oneLine(typed.school, LIMITS.school) }));
}

function freeName(typed: string, others: readonly SchoolClass[]): string {
  const name = className(typed);
  if (!name) throw new AccountError("Thầy cô điền tên lớp nhé, ví dụ 8A.", "class");
  if (others.some((one) => one.name.toLocaleLowerCase("vi") === name.toLocaleLowerCase("vi")))
    throw new AccountError(`Đã có lớp ${name}.`, "class");
  return name;
}

export async function addClass(typed: string): Promise<SchoolClass> {
  const added: SchoolClass = { id: crypto.randomUUID().slice(0, 8), name: "" };
  await change((now) => {
    if (now.classes.length >= LIMITS.classes) throw new AccountError(`Mỗi tài khoản giữ được ${LIMITS.classes} lớp.`, "class");
    added.name = freeName(typed, now.classes);
    return { ...now, classes: [...now.classes, added] };
  });
  return added;
}

export async function renameClass(id: string, typed: string): Promise<void> {
  await change((now) => {
    const name = freeName(typed, now.classes.filter((one) => one.id !== id));
    return { ...now, classes: now.classes.map((one) => (one.id === id ? { id, name } : one)) };
  });
}

export async function dropClass(id: string): Promise<void> {
  await change((now) => ({ ...now, classes: now.classes.filter((one) => one.id !== id) }));
}
