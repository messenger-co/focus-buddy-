import { useCallback, useContext, useEffect, useState } from "react";
import { readSentWorks, type SentWork } from "../streak/server";
import { MyClasses } from "./classes";
import type { ShownPhoto } from "./photos";

/**
 * What the server holds of this student's photos. Null while that is not known, and for good when the
 * server has not got this part yet: then nothing on the page offers to send a photo.
 */
export function useSent(photos: readonly ShownPhoto[] | null): SentWork[] | null {
  const classes = useContext(MyClasses);
  const [sent, setSent] = useState<SentWork[] | null>(null);
  const copies = photos?.flatMap((one) => one.sent.map((copy) => copy.id)).join() ?? null;
  // Without a class and without a photo there is nothing to ask about.
  const asking = classes !== null && photos !== null && classes.length + photos.length > 0;
  const load = useCallback(() => {
    if (asking) readSentWorks(copies ? copies!.split(",") : []).then(setSent, () => {});
  }, [asking, copies]);
  useEffect(() => {
    load();
    // Whoever comes back to the page wants to know whether the teacher has looked meanwhile.
    const again = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", again);
    return () => document.removeEventListener("visibilitychange", again);
  }, [load]);
  return asking ? sent : null;
}
