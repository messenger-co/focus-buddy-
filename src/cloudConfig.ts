/*
 * What the app must know about its server to open a page. The client itself is
 * in cloud.ts, with a library as large as the rest of the app.
 */
const url = import.meta.env.VITE_SUPABASE_URL?.trim() || "";
const publishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || "";
export const cloudAddress = { url, publishableKey };
export const apiBaseUrl = `${url.replace(/\/+$/, "")}/functions/v1`;
export const cloudConfigured = Boolean(
  url && publishableKey && /^https:\/\//.test(url),
);
export const apiConfigured = Boolean(cloudConfigured);
/**
 * Where the sign-in library keeps the session in this browser. It is the library's own default name,
 * written out because the start screen looks there before the library has arrived.
 */
export const SESSION_KEY = cloudConfigured ? `sb-${/^https:\/\/([^./:?#]*)/.exec(url)?.[1] ?? ""}-auth-token` : "";

export function authRedirectUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href;
}

export function friendlyError(
  error: unknown,
  fallback = "Có lỗi xảy ra. Bạn thử lại sau một chút nhé.",
): Error {
  if (error instanceof Error && /[à-ỹÀ-ỸđĐ]/u.test(error.message)) return error;
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = String(error.message);
    if (/[à-ỹÀ-ỸđĐ]/u.test(message)) return new Error(message);
  }
  return new Error(fallback);
}
