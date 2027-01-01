import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lookAgain, markCall, openLine, ring, seenCall, useLine } from "./line";

const Notices = lazy(() => import("./Notices"));

/**
 * What the site has to say on every page: a word to everybody, an invitation, a class, and that it is
 * about to load again. A 20-minute session is not disturbed: a word to everybody shows without a
 * sound, and all the rest waits until the session is over and nothing else is open.
 */
export default function SiteLine({
  page,
  account,
  session,
  free,
  onClasses,
}: {
  page: string;
  account: string | null;
  session: boolean;
  free: boolean;
  /** A class has been added: what the page knows about classes is out of date. */
  onClasses: () => void;
}) {
  const at = useRef(page);
  at.current = page;
  useEffect(() => openLine(() => at.current), []);
  useEffect(lookAgain, [page, account]);

  const now = useLine();
  const [put, setPut] = useState(seenCall);
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  // Only a word that comes in while the page is open makes a sound.
  const opened = useRef(Date.now());
  const call = now?.call && now.call.id !== put ? now.call : null;
  const quiet = useRef(session);
  quiet.current = session;
  useEffect(() => {
    if (call && !quiet.current && Date.parse(call.at) > opened.current) ring();
  }, [call?.id]);

  const mark = useRef("");
  if (now && !mark.current) mark.current = now.restart;
  const again = free && Boolean(now) && now!.restart !== mark.current;

  const notes = now?.notes.filter((one) => !done.has(one.id)) ?? [];
  const classes = notes.filter((one) => one.kind === "class").length;
  useEffect(() => {
    if (classes) onClasses();
  }, [classes]);

  // In full screen only what is inside the full-screen part can be seen.
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => {
    const find = () => setHost(document.fullscreenElement ?? document.querySelector(".app"));
    find();
    document.addEventListener("fullscreenchange", find);
    return () => document.removeEventListener("fullscreenchange", find);
  }, []);

  if (!host || !(call || again || (free && notes.length))) return null;
  return createPortal(
    <Suspense fallback={null}>
      <Notices
        call={call}
        // One thing to answer at a time.
        notes={free ? notes.slice(0, 1) : []}
        again={again}
        onCall={(id) => {
          markCall(id);
          setPut(id);
        }}
        onNote={(id) => setDone((old) => new Set(old).add(id))}
      />
    </Suspense>,
    host,
  );
}
