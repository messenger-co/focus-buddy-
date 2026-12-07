import { beforeEach, describe, expect, it, vi } from "vitest";
import { CHAT_MODEL } from "../chat";
import {
  BUDDY_COACH_MODEL,
  BUDDY_FALLBACK_MODEL,
  askBuddyCoach,
  buddyAskedLast,
  BUDDY_MAX_MESSAGE_SENTENCES,
  BUDDY_MAX_MESSAGE_WORDS,
  clampShortCoachMessage,
  classifyBuddyIntent,
  isComplexTutoringQuestion,
  localReactionReply,
  offlineCoachReply,
  parseStructuredCoachResponse,
  replySourceLabel,
  resetBuddyCoachClientState,
} from "./coachApi";
import {
  BUDDY_MAX_MESSAGE_SENTENCES as SHARED_MAX_SENTENCES,
  BUDDY_MAX_MESSAGE_WORDS as SHARED_MAX_WORDS,
} from "../../supabase/functions/_shared/buddyPersona";

describe("Buddy 2.0 coachApi (openai/gpt-oss-120b, adaptive reasoning & quota optimization)", () => {
  beforeEach(() => {
    resetBuddyCoachClientState();
  });

  it("uses openai/gpt-oss-120b as primary Buddy model with openai/gpt-oss-20b fallback", () => {
    expect(BUDDY_COACH_MODEL).toBe("openai/gpt-oss-120b");
    expect(BUDDY_FALLBACK_MODEL).toBe("openai/gpt-oss-20b");
    expect(CHAT_MODEL).toBe("openai/gpt-oss-120b");
  });

  it("handles simple reactions, secret trigger, and complex tutoring locally with ZERO API calls", async () => {
    const fetcher = vi.fn();

    for (const simple of ["Xin chào!", "hi", "Cảm ơn bạn", "ok", "haha", "Tạm biệt"]) {
      const reply = await askBuddyCoach(
        {
          question: simple,
          contextSummary: "page=/",
          english: false,
        },
        fetcher,
      );
      expect(reply.source).toBe("local");
      expect(reply.animation).toBeTruthy();
      expect(reply.message.split(/\s+/).length).toBeLessThan(30);
    }
    expect(localReactionReply("chào", false, "page=/tap-trung-vang")?.animation).toBe(
      "waving",
    );

    // The secret trigger is a beta feature (Easter eggs), off unless switched on.
    localStorage.setItem("focus-buddy-beta-v1", JSON.stringify({ easterEggs: true }));
    const secretReply = await askBuddyCoach(
      {
        question: "what's media pending approval?",
        contextSummary: "page=/",
        english: true,
      },
      fetcher,
    );
    localStorage.removeItem("focus-buddy-beta-v1");
    expect(secretReply.source).toBe("local");
    expect(secretReply.expression).toBe("scared");

    // Homework is no longer answered locally: it goes to the AI.
    expect(
      isComplexTutoringQuestion("Giải phương trình bậc hai 2x^2 - 5x + 3 = 0"),
    ).toBe(true);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("classifies contextual coaching as medium effort and simple chat as low effort", () => {
    expect(
      classifyBuddyIntent("Mình hay mất tập trung vì lướt điện thoại", "page=/"),
    ).toBe("contextual_coaching");
    expect(classifyBuddyIntent("Tên cậu nghĩa là gì?", "page=/")).toBe(
      "simple_chat",
    );
    expect(classifyBuddyIntent("Cảm ơn nhé!", "page=/")).toBe("local_reaction");
  });

  it("parses structured JSON with animation and clamps replies to BUDDY_MAX_MESSAGE_WORDS", () => {
    const parsed = parseStructuredCoachResponse(
      {
        expression: "happy",
        animation: "pointing",
        message:
          "One. Two. Three. Four. Five. Six. Seventh sentence should be dropped.",
        action: {
          label: "Start 20m",
          route: "/tap-trung-vang",
          kind: "start-golden",
        },
        model: "openai/gpt-oss-120b",
        reasoningEffort: "medium",
      },
    );
    expect(parsed?.expression).toBe("happy");
    expect(parsed?.animation).toBe("pointing");
    expect(parsed?.message).toBe("One. Two. Three. Four. Five. Six.");
    expect(parsed?.action?.route).toBe("/tap-trung-vang");
    expect(parsed?.modelUsed).toBe("openai/gpt-oss-120b");
    expect(parsed?.reasoningEffort).toBe("medium");

    const clamped = clampShortCoachMessage(Array(50).fill("word").join(" "));
    expect(clamped.split(/\s+/).length).toBeLessThan(30);
    const long = parseStructuredCoachResponse({ message: Array(120).fill("word").join(" ") });
    expect(long?.message.split(/\s+/).length).toBe(BUDDY_MAX_MESSAGE_WORDS);
    expect(BUDDY_MAX_MESSAGE_WORDS).toBe(SHARED_MAX_WORDS);
    expect(BUDDY_MAX_MESSAGE_SENTENCES).toBe(SHARED_MAX_SENTENCES);
  });

  it("sends adaptive effort & recentConversation, caches/deduplicates calls, and enforces HTTP 429 backoff", async () => {
    let clock = 10_000;
    const fetcher = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const payload = JSON.parse(String(init?.body));
      expect(payload.model).toBe("openai/gpt-oss-120b");
      expect(payload.reasoningEffort).toBe("medium");
      expect(payload.recentConversation).toHaveLength(2);
      return new Response(
        JSON.stringify({
          expression: "happy",
          animation: "pointing",
          message: "Bắt đầu 20 phút tập trung vàng trên giấy ngay nhé!",
          action: {
            label: "20 phút vàng",
            route: "/tap-trung-vang",
            kind: "start-golden",
          },
          model: "openai/gpt-oss-120b",
          reasoningEffort: "medium",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    const history = [
      { role: "user" as const, content: "Mình đang học Văn" },
      { role: "assistant" as const, content: "Bạn muốn đọc hay tóm tắt đoạn nào?" },
    ];

    // Deduplicate concurrent identical requests
    const [r1, r2] = await Promise.all([
      askBuddyCoach(
        {
          question: "Làm sao tránh sao nhãng khi đọc Văn?",
          contextSummary: "page=/tap-trung-vang",
          recentConversation: history,
          english: false,
        },
        fetcher,
        () => clock,
      ),
      askBuddyCoach(
        {
          question: "Làm sao tránh sao nhãng khi đọc Văn?",
          contextSummary: "page=/tap-trung-vang",
          recentConversation: history,
          english: false,
        },
        fetcher,
        () => clock,
      ),
    ]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(r1.source).toBe("ai");
    expect(r1.animation).toBe("pointing");
    expect(r1.modelUsed).toBe("openai/gpt-oss-120b");
    expect(r2.message).toBe(r1.message);

    // Cache hit returns without hitting API
    clock += 10_000;
    const cached = await askBuddyCoach(
      {
        question: "Làm sao tránh sao nhãng khi đọc Văn?",
        contextSummary: "page=/tap-trung-vang",
        recentConversation: history,
        english: false,
      },
      fetcher,
      () => clock,
    );
    expect(cached.source).toBe("cache");
    expect(fetcher).toHaveBeenCalledTimes(1);

    // HTTP 429 enters backoff and serves offline advice without throwing
    clock += 10_000;
    const rateLimitedFetcher = vi.fn(async () => {
      return new Response(JSON.stringify({ error: "busy" }), {
        status: 429,
        headers: { "Retry-After": "30" },
      });
    });
    const rl = await askBuddyCoach(
      {
        question: "Mình hay bị mệt khi học tối",
        contextSummary: "page=/",
        english: false,
      },
      rateLimitedFetcher,
      () => clock,
    );
    expect(rl.source).toBe("fallback");
    expect(rl.retryAfterSec).toBe(30);
    expect(rateLimitedFetcher).toHaveBeenCalledTimes(1);

    // During backoff window, zero API calls are made
    clock += 5_000;
    const duringBackoff = await askBuddyCoach(
      {
        question: "Mình muốn mẹo nghỉ ngắn giữa giờ",
        contextSummary: "page=/",
        english: false,
      },
      rateLimitedFetcher,
      () => clock,
    );
    expect(duringBackoff.source).toBe("fallback");
    expect(rateLimitedFetcher).toHaveBeenCalledTimes(1);
  });

  it("provides context-aware offline focus replies under 30 words", () => {
    const tired = offlineCoachReply("Mình hơi mệt", false);
    expect(tired.expression).toBe("relieved");
    expect(tired.animation).toBe("peeking_relieved");
    expect(tired.message.split(/\s+/).length).toBeLessThan(30);

    const distracted = offlineCoachReply(
      "Bị sao nhãng điện thoại",
      false,
      "journal=4 logs, 3 distracted study notes",
    );
    expect(distracted.action?.route).toBe("/tap-trung-vang");
    expect(distracted.message).toContain("Nhật ký");
    expect(distracted.message.split(/\s+/).length).toBeLessThan(30);
  });

  it("never offers a switched-off beta page as an action", () => {
    localStorage.removeItem("focus-buddy-beta-v1");
    const music = offlineCoachReply("Có nhạc gì để học không?", false);
    expect(music.action?.route).not.toBe("/am-nhac");
    const parsed = parseStructuredCoachResponse(
      { expression: "happy", message: "Thử nghe mưa nhẹ nhé.", action: { label: "Nhạc", route: "/am-nhac", kind: "navigate" } },
    );
    expect(parsed?.action).toBeUndefined();

    localStorage.setItem("focus-buddy-beta-v1", JSON.stringify({ music: true }));
    expect(offlineCoachReply("Có nhạc gì để học không?", false).action?.route).toBe("/am-nhac");
    expect(
      parseStructuredCoachResponse(
        { expression: "happy", message: "Thử nghe mưa nhẹ nhé.", action: { label: "Nhạc", route: "/am-nhac", kind: "navigate" } },
      )?.action?.route,
    ).toBe("/am-nhac");
    localStorage.removeItem("focus-buddy-beta-v1");
  });

  it("lets an 'ok' that answers Buddy's question reach the coach, and keeps small talk local", () => {
    const asked = [
      { role: "user" as const, content: "Mình hay lướt điện thoại khi học" },
      { role: "assistant" as const, content: "Bạn có muốn thử để điện thoại ở phòng khác không?" },
    ];
    expect(buddyAskedLast(asked)).toBe(true);
    expect(localReactionReply("ok", false, "page=/", asked)).toBeNull();
    expect(localReactionReply("haha", false, "page=/", asked)).toBeNull();
    // Thanks and goodbyes stay local even then.
    expect(localReactionReply("cảm ơn bạn", false, "page=/", asked)?.source).toBe("local");
    // Without a pending question, "ok" is an acknowledgement handled locally.
    expect(localReactionReply("ok", false, "page=/", asked.slice(0, 1))?.source).toBe("local");
    // Off the Golden Focus page, no social reply pushes a 20-minute session.
    for (const text of ["chào", "ok", "haha", "cảm ơn", "tạm biệt"]) {
      expect(localReactionReply(text, false, "page=/")?.message).not.toMatch(/20 phút/);
    }
  });

  it("waits for the next free slot instead of answering a quick follow-up with canned text", async () => {
    let clock = 50_000;
    const pauses: number[] = [];
    const fetcher = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const { question } = JSON.parse(String(init?.body));
      return Response.json({
        expression: "curious",
        message: `Trả lời: ${question}`,
        model: "openai/gpt-oss-120b",
      });
    });
    const ask = (question: string, signal?: AbortSignal, pause?: (ms: number, s?: AbortSignal) => Promise<void>) =>
      askBuddyCoach(
        { question, contextSummary: "page=/", english: false, signal },
        fetcher,
        () => clock,
        pause ??
          (async (ms) => {
            pauses.push(ms);
            clock += ms;
          }),
      );

    const first = await ask("Mình nên học môn nào trước tối nay?");
    clock += 1_000;
    const second = await ask("Còn môn Văn thì sao?");
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(pauses).toEqual([1_500]);
    expect(first.source).toBe("ai");
    expect(second.source).toBe("ai");
    expect(second.message).toBe("Trả lời: Còn môn Văn thì sao?");

    // Cancelled while waiting: no call is made and the slot is handed back.
    const controller = new AbortController();
    const waiting = ask("Câu này bị huỷ khi đang chờ lượt", controller.signal, (_ms, signal) =>
      new Promise((_resolve, reject) => signal?.addEventListener("abort", () => reject(new Error("aborted")))),
    );
    controller.abort();
    await expect(waiting).rejects.toThrow("aborted");
    expect(fetcher).toHaveBeenCalledTimes(2);
    clock += 2_500;
    await ask("Vậy mình bắt đầu từ bài nào?");
    expect(pauses).toEqual([1_500]);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("labels where each reply came from and never calls prewritten text AI", async () => {
    // The servers' safety replies carry source "prewritten" and no model.
    const safety = vi.fn(async () =>
      Response.json({
        expression: "relieved",
        message: "Hãy nói ngay với bố mẹ, thầy cô hoặc gọi 111 nhé.",
        source: "prewritten",
      }),
    );
    const crisis = await askBuddyCoach(
      { question: "Mình bị bắt nạt ở trường và rất sợ", contextSummary: "page=/", english: false },
      safety,
    );
    expect(crisis.source).toBe("local");
    expect(replySourceLabel(crisis, false)).toBe("Câu soạn sẵn · không phải AI");

    // A server error falls back to a prewritten reply that says why.
    resetBuddyCoachClientState();
    const down = vi.fn(async () => new Response("{}", { status: 503 }));
    const fallback = await askBuddyCoach(
      { question: "Tên cậu nghĩa là gì vậy?", contextSummary: "page=/", english: false },
      down,
    );
    expect(fallback.source).toBe("fallback");
    expect(fallback.error).toBe("Trợ lý AI đang bận.");
    // A failed AI call says so plainly instead of a keyword-matched tip.
    expect(fallback.message).toMatch(/AI đang bận/);
    expect(replySourceLabel(fallback, false)).toBe("Câu soạn sẵn · không phải AI");

    // An answer with no usable message is not passed off as the model's.
    resetBuddyCoachClientState();
    const empty = vi.fn(async () =>
      Response.json({ expression: "happy", message: "```", model: "openai/gpt-oss-120b" }),
    );
    const unreadable = await askBuddyCoach(
      { question: "Mình nên ôn bài theo cách nào?", contextSummary: "page=/", english: false },
      empty,
    );
    expect(unreadable.source).toBe("fallback");
    expect(unreadable.error).toBe("AI trả lời sai định dạng.");

    expect(replySourceLabel({ source: "ai", modelUsed: "openai/gpt-oss-20b" }, true)).toBe(
      "AI reply · gpt-oss-20b",
    );
    expect(replySourceLabel({ source: "cache", modelUsed: "openai/gpt-oss-120b" }, false)).toBe(
      "AI trả lời · gpt-oss-120b",
    );
  });

  it("keys the cache on the whole context and drops a button to the page already open", async () => {
    let clock = 80_000;
    const fetcher = vi.fn(async () =>
      Response.json({
        expression: "curious",
        message: "Ghi câu hỏi ra lề giấy rồi làm tiếp nhé.",
        action: { label: "20 phút vàng", route: "/tap-trung-vang", kind: "start-golden" },
        model: "openai/gpt-oss-120b",
      }),
    );
    // Longer than the 64 characters the old cache key kept.
    const base = "page=/tap-trung-vang (20 phút tập trung vàng); golden_stage=work; sessions_done=2";
    const ask = (contextSummary: string) =>
      askBuddyCoach(
        { question: "Mình quên bước tiếp theo rồi", contextSummary, english: false },
        fetcher,
        () => clock,
      );
    const one = await ask(`${base}; task=Ghi chép Cornell (Đọc hiểu)`);
    clock += 5_000;
    await ask(`${base}; task=Sơ đồ khái niệm (Tư duy)`);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(one.source).toBe("ai");
    expect(one.action).toBeUndefined();
  });

  it("only offers buttons to pages that exist", () => {
    const action = (a: Record<string, string>) =>
      parseStructuredCoachResponse({ expression: "curious", message: "Thử nhé.", action: a })?.action;
    // A misspelt page seen in a live reply falls back to the page its kind names.
    expect(action({ label: "Bắt đầu", route: "/tap-trong-vang", kind: "start-golden" })?.route).toBe(
      "/tap-trung-vang",
    );
    expect(action({ label: "Nhật ký", kind: "open-research" })?.route).toBe("/nghien-cuu");
    // "navigate" to an unknown page would be a dead button: dropped.
    expect(action({ label: "Mở", route: "/khong-ton-tai", kind: "navigate" })).toBeUndefined();
    expect(action({ label: "Trợ lý AI", route: "/tap-trung-vang", kind: "open-chat" })).toEqual({
      label: "Trợ lý AI",
      route: undefined,
      kind: "open-chat",
    });
  });

  it("gives honest, page-aware prewritten replies", () => {
    // On the Golden Focus page a tip does not offer to open that same page.
    expect(
      offlineCoachReply("Mình bị sao nhãng", false, "page=/tap-trung-vang (x); golden_stage=choose").action,
    ).toBeUndefined();
    expect(offlineCoachReply("Mình bị sao nhãng", false, "page=/ (Góc của bạn)").action?.route).toBe(
      "/tap-trung-vang",
    );
    // Anything outside the few prewritten topics says it needs the AI.
    const other = offlineCoachReply("Tên cậu nghĩa là gì?", false, "page=/");
    expect(other.message).toMatch(/cần AI/);
    expect(other.message).not.toMatch(/20 phút/);
    // "10 distracted study notes" is not "0 distracted study notes".
    expect(
      offlineCoachReply("Bị sao nhãng điện thoại", false, "journal=12 logs, 10 distracted study notes").message,
    ).toContain("Nhật ký");

    // Subject-specific focus question ("how to focus when studying literature") gets tailored Literature advice.
    const lit = offlineCoachReply("how to focus when studying literature", true, "page=/");
    expect(lit.message.toLowerCase()).toMatch(/literature|pencil|outline/);
    expect(lit.message.split(/\s+/).length).toBeLessThan(30);
    expect(lit.action?.route).toBe("/tap-trung-vang");

    // Direct navigation requests point to the exact allowlisted page.
    const nav = offlineCoachReply("Mở trang giải mã popcorn brain", false, "page=/");
    expect(nav.action?.route).toBe("/popcorn-detox");
    expect(nav.animation).toBe("pointing");
  });
});
