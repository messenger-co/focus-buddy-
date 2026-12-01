import type { Session } from "@supabase/supabase-js";
import { apiBaseUrl, apiConfigured, supabase } from "./cloud";
import { english as uiEnglish } from "./foundation/language";

import type { StudyMode } from "../supabase/functions/chat/modes";

export type ChatOptions = { mode: StudyMode; language: "vi" | "en" };
export class ChatRateLimitError extends Error {
  retryAfter: number;
  constructor(message: string, seconds: number) {
    super(message);
    this.retryAfter = seconds;
  }
}

export const CHAT_MODEL = "openai/gpt-oss-120b";

export type ChatMessage = { role: "user" | "assistant"; content: string };

function sameOriginAiProxyUrl(suffix: "chat" | "chat/health"): string | null {
  if (typeof window === "undefined") return null;
  const host = window.location.hostname || "";
  // On GitHub Pages static hosting there is no Express backend; call Supabase directly.
  if (host.endsWith(".github.io") || !/^https?:$/.test(window.location.protocol)) {
    return null;
  }
  const base = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");
  return `${base}/api/ai/${suffix}`;
}

/** Giữ ngữ cảnh gần nhất trong hạn mức của Edge Function, luôn giữ nguyên câu hỏi mới. */
export function prepareChatMessages(
  messages: ChatMessage[],
  options?: ChatOptions,
): ChatMessage[] {
  const last = messages.at(-1);
  if (!last || last.role !== "user" || !last.content.trim())
    throw new Error("Bạn viết câu hỏi trước khi gửi nhé.");
  if (last.content.length > 4000)
    throw new Error("Câu hỏi cần ngắn hơn hoặc bằng 4.000 ký tự.");
  const selected: ChatMessage[] = [{ ...last, content: last.content.trim() }];
  let total = selected[0].content.length;
  for (
    let index = messages.length - 2;
    index >= 0 && selected.length < 12;
    index--
  ) {
    const message = messages[index];
    const content = message.content.trim().slice(0, 4000);
    if (!content || total + content.length > 8000) break;
    selected.unshift({ role: message.role, content });
    total += content.length;
  }
  while (
    selected.length > 1 &&
    new TextEncoder().encode(JSON.stringify({ ...options, messages: selected }))
      .byteLength > 24000
  )
    selected.shift();
  if (
    new TextEncoder().encode(JSON.stringify({ ...options, messages: selected }))
      .byteLength > 24000
  )
    throw new Error(
      "Câu hỏi vượt quá dung lượng cho phép. Bạn hãy rút gọn nội dung.",
    );
  return selected;
}

/** Đọc từng sự kiện SSE kể cả khi một ký tự UTF-8 hoặc một sự kiện bị chia qua nhiều gói. */
export async function readSSE(
  stream: ReadableStream<Uint8Array>,
  onDelta: (text: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let dataLines: string[] = [];
  let ended = false;
  let receivedContent = false;
  const emit = () => {
    if (!dataLines.length) return;
    const data = dataLines.join("\n");
    dataLines = [];
    if (data.trim() === "[DONE]") {
      ended = true;
      return;
    }
    let event: {
      choices?: { delta?: { content?: string } }[];
      error?: unknown;
    };
    try {
      event = JSON.parse(data);
    } catch {
      throw new Error("Phản hồi từ trợ lý bị gián đoạn. Bạn thử gửi lại nhé.");
    }
    if (event.error)
      throw new Error("Trợ lý chưa thể trả lời lúc này. Bạn thử lại sau nhé.");
    const content = event.choices?.[0]?.delta?.content;
    if (typeof content === "string" && content.length) {
      receivedContent = true;
      onDelta(content);
    }
  };
  const acceptLine = (rawLine: string) => {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    if (line === "") emit();
    else if (line.startsWith("data:"))
      dataLines.push(line.slice(5).replace(/^ /, ""));
  };
  const abort = () => {
    void reader.cancel().catch(() => undefined);
  };
  signal?.addEventListener("abort", abort, { once: true });
  try {
    while (!ended) {
      if (signal?.aborted)
        throw new DOMException("Đã dừng câu trả lời.", "AbortError");
      const { value, done } = await reader.read();
      if (done) {
        buffer += decoder.decode();
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      let newline: number;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        acceptLine(buffer.slice(0, newline));
        buffer = buffer.slice(newline + 1);
        if (ended) break;
      }
    }
    if (signal?.aborted)
      throw new DOMException("Đã dừng câu trả lời.", "AbortError");
    if (!ended) {
      if (buffer) acceptLine(buffer);
      emit();
    }
    if (!receivedContent)
      throw new Error("Trợ lý chưa trả về nội dung. Bạn thử lại nhé.");
    if (!ended)
      throw new Error("Kết nối đã ngắt trước khi trợ lý trả lời xong.");
  } finally {
    signal?.removeEventListener("abort", abort);
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

/** Default wording for each failure, used when the server gave none we can show. */
function statusMessage(status: number): string {
  if (status === 429)
    return "Bạn đã gửi nhiều câu hỏi. Hãy nghỉ một chút rồi quay lại nhé.";
  if (status === 401)
    return "Phiên trò chuyện đã hết hạn. Bạn tải lại trang rồi thử lại nhé.";
  if (status === 413)
    return "Câu hỏi quá dài. Bạn hãy rút gọn hoặc bắt đầu cuộc trò chuyện mới.";
  if (status === 504)
    return "Trợ lý phản hồi quá lâu. Bạn thử hỏi ngắn hơn hoặc thử lại sau nhé.";
  if (status === 403)
    return "Trang này chưa được phép dùng trợ lý. Quản trị viên cần thêm địa chỉ trang vào ALLOWED_ORIGIN.";
  if (status === 503)
    return "Trợ lý chưa được cấu hình đầy đủ. Bạn dùng gợi ý ngoại tuyến trong lúc chờ nhé.";
  return "Trợ lý chưa sẵn sàng. Bạn thử lại sau nhé.";
}

/** Prefer the server's own explanation when it is in the language on screen. */
function serverMessage(raw: unknown, english: boolean): string | null {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 300) return null;
  const vietnamese = /[à-ỹÀ-ỸđĐ]/u.test(raw);
  return english === vietnamese ? null : raw;
}

/**
 * Returns a usable session, creating a guest session when needed.
 * With `renew`, a guest session the server rejected is replaced, and a real
 * account session is refreshed once (never signed out silently).
 */
async function chatSession(renew: boolean): Promise<Session> {
  if (!supabase)
    throw new Error("Trợ lý trực tuyến chưa được cấu hình.");
  const { data: existing, error: sessionError } =
    await supabase.auth.getSession();
  if (sessionError)
    throw new Error("Chưa khôi phục được phiên trò chuyện. Bạn hãy thử lại.");
  let session = existing.session;
  if (renew && session) {
    if (session.user.is_anonymous) {
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      session = null;
    } else {
      const refreshed = await supabase.auth.refreshSession();
      session = refreshed.error ? null : refreshed.data.session;
      if (!session)
        throw new Error(
          "Phiên đăng nhập đã hết hạn. Bạn đăng nhập lại trong Cài đặt & tài khoản nhé.",
        );
    }
  }
  if (!session) {
    // Tạo phiên khách tự động; không cần email hoặc đăng nhập.
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error || !data.session)
      throw new Error(
        "Chưa mở được phiên khách. Chủ trang cần bật Anonymous Sign-Ins trong Supabase.",
      );
    session = data.session;
  }
  return session;
}

export async function streamChat(
  messages: ChatMessage[],
  onDelta: (text: string) => void,
  signal?: AbortSignal,
  options?: ChatOptions,
): Promise<void> {
  if (!apiConfigured || !supabase)
    throw new Error(
      "Trợ lý trực tuyến chưa được cấu hình. Bạn có thể dùng gợi ý mẫu trong chế độ dùng thử.",
    );
  const english = options ? options.language === "en" : uiEnglish;
  const preparedMessages = prepareChatMessages(messages, options);
  signal?.throwIfAborted();
  const proxyChatUrl = sameOriginAiProxyUrl("chat");
  const send = async (session: Session): Promise<Response> => {
    const requestInit: RequestInit = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ ...options, messages: preparedMessages }),
      signal,
    };
    try {
      if (proxyChatUrl) {
        const proxied = await fetch(proxyChatUrl, requestInit);
        if (proxied.status !== 404) return proxied;
      }
      return await fetch(`${apiBaseUrl}/chat`, requestInit);
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new Error(
        "Chưa kết nối được với trợ lý. Bạn kiểm tra mạng rồi thử lại nhé.",
      );
    }
  };
  let response = await send(await chatSession(false));
  signal?.throwIfAborted();
  if (response.status === 401) {
    // The stored session was rejected (expired, revoked or deleted guest).
    // Renew it once and retry, so students never need to reload the page.
    await response.body?.cancel().catch(() => undefined);
    response = await send(await chatSession(true));
  }
  if (!response.ok) {
    let message = statusMessage(response.status);
    try {
      const body = (await response.json()) as { error?: unknown };
      message = serverMessage(body.error, english) ?? message;
    } catch {
      /* Giữ thông báo mặc định nếu máy chủ không trả về JSON. */
    }
    if (response.status === 429) {
      const retry = Number(response.headers.get("Retry-After"));
      throw new ChatRateLimitError(
        message,
        Number.isFinite(retry) && retry > 0
          ? Math.min(86400, Math.ceil(retry))
          : 60,
      );
    }
    throw new Error(message);
  }
  if (!response.body)
    throw new Error(
      "Trình duyệt chưa đọc được câu trả lời. Bạn thử trình duyệt mới hơn nhé.",
    );
  await readSSE(response.body, onDelta, signal);
}

/** Kiểm tra chức năng đã triển khai trước khi hiển thị AI trực tuyến. */
export async function getChatReadiness(
  endpoint?: string,
  fetcher: typeof fetch = fetch,
): Promise<{
  ready: boolean;
  message: string;
  model?: string;
  studyModes?: boolean;
}> {
  const defaultEndpoint = apiConfigured ? `${apiBaseUrl}/chat/health` : "";
  const explicitEndpoint = endpoint !== undefined;
  const targetEndpoint = explicitEndpoint ? endpoint : defaultEndpoint;
  if (!targetEndpoint)
    return {
      ready: false,
      message: "Chưa kết nối dịch vụ AI. Các gợi ý ngoại tuyến vẫn dùng được.",
    };
  try {
    const proxyUrl = !explicitEndpoint ? sameOriginAiProxyUrl("chat/health") : null;
    let response: Response;
    if (proxyUrl) {
      const proxied = await fetcher(proxyUrl, {
        signal: AbortSignal.timeout(10000),
      });
      response =
        proxied.status !== 404
          ? proxied
          : await fetcher(targetEndpoint, {
              signal: AbortSignal.timeout(10000),
            });
    } else {
      response = await fetcher(targetEndpoint, {
        signal: AbortSignal.timeout(10000),
      });
    }
    if (response.status === 404)
      return {
        ready: false,
        message:
          "Hàm trò chuyện chưa được triển khai. Chủ trang cần triển khai hàm chat và thêm khóa Groq trong Supabase Secrets.",
      };
    const data = (await response.json()) as {
      ready?: boolean;
      model?: string;
      studyModes?: boolean;
    };
    if (response.ok && data.ready === true && data.model !== CHAT_MODEL)
      return {
        ready: false,
        message:
          "Dịch vụ AI cần cập nhật sang GPT-OSS 120B qua Groq. Chủ trang cần đổi GROQ_MODEL và triển khai lại hàm chat.",
      };
    return response.ok && data.ready === true
      ? {
          ready: true,
          ...(data.studyModes === true ? { studyModes: true } : {}),
          message: "Đã kết nối dịch vụ AI.",
          model: typeof data.model === "string" ? data.model : undefined,
        }
      : {
          ready: false,
          message:
            "Dịch vụ AI chưa được cấu hình đầy đủ. Chủ trang cần kiểm tra khóa Groq và mô hình GPT-OSS 120B.",
        };
  } catch {
    return {
      ready: false,
      message:
        "Chưa kiểm tra được kết nối AI. Bạn kiểm tra mạng hoặc dùng gợi ý ngoại tuyến nhé.",
    };
  }
}
