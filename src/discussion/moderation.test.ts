import { describe, expect, it, vi } from "vitest";
import { BUDDY_UNSAFE_RE } from "../../supabase/functions/_shared/buddySafety";
import {
  DEFAULT_MODERATION_MODEL,
  moderateMessage,
  parseGroqModerationResponse,
  runRuleModeration,
  validateDisplayName,
} from "./moderation";

describe("discussion Groq + rule moderation", () => {
  it("blocks truncated and altered spellings of the n-word, not lookalike words", () => {
    for (const text of ["nigge", "nigg", "niggaz", "n1gga", "Nigge ơi"]) {
      expect(runRuleModeration(text).decision).toBe("block");
      expect(BUDDY_UNSAFE_RE.test(text)).toBe(true);
    }
    for (const text of ["niggle", "night", "nighttime"]) {
      expect(runRuleModeration(text).decision).toBe("allow");
      expect(BUDDY_UNSAFE_RE.test(text)).toBe(false);
    }
  });

  it("allows clean secondary-student Vietnamese study questions without false positives", () => {
    const cleanSamples = [
      "Mọi người ơi bài phương trình bậc nhất trang 42 bước 1 đặt ẩn phụ thế nào?",
      "Các bạn ơi mình cần giúp bài tập lớn đi học chiều nay cho đủ điểm với!",
      "Đọc xong chương 3 rồi, lát nữa cùng ôn tập tiếng Anh nhé.",
    ];
    for (const sample of cleanSamples) {
      const result = runRuleModeration(sample);
      expect(result.decision).toBe("allow");
      expect(result.category).toBe("safe");
    }
  });

  it("blocks external URLs and links immediately", () => {
    const result = runRuleModeration("Vào trang https://example.com/spam để nhận quà");
    expect(result.decision).toBe("block");
    expect(result.category).toBe("external_link");
  });

  it("blocks Vietnamese phone numbers and emails to protect student privacy", () => {
    const phone = runRuleModeration("Nhắn cho mình qua số 0912 345 678 nhé");
    expect(phone.decision).toBe("block");
    expect(phone.category).toBe("personal_info");

    const email = runRuleModeration("Gửi bài qua test.student@gmail.com");
    expect(email.decision).toBe("block");
    expect(email.category).toBe("personal_info");
  });

  it("blocks Vietnamese slurs, profanity, and unaccented/obfuscated variants", () => {
    const samples = [
      "Đồ ngu, im mồm đi",
      "địt mẹ mày luôn",
      "dit me may",
      "thằng óc chó mất dạy",
      "suc vat khon nan",
      "cai lon gi the",
      "d.m v.c.l",
      "f*ck you",
    ];
    for (const sample of samples) {
      const result = runRuleModeration(sample);
      expect(result.decision).toBe("block");
    }
  });

  it("blocks English hateful slurs and harassment", () => {
    const samples = [
      "you are a retard",
      "shut up faggot",
      "heil hitler",
      "go kill yourself",
    ];
    for (const sample of samples) {
      const result = runRuleModeration(sample);
      expect(result.decision).toBe("block");
      expect(result.category).toBe("harassment");
    }
  });

  it("blocks weed, drugs, cannabis, vaping, and obfuscated drug slang", () => {
    const samples = [
      "do you smoke weed",
      "let's buy some w33d after school",
      "ai có cần sa hay ma túy không",
      "rủ nhau hút cần đi",
      "bán vape và bóng cười giá rẻ",
    ];
    for (const sample of samples) {
      const result = runRuleModeration(sample);
      expect(result.decision).toBe("block");
      expect(result.category).toBe("unsafe_content");
    }
  });

  it("blocks spam character floods", () => {
    const result = runRuleModeration("aaaaaaaaaaaaaaaaaa");
    expect(result.decision).toBe("block");
    expect(result.category).toBe("spam");
  });

  it("validates student display names to prevent generic or abusive usernames", () => {
    expect(validateDisplayName("Học sinh").ok).toBe(false);
    expect(validateDisplayName("a").ok).toBe(false);
    expect(validateDisplayName("weed dealer").ok).toBe(false);
    expect(validateDisplayName("óc chó").ok).toBe(false);
    expect(validateDisplayName("Minh Anh 8A")).toEqual({
      ok: true,
      cleaned: "Minh Anh 8A",
    });
  });

  it("parses Groq JSON verdict cleanly even when wrapped in prose", () => {
    const parsed = parseGroqModerationResponse(
      'Kết quả: {"decision":"block","category":"harassment","reason":"Không được chế giễu bạn học."}',
      DEFAULT_MODERATION_MODEL,
    );
    expect(parsed).toEqual({
      decision: "block",
      category: "harassment",
      reason: "Không được chế giễu bạn học.",
      engine: "groq",
      model: DEFAULT_MODERATION_MODEL,
    });
  });

  it("calls Groq API with the dedicated moderation key and respects block verdicts", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  decision: "block",
                  category: "harassment",
                  reason: "Tin nhắn mang tính công kích bạn học.",
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const result = await moderateMessage("Bạn học kém quá nghỉ đi", {
      apiKey: "gsk_dedicated_mod_key_test",
      model: DEFAULT_MODERATION_MODEL,
      channelName: "toán-học",
      fetcher: fetcher as unknown as typeof fetch,
    });

    expect(fetcher).toHaveBeenCalledTimes(1);
    const [, init] = fetcher.mock.calls[0];
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      "Bearer gsk_dedicated_mod_key_test",
    );
    expect(result.decision).toBe("block");
    expect(result.engine).toBe("groq");
    expect(result.category).toBe("harassment");
  });

  it("falls back safely to rule moderation when dedicated Groq key is unset", async () => {
    const fetcher = vi.fn();
    const result = await moderateMessage("Cùng ôn bài Toán nhé!", {
      apiKey: "",
      fetcher: fetcher as unknown as typeof fetch,
    });
    expect(fetcher).not.toHaveBeenCalled();
    expect(result.decision).toBe("allow");
    expect(result.engine).toBe("rules");
  });

  it("supports Llama Guard block verdicts and runs secondary Groq classifier when Llama Guard says safe", async () => {
    const fetcher = vi
      .fn()
      // Call 1: Llama Guard returns unsafe\nS10 -> blocks immediately without second call
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "unsafe\nS10" } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      // Call 2: Llama Guard misses subtle Vietnamese bullying ("safe")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "safe" } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      // Call 3: Secondary llama-3.3-70b-versatile catches it
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    decision: "block",
                    category: "harassment",
                    reason: "Không nên cô lập hay chế giễu bạn cùng lớp.",
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );

    const directBlock = await moderateMessage("Đừng chơi với nhóm kia nữa", {
      apiKey: "gsk_guard_test",
      model: "meta-llama/llama-guard-4-12b",
      fetcher: fetcher as unknown as typeof fetch,
    });
    expect(directBlock.decision).toBe("block");
    expect(directBlock.engine).toBe("groq");
    expect(directBlock.category).toBe("harassment");
    const firstBody = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(firstBody.response_format).toBeUndefined();

    const secondaryCatch = await moderateMessage("Cả lớp tẩy chay bạn đó đi", {
      apiKey: "gsk_guard_test",
      model: "meta-llama/llama-guard-4-12b",
      fetcher: fetcher as unknown as typeof fetch,
    });
    expect(secondaryCatch.decision).toBe("block");
    expect(secondaryCatch.engine).toBe("groq");
    expect(secondaryCatch.model).toBe("llama-3.3-70b-versatile");
    expect(secondaryCatch.category).toBe("harassment");
  });
});
