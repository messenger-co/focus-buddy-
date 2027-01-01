import { ask } from "../streak/server";

/*
 * What every open page hears from the server, and what a manager may ask of it. The rules are kept
 * there (supabase/migrations/202701020001_site_and_talk.sql): a page is never believed when it says
 * that a manager is behind it.
 */
export type Call = { id: string; alias: string; body: string; at: string };
/** An invitation to a page, or the news that a manager has put this student into a class. */
export type Note = { id: string; kind: "invite" | "class"; path: string | null; title: string | null; sender: string; at: string };
export type Pulse = {
  manager: boolean;
  /** A new mark makes the page load again. */
  restart: string;
  call: Call | null;
  notes: Note[];
  /** When somebody last wrote in the discussion room. */
  talk: string | null;
};
export type Visitor = {
  visit: string;
  account: string | null;
  role: "student" | "teacher" | "guest";
  name: string | null;
  username: string | null;
  classes: string[];
  page: string;
  since: string;
  me: boolean;
};
export type Online = { people: Visitor[]; calls: Call[] };
export type ManagedClass = { id: string; name: string; teacher: string };
export type ManagedStudent = { id: string; name: string; username: string; classes: string[] };
export type School = { classes: ManagedClass[]; students: ManagedStudent[] };

export const CALL_MAX = 300;

export const pulse = (visit: string, page: string) => ask<Pulse>("fb_pulse", { p_visit: visit, p_page: page });
export const noteDone = (note: string, visit: string) => ask<void>("fb_note_done", { p_note: note, p_visit: visit });

export const readOnline = () => ask<Online>("fb_site_online");
/** `visits` empty: everybody who is there. Says how many were asked. */
export const invite = (visits: string[] | null, path: string, sender: string) =>
  ask<number>("fb_site_invite", { p_visits: visits, p_path: path, p_sender: sender });
export const restartSite = () => ask<void>("fb_site_restart");
export const callAll = (alias: string, body: string) =>
  ask<void>("fb_discussion_call", { p_channel: "chung", p_alias: alias, p_body: body });
export const endCall = (call: string) => ask<void>("fb_discussion_call_end", { p_call: call });
export const readSchool = () => ask<School>("fb_manage_classes");
export const addToClass = (id: string, students: string[]) =>
  ask<number>("fb_manage_class_add", { p_class: id, p_students: students });
export const takeFromClass = (id: string, student: string) =>
  ask<void>("fb_manage_class_remove", { p_class: id, p_student: student });
