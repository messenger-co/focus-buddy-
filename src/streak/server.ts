import { AccountError } from "../account/server";
import { oneLine } from "../account/text";
import { sampleRole } from "../sample/role";

/*
 * What the app asks of the database about days, classes, letters and photos of work. The rules are
 * kept there (supabase/migrations/202612240001_streaks_and_letters.sql , 202612240002_class_works.sql
 * and 202612280001_class_lights.sql):
 * who may see what, what counts as a day, and what a name on the board has to look like.
 */

/** A letter from a teacher. `mine`: written to this student alone, not to the whole class. */
export type Letter = { id: string; from: string; class: string; body: string; at: string; mine: boolean };
export type JoinedClass = { id: string; name: string; teacher: string };
export type Listing = { name: string; class: string };

/** What a student's screen needs to know today. */
export type Day = {
  days: number;
  best: number;
  /** This visit is the first of the day. */
  fresh: boolean;
  board: Listing | null;
  classes: JoinedClass[];
  /** Not opened yet, the oldest first. */
  letters: Letter[];
};

export type Place = { place: number; name: string; class: string; days: number; me: boolean };
export type Board = { total: number; rows: Place[]; mine: { place: number; days: number } | null };

/** `works`: photos of work sent to this class. `fresh`: those the teacher has not opened yet. */
export type ClassMember = { id: string; name: string; username: string; works?: number };
export type CodedClass = { id: string; key: string; name: string; code: string; students: ClassMember[]; works?: number; fresh?: number };
export type SentLetter = { id: string; class: string; to: string | null; body: string; at: string; opened: number; readers: number };

/** A photo a student has sent. The small picture is left out when this device has the photo itself. */
export type SentWork = { id: string; class: string; name: string; teacher: string; title: string; at: string; seen: boolean; thumb: string | null };
/** A photo as its teacher sees it in the list. */
export type ClassWork = { id: string; student: string; name: string; title: string; at: string; seen: boolean; thumb: string };
export type ClassWorks = { total: number; rows: ClassWork[] };

export const LETTER_MAX = 1000;
/** Photos of work travel as text and are always JPEG: the database takes nothing else. */
export const jpegUrl = (text: string) => `data:image/jpeg;base64,${text}`;

function trouble(reason: { code?: string; message?: string }): AccountError {
  const { code = "", message = "" } = reason;
  // What the database says in words of its own is meant for the reader.
  if (code === "P0001") return new AccountError(message, undefined, code);
  if (code === "PGRST202" || code === "42883") return new AccountError("Phần này chưa mở trên máy chủ.", undefined, "closed");
  if (code === "42501" || code === "PGRST301" || code === "PGRST303") return new AccountError("Phiên đăng nhập đã hết. Bạn đăng nhập lại nhé.", undefined, "session_expired");
  if (!code || /failed to fetch|networkerror|load failed/i.test(message)) return new AccountError("Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại.", undefined, "offline");
  return new AccountError("Chưa làm được việc này. Bạn thử lại sau ít phút.", undefined, code);
}

/** The library behind the requests, brought once however many of them start together. */
let library: Promise<typeof import("../cloud")> | null = null;
export const cloud = () =>
  (library ??= import("../cloud").catch((reason: unknown) => {
    library = null;
    throw reason;
  }));

export async function ask<T>(name: string, asked: Record<string, unknown> = {}): Promise<T> {
  if (sampleRole()) return (await import("../sample/server")).sampleAnswer(name, asked) as Promise<T>;
  let answer: { data: unknown; error: { code?: string; message?: string } | null };
  try {
    const { supabase } = await cloud();
    if (!supabase) throw new AccountError("Bản này chưa nối máy chủ.", undefined, "closed");
    answer = await supabase.rpc(name, asked);
  } catch (reason) {
    throw reason instanceof AccountError ? reason : trouble({ message: reason instanceof Error ? reason.message : "" });
  }
  if (answer.error) throw trouble(answer.error);
  return answer.data as T;
}

/** Counts today and says where the student stands. Asking again on the same day changes nothing. */
export const readDay = () => ask<Day>("fb_student_day");
export const readBoard = (className: string | null) => ask<Board>("fb_board", { p_class: className });
export const leaveBoard = () => ask<void>("fb_board_leave");

/** "lớp 8 a1" and "8A1" are the same class. */
export const classLabel = (text: string): string => oneLine(text, 24).replace(/^lớp\s*/iu, "").replace(/\s+/g, "").toLocaleUpperCase("vi");

/** What is still missing in the two lines, before they are sent. The database asks for the same. */
export function listingProblem(typed: Listing): AccountError | null {
  const name = oneLine(typed.name, 60);
  if (!/^\S{1,20}(\s\S{1,20}){1,6}$/u.test(name) || name.length < 4 || name.length > 50 || /[^\p{L}\p{M}\s.'’-]/u.test(name))
    return new AccountError("Em điền đủ họ và tên thật nhé, ví dụ Nguyễn Minh Anh.", "name");
  if (!/^[6-9][A-ZĐ0-9./-]{0,7}$/u.test(classLabel(typed.class))) return new AccountError("Em điền lớp như ở trường nhé, ví dụ 8A.", "class");
  return null;
}

export async function joinBoard(typed: Listing): Promise<void> {
  const problem = listingProblem(typed);
  if (problem) throw problem;
  const { runRuleModeration } = await import("../discussion/moderation");
  if (runRuleModeration(typed.name).decision === "block") throw new AccountError("Tên này chưa dùng được. Em điền họ và tên thật nhé.", "name");
  await ask<void>("fb_board_join", { p_name: oneLine(typed.name, 60), p_class: classLabel(typed.class) });
}

export async function joinClass(code: string): Promise<JoinedClass> {
  if (!code.trim()) throw new AccountError("Em nhập mã thầy cô đưa nhé.", "class");
  try {
    return await ask<JoinedClass>("fb_class_join", { p_code: code });
  } catch (reason) {
    throw reason instanceof AccountError && reason.code === "P0001" ? new AccountError(reason.message, "class") : reason;
  }
}
export const leaveClass = (id: string) => ask<void>("fb_class_leave", { p_class: id });
export const readLetters = () => ask<Letter[]>("fb_letters_mine");
export const openedLetter = (id: string) => ask<void>("fb_letter_open", { p_letter: id });
export const sendWork = (classId: string, title: string, image: string, thumb: string) =>
  ask<string>("fb_work_send", { p_class: classId, p_title: title, p_image: image, p_thumb: thumb });
export const readSentWorks = (have: readonly string[]) => ask<SentWork[]>("fb_works_mine", { p_have: have });

/** The picture a class lights together: one light for every whole session (supabase/migrations/202612280001_class_lights.sql). */
export type ClassLights = { id: string; name: string; target: number; lit: number; mine: number; sitting: number };
/** The same class for its teacher, with those who are sitting at this moment. */
export type ClassLive = { target: number; lit: number; today: number; students: number; sitting: { name: string; since: string }[] };
/** A session begins. The server's clock decides at the end whether it was a whole one. */
export const sitDown = () => ask<void>("fb_sit");
export const standUp = (whole: boolean) => ask<number>("fb_sit_end", { p_whole: whole });
export const readLights = () => ask<ClassLights[]>("fb_lights_mine");

// Students for their own photos, teachers for those of their classes
/** The photo itself, as text. For a teacher this also marks it as seen. */
export const openWork = (id: string) => ask<string>("fb_work_open", { p_work: id });
export const removeWork = (id: string) => ask<void>("fb_work_remove", { p_work: id });

// Teachers
export const readLive = (classId: string) => ask<ClassLive>("fb_class_live", { p_class: classId });
/** `anew`: the next picture, dark again. Without it only the number changes. */
export const setGoal = (classId: string, target: number, anew: boolean) => ask<void>("fb_goal_set", { p_class: classId, p_target: target, p_anew: anew });
export const readClasses = () => ask<CodedClass[]>("fb_my_classes");
export const removeStudent = (classId: string, student: string) => ask<void>("fb_class_remove", { p_class: classId, p_student: student });
export const sendLetter = (classId: string, student: string | null, body: string) => ask<string>("fb_letter_send", { p_class: classId, p_student: student, p_body: body });
export const readSent = () => ask<SentLetter[]>("fb_letters_sent");
export const takeBack = (id: string) => ask<void>("fb_letter_take_back", { p_letter: id });
/** 24 photos at a time, the newest first; `before` is the time of the last one shown. */
export const readWorks = (classId: string, student: string | null, before: string | null) =>
  ask<ClassWorks>("fb_class_works", { p_class: classId, p_student: student, p_before: before });
