import { beforeEach, describe, expect, it, vi } from "vitest";
import { CHAT_MODEL } from "../chat";
import {
  BUDDY_COACH_MODEL,
  BUDDY_FALLBACK_MODEL,
  askBuddyCoach,
  clampShortCoachMessage,
  classifyBuddyIntent,
  isComplexTutoringQuestion,
  localReactionReply,
  offlineCoachReply,
  parseStructuredCoachResponse,
  resetBuddyCoachClientState,
} from "./coachApi";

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

    const tutoringReply = await askBuddyCoach(
      {
        question: "Giải phương trình bậc hai 2x^2 - 5x + 3 = 0 chi tiết",
        contextSummary: "page=/",
        english: false,
      },
      fetcher,
    );
    expect(
      isComplexTutoringQuestion("Giải phương trình bậc hai 2x^2 - 5x + 3 = 0"),
    ).toBe(true);
    expect(tutoringReply.source).toBe("local");
    expect(tutoringReply.action?.kind).toBe("open-chat");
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

  it("parses structured JSON with animation and clamps replies strictly under 30 words", () => {
    const parsed = parseStructuredCoachResponse(
      {
        expression: "happy",
        animation: "pointing",
        message:
          "First calm sentence. Second helpful sentence. Third sentence should be dropped.",
        action: {
          label: "Start 20m",
          route: "/tap-trung-vang",
          kind: "start-golden",
        },
        model: "openai/gpt-oss-120b",
        reasoningEffort: "medium",
      },
      true,
    );
    expect(parsed?.expression).toBe("happy");
    expect(parsed?.animation).toBe("pointing");
    expect(parsed?.message).toBe("First calm sentence. Second helpful sentence.");
    expect(parsed?.action?.route).toBe("/tap-trung-vang");
    expect(parsed?.modelUsed).toBe("openai/gpt-oss-120b");
    expect(parsed?.reasoningEffort).toBe("medium");

    const clamped = clampShortCoachMessage(Array(50).fill("word").join(" "));
    expect(clamped.split(/\s+/).length).toBeLessThan(30);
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
      false,
    );
    expect(parsed?.action).toBeUndefined();

    localStorage.setItem("focus-buddy-beta-v1", JSON.stringify({ music: true }));
    expect(offlineCoachReply("Có nhạc gì để học không?", false).action?.route).toBe("/am-nhac");
    expect(
      parseStructuredCoachResponse(
        { expression: "happy", message: "Thử nghe mưa nhẹ nhé.", action: { label: "Nhạc", route: "/am-nhac", kind: "navigate" } },
        false,
      )?.action?.route,
    ).toBe("/am-nhac");
    localStorage.removeItem("focus-buddy-beta-v1");
  });
});
