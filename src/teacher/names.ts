import type { ClassMember, CodedClass } from "../streak/server";

const given = (name: string) => name.trim().split(/\s+/).pop() ?? "";

/** A Vietnamese class list goes by the given name, which comes last; then by the whole name. */
export const byName = (a: Pick<ClassMember, "name" | "username">, b: Pick<ClassMember, "name" | "username">): number =>
  given(a.name).localeCompare(given(b.name), "vi") || a.name.localeCompare(b.name, "vi") || a.username.localeCompare(b.username);

const plain = (text: string) => text.toLocaleLowerCase("vi").replace(/đ/g, "d").normalize("NFD").replace(/\p{M}/gu, "");
/** Finds "Minh Ánh" for "anh" as well: a teacher in a hurry types without marks. */
export const matches = (one: Pick<ClassMember, "name" | "username">, typed: string): boolean =>
  plain(`${one.name} ${one.username}`).includes(plain(typed.trim()));

/** "K7M 2QP": six signs are easier to copy from a blackboard in two halves. */
export const spaced = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

/** What a teacher pastes into the chat of the class: where to go, and the code. */
export const invitation = ({ name, code }: Pick<CodedClass, "name" | "code">) =>
  `Các em vào lớp ${name} trên Focus Buddy nhé:\n1. Mở ${window.location.origin}${window.location.pathname}#/ rồi đăng nhập.\n2. Gõ mã ${code} vào ô “Nhập mã lớp” ở Trang chủ.`;
