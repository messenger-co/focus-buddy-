import { useContext } from "react";
import { ReaderContext, useShowing } from "../foundation/reader";
import { SessionsContext, useHall } from "./doors";

/** The doors as they stand for whoever is reading. A teacher with students finds them all open. */
export function useDoors() {
  const showing = useShowing();
  const teaching = useContext(ReaderContext) === "teacher" && showing;
  return { ...useHall(useContext(SessionsContext), teaching), teaching };
}
