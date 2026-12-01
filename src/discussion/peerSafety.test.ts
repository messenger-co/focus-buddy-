import { describe, expect, it } from "vitest";
import {
  createRateLimiter,
  mergePeerUpdate,
  sanitizeLogEntry,
  sanitizePeerMessage,
  sanitizeReactions,
} from "./peerSafety";

const author = "3f0c2a1e-1111-4222-8333-444455556666";
const base = {
  id: "9b1d7c2e-aaaa-4bbb-8ccc-ddddeeeeffff",
  channelId: "toan",
  authorId: author,
  alias: "Minh 8A",
  className: "8A",
  buddy: "owl",
  body: "Bạn nào giải giúp mình bài 3 phần b với?",
  createdAt: "2026-11-30T10:00:00.000Z",
  pinned: false,
  replyTo: null,
  reactions: {},
  moderation: { engine: "groq", category: "safe", label: "Groq AI đã duyệt" },
};

describe("messages from other devices on the public room channel", () => {
  it("keeps a normal study message", () => {
    const clean = sanitizePeerMessage(base, "toan", Date.parse("2026-12-01"));
    expect(clean).toMatchObject({ body: base.body, alias: "Minh 8A", channelId: "toan" });
  });

  it("rejects fake system authors, reserved ids and channel mismatches", () => {
    expect(sanitizePeerMessage({ ...base, authorId: "system-admin" }, "toan")).toBeNull();
    expect(sanitizePeerMessage({ ...base, id: "seed-rules-1" }, "toan")).toBeNull();
    expect(sanitizePeerMessage(base, "khoa-hoc")).toBeNull();
    expect(sanitizePeerMessage({ ...base, channelId: "bi-mat" }, "bi-mat")).toBeNull();
  });

  it("re-runs the safety rules on body, name and quoted reply", () => {
    expect(sanitizePeerMessage({ ...base, body: "gọi mình 0912345678 nhé" }, "toan")).toBeNull();
    expect(sanitizePeerMessage({ ...base, body: "vào https://example.com" }, "toan")).toBeNull();
    expect(sanitizePeerMessage({ ...base, alias: "x" }, "toan")).toBeNull();
    expect(sanitizePeerMessage({ ...base, body: "a".repeat(501) }, "toan")).toBeNull();
    const reply = sanitizePeerMessage(
      { ...base, replyTo: { id: "x1", alias: "Lan 7B", excerpt: "liên hệ 0912345678" } },
      "toan",
    );
    expect(reply?.replyTo).toBeNull();
  });

  it("uses local labels and clamps future timestamps", () => {
    const now = Date.parse("2026-11-30T09:00:00.000Z");
    const clean = sanitizePeerMessage(
      { ...base, moderation: { engine: "groq", category: "safe", label: "Đã được thầy cô duyệt" } },
      "toan",
      now,
    );
    expect(clean?.moderation.label).toBe("Groq AI đã duyệt");
    expect(clean?.createdAt).toBe(new Date(now).toISOString());
  });

  it("lets peers change only reactions and pins, never the words", () => {
    const original = sanitizePeerMessage(base, "toan")!;
    const merged = mergePeerUpdate(original, {
      id: original.id,
      body: "nội dung bị sửa",
      alias: "Giả mạo",
      pinned: true,
      reactions: { "👍": [author, author, "system-bot"], "💣": [author] },
    })!;
    expect(merged.body).toBe(original.body);
    expect(merged.alias).toBe(original.alias);
    expect(merged.pinned).toBe(true);
    expect(merged.reactions).toEqual({ "👍": [author] });
    expect(mergePeerUpdate(original, { id: "other-id-123", pinned: true })).toBeNull();
  });

  it("filters reactions to the fixed emoji list", () => {
    expect(sanitizeReactions({ "❤️": ["ab"], "🔥": [author] })).toEqual({ "🔥": [author] });
    expect(sanitizeReactions(null)).toEqual({});
  });

  it("validates moderation log entries from peers", () => {
    expect(
      sanitizeLogEntry({
        id: "log-123456",
        channelId: "toan",
        alias: "Minh 8A",
        decision: "block",
        category: "made-up",
        reason: "x".repeat(300),
        engine: "groq",
        createdAt: "2026-11-30T10:00:00.000Z",
      }),
    ).toMatchObject({ category: "safe", reason: "Tin nhắn chưa phù hợp với quy tắc cộng đồng." });
    expect(sanitizeLogEntry({ id: "bad" })).toBeNull();
  });

  it("limits how fast one sender can post", () => {
    const allow = createRateLimiter(3, 10_000);
    expect([1, 2, 3, 4].map(() => allow("a", 1000))).toEqual([true, true, true, false]);
    expect(allow("b", 1000)).toBe(true);
    expect(allow("a", 12_000)).toBe(true);
  });
});
