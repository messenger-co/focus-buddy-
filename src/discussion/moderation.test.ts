import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_MODERATION_MODEL,
  moderateMessage,
  parseGroqModerationResponse,
  runRuleModeration,
} from "./moderation";

describe("discussion Groq + rule moderation", () => {
  it("allows clean secondary-student study questions", () => {
    const result = runRuleModeration(
      "Mọi người ơi bài phương trình bậc nhất trang 42 bước 1 đặt ẩn phụ thế nào?",
    );
    expect(result.decision).toBe("allow");
    expect(result.category).toBe("safe");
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

  it("blocks profanity and abusive language", () => {
    const result = runRuleModeration("Đồ ngu, im đi");
    expect(result.decision).toBe("block");
    expect(result.category).toBe("profanity");
  });

  it("blocks spam character floods", () => {
    const result = runRuleModeration("aaaaaaaaaaaaaaaaaa");
    expect(result.decision).toBe("block");
    expect(result.category).toBe("spam");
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

  it("supports Groq Llama Guard models without json_object response_format", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "safe" } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "unsafe\nS10" } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );

    const safeRes = await moderateMessage("Hôm nay học nhóm Toán nhé!", {
      apiKey: "gsk_guard_test",
      model: "meta-llama/llama-guard-4-12b",
      fetcher: fetcher as unknown as typeof fetch,
    });
    expect(safeRes.decision).toBe("allow");
    expect(safeRes.engine).toBe("groq");
    const firstBody = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(firstBody.response_format).toBeUndefined();

    const unsafeRes = await moderateMessage("Đừng chơi với nhóm kia nữa", {
      apiKey: "gsk_guard_test",
      model: "meta-llama/llama-guard-4-12b",
      fetcher: fetcher as unknown as typeof fetch,
    });
    expect(unsafeRes.decision).toBe("block");
    expect(unsafeRes.engine).toBe("groq");
    expect(unsafeRes.category).toBe("harassment");
  });
});
