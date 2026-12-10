// @vitest-environment node
import http from "node:http";
import express from "express";
import { describe, expect, it, vi } from "vitest";
import {
  BUDDY_SYSTEM_PROMPT as EDGE_BUDDY_SYSTEM_PROMPT,
  buddyLanguageLine as edgeBuddyLanguageLine,
} from "../supabase/functions/chat/handler.ts";
import {
  BUDDY_COACH_SYSTEM_PROMPT,
  BUDDY_FALLBACK_MODEL,
  BUDDY_PRIMARY_MODEL,
  BuddyRateLimiter,
  buddyLanguageLine,
  clampBuddyWords,
  createBuddyCoachRouter,
  invokeGroqBuddyCoach,
  moderateBuddyInput,
  sanitizeStructuredBuddyReply,
  selectReasoningEffort,
  validateBuddyRequestBody,
  type BuddyServerEnv,
} from "./buddyCoachServer";
import { BUDDY_MAX_MESSAGE_WORDS } from "../supabase/functions/_shared/buddyPersona.ts";

const TEST_ENV: BuddyServerEnv = {
  apiKey: "gsk_test_secret_buddy_key_do_not_leak_123456",
  primaryModel: BUDDY_PRIMARY_MODEL,
  fallbackModel: BUDDY_FALLBACK_MODEL,
};

describe("buddyCoachServer (openai/gpt-oss-120b + BUDDY_GROQ_API)", () => {
  it("selects medium reasoning effort for contextual coaching and low for simple chat", () => {
    expect(
      selectReasoningEffort(
        "Mình cứ mở điện thoại xem TikTok khi đang ôn Toán, nên bắt đầu thế nào?",
        "page=/tap-trung-vang; journal=5 logs, 3 distracted study notes",
        [],
      ),
    ).toBe("medium");

    expect(
      selectReasoningEffort("Hôm nay trời mát nhỉ", "page=/", []),
    ).toBe("low");

    expect(
      selectReasoningEffort(
        "Tiếp theo thì sao?",
        "page=/tap-trung-vang",
        [
          { role: "user", content: "Mình hay mất tập trung lúc tối" },
          { role: "assistant", content: "Thử để điện thoại xa bàn học và bật 20 phút vàng." },
        ],
      ),
    ).toBe("medium");

    expect(
      selectReasoningEffort("Giao mình một nhiệm vụ môn Toán", "page=/", []),
    ).toBe("medium");

    expect(
      selectReasoningEffort("Báo cáo kết quả 4/5 câu", "page=/", []),
    ).toBe("medium");
  });

  it("validates structured JSON, enforces the word limit, validates animation, and strips unsafe routes", () => {
    const verbose = Array(120).fill("từ").join(" ");
    const reply = sanitizeStructuredBuddyReply(
      JSON.stringify({
        expression: "happy",
        animation: "pointing",
        message: verbose,
        action: {
          label: "Mở 20 phút vàng",
          route: "javascript:alert(1)",
          kind: "navigate",
        },
      }),
      false,
    );

    expect(reply).not.toBeNull();
    expect(reply!.expression).toBe("happy");
    expect(reply!.animation).toBe("pointing");
    expect(reply!.message.split(/\s+/).length).toBe(BUDDY_MAX_MESSAGE_WORDS);
    expect(reply!.action?.route).toBeUndefined();

    expect(clampBuddyWords("Một hai ba bốn năm.", 29)).toBe("Một hai ba bốn năm.");
    expect(clampBuddyWords(verbose, 29).split(/\s+/).length).toBeLessThan(30);
    expect(clampBuddyWords("Một. Hai. Ba.")).toBe("Một. Hai.");
  });

  it("sends the edge function the same instructions, which ask for continuity and no default 20-minute push", () => {
    expect(BUDDY_COACH_SYSTEM_PROMPT).toBe(EDGE_BUDDY_SYSTEM_PROMPT);
    for (const english of [true, false]) {
      expect(buddyLanguageLine(english)).toBe(edgeBuddyLanguageLine(english));
    }
    expect(BUDDY_COACH_SYSTEM_PROMPT).toMatch(/never repeat advice you already gave/);
    expect(BUDDY_COACH_SYSTEM_PROMPT).toMatch(/Do not push a 20-minute session by default/);
    expect(BUDDY_COACH_SYSTEM_PROMPT).toMatch(/ask ONE short, concrete question/);
    // Every context field the client sends is explained to the model.
    const glossary = BUDDY_COACH_SYSTEM_PROMPT.split("\n").find((line) =>
      line.startsWith("Context fields"),
    )!;
    for (const field of [
      "page",
      "golden_stage",
      "task",
      "task_steps",
      "sessions_done",
      "tasks_done",
      "interrupted_sessions",
      "self_assessment_mean",
      "weakest_skill",
      "journal",
      "recent_nav_90s",
    ]) {
      expect(glossary).toMatch(new RegExp(`(^|[ ,;])${field}( =|,)`));
    }
    expect(glossary).toMatch(/higher = stronger focus skills/);
  });

  it("marks a blocked model answer as prewritten so it is never shown as AI", () => {
    const blocked = sanitizeStructuredBuddyReply(
      JSON.stringify({ expression: "happy", message: "Thử hút vape cho tỉnh táo" }),
      false,
    );
    expect(blocked?.source).toBe("prewritten");
    expect(blocked?.message).not.toMatch(/vape/);
    const fine = sanitizeStructuredBuddyReply(
      JSON.stringify({ expression: "curious", message: "Bạn đang ôn chương nào?" }),
      false,
    );
    expect(fine?.source).toBeUndefined();
  });

  it("enforces school-safety moderation while preserving empathetic 111/115 crisis support", () => {
    const blockedSlur = moderateBuddyInput("đm học chán vcl", false);
    expect(blockedSlur).not.toBeNull();
    expect(blockedSlur!.expression).toBe("confused");
    expect(blockedSlur!.animation).toBe("confused");

    const blockedDrug = moderateBuddyInput("smoke weed before studying", true);
    expect(blockedDrug).not.toBeNull();
    expect(blockedDrug!.expression).toBe("confused");

    const crisis = moderateBuddyInput("Mình bị bắt nạt ở trường và rất sợ", false);
    expect(crisis).not.toBeNull();
    expect(crisis!.expression).toBe("relieved");
    expect(crisis!.animation).toBe("peeking_relieved");
    expect(crisis!.message).toContain("111");
    expect(crisis!.message).toContain("115");
    expect(crisis!.message.split(/\s+/).length).toBeLessThan(30);

    expect(
      moderateBuddyInput("Làm sao giữ tập trung 20 phút khi ôn Ngữ văn?", false),
    ).toBeNull();
  });

  it("calls openai/gpt-oss-120b with medium effort, BUDDY_GROQ_API bearer key, Vietnamese context, and recent conversation", async () => {
    const capturedBodies: Record<string, unknown>[] = [];
    const fetcher = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      expect(String(url)).toBe("https://api.groq.com/openai/v1/chat/completions");
      expect(new Headers(init?.headers).get("Authorization")).toBe(
        `Bearer ${TEST_ENV.apiKey}`,
      );
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      capturedBodies.push(body);
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  expression: "curious",
                  animation: "pointing",
                  message:
                    "Nhật ký cho thấy bạn hay bị ngắt bởi điện thoại. Hãy đặt máy sang phòng khác rồi vào 20 phút đọc trên giấy nhé!",
                  action: {
                    label: "Mở 20 phút vàng",
                    route: "/tap-trung-vang",
                    kind: "start-golden",
                  },
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    const req = validateBuddyRequestBody({
      question: "Mình hay cầm điện thoại giữa giờ học Văn, làm sao sửa?",
      context:
        "page=/nghien-cuu; sessions_done=2; journal=5 logs, 3 distracted study notes, 62% entertainment",
      recentConversation: [
        { role: "user", content: "Hôm nay mình thấy hơi mất tập trung" },
        { role: "assistant", content: "Bạn đang học môn nào để mình gợi ý bước ngắn nhất?" },
      ],
      language: "vi",
    });

    const started = performance.now();
    const result = await invokeGroqBuddyCoach(req, TEST_ENV, fetcher);
    const elapsedMs = performance.now() - started;

    expect(result.ok).toBe(true);
    expect(elapsedMs).toBeLessThan(1000);
    expect(fetcher).toHaveBeenCalledTimes(1);

    const sent = capturedBodies[0];
    expect(sent.model).toBe("openai/gpt-oss-120b");
    expect(sent.reasoning_effort).toBe("medium");
    expect(sent.include_reasoning).toBe(false);
    const sentMessages = sent.messages as Array<{ role: string; content: string }>;
    expect(sentMessages[0].content).toContain("journal=5 logs");
    // The reply language is the last instruction the model reads, after the context.
    expect(sentMessages[0].content.endsWith(buddyLanguageLine(false))).toBe(true);
    expect(sentMessages).toHaveLength(4); // system + 2 history turns + user

    if (result.ok) {
      expect(result.reply.model).toBe("openai/gpt-oss-120b");
      expect(result.reply.reasoningEffort).toBe("medium");
      expect(result.reply.expression).toBe("curious");
      expect(result.reply.animation).toBe("pointing");
      expect(result.reply.message.split(/\s+/).length).toBeLessThan(30);
      expect(JSON.stringify(result.reply)).not.toContain(TEST_ENV.apiKey);
    }
  });

  it("falls back to openai/gpt-oss-20b on 120B unavailability (503) when quota permits", async () => {
    const modelsCalled: string[] = [];
    const fetcher = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as {
        model: string;
        reasoning_effort: string;
      };
      modelsCalled.push(body.model);
      if (body.model === "openai/gpt-oss-120b") {
        return new Response(JSON.stringify({ error: "model unavailable" }), {
          status: 503,
        });
      }
      expect(body.reasoning_effort).toBe("low");
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  expression: "happy",
                  animation: "pointing",
                  message: "Mở vở viết 3 ý chính rồi bấm 20 phút vàng ngay nhé.",
                  action: {
                    label: "20 phút vàng",
                    route: "/tap-trung-vang",
                    kind: "start-golden",
                  },
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    const req = validateBuddyRequestBody({
      question: "Mình bị trì hoãn không muốn mở vở Toán",
      context: "page=/tap-trung-vang",
      language: "vi",
    });
    const result = await invokeGroqBuddyCoach(req, TEST_ENV, fetcher);

    expect(modelsCalled).toEqual([
      "openai/gpt-oss-120b",
      "openai/gpt-oss-20b",
    ]);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.reply.model).toBe("openai/gpt-oss-20b");
      expect(result.reply.animation).toBe("pointing");
    }
  });

  it("tries gpt-oss-20b once on HTTP 429 and keeps Retry-After when both models are rate-limited", async () => {
    const fetcher = vi.fn(async () => {
      return new Response(
        JSON.stringify({ error: `rate limited ${TEST_ENV.apiKey}` }),
        {
          status: 429,
          headers: { "Retry-After": "42" },
        },
      );
    });

    const req = validateBuddyRequestBody({
      question: "Làm sao hết buồn ngủ khi học tối?",
      context: "page=/",
      language: "vi",
    });
    const result = await invokeGroqBuddyCoach(req, TEST_ENV, fetcher);

    // Groq limits each model separately, so the 20b model gets one try.
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(429);
      expect(result.retryAfter).toBe(42);
      expect(result.code).toBe("upstream_busy");
    }
  });

  it("handles real Express HTTP requests, enforces local quota, moderates unsafe text, and never leaks secrets", async () => {
    let groqCalls = 0;
    const limiter = new BuddyRateLimiter({ maxPerWindow: 2, maxGlobalPerWindow: 10 });
    const app = express();
    app.use(express.json());
    app.use(
      "/api",
      createBuddyCoachRouter({
        getEnv: () => TEST_ENV,
        limiter,
        fetcher: async (_url, init) => {
          groqCalls += 1;
          const body = JSON.parse(String(init?.body)) as {
            model: string;
            reasoning_effort: string;
          };
          return new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                      expression: "happy",
                      animation: "waving",
                      message:
                        body.reasoning_effort === "low"
                          ? "Mình ở đây nè! Hỏi mình bước học tiếp theo nhé."
                          : "Đặt điện thoại ra xa rồi mở ngay 20 phút đọc trên giấy nhé!",
                    }),
                  },
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        },
      }),
    );

    const server = await new Promise<http.Server>((resolve) => {
      const s = app.listen(0, "127.0.0.1", () => resolve(s));
    });
    const addr = server.address();
    const baseUrl = `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}`;

    try {
      // 1. Moderated input returns safe Vietnamese reply without calling Groq or consuming quota
      const modRes = await fetch(`${baseUrl}/api/ai/buddy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: "đm weed", language: "vi" }),
      });
      expect(modRes.status).toBe(200);
      const modJson = (await modRes.json()) as {
        expression: string;
        message: string;
        source?: string;
        model?: string;
      };
      expect(modJson.expression).toBe("confused");
      // A canned safety reply says so, and names no model.
      expect(modJson.source).toBe("prewritten");
      expect(modJson.model).toBeUndefined();
      expect(groqCalls).toBe(0);

      // 2. Simple conversation uses low effort
      const lowRes = await fetch(`${baseUrl}/api/ai/buddy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: "Tên bạn hay đấy", language: "vi" }),
      });
      expect(lowRes.status).toBe(200);
      const lowJson = (await lowRes.json()) as {
        model: string;
        reasoningEffort: string;
        animation: string;
      };
      expect(lowJson.model).toBe("openai/gpt-oss-120b");
      expect(lowJson.reasoningEffort).toBe("low");
      expect(lowJson.animation).toBe("waving");

      // 3. Contextual coaching uses medium effort
      const medRes = await fetch(`${baseUrl}/api/ai/buddy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: "Mình bị mất tập trung khi ôn thi Toán",
          context: "page=/tap-trung-vang; sessions_done=1",
          language: "vi",
        }),
      });
      expect(medRes.status).toBe(200);
      const medJson = (await medRes.json()) as { reasoningEffort: string };
      expect(medJson.reasoningEffort).toBe("medium");
      expect(groqCalls).toBe(2);

      // 4. Third request hits local quota -> HTTP 429 with Retry-After and 0 extra Groq calls
      const quotaRes = await fetch(`${baseUrl}/api/ai/buddy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: "Cho mình thêm mẹo học", language: "vi" }),
      });
      expect(quotaRes.status).toBe(429);
      expect(Number(quotaRes.headers.get("Retry-After"))).toBeGreaterThan(0);
      const quotaText = await quotaRes.text();
      expect(quotaText).not.toContain(TEST_ENV.apiKey);
      expect(groqCalls).toBe(2);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it("adds the character line and, for English replies with the AI voice on, a Vietnamese 'speech' field", async () => {
    const bodies: Array<Record<string, unknown>> = [];
    const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body)));
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  expression: "happy",
                  animation: "happy",
                  message: "Nice! Try one 5-minute step now.",
                  speech: "Chà! Bạn thử một bước năm phút ngay nhé. <break/>",
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    const english = validateBuddyRequestBody({ question: "I finished my math!", language: "en", character: "dragon", voice: true });
    const result = await invokeGroqBuddyCoach(english, TEST_ENV, fetcher as unknown as typeof fetch);
    expect(result.ok && result.reply.speech).toBe("Chà! Bạn thử một bước năm phút ngay nhé.");
    const system = (bodies[0].messages as Array<{ content: string }>)[0].content;
    expect(system).toContain("Your character: Rồng Đậu, a tiny young dragon");
    expect(system).toContain("VOICE: also add a 'speech' field");
    expect(system.endsWith(buddyLanguageLine(true))).toBe(true);

    const vietnamese = validateBuddyRequestBody({ question: "Mình học xong Toán rồi!", language: "vi", character: "dragon", voice: true });
    const viResult = await invokeGroqBuddyCoach(vietnamese, TEST_ENV, fetcher as unknown as typeof fetch);
    expect(viResult.ok && viResult.reply.speech).toBeUndefined();
    expect((bodies[1].messages as Array<{ content: string }>)[0].content).not.toContain("VOICE:");

    expect(validateBuddyRequestBody({ question: "hi", character: "<script>", voice: "yes" })).toMatchObject({ character: "", voice: false });
  });
});
