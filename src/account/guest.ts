import { createContext } from "react";

/**
 * To the start screen, for a student who is looking round as a guest. Null for everybody with an
 * account, and where the site has no accounts at all. What needs an account (a class, the board, a
 * photo for the teacher) offers this way instead.
 */
export const GuestDoor = createContext<(() => void) | null>(null);
