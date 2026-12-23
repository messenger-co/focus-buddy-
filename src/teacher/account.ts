import { authRedirectUrl, cloudAddress, cloudConfigured } from "../cloudConfig";
import { className, cleanClasses, LIMITS, oneLine, teacherOf, type SchoolClass, type Teacher } from "./teacher";

/*
 * Everything the teachers' page asks of the sign-in server (Supabase Auth). The account keeps a
 * name, a school and the names of the classes, and gives no right a guest does not have.
 */

export type Field = "name" | "email" | "password" | "current" | "class";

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

const CLOSED = "Trang chưa mở tài khoản cho thầy cô.";
const TOO_MANY = "Có quá nhiều lượt thử. Thầy cô đợi vài phút rồi thử lại.";

/** What the server answered, by its error code: https://supabase.com/docs/guides/auth/debugging/error-codes */
const ANSWERS: Record<string, readonly [message: string, field?: Field]> = {
  email_provider_disabled: [CLOSED],
  signup_disabled: [CLOSED],
  user_already_exists: ["Email này đã có tài khoản. Thầy cô chọn Đăng nhập nhé.", "email"],
  email_exists: ["Email này đã có tài khoản. Thầy cô chọn Đăng nhập nhé.", "email"],
  email_address_invalid: ["Email này chưa dùng được. Thầy cô kiểm tra lại nhé.", "email"],
  validation_failed: ["Email này chưa dùng được. Thầy cô kiểm tra lại nhé.", "email"],
  email_address_not_authorized: ["Trang chưa gửi được thư xác nhận tới email này. Thầy cô báo người phụ trách trang nhé.", "email"],
  invalid_credentials: ["Email hoặc mật khẩu chưa đúng.", "password"],
  email_not_confirmed: ["Email này chưa được xác nhận. Thầy cô mở thư xác nhận trong hộp thư, rồi đăng nhập lại."],
  weak_password: ["Mật khẩu này dễ đoán. Thầy cô chọn mật khẩu dài hơn nhé.", "password"],
  same_password: ["Mật khẩu mới phải khác mật khẩu đang dùng.", "password"],
  over_request_rate_limit: [TOO_MANY],
  over_email_send_rate_limit: [TOO_MANY],
  user_banned: ["Tài khoản này đang bị khóa. Thầy cô báo người phụ trách trang nhé."],
  session_expired: ["Phiên đăng nhập đã hết. Thầy cô đăng nhập lại nhé."],
  session_not_found: ["Phiên đăng nhập đã hết. Thầy cô đăng nhập lại nhé."],
  refresh_token_not_found: ["Phiên đăng nhập đã hết. Thầy cô đăng nhập lại nhé."],
};

export function accountError(reason: unknown): AccountError {
  if (reason instanceof AccountError) return reason;
  const { code, name, status, message } = (reason ?? {}) as { code?: string; name?: string; status?: number; message?: string };
  const known = code ? ANSWERS[code] : undefined;
  if (known) return new AccountError(known[0], known[1], code);
  if (name === "AuthSessionMissingError") return new AccountError(ANSWERS.session_expired[0], undefined, "session_expired");
  if (name === "AuthRetryableFetchError" || status === 0 || /failed to fetch|networkerror|load failed/i.test(message ?? ""))
    return new AccountError("Không kết nối được máy chủ. Thầy cô kiểm tra mạng rồi thử lại.", undefined, "offline");
  if (status === 429) return new AccountError(TOO_MANY, undefined, code);
  return new AccountError("Chưa làm được việc này. Thầy cô thử lại sau ít phút.", undefined, code);
}

// ---------------------------------------------------------------------------
// What is typed, before it is sent

export const cleanEmail = (text: string): string => text.trim().toLowerCase();

const EASY = /^(?:(.)\1+|0?12345678(?:90?)?|87654321|password\d*|matkhau\d*|qwerty\w*)$/i;

/** Says what a new password still lacks; the server has its own rules on top. */
export function passwordProblem(password: string, email = ""): string | null {
  if ([...password].length < 8) return "Mật khẩu cần ít nhất 8 ký tự.";
  // The server reads no further than 72 bytes.
  if (new TextEncoder().encode(password).length > 72) return "Mật khẩu dài quá. Thầy cô rút ngắn lại nhé.";
  const mail = cleanEmail(email);
  const low = password.toLowerCase();
  if (EASY.test(password) || (mail && (low === mail || low === mail.split("@")[0]))) return "Mật khẩu này dễ đoán. Thầy cô chọn mật khẩu khác nhé.";
  return null;
}

function checkedEmail(text: string): string {
  const email = cleanEmail(text);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
    throw new AccountError("Email cần có dạng ten@truong.edu.vn.", "email");
  return email;
}
function checkedPassword(password: string, email: string): string {
  const problem = passwordProblem(password, email);
  if (problem) throw new AccountError(problem, "password");
  return password;
}
function checkedName(text: string): string {
  const name = oneLine(text, LIMITS.name);
  if (!name) throw new AccountError("Thầy cô điền họ và tên nhé.", "name");
  return name;
}

// ---------------------------------------------------------------------------
// The server

/** The library behind the accounts is large, so it comes only when it is needed. */
async function auth() {
  const { supabase } = await import("../cloud");
  if (!supabase) throw new AccountError(CLOSED);
  return supabase.auth;
}

/** Runs one request and turns whatever goes wrong into plain words. */
async function ask<T>(request: (server: Awaited<ReturnType<typeof auth>>) => Promise<T>): Promise<T> {
  try {
    return await request(await auth());
  } catch (reason) {
    throw accountError(reason);
  }
}

export type Gate = { signIn: boolean; signUp: boolean };

/**
 * Whether the server takes accounts at all. The owner of the site switches that on, so the page
 * asks before a teacher fills in a form for nothing. Null when the server cannot be reached.
 */
export async function readGate(signal?: AbortSignal): Promise<Gate | null> {
  if (!cloudConfigured) return { signIn: false, signUp: false };
  try {
    const answer = await fetch(`${cloudAddress.url.replace(/\/+$/, "")}/auth/v1/settings`, {
      headers: { apikey: cloudAddress.publishableKey },
      cache: "no-store",
      signal,
    });
    if (!answer.ok) return null;
    const settings = (await answer.json()) as { external?: { email?: unknown }; disable_signup?: unknown };
    if (typeof settings.external?.email !== "boolean") return null;
    const open = settings.external.email;
    return { signIn: open, signUp: open && settings.disable_signup !== true };
  } catch {
    return null;
  }
}

/** Makes the account. "in": signed in at once. "confirm": the server first wants the address confirmed by mail. */
export async function signUpTeacher(typed: { name: string; school: string; email: string; password: string }): Promise<"in" | "confirm"> {
  const name = checkedName(typed.name);
  const email = checkedEmail(typed.email);
  const password = checkedPassword(typed.password, email);
  return ask(async (server) => {
    const { data, error } = await server.signUp({
      email,
      password,
      options: { data: { teacher: { name, school: oneLine(typed.school, LIMITS.school), classes: [] } }, emailRedirectTo: authRedirectUrl() },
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

/** Changes the account from what the server holds now, so that a class added on another computer is not lost. */
async function change(next: (now: Teacher) => Pick<Teacher, "name" | "school" | "classes">): Promise<void> {
  await ask(async (server) => {
    const { data, error } = await server.getUser();
    if (error) throw error;
    const now = teacherOf(data.user);
    if (!now) throw { code: "session_expired" };
    const { name, school, classes } = next(now);
    const saved = await server.updateUser({ data: { teacher: { name, school, classes: cleanClasses(classes) } } });
    if (saved.error) throw saved.error;
  });
}

export async function saveProfile(typed: { name: string; school: string }): Promise<void> {
  const name = checkedName(typed.name);
  await change((now) => ({ ...now, name, school: oneLine(typed.school, LIMITS.school) }));
}

function freeName(typed: string, others: readonly SchoolClass[]): string {
  const name = className(typed);
  if (!name) throw new AccountError("Thầy cô điền tên lớp nhé, ví dụ 8A.", "class");
  if (others.some((one) => one.name.toLocaleLowerCase("vi") === name.toLocaleLowerCase("vi")))
    throw new AccountError(`Đã có lớp ${name}.`, "class");
  return name;
}

export async function addClass(typed: string): Promise<SchoolClass> {
  const added: SchoolClass = { id: crypto.randomUUID().slice(0, 8), name: "" };
  await change((now) => {
    if (now.classes.length >= LIMITS.classes) throw new AccountError(`Mỗi tài khoản giữ được ${LIMITS.classes} lớp.`, "class");
    added.name = freeName(typed, now.classes);
    return { ...now, classes: [...now.classes, added] };
  });
  return added;
}

export async function renameClass(id: string, typed: string): Promise<void> {
  await change((now) => {
    const name = freeName(typed, now.classes.filter((one) => one.id !== id));
    return { ...now, classes: now.classes.map((one) => (one.id === id ? { id, name } : one)) };
  });
}

export async function dropClass(id: string): Promise<void> {
  await change((now) => ({ ...now, classes: now.classes.filter((one) => one.id !== id) }));
}

/** Asks for the password in use first: a computer left open at school must not be enough to take the account over. */
export async function changePassword(typed: { email: string; current: string; password: string }): Promise<void> {
  if (!typed.current) throw new AccountError("Thầy cô điền mật khẩu đang dùng nhé.", "current");
  const password = checkedPassword(typed.password, typed.email);
  if (password === typed.current) throw new AccountError(ANSWERS.same_password[0], "password");
  await ask(async (server) => {
    const proof = await server.signInWithPassword({ email: typed.email, password: typed.current });
    if (proof.error)
      throw proof.error.code === "invalid_credentials" ? new AccountError("Mật khẩu đang dùng chưa đúng.", "current", proof.error.code) : proof.error;
    const { error } = await server.updateUser({ password });
    if (error) throw error;
  });
}
