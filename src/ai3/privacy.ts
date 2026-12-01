/** Spots contact details a student is about to send to the AI service. */
const EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
// Vietnamese mobile/landline numbers, with or without +84 and separators.
const PHONE = /(?:\+?84|\b0)(?:[\s.-]?\d){9,10}\b/;

export type PersonalInfo = "email" | "phone";

export function findPersonalInfo(text: string): PersonalInfo | null {
  if (EMAIL.test(text)) return "email";
  if (PHONE.test(text)) return "phone";
  return null;
}
