import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  signInAnonymously: vi.fn(),
  signOut: vi.fn(),
  refreshSession: vi.fn(),
}));
vi.mock("./cloud", () => ({
  apiBaseUrl: "https://demo.supabase.co/functions/v1",
  apiConfigured: true,
  supabase: { auth },
}));

const sse = () =>
  new Response('data: {"choices":[{"delta":{"content":"Xin chào"}}]}\n\ndata: [DONE]\n\n', {
    headers: { "Content-Type": "text/event-stream" },
  });
const session = (token: string, anonymous = true) => ({
  access_token: token,
  user: { is_anonymous: anonymous },
});

beforeEach(() => {
  for (const fn of Object.values(auth)) fn.mockReset();
  auth.signOut.mockResolvedValue({ error: null });
});
afterEach(() => vi.unstubAllGlobals());

describe("assistant session recovery", () => {
  it("replaces a rejected guest session once and retries the question", async () => {
    auth.getSession
      .mockResolvedValueOnce({ data: { session: session("old-guest-token-000000") }, error: null })
      .mockResolvedValueOnce({ data: { session: session("old-guest-token-000000") }, error: null });
    auth.signInAnonymously.mockResolvedValue({
      data: { session: session("new-guest-token-111111") },
      error: null,
    });
    const tokens: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const header = new Headers(init.headers).get("Authorization") || "";
        tokens.push(header);
        return header.includes("old")
          ? Response.json({ error: "expired", code: "session_invalid" }, { status: 401 })
          : sse();
      }),
    );
    const { streamChat } = await import("./chat");
    let text = "";
    await streamChat([{ role: "user", content: "Chào bạn" }], (t) => (text += t), undefined, {
      mode: "tutor",
      language: "vi",
    });
    expect(text).toBe("Xin chào");
    expect(tokens).toEqual(["Bearer old-guest-token-000000", "Bearer new-guest-token-111111"]);
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("shows English wording in English mode instead of a Vietnamese server message", async () => {
    auth.getSession.mockResolvedValue({ data: { session: session("guest-token-222222") }, error: null });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ error: "Trợ lý chưa được cấu hình đầy đủ." }, { status: 503 }),
      ),
    );
    const { streamChat } = await import("./chat");
    await expect(
      streamChat([{ role: "user", content: "Hi" }], () => undefined, undefined, {
        mode: "tutor",
        language: "en",
      }),
    ).rejects.toThrow(/cấu hình|configured/);
    const error = await streamChat(
      [{ role: "user", content: "Hi" }],
      () => undefined,
      undefined,
      { mode: "tutor", language: "en" },
    ).catch((e: Error) => e);
    // The Vietnamese server text is not shown on an English screen.
    expect((error as Error).message).not.toBe("Trợ lý chưa được cấu hình đầy đủ.");
  });
});
