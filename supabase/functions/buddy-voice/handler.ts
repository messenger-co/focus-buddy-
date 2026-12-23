/**
 * buddy-voice: speaks Buddy's lines with ElevenLabs text to speech.
 *
 * The browser sends a short Vietnamese line, the Buddy character and
 * (optionally) one of the curated voices in ./voices.ts. This function checks
 * the Supabase session (guest sessions included), the text, the voice and the
 * quotas, then asks ElevenLabs for the audio and streams it back:
 *   POST https://api.elevenlabs.io/v1/text-to-speech/<voice_id>/stream?output_format=pcm_24000
 *   JSON body with the Flash v2.5 model and language_code "vi"
 *   (signed 16-bit little-endian, headerless, 24 kHz).
 * The browser receives the same "len32-frames" stream as before:
 *   repeat { 4-byte big-endian length N, N bytes of PCM }, ending with N = 0.
 *
 * ELEVENLABS_API_KEY stays on the server: it is read from the Edge Function's
 * secrets and sent only to api.elevenlabs.io. Logs
 * carry counts and codes only: never the text, the user id or the key.
 *
 * Only plain Fetch/Streams APIs are used, so the Node tests run this file as is.
 */
import { BUDDY_UNSAFE_RE } from "../_shared/buddySafety.ts";
import {
  BACKUP_VOICE_ID,
  BUDDY_VOICES,
  CHARACTER_VOICES,
  PREVIEW_TEXT,
  VOICE_ENGINE,
  VOICE_SPEED,
  findVoice,
  isCharacterId,
  type BuddyCharacterId,
} from "./voices.ts";

export const ELEVENLABS_API = "https://api.elevenlabs.io";
/** Flash v2.5 speaks Vietnamese and costs half a credit per character. */
export const ELEVENLABS_MODEL = "eleven_flash_v2_5";
/** Raw PCM: no WAV header, so the bytes can be framed for the browser as they arrive. */
export const ELEVENLABS_OUTPUT_FORMAT = "pcm_24000";
/** The sample rate of ELEVENLABS_OUTPUT_FORMAT. */
export const VOICE_SAMPLE_RATE = 24_000;

export interface VoiceLimits {
  /** Longest line accepted, in characters (code points). */
  maxTextChars: number;
  userRequestsPerHour: number;
  userCharsPerDay: number;
  /** Per running instance: a safety net for the whole site, not an exact global counter. */
  globalCharsPerDay: number;
  globalRequestsPerMinute: number;
}

/**
 * ElevenLabs' free plan has 10,000 credits a month, and Flash v2.5 costs half
 * a credit per character: about 20,000 characters a month. The site-wide
 * default of 640 characters a day stays under it (at most 19,840 a month).
 * The free plan allows two requests at a time, so the per-minute cap is low,
 * and one student gets at most 400 characters a day so the day's share lasts.
 */
export const DEFAULT_VOICE_LIMITS: Readonly<VoiceLimits> = {
  maxTextChars: 320,
  userRequestsPerHour: 40,
  userCharsPerDay: 400,
  globalCharsPerDay: 640,
  globalRequestsPerMinute: 10,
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
/** Time allowed for ElevenLabs to answer with headers (both attempts together). */
const FIRST_BYTE_TIMEOUT_MS = 15_000;
/** Longest a whole stream may run. */
const STREAM_TIMEOUT_MS = 60_000;
/** A retry is only tried this early, so a slow failure is not doubled. */
const RETRY_WINDOW_MS = 6_000;
const RETRY_DELAY_MS = 400;
/** Largest frame sent to the browser: about 1.4 s of 24 kHz 16-bit mono. */
const MAX_FRAME_BYTES = 65_536;
/** About 2 minutes of audio: far more than any accepted line needs. */
const MAX_STREAM_BYTES = 6_000_000;
const CATALOGUE_TTL_MS = 6 * 3_600_000;
const CATALOGUE_RETRY_MS = 5 * 60_000;
const REFUSED_TTL_MS = 3_600_000;
const PREVIEW_CACHE_ENTRIES = 48;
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
/** Daily quotas reset at midnight in Vietnam (UTC+7), when students' school day starts over. */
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
 * function's MemoryQuota. ElevenLabs' usage page is the durable
 * record of what was used.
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

  /** Gives characters back to the quota when the speech did not finish. */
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

/**
 * The voice ids the ElevenLabs account can use, refreshed every 6 hours.
 * Null until the first successful fetch, or while the key is not configured.
 */
export class VoiceCatalogue {
  private ids: Set<string> | null = null;
  private fetchedAt = 0;
  private failedAt = 0;
  private pending: Promise<Set<string> | null> | null = null;
  private now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  available(fetcher: Fetcher, env: Pick<VoiceEnv, "ELEVENLABS_API_KEY">): Promise<Set<string> | null> {
    if (!speechConfigured(env)) return Promise.resolve(null);
    const now = this.now();
    if (this.ids && now - this.fetchedAt < CATALOGUE_TTL_MS) return Promise.resolve(this.ids);
    if (this.failedAt && now - this.failedAt < CATALOGUE_RETRY_MS) return Promise.resolve(this.ids);
    if (!this.pending) {
      this.pending = this.load(fetcher, env).finally(() => {
        this.pending = null;
      });
    }
    return this.pending;
  }

  private async load(
    fetcher: Fetcher,
    env: Pick<VoiceEnv, "ELEVENLABS_API_KEY">,
  ): Promise<Set<string> | null> {
    try {
      // The account's voice list needs the key; the request goes only to api.elevenlabs.io.
      const response = await fetcher(`${ELEVENLABS_API}/v1/voices`, {
        method: "GET",
        redirect: "error",
        headers: {
          Accept: "application/json",
          "xi-api-key": env.ELEVENLABS_API_KEY,
          "User-Agent": "FocusBuddy/3.0",
        },
        signal: AbortSignal.timeout(6_000),
      });
      if (!response.ok) {
        await response.body?.cancel().catch(() => {});
        this.failedAt = this.now();
        return this.ids;
      }
      const data = (await response.json()) as { voices?: Array<{ voice_id?: unknown }> };
      const ids = new Set<string>();
      for (const voice of Array.isArray(data?.voices) ? data.voices : []) {
        if (voice && typeof voice.voice_id === "string") ids.add(voice.voice_id);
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
 * Library voices ElevenLabs refused for this account, kept per instance so
 * every line does not ask again. Forgotten after an hour, so a changed plan is
 * noticed without a new deployment.
 */
export class VoiceRefusals {
  private refusedAt = new Map<string, number>();
  private now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  add(voiceId: string): void {
    this.refusedAt.set(voiceId, this.now());
  }

  has(voiceId: string): boolean {
    const at = this.refusedAt.get(voiceId);
    return at !== undefined && this.now() - at < REFUSED_TTL_MS;
  }
}

/**
 * Finished streams of the preview and of Buddy's prewritten lines, which the
 * app marks as shareable because they hold nothing personal. Kept per instance,
 * so a class opening the site together uses ElevenLabs credits once per line.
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
  /** ElevenLabs API key (an Edge Function secret). */
  ELEVENLABS_API_KEY: string;
  LIMITS: VoiceLimits;
  USAGE: VoiceUsage;
  CATALOGUE: VoiceCatalogue;
  REFUSED: VoiceRefusals;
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

/** An ElevenLabs key in the shape ElevenLabs issues ("sk_" then letters and digits); never sent anywhere when wrong. */
function speechConfigured(env: Pick<VoiceEnv, "ELEVENLABS_API_KEY">): boolean {
  return /^sk_[A-Za-z0-9]{20,128}$/.test(env.ELEVENLABS_API_KEY);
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
      speechConfigured(env)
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
 * or invisible characters, no bracket tags (the app never sends any) and no
 * markup, so nothing can be read as SSML.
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
  /** Prewritten text with nothing personal in it: its audio may be used again. */
  shareable: boolean;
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
    return { character, voiceId, speed, purpose, text: PREVIEW_TEXT, shareable: true };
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
  return { character, voiceId, speed, purpose, text, shareable: data.shareable === true };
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
/* ElevenLabs                                                           */
/* ------------------------------------------------------------------ */

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type UpstreamResult =
  | { kind: "response"; response: Response; controller: AbortController; attempts: number }
  | { kind: "aborted" | "timeout" | "unreachable"; attempts: number };

/** The JSON ElevenLabs reads: the line, the Flash model, Vietnamese, and the speed (ElevenLabs allows 0.7 to 1.2). */
export function speechBody(speak: Pick<SpeakRequest, "speed" | "text">): string {
  const speed = Math.min(1.2, Math.max(0.7, speak.speed));
  return JSON.stringify({
    text: speak.text,
    model_id: ELEVENLABS_MODEL,
    language_code: "vi",
    voice_settings: { speed },
  });
}

/**
 * Calls ElevenLabs' streaming text to speech endpoint. One retry, only for a network failure
 * or a 502/503 that arrives quickly, never for 4xx or 429.
 */
async function callElevenLabs(
  speak: SpeakRequest,
  env: Pick<VoiceEnv, "ELEVENLABS_API_KEY">,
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
  const body = speechBody(speak);
  try {
    for (let attempt = 1; attempt <= 2; attempt++) {
      let response: Response;
      try {
        const url = `${ELEVENLABS_API}/v1/text-to-speech/${encodeURIComponent(speak.voiceId)}/stream?output_format=${ELEVENLABS_OUTPUT_FORMAT}`;
        response = await fetcher(url, {
          method: "POST",
          redirect: "error",
          headers: {
            "xi-api-key": env.ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
            Accept: "audio/pcm",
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

/**
 * Reads only the short machine-readable reason ElevenLabs puts in an error
 * body (detail.status or detail.code, e.g. "quota_exceeded"). At most 4 KB and
 * 3 seconds are spent; the message text, which may name the account, is never
 * kept or logged.
 */
async function errorReason(response: Response): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  const read = (async () => {
    while (size < 4_096) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      size += value.length;
    }
  })().catch(() => {});
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([read, new Promise((resolve) => (timer = setTimeout(resolve, 3_000)))]);
  clearTimeout(timer);
  reader.cancel().catch(() => {});
  const bytes = new Uint8Array(Math.min(size, 4_096));
  let offset = 0;
  for (const part of parts) {
    if (offset >= bytes.length) break;
    bytes.set(part.subarray(0, bytes.length - offset), offset);
    offset += part.length;
  }
  try {
    const detail = (JSON.parse(new TextDecoder().decode(bytes)) as { detail?: { status?: unknown; code?: unknown } })
      .detail;
    const reason = [detail?.status, detail?.code].find((v) => typeof v === "string");
    return typeof reason === "string" && /^[a-z_]{1,64}$/.test(reason) ? reason : "";
  } catch {
    return "";
  }
}

interface UpstreamError {
  code: VoiceErrorCode;
  status: number;
  retryAfter?: number;
  /** ElevenLabs' short reason code, for the logs only. */
  reason?: string;
  /** ElevenLabs refused the voice itself: it is gone, or the plan may not use a library voice. */
  voiceRefused?: boolean;
}

/** ElevenLabs' error statuses as safe codes. */
async function upstreamError(response: Response, controller: AbortController): Promise<UpstreamError> {
  const reason = response.status >= 400 && response.status <= 422 ? await errorReason(response) : "";
  if (!reason) response.body?.cancel().catch(() => {});
  controller.abort();
  const mapped = errorCode(response, reason);
  const voiceRefused =
    response.status === 402 || response.status === 404 || /^voice_|library|paid_plan|free_user/.test(reason);
  return { ...mapped, reason, voiceRefused };
}

function errorCode(response: Response, reason: string): UpstreamError {
  const status = response.status;
  // The free plan's monthly credits are used up, or the voice needs a paid plan.
  if (status === 402 || /quota|credit|payment|paid_plan/.test(reason)) return { code: "voice_credits", status: 503 };
  if (status === 401 || status === 403) return { code: "voice_auth", status: 503 };
  if (status === 400 || status === 422) return { code: "voice_rejected", status: 502 };
  if (status === 404) return { code: "unsupported_voice", status: 400 };
  if (status === 413) return { code: "text_too_long", status: 413 };
  if (status === 429) {
    const header = response.headers.get("Retry-After");
    const seconds = header && /^\d+$/.test(header.trim()) ? Number(header.trim()) : 30;
    return { code: "voice_limit", status: 429, retryAfter: Math.min(3_600, Math.max(1, seconds)) };
  }
  if (status === 502 || status === 503) return { code: "voice_busy", status: 503 };
  return { code: "voice_unavailable", status: 502 };
}

/** One len32 frame: a 4-byte big-endian length, then that many bytes. */
function frame(pcm: Uint8Array): Uint8Array {
  const out = new Uint8Array(4 + pcm.length);
  new DataView(out.buffer).setUint32(0, pcm.length);
  out.set(pcm, 4);
  return out;
}

/**
 * Turns ElevenLabs' raw PCM into the len32-frames stream the browser reads: every
 * chunk becomes frames of whole 16-bit samples (a byte split across network
 * chunks waits for its pair), and a zero-length marker ends the stream once
 * ElevenLabs finishes. A stream with no audio, an odd byte at the end, too much
 * audio, a network failure or a stall past the time limit is ended with an
 * error, so the browser stops it instead of playing broken audio.
 */
function framedStream(
  upstream: ReadableStream<Uint8Array>,
  controller: AbortController,
  done: (outcome: "ok" | "failed" | "cancelled", captured: Uint8Array | null) => void,
  capture: boolean,
): ReadableStream<Uint8Array> {
  const reader = upstream.getReader();
  let carry: number | null = null;
  let audio = 0;
  let total = 0;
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
      const emit = (bytes: Uint8Array) => {
        total += bytes.length;
        if (capture) captured.push(bytes);
        out.enqueue(bytes);
      };
      if (result.done) {
        if (audio === 0 || carry !== null) {
          finish("failed");
          out.error(new Error(audio === 0 ? "no audio" : "audio ended mid-sample"));
          return;
        }
        emit(new Uint8Array(4)); // The zero-length end marker.
        finish("ok");
        out.close();
        return;
      }
      let pcm = result.value;
      if (carry !== null) {
        const joined = new Uint8Array(pcm.length + 1);
        joined[0] = carry;
        joined.set(pcm, 1);
        pcm = joined;
        carry = null;
      }
      if (pcm.length % 2 !== 0) {
        carry = pcm[pcm.length - 1];
        pcm = pcm.subarray(0, pcm.length - 1);
      }
      audio += pcm.length;
      if (audio > MAX_STREAM_BYTES) {
        controller.abort();
        await reader.cancel().catch(() => {});
        finish("failed");
        out.error(new Error("stream too long"));
        return;
      }
      for (let i = 0; i < pcm.length; i += MAX_FRAME_BYTES) {
        emit(frame(pcm.slice(i, i + MAX_FRAME_BYTES)));
      }
    },
    async cancel() {
      // The browser stopped listening (new reply, mute, closed tab): stop ElevenLabs too.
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
    return jsonResponse({ ready, engine: VOICE_ENGINE }, ready ? 200 : 503, headers);
  }

  if (route === "voices") {
    if (request.method !== "GET") return jsonError("method_not_allowed", 405, headers);
    const available = await env.CATALOGUE.available(fetcher, env);
    const out = new Headers(headers);
    // Public, non-personal data: browsers may keep it for an hour.
    out.set("Cache-Control", "public, max-age=3600");
    return jsonResponse(
      {
        engine: VOICE_ENGINE,
        // True when the function has its ElevenLabs key (never the key itself).
        ready: configured(env),
        checked: available !== null,
        // The account's list names only voices added to it, so a library voice counts until it is refused.
        voices: BUDDY_VOICES.map((voice) => ({
          ...voice,
          available: voice.library ? !env.REFUSED.has(voice.id) : available ? available.has(voice.id) : true,
        })),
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

  const available = await env.CATALOGUE.available(fetcher, env);
  const missing = (id: string) => !findVoice(id)?.library && available !== null && !available.has(id);
  /** The voice that speaks: the one asked for, or the backup while ElevenLabs refuses it. */
  let voiceId = env.REFUSED.has(speak.voiceId) ? BACKUP_VOICE_ID : speak.voiceId;
  if (missing(voiceId)) {
    log("voice_missing", { voice: voiceId });
    return jsonError("unsupported_voice", 400, headers);
  }

  const cacheKey = (id: string) => `${id}|${speak.speed}|${speak.text}`;
  if (speak.shareable) {
    const hit = env.PREVIEWS.get(cacheKey(voiceId));
    if (hit) {
      env.USAGE.record("preview_hit");
      log("line_cache", { voice: voiceId, purpose: speak.purpose });
      return new Response(hit.bytes.slice(), {
        status: 200,
        headers: audioHeaders(headers, hit.sampleRate, voiceId),
      });
    }
  }

  // ElevenLabs counts the characters of the text it speaks.
  const billed = [...speak.text].length;
  const quota = env.USAGE.consume(userId, billed, env.LIMITS);
  if (!quota.allowed) {
    log("quota", { code: quota.code });
    return jsonError(quota.code, 429, headers, quota.retryAfter);
  }

  const started = Date.now();
  const ask = async () => {
    const upstream = await callElevenLabs({ ...speak, voiceId }, env, fetcher, request.signal);
    const failed = upstream.kind === "response" && !upstream.response.ok;
    return { upstream, error: failed ? await upstreamError(upstream.response, upstream.controller) : null };
  };
  let { upstream, error } = await ask();
  if (error?.voiceRefused && voiceId !== BACKUP_VOICE_ID && !missing(BACKUP_VOICE_ID) && !request.signal.aborted) {
    log("voice_refused", { voice: voiceId, status: error.status, reason: error.reason });
    env.REFUSED.add(voiceId);
    voiceId = BACKUP_VOICE_ID;
    ({ upstream, error } = await ask());
  }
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
  const requestId = response.headers.get("request-id") ?? undefined;
  if (error) {
    env.USAGE.refund(userId, billed);
    env.USAGE.record("failed");
    const fields = {
      status: response.status,
      code: error.code,
      reason: error.reason,
      voice: voiceId,
      upstream_request: requestId,
    };
    if (error.code === "voice_auth" || error.code === "voice_credits") {
      // For the operator: the key was refused, or the free tier is used up or the resource disabled.
      console.error(JSON.stringify({ fn: "buddy-voice", event: "elevenlabs_account", ...fields }));
    } else {
      log("upstream_error", fields);
    }
    return jsonError(error.code, error.status, headers, error.retryAfter);
  }

  const sampleRate = VOICE_SAMPLE_RATE;
  // Raw PCM was asked for; anything that says it is text, JSON or a container format is refused.
  const contentType = (response.headers.get("Content-Type") ?? "").toLowerCase();
  if (!response.body || /^(text\/|application\/json)|mpeg|ogg|webm|opus/.test(contentType)) {
    controller.abort();
    await response.body?.cancel().catch(() => {});
    env.USAGE.refund(userId, billed);
    env.USAGE.record("failed");
    log("invalid_audio", { upstream_request: requestId });
    return jsonError("invalid_audio", 502, headers);
  }

  const user = userId;
  const body = framedStream(
    response.body,
    controller,
    (outcome, captured) => {
      if (outcome !== "ok") env.USAGE.refund(user, billed);
      env.USAGE.record(outcome, outcome === "ok" ? billed : 0);
      if (outcome === "ok" && captured) {
        env.PREVIEWS.set(cacheKey(voiceId), { bytes: captured, sampleRate });
      }
      log("speech", {
        outcome,
        purpose: speak.purpose,
        voice: voiceId,
        chars: billed,
        ms: Date.now() - started,
        upstream_request: requestId,
      });
    },
    speak.shareable,
  );
  return new Response(body, { status: 200, headers: audioHeaders(headers, sampleRate, voiceId) });
}
