import { cloudConfigured } from "./cloudConfig";

/** Safe connection diagnostics. Never reads private keys or clears local progress.
 * A reachable Supabase server and a signed-in account are two different states.
 */
export type CloudCheckKind =
  | "unconfigured" | "offline" | "unreachable"
  | "online-no-account" | "online-guest" | "online-account" | "auth-expired";
/** State of the deployed `chat` Edge Function, checked only on request. */
export type AiState = "ready" | "not-deployed" | "misconfigured" | "unreachable";
export interface CloudCheck {
  kind: CloudCheckKind;
  serverReachable: boolean;
  accountReady: boolean;
  ai?: AiState;
  /** A dead guest session was replaced with a fresh guest session. */
  renewedGuest?: boolean;
}
type HealthResponse = {
  ok: boolean;
  status?: number;
  json?: () => Promise<unknown>;
};
export type ProbeOptions = {
  online?: boolean;
  timeoutMs?: number;
  fetcher?: (input: string, init?: RequestInit) => Promise<HealthResponse>;
  /** Also ask the chat Edge Function whether Groq is configured. */
  checkAi?: boolean;
  /** Verify a guest session and replace it if Supabase no longer accepts it. */
  repairGuest?: boolean;
};

const CHAT_MODEL = "openai/gpt-oss-120b";

async function probeAi(
  url: string,
  fetcher: NonNullable<ProbeOptions["fetcher"]>,
  timeoutMs: number,
): Promise<AiState> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetcher(url + "/functions/v1/chat/health", {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    if (res.status === 404) return "not-deployed";
    const body = (res.json ? await res.json().catch(() => null) : null) as {
      ready?: unknown;
      model?: unknown;
    } | null;
    return res.ok && body?.ready === true && body.model === CHAT_MODEL
      ? "ready"
      : "misconfigured";
  } catch {
    return "unreachable";
  } finally {
    clearTimeout(timeout);
  }
}

/** The health request tests real server reachability, unlike getSession(),
 * which can succeed by reading an old session from local storage alone.
 */
export async function checkSupabaseConnection(
  options: ProbeOptions = {},
): Promise<CloudCheck> {
  if (!cloudConfigured)
    return { kind: "unconfigured", serverReachable: false, accountReady: false };
  if (options.online === false ||
      (options.online === undefined && typeof navigator !== "undefined" &&
        navigator.onLine === false))
    return { kind: "offline", serverReachable: false, accountReady: false };

  const url = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key)
    return { kind: "unconfigured", serverReachable: false, accountReady: false };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(),options.timeoutMs ?? 8500);
  try {
    const health = await (options.fetcher || fetch)(
      url + "/auth/v1/health",
      {
        method: "GET",
        cache: "no-store",
        headers: { apikey: key },
        signal: controller.signal,
      },
    );
    if (!health.ok)
      return { kind: "unreachable", serverReachable: false, accountReady: false };
  } catch {
    return { kind: "unreachable", serverReachable: false, accountReady: false };
  } finally {
    clearTimeout(timeout);
  }
  const account = await checkAccount(options.repairGuest === true);
  if (!options.checkAi) return account;
  return {
    ...account,
    ai: await probeAi(url, options.fetcher || fetch, options.timeoutMs ?? 8500),
  };
}

async function checkAccount(repairGuest: boolean): Promise<CloudCheck> {
  try {
    const { supabase } = await import("./cloud");
    if (!supabase)
      return { kind: "unconfigured", serverReachable: false, accountReady: false };
    const { data, error } = await supabase.auth.getSession();
    if (error)
      return { kind: "auth-expired", serverReachable: true, accountReady: false };
    const session = data.session;
    if (!session)
      return { kind: "online-no-account", serverReachable: true, accountReady: false };
    if (session.user.is_anonymous && !repairGuest)
      return { kind: "online-guest", serverReachable: true, accountReady: false };

    // getUser confirms the session against Supabase, not just cached JWT claims.
    let check = await supabase.auth.getUser();
    if (check.error && session.refresh_token) {
      // Attempt exactly one safe refresh, without signing the user out.
      const renewed = await supabase.auth.refreshSession();
      if (!renewed.error && renewed.data.session)
        check = await supabase.auth.getUser();
    }
    if (session.user.is_anonymous) {
      if (!check.error && check.data.user)
        return { kind: "online-guest", serverReachable: true, accountReady: false };
      // A guest session holds no data worth keeping: replace it on request
      // so the assistant and rooms work again without email sign-in.
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      const guest = await supabase.auth.signInAnonymously();
      return guest.error || !guest.data.session
        ? { kind: "auth-expired", serverReachable: true, accountReady: false }
        : {
            kind: "online-guest",
            serverReachable: true,
            accountReady: false,
            renewedGuest: true,
          };
    }
    if (check.error || !check.data.user)
      return { kind: "auth-expired", serverReachable: true, accountReady: false };
    return { kind: "online-account", serverReachable: true, accountReady: true };
  } catch {
    return { kind: "auth-expired", serverReachable: true, accountReady: false };
  }
}

export function aiStateText(state: AiState): string {
  const text: Record<AiState, string> = {
    ready: "Trợ lý AI đã sẵn sàng (Groq · GPT-OSS 120B).",
    "not-deployed": "Hàm trò chuyện chưa được triển khai trên Supabase. Quản trị viên cần chạy: supabase functions deploy chat.",
    misconfigured: "Hàm trò chuyện đã có nhưng chưa sẵn sàng. Quản trị viên cần kiểm tra GROQ_API_KEY, GROQ_MODEL=openai/gpt-oss-120b và ALLOWED_ORIGIN trong Supabase Secrets.",
    unreachable: "Chưa kiểm tra được hàm trò chuyện. Gợi ý ngoại tuyến vẫn dùng được.",
  };
  return text[state];
}

export function cloudCheckText(result: CloudCheck): string {
  const messages: Record<CloudCheckKind, string> = {
    unconfigured: "Supabase chưa được cấu hình trong bản dựng GitHub Pages. Cần đặt GitHub Actions Variables VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY rồi triển khai lại.",
    offline: "Thiết bị đang ngoại tuyến. Hãy kết nối Wi-Fi hoặc dữ liệu di động rồi thử lại.",
    unreachable: "Chưa liên hệ được máy chủ Supabase. Kiểm tra mạng, trạng thái dự án Supabase rồi thử lại. Tiến trình cục bộ vẫn an toàn.",
    "online-no-account": "Đã kết nối máy chủ Supabase. Trợ lý AI và Phòng thảo luận tự tạo phiên khách khi bạn dùng, không cần email.",
    "online-guest": "Đã kết nối Supabase bằng phiên khách hợp lệ.",
    "online-account": "Đã kết nối lại Supabase và xác minh phiên tài khoản thành công.",
    "auth-expired": "Máy chủ Supabase đang hoạt động, nhưng phiên đăng nhập không còn hợp lệ. Hãy đăng nhập lại bằng email trong phần Tài khoản phòng học.",
  };
  const parts = [messages[result.kind]];
  if (result.renewedGuest)
    parts.push(
      "Phiên khách cũ đã hết hạn nên ứng dụng đã tạo phiên khách mới.",
    );
  if (result.ai) parts.push(aiStateText(result.ai));
  return parts.join(" ");
}
