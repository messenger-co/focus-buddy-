import { beforeEach, describe, expect, it } from "vitest";
import type { DiscordMessage } from "./discordTypes";
import { classLabel, dayLabel, groupMessages, isNews, markSeen, readSeen, whenShort } from "./threads";

const message = (id: string, authorId: string, createdAt: string, extra: Partial<DiscordMessage> = {}): DiscordMessage => ({
  id,
  channelId: "tu-hoc",
  authorId,
  alias: authorId,
  className: "8A",
  buddy: "owl",
  body: id,
  createdAt,
  pinned: false,
  reactions: {},
  moderation: { engine: "rules", category: "safe", label: "" },
  ...extra,
});
const shape = (messages: DiscordMessage[], mine: string[] = []) =>
  groupMessages(messages, (m) => mine.includes(m.id)).map((d) => [d.day, d.runs.map((r) => r.items.map((m) => m.id).join("+"))]);

describe("messages as a conversation", () => {
  it("puts words one person wrote within five minutes under one name", () => {
    expect(
      shape([
        message("a1", "vy", "2026-12-21T12:00:00Z"),
        message("a2", "vy", "2026-12-21T12:04:00Z"),
        message("b1", "nam", "2026-12-21T12:04:30Z"),
        message("a3", "vy", "2026-12-21T12:05:00Z"),
        message("a4", "vy", "2026-12-21T12:11:00Z"),
      ]),
    ).toEqual([["2026-12-21", ["a1+a2", "b1", "a3", "a4"]]]);
  });

  it("starts a new day at midnight in Vietnam", () => {
    expect(
      shape([message("a1", "vy", "2026-12-21T16:59:00Z"), message("a2", "vy", "2026-12-21T17:01:00Z")]),
    ).toEqual([
      ["2026-12-21", ["a1"]],
      ["2026-12-22", ["a2"]],
    ]);
  });

  it("keeps a student's words together though every visit has its own id, and never mixes in a namesake", () => {
    const early = message("m1", "visit-1", "2026-12-21T12:00:00Z", { alias: "Minh 8A" });
    const later = message("m2", "visit-2", "2026-12-21T12:01:00Z", { alias: "Minh 8A" });
    const other = message("m3", "visit-3", "2026-12-21T12:02:00Z", { alias: "Minh 8A" });
    expect(shape([early, later, other], ["m1", "m2"])).toEqual([["2026-12-21", ["m1+m2", "m3"]]]);
  });

  it("names days the way students do", () => {
    const now = Date.parse("2026-12-22T02:00:00Z");
    expect(dayLabel("2026-12-22", now)).toBe("Hôm nay");
    expect(dayLabel("2026-12-21", now)).toBe("Hôm qua");
    expect(dayLabel("2026-12-19", now)).toBe("Thứ Bảy, 19/12");
    expect(whenShort("2026-12-21T03:00:00Z", now)).toBe("Hôm qua");
    expect(whenShort("2026-12-12T03:00:00Z", now)).toBe("12/12");
    expect(classLabel("THCS")).toBe("THCS Đồng Giao");
    expect(classLabel("8A")).toBe("Lớp 8A");
  });
});

describe("what is new in a room", () => {
  beforeEach(() => localStorage.clear());

  it("counts everything said before the first visit as read", () => {
    const seen = readSeen(Date.parse("2026-12-22T02:00:00Z"));
    expect(isNews(seen, "toan", message("old", "vy", "2026-12-21T12:00:00Z"))).toBe(false);
    expect(isNews(seen, "toan", message("new", "vy", "2026-12-22T03:00:00Z"))).toBe(true);
    expect(isNews(seen, "toan", undefined)).toBe(false);
  });

  it("remembers what was read, room by room, after a refresh", () => {
    markSeen(readSeen(Date.parse("2026-12-22T02:00:00Z")), "toan", "2026-12-22T03:00:00Z");
    const seen = readSeen();
    expect(isNews(seen, "toan", message("read", "vy", "2026-12-22T03:00:00Z"))).toBe(false);
    expect(isNews(seen, "go-bai", message("unread", "vy", "2026-12-22T03:00:00Z"))).toBe(true);
    expect(markSeen(seen, "toan", "2026-12-22T01:00:00Z")).toBe(seen);
  });
});
