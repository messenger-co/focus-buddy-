const key = "focus-buddy-language";
function read() {
  try {
    return localStorage.getItem(key) === "en" ? "en" : "vi";
  } catch {
    return "vi";
  }
}
export const language = read();
export const english = language === "en";
export const locale = english ? "en-GB" : "vi-VN";
document.documentElement.lang = language;
/** Pick the text for the current language (for new code; older code uses
 * the build-time table in tooling/en.json). */
export const tr = (vi: string, en: string) => (english ? en : vi);
/** A number with a fixed count of decimals in the current language: 2,40 in Vietnamese, 2.40 in English. */
export const decimal = (n: number, digits: number) =>
  n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
/** The default nickname is saved in whichever language was active when the
 * profile was created; show it in the current language instead. */
const DEFAULT_NAMES = ["Học sinh", "Student"];
export function displayName(name: string): string {
  return DEFAULT_NAMES.includes(name.trim())
    ? english
      ? "Student"
      : "Học sinh"
    : name;
}
/** The greeting at the top of the home page. The default nickname is a
 * placeholder, not a name, so it greets the student as "bạn" instead. */
export function greeting(name: string): string {
  return DEFAULT_NAMES.includes(name.trim())
    ? tr("Chào bạn,", "Hello there,")
    : tr(`Chào ${name},`, `Hello ${name},`);
}
export function switchLanguage(next: "vi" | "en") {
  try {
    localStorage.setItem(key, next);
  } catch {
    return;
  }
  window.location.reload();
}
