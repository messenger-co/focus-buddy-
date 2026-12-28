import { TOO_MANY } from "./inTurn";
import { sampleRole } from "../sample/role";
import { authRedirectUrl, cloudAddress, cloudConfigured } from "../cloudConfig";
import { LIMITS } from "../teacher/teacher";
import { cleanUsername, isStudentAddress, studentAddress, STUDENT_LIMITS } from "./student";
import { oneLine } from "./text";

/*
 * Everything the app asks of the sign-in server (Supabase Auth). An account keeps a name and, for a
 * teacher, the names of the classes. It gives no right a guest does not have.
 */

export type Role = "student" | "teacher";
export type Field = "username" | "name" | "email" | "password" | "current" | "class";

/** A problem in plain words, and the field it belongs to when there is one. */
export class AccountError extends Error {
  readonly field?: Field;
  readonly code?: string;
  constructor(message: string, field?: Field, code?: string) {
    super(message);
    this.name = "AccountError";
    this.field = field;
    this.code = code;
  }
}

const CLOSED = "Trang chưa mở tài khoản.";
/** How each of the two is spoken to. */
const WHO: Record<Role, string> = { student: "Em", teacher: "Thầy cô" };

/** What the server answered, by its error code: https://supabase.com/docs/guides/auth/debugging/error-codes */
function answers(role: Role): Record<string, readonly [message: string, field?: Field]> {
  const student = role === "student";
  const who = WHO[role];
  const id = student ? "username" : "email";
  const taken = student ? "Tên đăng nhập này đã có người dùng. Em chọn tên khác nhé." : "Email này đã có tài khoản. Thầy cô chọn Đăng nhập nhé.";
  const unfit = student ? "Tên đăng nhập này chưa dùng được. Em chọn tên khác nhé." : "Email này chưa dùng được. Thầy cô kiểm tra lại nhé.";
  const tooMany = `Có quá nhiều lượt thử cùng lúc. ${who} đợi vài phút rồi thử lại.`;
  const ended = `Phiên đăng nhập đã hết. ${who} đăng nhập lại nhé.`;
  return {
    email_provider_disabled: [CLOSED],
    signup_disabled: [CLOSED],
    user_already_exists: [taken, id],
    email_exists: [taken, id],
    email_address_invalid: [unfit, id],
    validation_failed: [unfit, id],
    email_address_not_authorized: ["Trang chưa gửi được thư xác nhận tới email này. Thầy cô báo người phụ trách trang nhé.", id],
    invalid_credentials: [student ? "Tên đăng nhập hoặc mật khẩu chưa đúng." : "Email hoặc mật khẩu chưa đúng.", "password"],
    email_not_confirmed: [
      student
        ? "Tài khoản này chưa dùng được. Em báo thầy cô phụ trách trang nhé."
        : "Email này chưa được xác nhận. Thầy cô mở thư xác nhận trong hộp thư, rồi đăng nhập lại.",
    ],
    weak_password: [`Mật khẩu này dễ đoán. ${who} chọn mật khẩu dài hơn nhé.`, "password"],
    same_password: ["Mật khẩu mới phải khác mật khẩu đang dùng.", "password"],
    over_request_rate_limit: [tooMany],
    over_email_send_rate_limit: [tooMany],
    user_banned: [`Tài khoản này đang bị khóa. ${who} báo người phụ trách trang nhé.`],
    session_expired: [ended],
    session_not_found: [ended],
    refresh_token_not_found: [ended],
  };
}

export function accountError(reason: unknown, role: Role = "teacher"): AccountError {
  if (reason instanceof AccountError) return reason;
  const { code, name, status, message } = (reason ?? {}) as { code?: string; name?: string; status?: number; message?: string };
  const known = answers(role);
  if (code && known[code]) return new AccountError(known[code][0], known[code][1], code);
  if (name === "AuthSessionMissingError") return new AccountError(known.session_expired[0], undefined, "session_expired");
  if (name === "AuthRetryableFetchError" || status === 0 || /failed to fetch|networkerror|load failed/i.test(message ?? ""))
    return new AccountError(`Không kết nối được máy chủ. ${WHO[role]} kiểm tra mạng rồi thử lại.`, undefined, "offline");
  if (status === 429) return new AccountError(known.over_request_rate_limit[0], undefined, code ?? TOO_MANY);
  return new AccountError(`Chưa làm được việc này. ${WHO[role]} thử lại sau ít phút.`, undefined, code);
}

// ---------------------------------------------------------------------------
// What is typed, before it is sent

export const cleanEmail = (text: string): string => text.trim().toLowerCase();

const EASY = /^(?:(.)\1+|0?12345678(?:90?)?|87654321|password\d*|matkhau\d*|qwerty\w*)$/i;

/** Says what a new password still lacks; the server has its own rules on top. `id` is the username or e-mail address it goes with. */
export function passwordProblem(password: string, id = "", role: Role = "teacher"): string | null {
  if ([...password].length < 8) return "Mật khẩu cần ít nhất 8 ký tự.";
  // The server reads no further than 72 bytes.
  if (new TextEncoder().encode(password).length > 72) return `Mật khẩu dài quá. ${WHO[role]} rút ngắn lại nhé.`;
  const own = cleanEmail(id);
  const low = password.toLowerCase();
  if (EASY.test(password) || (own && (low === own || low === own.split("@")[0]))) return `Mật khẩu này dễ đoán. ${WHO[role]} chọn mật khẩu khác nhé.`;
  return null;
}

function checkedEmail(text: string): string {
  const email = cleanEmail(text);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || isStudentAddress(email))
    throw new AccountError("Email cần có dạng ten@truong.edu.vn.", "email");
  return email;
}
function checkedUsername(text: string): string {
  if (text.includes("@")) throw new AccountError("Đây là email. Thầy cô chọn mục “Thầy cô” ở trên nhé.", "username");
  const username = cleanUsername(text);
  if (!username) throw new AccountError("Em điền tên đăng nhập nhé.", "username");
  if (username.length < 3) throw new AccountError("Tên đăng nhập cần ít nhất 3 chữ hoặc số.", "username");
  return username;
}
function checkedPassword(password: string, id: string, role: Role): string {
  const problem = passwordProblem(password, id, role);
  if (problem) throw new AccountError(problem, "password");
  return password;
}
export function checkedName(text: string, role: Role = "teacher"): string {
  const student = role === "student";
  const name = oneLine(text, student ? STUDENT_LIMITS.name : LIMITS.name);
  if (!name) throw new AccountError(student ? "Em điền tên của em nhé." : "Thầy cô điền họ và tên nhé.", "name");
  return name;
}

// ---------------------------------------------------------------------------
// The server

/** The library behind the accounts is large, so it comes only when it is needed. */
async function auth() {
  const { supabase } = await import("../cloud");
  if (!supabase) throw new AccountError(CLOSED, undefined, "signup_disabled");
  return supabase.auth;
}

/** Runs one request and turns whatever goes wrong into plain words. */
export async function ask<T>(request: (server: Awaited<ReturnType<typeof auth>>) => Promise<T>, role: Role = "teacher"): Promise<T> {
  if (sampleRole()) throw new AccountError("Đây là tài khoản mẫu nên phần này không đổi được.");
  try {
    return await request(await auth());
  } catch (reason) {
    throw accountError(reason, role);
  }
}

export type Gate = { signIn: boolean; signUp: boolean };
const PATIENCE_MS = 8000;

/**
 * Whether the server takes accounts at all. The owner of the site switches that on, so the start
 * screen asks before somebody fills in a form for nothing. Null when the server cannot be reached.
 */
export async function readGate(signal?: AbortSignal): Promise<Gate | null> {
  if (!cloudConfigured) return { signIn: false, signUp: false };
  const asking = new AbortController();
  const stop = () => asking.abort();
  const late = window.setTimeout(stop, PATIENCE_MS);
  signal?.addEventListener("abort", stop, { once: true });
  try {
    const answer = await fetch(`${cloudAddress.url.replace(/\/+$/, "")}/auth/v1/settings`, {
      headers: { apikey: cloudAddress.publishableKey },
      cache: "no-store",
      signal: asking.signal,
    });
    if (!answer.ok) return null;
    const settings = (await answer.json()) as { external?: { email?: unknown }; disable_signup?: unknown };
    if (typeof settings.external?.email !== "boolean") return null;
    const open = settings.external.email;
    return { signIn: open, signUp: open && settings.disable_signup !== true };
  } catch {
    return null;
  } finally {
    window.clearTimeout(late);
    signal?.removeEventListener("abort", stop);
  }
}

/** Makes the account of a student, who is then signed in at once. */
export async function signUpStudent(typed: { username: string; name: string; password: string }): Promise<void> {
  const username = checkedUsername(typed.username);
  const name = checkedName(typed.name, "student");
  const password = checkedPassword(typed.password, username, "student");
  await ask(async (server) => {
    const { data, error } = await server.signUp({ email: studentAddress(username), password, options: { data: { student: { name } } } });
    if (error) throw error;
    if (data.user?.identities?.length === 0) throw { code: "user_already_exists" };
    // Nothing can be mailed to a student, so a server that wants an address confirmed cannot take one in.
    if (!data.session) throw { code: "email_not_confirmed" };
  }, "student");
}

export async function signInStudent(typed: { username: string; password: string }): Promise<void> {
  const username = checkedUsername(typed.username);
  if (!typed.password) throw new AccountError("Em điền mật khẩu nhé.", "password");
  await ask(async (server) => {
    const { error } = await server.signInWithPassword({ email: studentAddress(username), password: typed.password });
    if (error) throw error;
  }, "student");
}

/** Makes the account of a teacher. "in": signed in at once. "confirm": the server first wants the address confirmed by mail. */
export async function signUpTeacher(typed: { email: string; password: string }): Promise<"in" | "confirm"> {
  const email = checkedEmail(typed.email);
  const password = checkedPassword(typed.password, email, "teacher");
  return ask(async (server) => {
    const { data, error } = await server.signUp({
      email,
      password,
      options: { data: { teacher: { name: "", school: "", classes: [] } }, emailRedirectTo: authRedirectUrl() },
    });
    if (error) throw error;
    // Where addresses are confirmed by mail, the server does not say outright that one is taken: it sends back a user without identities.
    if (data.user?.identities?.length === 0) throw { code: "user_already_exists" };
    return data.session ? "in" : "confirm";
  });
}

export async function signInTeacher(typed: { email: string; password: string }): Promise<void> {
  const email = checkedEmail(typed.email);
  if (!typed.password) throw new AccountError("Thầy cô điền mật khẩu nhé.", "password");
  await ask(async (server) => {
    const { error } = await server.signInWithPassword({ email, password: typed.password });
    if (error) throw error;
  });
}

/** A class that was added on another computer shows up at once, not when this session next renews itself. Without a network nothing changes. */
export async function freshenAccount(): Promise<void> {
  try {
    await (await auth()).refreshSession();
  } catch {
    /* The page goes on with what it knows. */
  }
}

/** Asks for the password in use first: a computer left open at school must not be enough to take the account over. */
export async function changePassword(typed: { email: string; current: string; password: string }, role: Role = "teacher"): Promise<void> {
  if (!typed.current) throw new AccountError(`${WHO[role]} điền mật khẩu đang dùng nhé.`, "current");
  const password = checkedPassword(typed.password, typed.email, role);
  if (password === typed.current) throw accountError({ code: "same_password" }, role);
  await ask(async (server) => {
    const proof = await server.signInWithPassword({ email: typed.email, password: typed.current });
    if (proof.error)
      throw proof.error.code === "invalid_credentials" ? new AccountError("Mật khẩu đang dùng chưa đúng.", "current", proof.error.code) : proof.error;
    const { error } = await server.updateUser({ password });
    if (error) throw error;
  }, role);
}
