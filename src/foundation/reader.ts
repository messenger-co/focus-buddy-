import { createContext, useContext } from "react";
import { cloudConfigured } from "../cloudConfig";

/** Who is reading. The site speaks to students, and says "em"; with a teacher's account it has to say something else. */
export type Reader = "student" | "teacher";
export const ReaderContext = createContext<Reader>("student");

/** Words after which "em" is not the reader but a child who is spoken about: "các em", "từng em", "360 em". */
const ABOUT = new Set(["các", "từng", "mỗi", "những", "nhiều", "trẻ", "con", "chị", "anh", "của các"]);

/** The same sentence for a teacher: "Em lưu lại rồi hỏi em" becomes "Thầy cô lưu lại rồi hỏi thầy cô", "các em" stays. */
export function addressed(text: string, reader: Reader): string {
  if (reader !== "teacher") return text;
  return text.replace(/(^|[^\p{L}])(Em|em)(?!\p{L})(?!\s+nào)/gu, (all, before: string, em: string, at: number) => {
    const last = /([\p{L}\d%]+)\s*$/u.exec(text.slice(0, at + before.length))?.[1].toLowerCase() ?? "";
    if (/\s$/.test(before) && (ABOUT.has(last) || /[\d%]$/.test(last))) return all;
    return before + (em === "Em" ? "Thầy cô" : "thầy cô");
  });
}

/** Somebody who shows the site to others, and may cut a session short or look at an answer: a teacher with students, or whoever runs it without accounts. */
export const ShowingContext = createContext(!cloudConfigured);
export const useShowing = (): boolean => useContext(ShowingContext);

/** Words a sentence the way the reader has to be spoken to. */
export function useSay(): (text: string) => string {
  const reader = useContext(ReaderContext);
  return (text) => addressed(text, reader);
}
