/**
 * buddy-voice: speaks Buddy's lines with VieNeu v4 (https://docs.vieneu.io).
 *
 * The browser sends a short Vietnamese line, the Buddy character and
 * (optionally) one of the curated voices in ./voices.ts. This function checks
 * the Supabase session (guest sessions included), the text, the voice and the
 * quotas, then streams VieNeu's audio back unchanged:
 *   POST https://api.vieneu.io/api/v1/tts/stream
 *   outputFormat "pcm" (signed 16-bit little-endian, headerless), sampleRate 24000,
 *   framing "len32-frames": repeat { 4-byte big-endian length N, N bytes }, ending with N = 0.
 *
 * VIENEU_API_KEY stays on the server: it is read from the Edge Function's
 * secrets and sent only to api.vieneu.io. The voice catalogue is fetched
 * without it (GET /voices is public). Logs carry counts and codes only: never
 * the text, the user id or the key.
 *
 * Only plain Fetch/Streams APIs are used, so the Node tests run this file as is.
 */
import { BUDDY_UNSAFE_RE } from "../_shared/buddySafety.ts";
import {
  BUDDY_VOICES,
  CHARACTER_VOICES,
  PREVIEW_TEXT,
  VIENEU_ENGINE,
  VOICE_SPEED,
  findVoice,
  isCharacterId,
  type BuddyCharacterId,
} from "./voices.ts";

export const VIENEU_API = "https://api.vieneu.io/api/v1";
/** Requested output rate; the actual one comes back in X-Sample-Rate. */
export const VOICE_SAMPLE_RATE = 24_000;
/** VieNeu bills every request for at least this many characters. */
export const MIN_BILLED_CHARS = 50;

export interface VoiceLimits {
  /** Longest line accepted, in characters (code points). */
  maxTextChars: number;
  userRequestsPerHour: number;
  userCharsPerDay: number;
  /** Per running instance: a safety net for the whole site, not an exact global counter. */
  globalCharsPerDay: number;
  globalRequestsPerMinute: number;
}

export const DEFAULT_VOICE_LIMITS: Readonly<VoiceLimits> = {
  maxTextChars: 320,
  userRequestsPerHour: 40,
  userCharsPerDay: 4_000,
  globalCharsPerDay: 20_000,
  globalRequestsPerMinute: 30,
};

const LIMIT_BOUNDS: Record<keyof VoiceLimits, [number, number]> = {
  maxTextChars: [60, 600],
  userRequestsPerHour: [1, 600],
  userCharsPerDay: [100, 200_000],
  globalCharsPerDay: [500, 5_000_000],
  globalRequestsPerMinute: [1, 400],
};

const LIMIT_ENV: Record<keyof VoiceLimits, string> = {
  maxTextChars: "VOICE_MAX_CHARS",
  userRequestsPerHour: "VOICE_USER_REQUESTS_PER_HOUR",
  userCharsPerDay: "VOICE_USER_CHARS_PER_DAY",
  globalCharsPerDay: "VOICE_GLOBAL_CHARS_PER_DAY",
  globalRequestsPerMinute: "VOICE_GLOBAL_REQUESTS_PER_MINUTE",
};

/** Limits from optional environment variables; anything missing or out of bounds keeps its default. */
export function limitsFromEnv(read: (name: string) => string): VoiceLimits {
  const limits = { ...DEFAULT_VOICE_LIMITS };
  for (const key of Object.keys(LIMIT_ENV) as Array<keyof VoiceLimits>) {
    const raw = read(LIMIT_ENV[key]).trim();
    if (!/^\d{1,9}$/.test(raw)) continue;
    const value = Number(raw);
    const [min, max] = LIMIT_BOUNDS[key];
    if (value >= min && value <= max) limits[key] = value;
  }
  return limits;
}

const MAX_BODY_BYTES = 4_096;
const BODY_TIMEOUT_MS = 8_000;
/** Time allowed for VieNeu to answer with headers (both attempts together). */
const FIRST_BYTE_TIMEOUT_MS = 15_000;
/** Longest a whole stream may run. */
const STREAM_TIMEOUT_MS = 60_000;
/** A retry is only tried this early, so a slow failure is not doubled. */
const RETRY_WINDOW_MS = 6_000;
const RETRY_DELAY_MS = 400;
/** 50 s of 24 kHz 16-bit mono in one frame. */
const MAX_FRAME_BYTES = 2_400_000;
/** About 2 minutes of audio: far more than any accepted line needs. */
const MAX_STREAM_BYTES = 6_000_000;
const CATALOGUE_TTL_MS = 6 * 3_600_000;
const CATALOGUE_RETRY_MS = 5 * 60_000;
const PREVIEW_CACHE_ENTRIES = 16;
const PREVIEW_MAX_BYTES = 1_000_000;

export type VoiceErrorCode =
  | "not_found"
  | "origin_forbidden"
  | "method_not_allowed"
  | "not_configured"
  | "bad_request"
  | "unsupported_media"
  | "too_large"
  | "timeout"
  | "text_too_long"
  | "text_rejected"
  | "unsupported_character"
  | "unsupported_voice"
  | "session_invalid"
  | "auth_unavailable"
  | "rate_limited"
  | "daily_limit"
  | "voice_busy"
  | "voice_limit"
  | "voice_credits"
  | "voice_auth"
  | "voice_rejected"
  | "voice_unavailable"
  | "upstream_timeout"
  | "upstream_unreachable"
  | "invalid_audio"
  | "aborted";

/** Short Vietnamese messages. Account and billing details are never shown to students. */
const ERROR_TEXT: Record<VoiceErrorCode, string> = {
  not_found: "Không tìm thấy đường dẫn này.",
  origin_forbidden: "Trang web này không được phép dùng giọng nói AI.",
  method_not_allowed: "Phương thức không được hỗ trợ.",
  not_configured: "Giọng nói AI chưa được cấu hình trên máy chủ.",
  bad_request: "Yêu cầu giọng nói không hợp lệ.",
  unsupported_media: "Vui lòng gửi yêu cầu ở định dạng JSON.",
  too_large: "Yêu cầu quá lớn.",
  timeout: "Gửi yêu cầu quá lâu. Bạn thử lại nhé.",
  text_too_long: "Đoạn này quá dài để đọc thành tiếng.",
  text_rejected: "Đoạn này không thể đọc thành tiếng.",
  unsupported_character: "Nhân vật Buddy không hợp lệ.",
  unsupported_voice: "Giọng nói này hiện không dùng được.",
  session_invalid: "Phiên làm việc không hợp lệ. Bạn tải lại trang nhé.",
  auth_unavailable: "Chưa kiểm tra được phiên làm việc. Bạn thử lại sau nhé.",
  rate_limited: "Bạn dùng giọng nói AI hơi nhiều. Thử lại sau ít phút nhé.",
  daily_limit: "Hôm nay đã dùng hết lượt giọng nói AI.",
  voice_busy: "Máy chủ giọng nói đang bận. Thử lại sau nhé.",
  voice_limit: "Máy chủ giọng nói đang giới hạn lượt dùng. Thử lại sau nhé.",
  voice_credits: "Giọng nói AI tạm thời không khả dụng.",
  voice_auth: "Giọng nói AI tạm thời không khả dụng.",
  voice_rejected: "Giọng nói AI không đọc được đoạn này.",
  voice_unavailable: "Giọng nói AI tạm thời không khả dụng.",
  upstream_timeout: "Giọng nói AI phản hồi quá lâu.",
  upstream_unreachable: "Không kết nối được máy chủ giọng nói.",
  invalid_audio: "Âm thanh nhận được không hợp lệ.",
  aborted: "Yêu cầu đã bị hủy.",
};

type Fetcher = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

/* ------------------------------------------------------------------ */
/* Quotas and usage                                                    */
/* ------------------------------------------------------------------ */

const HOUR = 3_600_000;
const MINUTE = 60_000;
/** VieNeu resets daily caps at midnight in Vietnam (UTC+7); the quotas follow the same day. */
const VIETNAM_OFFSET = 7 * HOUR;

export function vietnamDay(now: number): string {
  return new Date(now + VIETNAM_OFFSET).toISOString().slice(0, 10);
}

function secondsToNextVietnamDay(now: number): number {
  const local = now + VIETNAM_OFFSET;
  const next = Math.floor(local / (24 * HOUR) + 1) * 24 * HOUR;
  return Math.max(1, Math.ceil((next - local) / 1000));
}

type QuotaResult =
  | { allowed: true }
  | { allowed: false; code: "rate_limited" | "daily_limit"; retryAfter: number };

export interface UsageSnapshot {
  day: string;
  requests: number;
  ok: number;
  failed: number;
  cancelled: number;
  previewHits: number;
  billedChars: number;
}

/**
 * Per-instance quotas and usage counters, kept in memory like the chat
 * function's MemoryQuota. VieNeu's own usage report (GET /v1/usage) is the
 * durable record of what was billed.
 */
export class VoiceUsage {
  private users = new Map<string, { hourStart: number; requests: number; day: string; chars: number }>();
  private global = { minuteStart: 0, requests: 0, day: "", chars: 0 };
  private stats: UsageSnapshot = { day: "", requests: 0, ok: 0, failed: 0, cancelled: 0, previewHits: 0, billedChars: 0 };
  private now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  consume(userId: string, billedChars: number, limits: VoiceLimits): QuotaResult {
    const now = this.now();
    const day = vietnamDay(now);
    if (this.global.day !== day) this.global = { ...this.global, day, chars: 0 };
    if (now >= this.global.minuteStart + MINUTE) this.global = { ...this.global, minuteStart: now, requests: 0 };
    for (const [id, entry] of this.users) {
      if (entry.day !== day && now >= entry.hourStart + HOUR) this.users.delete(id);
    }
    const user = this.users.get(userId) ?? { hourStart: now, requests: 0, day, chars: 0 };
    if (now >= user.hourStart + HOUR) {
      user.hourStart = now;
      user.requests = 0;
    }
    if (user.day !== day) {
      user.day = day;
      user.chars = 0;
    }
    if (user.chars + billedChars > limits.userCharsPerDay || this.global.chars + billedChars > limits.globalCharsPerDay) {
      return { allowed: false, code: "daily_limit", retryAfter: secondsToNextVietnamDay(now) };
    }
    if (user.requests >= limits.userRequestsPerHour) {
      return {
        allowed: false,
        code: "rate_limited",
        retryAfter: Math.max(1, Math.ceil((user.hourStart + HOUR - now) / 1000)),
      };
    }
    if (this.global.requests >= limits.globalRequestsPerMinute) {
      return {
        allowed: false,
        code: "rate_limited",
        retryAfter: Math.max(1, Math.ceil((this.global.minuteStart + MINUTE - now) / 1000)),
      };
    }
    user.requests += 1;
    user.chars += billedChars;
    this.global.requests += 1;
    this.global.chars += billedChars;
    this.users.set(userId, user);
    return { allowed: true };
  }

  /** Gives characters back when VieNeu did not finish (an unfinished stream is not billed). */
  refund(userId: string, billedChars: number): void {
    const user = this.users.get(userId);
    if (user) user.chars = Math.max(0, user.chars - billedChars);
    this.global.chars = Math.max(0, this.global.chars - billedChars);
  }

  record(outcome: "ok" | "failed" | "cancelled" | "preview_hit", billedChars = 0): void {
    const day = vietnamDay(this.now());
    if (this.stats.day !== day) {
      this.stats = { day, requests: 0, ok: 0, failed: 0, cancelled: 0, previewHits: 0, billedChars: 0 };
    }
    this.stats.requests += 1;
    if (outcome === "ok") {
      this.stats.ok += 1;
      this.stats.billedChars += billedChars;
    } else if (outcome === "failed") this.stats.failed += 1;
    else if (outcome === "cancelled") this.stats.cancelled += 1;
    else this.stats.previewHits += 1;
  }

  snapshot(): UsageSnapshot {
    return { ...this.stats };
  }
}

/* ------------------------------------------------------------------ */
/* Live catalogue and preview cache                                     */
/* ------------------------------------------------------------------ */

/** VieNeu's v4 voice ids, refreshed every 6 hours. Null until the first successful fetch. */
export class VoiceCatalogue {
  private ids: Set<string> | null = null;
  private fetchedAt = 0;
  private failedAt = 0;
  private pending: Promise<Set<string> | null> | null = null;
  private now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  available(fetcher: Fetcher): Promise<Set<string> | null> {
    const now = this.now();
    if (this.ids && now - this.fetchedAt < CATALOGUE_TTL_MS) return Promise.resolve(this.ids);
    if (this.failedAt && now - this.failedAt < CATALOGUE_RETRY_MS) return Promise.resolve(this.ids);
    if (!this.pending) {
      this.pending = this.load(fetcher).finally(() => {
        this.pending = null;
      });
    }
    return this.pending;
  }

  private async load(fetcher: Fetcher): Promise<Set<string> | null> {
    try {
      // The catalogue is public: no API key is sent.
      const response = await fetcher(`${VIENEU_API}/voices?engine=${VIENEU_ENGINE}`, {
        method: "GET",
        redirect: "error",
        headers: { Accept: "application/json", "User-Agent": "FocusBuddy/3.0" },
        signal: AbortSignal.timeout(6_000),
      });
      if (!response.ok) {
        await response.body?.cancel().catch(() => {});
        this.failedAt = this.now();
        return this.ids;
      }
      const data = (await response.json()) as { voices?: Array<{ id?: unknown; engine?: unknown }> };
      const ids = new Set<string>();
      for (const voice of Array.isArray(data?.voices) ? data.voices : []) {
        if (voice && voice.engine === VIENEU_ENGINE && typeof voice.id === "string") ids.add(voice.id);
      }
      if (ids.size === 0) {
        this.failedAt = this.now();
        return this.ids;
      }
      this.ids = ids;
      this.fetchedAt = this.now();
      this.failedAt = 0;
      return ids;
    } catch {
      this.failedAt = this.now();
      return this.ids;
    }
  }
}

/**
 * Finished preview streams (fixed server text, so nothing personal), kept per
 * instance so "Nghe thử" does not pay VieNeu again.
 */
export class PreviewCache {
  private entries = new Map<string, { bytes: Uint8Array; sampleRate: number }>();

  get(key: string): { bytes: Uint8Array; sampleRate: number } | undefined {
    const hit = this.entries.get(key);
    if (hit) {
      this.entries.delete(key);
      this.entries.set(key, hit);
    }
    return hit;
  }

  set(key: string, value: { bytes: Uint8Array; sampleRate: number }): void {
    if (value.bytes.length > PREVIEW_MAX_BYTES) return;
    this.entries.delete(key);
    this.entries.set(key, value);
    while (this.entries.size > PREVIEW_CACHE_ENTRIES) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }

  get size(): number {
    return this.entries.size;
  }
}

export interface VoiceEnv {
  SUPABASE_URL: string;
  SUPABASE_PUBLISHABLE_KEY: string;
  ALLOWED_ORIGIN: string;
  VIENEU_API_KEY: string;
  LIMITS: VoiceLimits;
  USAGE: VoiceUsage;
  CATALOGUE: VoiceCatalogue;
  PREVIEWS: PreviewCache;
}

/* ------------------------------------------------------------------ */
/* Request checks                                                       */
/* ------------------------------------------------------------------ */

function parseAllowedOrigins(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const url = new URL(item);
      if (url.protocol !== "https:" && !(url.protocol === "http:" && /^(localhost|127\.0\.0\.1)$/.test(url.hostname))) {
        throw new Error("insecure origin");
      }
      return url.origin;
    });
}

export function originAllowed(origin: string | null, env: Pick<VoiceEnv, "ALLOWED_ORIGIN">): boolean {
  if (!origin) return false;
  try {
    return parseAllowedOrigins(env.ALLOWED_ORIGIN).includes(origin);
  } catch {
    return false;
  }
}

function keyLooksValid(key: string): boolean {
  return /^vn_[A-Za-z0-9_-]{8,200}$/.test(key);
}

export function configured(env: VoiceEnv): boolean {
  try {
    const supabase = new URL(env.SUPABASE_URL);
    return (
      supabase.protocol === "https:" &&
      !supabase.username &&
      !supabase.password &&
      !supabase.search &&
      !supabase.hash &&
      supabase.pathname === "/" &&
      !/YOUR_PROJECT/i.test(env.SUPABASE_URL) &&
      parseAllowedOrigins(env.ALLOWED_ORIGIN).length > 0 &&
      !!env.SUPABASE_PUBLISHABLE_KEY &&
      !env.SUPABASE_PUBLISHABLE_KEY.startsWith("YOUR_") &&
      keyLooksValid(env.VIENEU_API_KEY)
    );
  } catch {
    return false;
  }
}

function corsHeaders(origin: string | null, env: VoiceEnv): Headers {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    Vary: "Origin",
  });
  if (originAllowed(origin, env)) {
    headers.set("Access-Control-Allow-Origin", origin!);
    headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
    headers.set(
      "Access-Control-Expose-Headers",
      "Retry-After, X-Sample-Rate, X-Voice-Id, X-Audio-Format, X-Stream-Format",
    );
    headers.set("Access-Control-Max-Age", "600");
  }
  return headers;
}

function jsonResponse(body: unknown, status: number, headers: Headers): Response {
  const out = new Headers(headers);
  out.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), { status, headers: out });
}

function jsonError(code: VoiceErrorCode, status: number, headers: Headers, retryAfter?: number): Response {
  const out = new Headers(headers);
  if (retryAfter !== undefined) out.set("Retry-After", String(Math.min(86_400, Math.max(1, Math.ceil(retryAfter)))));
  return jsonResponse({ error: ERROR_TEXT[code], code }, status, out);
}

/** One structured line per request: codes, counts and timings only. */
function log(event: string, fields: Record<string, string | number | boolean | undefined> = {}): void {
  console.log(JSON.stringify({ fn: "buddy-voice", event, ...fields }));
}

class VoiceInputError extends Error {
  code: VoiceErrorCode;
  status: number;
  constructor(code: VoiceErrorCode, status = 400) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

async function readJsonBody(request: Request): Promise<unknown> {
  if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")) {
    throw new VoiceInputError("unsupported_media", 415);
  }
  const declared = request.headers.get("Content-Length");
  if (declared && Number(declared) > MAX_BODY_BYTES) throw new VoiceInputError("too_large", 413);
  if (!request.body) throw new VoiceInputError("bad_request");
  const reader = request.body.getReader();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    void reader.cancel().catch(() => {});
  }, BODY_TIMEOUT_MS);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (timedOut) throw new VoiceInputError("timeout", 408);
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        throw new VoiceInputError("too_large", 413);
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof VoiceInputError) throw error;
    throw new VoiceInputError(timedOut ? "timeout" : "bad_request", timedOut ? 408 : 400);
  } finally {
    clearTimeout(timer);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new VoiceInputError("bad_request");
  }
}

/**
 * Normalises text for speech on the server side too: Unicode NFC, no control
 * or invisible characters, no bracket tags (the app never sends any, and v4
 * would drop tags it cannot voice) and no markup.
 */
export function cleanSpeechText(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/[\u{0}-\u{1f}\u{7f}-\u{9f}\u{ad}\u{200b}-\u{200f}\u{2028}-\u{202e}\u{2060}-\u{206f}\u{feff}]/gu, " ")
    .replace(/\[[^\]]{0,60}\]/g, " ")
    .replace(/<[^>]{0,120}>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type SpeakPurpose = "reply" | "line" | "preview";

export interface SpeakRequest {
  character: BuddyCharacterId;
  voiceId: string;
  speed: number;
  purpose: SpeakPurpose;
  text: string;
}

export function validateSpeakBody(body: unknown, limits: VoiceLimits): SpeakRequest {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new VoiceInputError("bad_request");
  const data = body as Record<string, unknown>;
  if (!isCharacterId(data.character)) throw new VoiceInputError("unsupported_character");
  const character = data.character;

  // Only voices from the curated list; anything else is refused, never passed on.
  let voiceId = CHARACTER_VOICES[character];
  if (data.voice !== undefined && data.voice !== null && data.voice !== "") {
    const voice = findVoice(data.voice);
    if (!voice) throw new VoiceInputError("unsupported_voice");
    voiceId = voice.id;
  }

  let speed: number = VOICE_SPEED.default;
  if (data.speed !== undefined) {
    if (typeof data.speed !== "number" || !Number.isFinite(data.speed)) throw new VoiceInputError("bad_request");
    if (data.speed < VOICE_SPEED.min || data.speed > VOICE_SPEED.max) throw new VoiceInputError("bad_request");
    speed = Math.round(data.speed * 100) / 100;
  }

  const purpose: SpeakPurpose =
    data.purpose === undefined ? "reply" : (data.purpose as SpeakPurpose);
  if (purpose !== "reply" && purpose !== "line" && purpose !== "preview") throw new VoiceInputError("bad_request");

  if (purpose === "preview") {
    // The server decides what a preview says; any text sent is ignored.
    return { character, voiceId, speed, purpose, text: PREVIEW_TEXT };
  }

  if (typeof data.text !== "string") throw new VoiceInputError("bad_request");
  if (data.text.length > limits.maxTextChars * 4) throw new VoiceInputError("text_too_long", 413);
  const text = cleanSpeechText(data.text);
  const length = [...text].length;
  if (length === 0) throw new VoiceInputError("bad_request");
  if (length > limits.maxTextChars) throw new VoiceInputError("text_too_long", 413);
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  // Speech is words: links, code and runs of symbols are not read aloud.
  if (letters < 2 || letters / length < 0.5) throw new VoiceInputError("text_rejected");
  if (/(?:https?:\/\/|www\.)/i.test(text)) throw new VoiceInputError("text_rejected");
  if (BUDDY_UNSAFE_RE.test(text)) throw new VoiceInputError("text_rejected");
  return { character, voiceId, speed, purpose, text };
}

async function authenticate(request: Request, env: VoiceEnv, fetcher: Fetcher): Promise<string | null> {
  const authorization = request.headers.get("Authorization");
  if (!authorization || !/^Bearer [A-Za-z0-9_.~-]{20,8192}$/.test(authorization)) return null;
  const response = await fetcher(`${env.SUPABASE_URL.replace(/\/$/, "")}/auth/v1/user`, {
    method: "GET",
    headers: { Authorization: authorization, apikey: env.SUPABASE_PUBLISHABLE_KEY },
    signal: AbortSignal.timeout(8_000),
    redirect: "error",
  });
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    if (response.status >= 500 || response.status === 429) throw new Error("auth_unavailable");
    return null;
  }
  const user = (await response.json()) as { id?: unknown };
  // Guest (anonymous) sessions are accepted; the id always comes from Supabase, never the client.
  if (
    typeof user.id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)
  ) {
    return null;
  }
  return user.id;
}

/* ------------------------------------------------------------------ */
/* VieNeu                                                               */
/* ------------------------------------------------------------------ */

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type UpstreamResult =
  | { kind: "response"; response: Response; controller: AbortController; attempts: number }
  | { kind: "aborted" | "timeout" | "unreachable"; attempts: number };

/**
 * Calls VieNeu's streaming endpoint. One retry, only for a network failure or a
 * 502/503 that arrives quickly (VieNeu refunds those), never for 4xx or 429.
 */
async function callVieNeu(
  speak: SpeakRequest,
  apiKey: string,
  fetcher: Fetcher,
  clientSignal: AbortSignal,
): Promise<UpstreamResult> {
  const controller = new AbortController();
  let timedOut = false;
  const firstByte = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, FIRST_BYTE_TIMEOUT_MS);
  const onClientAbort = () => controller.abort();
  clientSignal.addEventListener("abort", onClientAbort, { once: true });
  const started = Date.now();
  const body = JSON.stringify({
    text: speak.text,
    voiceId: speak.voiceId,
    engine: VIENEU_ENGINE,
    outputFormat: "pcm",
    sampleRate: VOICE_SAMPLE_RATE,
    speed: speak.speed,
    // Synthesise the text exactly as sent: no AI rewriting and no AI surcharge.
    aiRefine: false,
  });
  try {
    for (let attempt = 1; attempt <= 2; attempt++) {
      let response: Response;
      try {
        response = await fetcher(`${VIENEU_API}/tts/stream`, {
          method: "POST",
          redirect: "error",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            Accept: "application/octet-stream",
            "User-Agent": "FocusBuddy/3.0",
          },
          body,
          signal: controller.signal,
        });
      } catch {
        if (clientSignal.aborted) return { kind: "aborted", attempts: attempt };
        if (timedOut) return { kind: "timeout", attempts: attempt };
        if (attempt === 1 && Date.now() - started < RETRY_WINDOW_MS) {
          await delay(RETRY_DELAY_MS);
          continue;
        }
        return { kind: "unreachable", attempts: attempt };
      }
      if (
        (response.status === 502 || response.status === 503) &&
        attempt === 1 &&
        Date.now() - started < RETRY_WINDOW_MS
      ) {
        await response.body?.cancel().catch(() => {});
        await delay(RETRY_DELAY_MS);
        if (clientSignal.aborted) return { kind: "aborted", attempts: attempt };
        continue;
      }
      return { kind: "response", response, controller, attempts: attempt };
    }
    return { kind: "unreachable", attempts: 2 };
  } finally {
    clearTimeout(firstByte);
    clientSignal.removeEventListener("abort", onClientAbort);
  }
}

async function upstreamError(
  response: Response,
  controller: AbortController,
): Promise<{ code: VoiceErrorCode; status: number; retryAfter?: number }> {
  let message = "";
  // An error body that never finishes must not hold the request open.
  const timer = setTimeout(() => controller.abort(), 5_000);
  try {
    const data = (await response.json()) as { message?: unknown; error?: { message?: unknown } };
    const raw = typeof data?.message === "string" ? data.message : data?.error?.message;
    message = typeof raw === "string" ? raw : "";
  } catch {
    await response.body?.cancel().catch(() => {});
  } finally {
    clearTimeout(timer);
  }
  const status = response.status;
  if (status === 400) return /voice/i.test(message) ? { code: "unsupported_voice", status: 400 } : { code: "voice_rejected", status: 502 };
  if (status === 401) return { code: "voice_auth", status: 503 };
  if (status === 403) return { code: "voice_credits", status: 503 };
  if (status === 413) return { code: "text_too_long", status: 413 };
  if (status === 429) {
    const header = response.headers.get("Retry-After");
    const seconds = header && /^\d+$/.test(header.trim()) ? Number(header.trim()) : 60;
    return { code: "voice_limit", status: 429, retryAfter: Math.min(3_600, Math.max(1, seconds)) };
  }
  if (status === 502 || status === 503) return { code: "voice_busy", status: 503 };
  return { code: "voice_unavailable", status: 502 };
}

/**
 * Passes VieNeu's frames through while checking them: each frame must be a
 * whole number of 16-bit samples and not oversized, and the stream must end
 * with the zero-length marker. A stream that breaks any rule, stalls past the
 * time limit or ends early is ended with an error, so the browser stops it
 * instead of playing broken audio.
 */
function guardedStream(
  upstream: ReadableStream<Uint8Array>,
  controller: AbortController,
  done: (outcome: "ok" | "failed" | "cancelled", captured: Uint8Array | null) => void,
  capture: boolean,
): ReadableStream<Uint8Array> {
  const reader = upstream.getReader();
  const header = new Uint8Array(4);
  let headerFill = 0;
  let remaining = 0;
  let total = 0;
  let complete = false;
  let finished = false;
  const captured: Uint8Array[] = [];
  const timer = setTimeout(() => controller.abort(), STREAM_TIMEOUT_MS);
  const finish = (outcome: "ok" | "failed" | "cancelled") => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    let bytes: Uint8Array | null = null;
    if (outcome === "ok" && capture) {
      bytes = new Uint8Array(total);
      let offset = 0;
      for (const part of captured) {
        bytes.set(part, offset);
        offset += part.length;
      }
    }
    done(outcome, bytes);
  };

  return new ReadableStream<Uint8Array>({
    async pull(out) {
      let result: ReadableStreamReadResult<Uint8Array>;
      try {
        result = await reader.read();
      } catch {
        finish("failed");
        out.error(new Error("upstream stream failed"));
        return;
      }
      if (result.done) {
        if (complete) {
          finish("ok");
          out.close();
        } else {
          finish("failed");
          out.error(new Error("stream ended without its end marker"));
        }
        return;
      }
      let chunk = result.value;
      if (complete) return; // Nothing may follow the end marker.
      let i = 0;
      while (i < chunk.length) {
        if (remaining > 0) {
          const take = Math.min(remaining, chunk.length - i);
          remaining -= take;
          i += take;
          continue;
        }
        const take = Math.min(4 - headerFill, chunk.length - i);
        header.set(chunk.subarray(i, i + take), headerFill);
        headerFill += take;
        i += take;
        if (headerFill < 4) break;
        headerFill = 0;
        const size = ((header[0] << 24) | (header[1] << 16) | (header[2] << 8) | header[3]) >>> 0;
        if (size === 0) {
          complete = true;
          break;
        }
        if (size > MAX_FRAME_BYTES || size % 2 !== 0) {
          controller.abort();
          await reader.cancel().catch(() => {});
          finish("failed");
          out.error(new Error("invalid audio frame"));
          return;
        }
        remaining = size;
      }
      if (complete) chunk = chunk.subarray(0, i);
      total += chunk.length;
      if (total > MAX_STREAM_BYTES) {
        controller.abort();
        await reader.cancel().catch(() => {});
        finish("failed");
        out.error(new Error("stream too long"));
        return;
      }
      if (capture) captured.push(chunk.slice());
      out.enqueue(chunk);
      if (complete) {
        // The end marker arrived: release VieNeu's connection and close.
        await reader.cancel().catch(() => {});
        finish("ok");
        out.close();
      }
    },
    async cancel() {
      // The browser stopped listening (new reply, mute, closed tab): stop VieNeu too.
      controller.abort();
      await reader.cancel().catch(() => {});
      finish("cancelled");
    },
  });
}

function audioHeaders(base: Headers, sampleRate: number, voiceId: string): Headers {
  const headers = new Headers(base);
  headers.set("Content-Type", "application/octet-stream");
  headers.set("X-Sample-Rate", String(sampleRate));
  headers.set("X-Audio-Format", "pcm_s16le");
  headers.set("X-Stream-Format", "len32-frames");
  headers.set("X-Voice-Id", voiceId);
  return headers;
}

/* ------------------------------------------------------------------ */
/* Entry point                                                          */
/* ------------------------------------------------------------------ */

export async function handleVoiceRequest(
  request: Request,
  env: VoiceEnv,
  fetcher: Fetcher = fetch,
): Promise<Response> {
  const origin = request.headers.get("Origin");
  const headers = corsHeaders(origin, env);
  const path = new URL(request.url).pathname.replace(/\/+$/, "");
  const route = path.endsWith("/speak")
    ? "speak"
    : path.endsWith("/voices")
      ? "voices"
      : path.endsWith("/health")
        ? "health"
        : null;
  if (!route) return jsonError("not_found", 404, headers);
  if (request.method === "OPTIONS") {
    return originAllowed(origin, env)
      ? new Response(null, { status: 204, headers })
      : jsonError("origin_forbidden", 403, headers);
  }

  if (route === "health") {
    if (request.method !== "GET") return jsonError("method_not_allowed", 405, headers);
    const ready = configured(env);
    return jsonResponse({ ready, engine: VIENEU_ENGINE }, ready ? 200 : 503, headers);
  }

  if (route === "voices") {
    if (request.method !== "GET") return jsonError("method_not_allowed", 405, headers);
    const available = await env.CATALOGUE.available(fetcher);
    const out = new Headers(headers);
    // Public, non-personal data: browsers may keep it for an hour.
    out.set("Cache-Control", "public, max-age=3600");
    return jsonResponse(
      {
        engine: VIENEU_ENGINE,
        // True when the function has its VieNeu key (never the key itself).
        ready: configured(env),
        checked: available !== null,
        voices: BUDDY_VOICES.map((voice) => ({ ...voice, available: available ? available.has(voice.id) : true })),
        characters: CHARACTER_VOICES,
        speed: VOICE_SPEED,
        maxChars: env.LIMITS.maxTextChars,
      },
      200,
      out,
    );
  }

  // route === "speak"
  if (!originAllowed(origin, env)) return jsonError("origin_forbidden", 403, headers);
  if (request.method !== "POST") return jsonError("method_not_allowed", 405, headers);
  if (!configured(env)) return jsonError("not_configured", 503, headers);

  let speak: SpeakRequest;
  try {
    speak = validateSpeakBody(await readJsonBody(request), env.LIMITS);
  } catch (error) {
    const input = error instanceof VoiceInputError ? error : new VoiceInputError("bad_request");
    log("rejected", { code: input.code });
    return jsonError(input.code, input.status, headers);
  }

  let userId: string | null;
  try {
    userId = await authenticate(request, env, fetcher);
  } catch {
    return jsonError("auth_unavailable", 503, headers);
  }
  if (!userId) return jsonError("session_invalid", 401, headers);
  if (request.signal.aborted) return jsonError("aborted", 408, headers);

  const available = await env.CATALOGUE.available(fetcher);
  if (available && !available.has(speak.voiceId)) {
    log("voice_missing", { voice: speak.voiceId });
    return jsonError("unsupported_voice", 400, headers);
  }

  const previewKey = `${speak.voiceId}|${speak.speed}`;
  if (speak.purpose === "preview") {
    const hit = env.PREVIEWS.get(previewKey);
    if (hit) {
      env.USAGE.record("preview_hit");
      log("preview_cache", { voice: speak.voiceId });
      return new Response(hit.bytes.slice(), {
        status: 200,
        headers: audioHeaders(headers, hit.sampleRate, speak.voiceId),
      });
    }
  }

  const billed = Math.max(MIN_BILLED_CHARS, [...speak.text].length);
  const quota = env.USAGE.consume(userId, billed, env.LIMITS);
  if (!quota.allowed) {
    log("quota", { code: quota.code });
    return jsonError(quota.code, 429, headers, quota.retryAfter);
  }

  const started = Date.now();
  const upstream = await callVieNeu(speak, env.VIENEU_API_KEY, fetcher, request.signal);
  if (upstream.kind !== "response") {
    env.USAGE.refund(userId, billed);
    env.USAGE.record(upstream.kind === "aborted" ? "cancelled" : "failed");
    log("upstream_failed", { reason: upstream.kind, attempts: upstream.attempts, ms: Date.now() - started });
    if (upstream.kind === "aborted") return jsonError("aborted", 408, headers);
    return upstream.kind === "timeout"
      ? jsonError("upstream_timeout", 504, headers)
      : jsonError("upstream_unreachable", 502, headers);
  }

  const { response, controller } = upstream;
  const requestId = response.headers.get("X-Request-Id") ?? undefined;
  if (!response.ok) {
    const mapped = await upstreamError(response, controller);
    env.USAGE.refund(userId, billed);
    env.USAGE.record("failed");
    const fields = { status: response.status, code: mapped.code, voice: speak.voiceId, upstream_request: requestId };
    if (mapped.code === "voice_auth" || mapped.code === "voice_credits") {
      // For the operator: the key was refused, or the VieNeu plan is out of tokens or expired.
      console.error(JSON.stringify({ fn: "buddy-voice", event: "vieneu_account", ...fields }));
    } else {
      log("upstream_error", fields);
    }
    return jsonError(mapped.code, mapped.status, headers, mapped.retryAfter);
  }

  const sampleRate = Number(response.headers.get("X-Sample-Rate"));
  if (
    response.headers.get("X-Output-Format") !== "pcm" ||
    response.headers.get("X-Stream-Format") !== "len32-frames" ||
    ![8_000, 16_000, 22_050, 24_000, 44_100, 48_000].includes(sampleRate) ||
    !response.body
  ) {
    controller.abort();
    await response.body?.cancel().catch(() => {});
    env.USAGE.refund(userId, billed);
    env.USAGE.record("failed");
    log("invalid_audio", { upstream_request: requestId });
    return jsonError("invalid_audio", 502, headers);
  }

  const user = userId;
  const body = guardedStream(
    response.body,
    controller,
    (outcome, captured) => {
      if (outcome !== "ok") env.USAGE.refund(user, billed);
      env.USAGE.record(outcome, outcome === "ok" ? billed : 0);
      if (outcome === "ok" && captured && speak.purpose === "preview") {
        env.PREVIEWS.set(previewKey, { bytes: captured, sampleRate });
      }
      log("speech", {
        outcome,
        purpose: speak.purpose,
        voice: speak.voiceId,
        chars: billed,
        ms: Date.now() - started,
        upstream_request: requestId,
      });
    },
    speak.purpose === "preview",
  );
  return new Response(body, { status: 200, headers: audioHeaders(headers, sampleRate, speak.voiceId) });
}
