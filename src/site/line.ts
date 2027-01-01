import { useSyncExternalStore } from "react";
import { AccountError } from "../account/server";
import { cloudConfigured } from "../cloudConfig";
import { sampleRole } from "../sample/role";
import { cloud } from "../streak/server";
import { pulse, type Pulse } from "./server";

/*
 * The line between an open page and the server. The page says every 45 seconds where it is and hears
 * what there is for it. A broadcast between the browsers says no more than "ask again now", so that a
 * word to everybody arrives at once; whoever shouts it for nothing only makes the others ask, and at
 * most once in two and a half seconds.
 */
export const MANAGE_PATH = "/quan-ly";
const EVERY_MS = 45_000;
const GAP_MS = 2_500;
const ROOM = "focus-buddy-site-v1";

let heard: Pulse | null = null;
const ears = new Set<() => void>();
function hear(next: Pulse | null): void {
  // Most answers are the same as the last one: nothing is drawn again for those.
  if (JSON.stringify(next) === JSON.stringify(heard)) return;
  heard = next;
  ears.forEach((tell) => tell());
}
const listen = (tell: () => void) => {
  ears.add(tell);
  return () => ears.delete(tell);
};
/** The last answer, or null before the first and on a site without this part. */
export const useLine = (): Pulse | null => useSyncExternalStore(listen, () => heard, () => null);
/** The server says so; a page that only pretends opens doors that lead nowhere. */
export const useManager = (): boolean => useSyncExternalStore(listen, () => heard?.manager ?? false, () => false);

let visit = "";
/** This tab, for as long as it is open. */
export function visitId(): string {
  if (visit) return visit;
  try {
    visit = sessionStorage.getItem("fb-visit") ?? "";
    if (!visit) sessionStorage.setItem("fb-visit", (visit = crypto.randomUUID()));
  } catch {
    visit = crypto.randomUUID();
  }
  return visit;
}

type Line = { soon: (wait?: number) => void; tell: () => void };
let line: Line | null = null;
/** Asks again now. */
export const lookAgain = (): void => line?.soon();
/** A manager has done something: every open page asks again. */
export const tellEverybody = (): void => line?.tell();

/** Opens the line; what comes back closes it. */
export function openLine(page: () => string): () => void {
  if (!cloudConfigured || sampleRole()) return () => {};
  let closed = false;
  let timer = 0;
  let last = 0;
  let channel: { send: (message: { type: "broadcast"; event: string; payload: object }) => Promise<unknown> } | null = null;
  let hangUp = () => {};
  const connect = async () => {
    if (channel || closed) return;
    const { supabase } = await cloud();
    if (!supabase || channel || closed) return;
    const room = supabase
      .channel(ROOM, { config: { broadcast: { self: false } } })
      // Not the whole class in the same instant.
      .on("broadcast", { event: "look" }, () => soon(Math.random() * 600));
    room.subscribe();
    channel = room;
    hangUp = () => void supabase.removeChannel(room);
  };
  const close = () => {
    closed = true;
    window.clearTimeout(timer);
    window.clearInterval(often);
    document.removeEventListener("visibilitychange", seen);
    window.removeEventListener("online", seen);
    hangUp();
    line = null;
    hear(null);
  };
  const say = async () => {
    timer = 0;
    last = Date.now();
    try {
      const answer = await pulse(visitId(), page());
      if (closed) return;
      hear(answer);
      void connect().catch(() => {});
    } catch (reason) {
      // A server without this part is not asked again. Without a network the next round tries.
      if (reason instanceof AccountError && reason.code === "closed") close();
    }
  };
  const soon = (wait = 0) => {
    if (closed || timer) return;
    timer = window.setTimeout(() => void say(), Math.max(wait, last + GAP_MS - Date.now(), 0));
  };
  const seen = () => document.visibilityState === "visible" && soon();
  const often = window.setInterval(soon, EVERY_MS);
  document.addEventListener("visibilitychange", seen);
  window.addEventListener("online", seen);
  line = {
    soon,
    tell: () => {
      soon();
      void channel?.send({ type: "broadcast", event: "look", payload: {} }).catch(() => {});
    },
  };
  // The page comes first.
  soon(1200);
  return close;
}

const SEEN_KEY = "focus-buddy-discussion-call-v1";
export const seenCall = (): string => {
  try {
    return localStorage.getItem(SEEN_KEY) ?? "";
  } catch {
    return "";
  }
};
export function markCall(id: string): void {
  try {
    localStorage.setItem(SEEN_KEY, id);
  } catch {
    /* It shows once more on the next visit. */
  }
}

/** Two short notes. Silent where the browser does not allow a sound yet. */
export function ring(): void {
  try {
    const audio = new AudioContext();
    if (audio.state !== "running") return void audio.close();
    for (const [i, pitch] of [660, 880].entries()) {
      const note = audio.createOscillator();
      const loud = audio.createGain();
      const at = audio.currentTime + i * 0.18;
      note.frequency.value = pitch;
      loud.gain.setValueAtTime(0.12, at);
      loud.gain.exponentialRampToValueAtTime(0.001, at + 0.34);
      note.connect(loud).connect(audio.destination);
      note.start(at);
      note.stop(at + 0.36);
    }
    window.setTimeout(() => void audio.close(), 900);
  } catch {
    /* No sound here. */
  }
}
