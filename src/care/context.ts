import { createContext } from "react";

export type CareOf = {
  /** What the student calls Buddy. */
  name: string;
  /** When each whole session ended, oldest first. */
  ends: readonly number[];
};
/** What the care of Buddy needs to know about the student. */
export const CareContext = createContext<CareOf>({ name: "Buddy", ends: [] });
