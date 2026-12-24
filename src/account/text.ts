/** One line of writing: no stray spaces, no longer than it may be. */
export const oneLine = (text: unknown, most: number): string =>
  typeof text === "string" ? [...text.normalize("NFC").replace(/\s+/gu, " ").trim()].slice(0, most).join("").trim() : "";
