/** Focus Buddy is Vietnamese-only: dates and numbers use the Vietnamese locale. */
export const locale = "vi-VN";
/** A number with a fixed count of decimals, Vietnamese style: 2,40. */
export const decimal = (n: number, digits: number) =>
  n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
/** Profiles created while the English mode existed may hold "Student" as the
 * default nickname; show the Vietnamese default instead. */
const DEFAULT_NAMES = ["Học sinh", "Student"];
/** Whether the student has given themself a nickname, or still has the one everybody starts with. */
export const hasNickname = (name: string): boolean => !DEFAULT_NAMES.includes(name.trim());
export function displayName(name: string): string {
  return DEFAULT_NAMES.includes(name.trim()) ? "Học sinh" : name;
}
/** The greeting at the top of the home page. The default nickname is a
 * placeholder, not a name, so it greets the student as "bạn" instead. */
export function greeting(name: string): string {
  return DEFAULT_NAMES.includes(name.trim()) ? "Chào bạn!" : `Chào ${name}!`;
}
