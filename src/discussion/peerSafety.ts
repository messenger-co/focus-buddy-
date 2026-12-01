/**
 * Safety checks for data that arrives from other browsers over the shared
 * Supabase Realtime broadcast channel. Broadcast payloads are not signed by
 * a server, so every field is treated as untrusted: shape, size, channel,
 * author and wording are validated again on every receiving device.
 */
import {
  MAX_DISCUSSION_MESSAGE_LENGTH,
  normalizeMessageText,
  runRuleModeration,
  validateDisplayName,
  type ModerationCategory,
} from "./moderation";
import {
  DISCORD_CHANNELS,
  REACTION_EMOJIS,
  type DiscordMessage,
  type ModerationLogEntry,
} from "./discordTypes";

const CHANNEL_IDS = new Set(DISCORD_CHANNELS.map((channel) => channel.id));
const BUDDIES = new Set([
  "fox",
  "owl",
  "cat",
  "rabbit",
  "panda",
  "dragon",
  "axolotl",
  "penguin",
]);
const CATEGORIES = new Set<ModerationCategory>([
  "safe",
  "profanity",
  "harassment",
  "personal_info",
  "external_link",
  "spam",
  "unsafe_content",
]);
const ID_RE = /^[A-Za-z0-9_-]{6,80}$/;
const MAX_REACTORS = 200;

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** Ids are random client ids; reserved prefixes belong to this device only. */
export function isPeerId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    ID_RE.test(value) &&
    !value.startsWith("seed-") &&
    !value.startsWith("system-")
  );
}

/** Peers may only name a reaction from the fixed emoji list. */
export function sanitizeReactions(value: unknown): Record<string, string[]> {
  const raw = record(value);
  const clean: Record<string, string[]> = {};
  if (!raw) return clean;
  for (const emoji of REACTION_EMOJIS) {
    const list = raw[emoji];
    if (!Array.isArray(list)) continue;
    const ids = [...new Set(list.filter(isPeerId))].slice(0, MAX_REACTORS);
    if (ids.length) clean[emoji] = ids;
  }
  return clean;
}

function safeAlias(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const check = validateDisplayName(value);
  return check.ok ? check.cleaned : null;
}

function safeTime(value: unknown, now: number): string | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  // Clamp clocks that run ahead so a peer cannot pin itself to the bottom.
  return new Date(Math.min(time, now)).toISOString();
}

/**
 * Returns a clean copy of a peer message, or null when anything is missing,
 * oversized, impersonates the system, or fails the local safety rules.
 */
export function sanitizePeerMessage(
  value: unknown,
  channelId: unknown,
  now = Date.now(),
): DiscordMessage | null {
  const raw = record(value);
  if (!raw || typeof channelId !== "string" || !CHANNEL_IDS.has(channelId))
    return null;
  if (raw.channelId !== channelId) return null;
  if (!isPeerId(raw.id) || !isPeerId(raw.authorId)) return null;
  if (typeof raw.body !== "string") return null;
  const body = normalizeMessageText(raw.body);
  if (
    !body ||
    body.length > MAX_DISCUSSION_MESSAGE_LENGTH ||
    runRuleModeration(body).decision !== "allow"
  )
    return null;
  const alias = safeAlias(raw.alias);
  const createdAt = safeTime(raw.createdAt, now);
  if (!alias || !createdAt) return null;
  let replyTo: DiscordMessage["replyTo"] = null;
  const reply = record(raw.replyTo);
  if (reply) {
    const replyAlias = safeAlias(reply.alias);
    const excerpt =
      typeof reply.excerpt === "string"
        ? normalizeMessageText(reply.excerpt).slice(0, 96)
        : "";
    if (
      typeof reply.id === "string" &&
      reply.id.length <= 80 &&
      replyAlias &&
      (!excerpt || runRuleModeration(excerpt).decision === "allow")
    )
      replyTo = { id: reply.id, alias: replyAlias, excerpt };
  }
  const moderation = record(raw.moderation);
  const engine = moderation?.engine === "groq" ? "groq" : "rules";
  return {
    id: raw.id,
    channelId,
    authorId: raw.authorId,
    alias,
    className:
      typeof raw.className === "string" && /^[\p{L}\p{N} ]{1,14}$/u.test(raw.className)
        ? raw.className
        : "THCS",
    buddy: typeof raw.buddy === "string" && BUDDIES.has(raw.buddy) ? raw.buddy : "fox",
    body,
    createdAt,
    pinned: raw.pinned === true,
    replyTo,
    reactions: sanitizeReactions(raw.reactions),
    moderation: {
      engine,
      category: "safe",
      // Labels come from this device, never from the sender.
      label: engine === "groq" ? "Groq AI đã duyệt" : "Đã kiểm duyệt",
    },
  };
}

/** Peers can only change reactions and the pin flag of a message we already have. */
export function mergePeerUpdate(
  existing: DiscordMessage,
  value: unknown,
): DiscordMessage | null {
  const raw = record(value);
  if (!raw || raw.id !== existing.id) return null;
  return {
    ...existing,
    pinned: typeof raw.pinned === "boolean" ? raw.pinned : existing.pinned,
    reactions:
      raw.reactions === undefined
        ? existing.reactions
        : sanitizeReactions(raw.reactions),
  };
}

export function sanitizeLogEntry(
  value: unknown,
  now = Date.now(),
): ModerationLogEntry | null {
  const raw = record(value);
  if (!raw || !isPeerId(raw.id)) return null;
  const alias = safeAlias(raw.alias);
  const createdAt = safeTime(raw.createdAt, now);
  if (
    !alias ||
    !createdAt ||
    typeof raw.channelId !== "string" ||
    !CHANNEL_IDS.has(raw.channelId) ||
    (raw.decision !== "allow" && raw.decision !== "block")
  )
    return null;
  const category = CATEGORIES.has(raw.category as ModerationCategory)
    ? (raw.category as ModerationCategory)
    : "safe";
  const reason =
    typeof raw.reason === "string" &&
    raw.reason.length <= 200 &&
    runRuleModeration(raw.reason).decision === "allow"
      ? raw.reason
      : raw.decision === "block"
        ? "Tin nhắn chưa phù hợp với quy tắc cộng đồng."
        : "Nội dung phù hợp với môi trường học tập.";
  return {
    id: raw.id,
    channelId: raw.channelId,
    alias,
    decision: raw.decision,
    category,
    reason,
    engine: raw.engine === "groq" ? "groq" : "rules",
    createdAt,
  };
}

/** Sliding-window limit per sender, so one device cannot flood everyone. */
export function createRateLimiter(limit: number, windowMs: number) {
  const seen = new Map<string, number[]>();
  return (key: string, now = Date.now()) => {
    const recent = (seen.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      seen.set(key, recent);
      return false;
    }
    recent.push(now);
    seen.set(key, recent);
    if (seen.size > 500) {
      for (const [id, times] of seen)
        if (!times.some((t) => now - t < windowMs)) seen.delete(id);
    }
    return true;
  };
}

const MUTED_KEY = "focus-buddy-discussion-muted-v1";

/** Authors this student chose to hide. Stored only on this device. */
export function readMutedAuthors(): Set<string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(MUTED_KEY) || "[]");
    return new Set(Array.isArray(parsed) ? parsed.filter(isPeerId).slice(-200) : []);
  } catch {
    return new Set();
  }
}

export function saveMutedAuthors(ids: Set<string>) {
  try {
    localStorage.setItem(MUTED_KEY, JSON.stringify([...ids].slice(-200)));
  } catch {
    /* Muting still applies for this visit. */
  }
}
