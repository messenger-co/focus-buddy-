import { apiBaseUrl, apiConfigured } from "../../cloud";
import { getBearerToken } from "../coachApi";
import { findVoice } from "../../../supabase/functions/buddy-voice/voices.ts";

/**
 * Plays Buddy's AI voice. Audio is made only by the buddy-voice Edge Function
 * (ElevenLabs, the only speech provider); the browser never synthesises speech,
 * it only plays the PCM stream the function returns.
 *
 * The stream is "len32-frames": each frame is a 4-byte big-endian length and
 * that many bytes of signed 16-bit little-endian mono PCM; a zero length ends
 * the stream. Frames play in order as they arrive, so speech starts before the
 * whole line is made.
 *
 * One line plays at a time. A new line, stop(), mute or a character change
 * cancels the current one, which also aborts its request (the function then
 * stops ElevenLabs and refunds the quota). Finished lines stay in memory so
 * "Phát lại" replays them without a new request; previews and prewritten lines
 * (never the student's own conversation) are also kept in Cache Storage.
 */

export interface VoiceFailure {
  /** A server code (see buddy-voice/handler.ts) or a client one. */
  code: string;
  /** Vietnamese text for the student. */
  message: string;
  retryAfterSec?: number;
  /** True when nothing went wrong with the voice itself (cancelled, sound locked, tab hidden). */
  quiet?: boolean;
}

export interface SpeakRequest {
  /** Spoken Vietnamese, already normalised (see speechText.ts). */
  text: string;
  character: string;
  voiceId: string;
  speed: number;
  purpose: "reply" | "line" | "preview";
  /** Prewritten or preview text that holds nothing personal may be kept across visits. */
  shareable: boolean;
  /** The student pressed a button to hear this line, so it is tried even while the voice rests. */
  asked?: boolean;
}

export interface SpeakCallbacks {
  /** Audio is starting: stop the preparation blips now. */
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (failure: VoiceFailure) => void;
}

export interface SpeakHandle {
  readonly key: string;
  cancel(): void;
  /** Seconds played and the best estimate of the whole line (exact once `complete`). */
  progress(): { played: number; total: number; complete: boolean };
}

/** Client-side limits, below the function's own quotas, so a busy session never burns credits. */
export const CLIENT_VOICE_LIMITS = {
  maxChars: 300,
  linesPerSession: 80,
  charsPerDay: 400,
} as const;

const FIRST_AUDIO_MS = 14_000;
const STALL_MS = 10_000;
const MEMORY_ENTRIES = 12;
const MEMORY_BYTES = 8 * 1024 * 1024;
const MAX_FRAME_BYTES = 2_400_000;
const MAX_STREAM_BYTES = 6 * 1024 * 1024;
const CACHE_NAME = "focus-buddy-voice-v2";
/**
 * v1 sent the chosen voice in a field the function ignores, so lines kept under a
 * hand-picked voice hold the character's recommended voice. v3 held lines raised in
 * pitch to sound like a child, which Buddy no longer does. They are dropped, never replayed.
 */
const OLD_CACHE_NAMES = ["focus-buddy-voice-v1", "focus-buddy-voice-v3"];
const CACHE_ENTRIES = 48;
const USAGE_KEY = "focus-buddy-ai-voice-usage-v1";
const STAND_IN_KEY = "focus-buddy-ai-voice-stand-in-v1";
const STAND_IN_MS = 24 * 3600_000;
/** Refusals that the next line would meet again: the voice rests instead of asking for every line. */
const RESTING_CODES = new Set(["daily_limit", "client_limit", "voice_credits", "voice_auth", "not_configured"]);
const REST_MS = 10 * 60_000;

const TEXT = {
  unavailable: "Giọng nói AI tạm thời không khả dụng.",
  notConfigured: "Bản web này chưa kết nối giọng nói AI.",
  sessionLimit: "Đã đạt giới hạn giọng nói AI của phiên này. Buddy dùng âm thanh thường nhé.",
  dailyLimit: "Hôm nay bạn đã dùng hết lượt giọng nói AI. Mai thử lại nhé.",
  tooLong: "Câu này dài quá để đọc. Bạn xem trên màn hình nhé.",
  timeout: "Giọng nói AI phản hồi chậm quá, Buddy dùng âm thanh thường nhé.",
  network: "Chưa kết nối được giọng nói AI. Bạn kiểm tra mạng nhé.",
  invalid: "Âm thanh nhận được bị lỗi.",
  locked: "Chạm vào trang một lần để bật âm thanh.",
};

function failure(code: string, message: string, extra: Partial<VoiceFailure> = {}): VoiceFailure {
  return { code, message, ...extra };
}

/** Day in Vietnam (UTC+7), matching the function's daily quota. */
function vietnamDay(now = Date.now()): string {
  return new Date(now + 7 * 3600_000).toISOString().slice(0, 10);
}

function readUsage(): { day: string; chars: number } {
  try {
    const raw = JSON.parse(localStorage.getItem(USAGE_KEY) ?? "null") as { day?: unknown; chars?: unknown } | null;
    if (raw && raw.day === vietnamDay() && typeof raw.chars === "number" && raw.chars >= 0) {
      return { day: raw.day, chars: raw.chars };
    }
  } catch {
    // Blocked storage: count from zero (the function still enforces its own quota).
  }
  return { day: vietnamDay(), chars: 0 };
}

function addUsage(chars: number): void {
  const usage = readUsage();
  try {
    localStorage.setItem(USAGE_KEY, JSON.stringify({ day: usage.day, chars: usage.chars + chars }));
  } catch {
    // Ignore: see readUsage.
  }
}

/**
 * The voice that speaks in place of `voiceId`, or null. ElevenLabs decides whether the
 * account may use the chosen voice; when it may not, the function speaks with its backup
 * voice and names it, which is remembered here for a day.
 */
export function standInVoice(voiceId: string): string | null {
  try {
    const raw = JSON.parse(localStorage.getItem(STAND_IN_KEY) ?? "null") as Record<string, unknown> | null;
    const fresh = raw && raw.asked === voiceId && typeof raw.at === "number" && Date.now() - raw.at < STAND_IN_MS;
    return fresh ? (findVoice(raw.spoke)?.id ?? null) : null;
  } catch {
    return null;
  }
}

function noteSpokenVoice(asked: string, spoke: string): void {
  try {
    if (spoke === asked) localStorage.removeItem(STAND_IN_KEY);
    else localStorage.setItem(STAND_IN_KEY, JSON.stringify({ asked, spoke, at: Date.now() }));
  } catch {
    // Blocked storage: only the label in the settings and the kept lines depend on it.
  }
}

/** Two independent 32-bit hashes, so a cached line is never mistaken for another. */
function textHash(text: string): string {
  let fnv = 0x811c9dc5;
  let djb = 5381;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    fnv = Math.imul(fnv ^ c, 0x01000193);
    djb = (Math.imul(djb, 33) + c) | 0;
  }
  return `${(fnv >>> 0).toString(36)}${(djb >>> 0).toString(36)}${text.length.toString(36)}`;
}

export function audioKey(req: Pick<SpeakRequest, "voiceId" | "speed" | "text">): string {
  return `${req.voiceId}|${req.speed.toFixed(2)}|${req.text}`;
}

/**
 * Splits a len32-frames byte stream into PCM frames. `push` returns true once
 * the end marker arrived; it throws on a malformed stream.
 */
export function createFrameParser(onFrame: (pcm: Int16Array) => void) {
  let pending = new Uint8Array(0);
  let total = 0;
  let ended = false;
  return {
    push(chunk: Uint8Array): boolean {
      if (ended) return true;
      total += chunk.length;
      if (total > MAX_STREAM_BYTES + 64) throw new Error("audio stream too long");
      const joined = new Uint8Array(pending.length + chunk.length);
      joined.set(pending);
      joined.set(chunk, pending.length);
      let offset = 0;
      while (joined.length - offset >= 4) {
        const size =
          ((joined[offset] << 24) | (joined[offset + 1] << 16) | (joined[offset + 2] << 8) | joined[offset + 3]) >>> 0;
        if (size === 0) {
          ended = true;
          offset += 4;
          break;
        }
        if (size % 2 !== 0 || size > MAX_FRAME_BYTES) throw new Error("invalid audio frame");
        if (joined.length - offset - 4 < size) break;
        // Copy into its own buffer: Int16Array needs an even byte offset.
        const frame = joined.slice(offset + 4, offset + 4 + size);
        onFrame(new Int16Array(frame.buffer, 0, size / 2));
        offset += 4 + size;
      }
      pending = joined.slice(offset);
      return ended;
    },
    get ended() {
      return ended;
    },
  };
}

interface StoredAudio {
  sampleRate: number;
  chunks: Int16Array[];
  bytes: number;
}

type AudioContextCtor = typeof AudioContext;

class Playback implements SpeakHandle {
  readonly key: string;
  callbacks: SpeakCallbacks;
  readonly controller = new AbortController();
  private sources = new Set<AudioBufferSourceNode>();
  private startAt = -1;
  private nextAt = 0;
  private gaps = 0;
  private scheduled = 0;
  private pending: Int16Array[] = [];
  private pendingSamples = 0;
  private endTimer: number | undefined;
  complete = false;
  settled = false;
  started = false;

  constructor(
    key: string,
    callbacks: SpeakCallbacks,
    readonly ctx: AudioContext,
    private readonly output: AudioNode,
    private readonly estimate: number,
    private readonly onSettled: (playback: Playback) => void,
  ) {
    this.key = key;
    this.callbacks = callbacks;
  }

  /** Queues PCM; small frames are joined (>= 0.2 s) so playback has no clicks between them. */
  add(pcm: Int16Array, sampleRate: number, flush = false): void {
    if (this.settled) return;
    if (pcm.length) {
      this.pending.push(pcm);
      this.pendingSamples += pcm.length;
    }
    if (!this.pendingSamples || (!flush && this.pendingSamples < sampleRate * 0.2)) return;
    const buffer = this.ctx.createBuffer(1, this.pendingSamples, sampleRate);
    const data = buffer.getChannelData(0);
    let at = 0;
    for (const part of this.pending) {
      for (let i = 0; i < part.length; i++) data[at + i] = part[i] / 32768;
      at += part.length;
    }
    this.pending = [];
    this.pendingSamples = 0;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.output);
    const earliest = this.ctx.currentTime + 0.05;
    let when = this.nextAt;
    if (when < earliest) {
      if (this.startAt >= 0) this.gaps += earliest - when;
      when = earliest;
    }
    if (this.startAt < 0) this.startAt = when;
    source.start(when);
    source.onended = () => {
      this.sources.delete(source);
      source.disconnect();
    };
    this.sources.add(source);
    this.nextAt = when + buffer.duration;
    this.scheduled += buffer.duration;
    if (!this.started) {
      this.started = true;
      this.notify(() => this.callbacks.onStart?.());
    }
  }

  /** A failing callback must never leave a line half-finished. */
  private notify(callback: () => void): void {
    try {
      callback();
    } catch (error) {
      console.error("Buddy voice callback failed", error);
    }
  }

  /** The stream ended: finish when the last scheduled audio has played. */
  finish(sampleRate: number): void {
    this.add(new Int16Array(0), sampleRate, true);
    this.complete = true;
    if (this.settled) return;
    if (!this.started) {
      this.fail(failure("invalid_audio", TEXT.invalid));
      return;
    }
    const waitMs = Math.max(0, (this.nextAt - this.ctx.currentTime) * 1000) + 40;
    this.endTimer = window.setTimeout(() => {
      if (this.settled) return;
      this.settled = true;
      this.onSettled(this);
      this.notify(() => this.callbacks.onEnd?.());
    }, waitMs);
  }

  fail(reason: VoiceFailure): void {
    if (this.settled) return;
    this.stopAudio();
    this.settled = true;
    this.onSettled(this);
    if (!this.controller.signal.aborted) this.controller.abort();
    this.notify(() => this.callbacks.onError?.(reason));
  }

  cancel(): void {
    if (this.settled) return;
    this.settled = true;
    this.controller.abort();
    this.stopAudio();
    this.onSettled(this);
  }

  private stopAudio(): void {
    window.clearTimeout(this.endTimer);
    for (const source of this.sources) {
      try {
        source.onended = null;
        source.stop();
        source.disconnect();
      } catch {
        // Already stopped.
      }
    }
    this.sources.clear();
    this.pending = [];
    this.pendingSamples = 0;
  }

  progress() {
    const played =
      this.startAt < 0 ? 0 : Math.min(this.scheduled, Math.max(0, this.ctx.currentTime - this.startAt - this.gaps));
    const total = this.complete ? this.scheduled : Math.max(this.estimate, this.scheduled + 0.25);
    return { played, total, complete: this.complete };
  }
}

export class BuddyVoicePlayer {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private wave: Float32Array<ArrayBuffer> | null = null;
  private volume = 0.9;
  private current: Playback | null = null;
  private memory = new Map<string, StoredAudio>();
  private memoryBytes = 0;
  private sessionLines = 0;
  private restUntil = 0;
  private oldCachesDropped = false;

  /** Call from a tap or key press: browsers only start audio after a user gesture. */
  unlock(): void {
    if (typeof window === "undefined") return;
    try {
      if (!this.ctx) {
        const Ctor: AudioContextCtor | undefined =
          window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
        if (!Ctor) return;
        const ctx = new Ctor();
        const gain = ctx.createGain();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.5;
        gain.gain.value = this.volume;
        // The analyser only measures loudness for Buddy's mouth; it never changes the sound.
        gain.connect(analyser);
        analyser.connect(ctx.destination);
        this.ctx = ctx;
        this.gain = gain;
        this.analyser = analyser;
        this.wave = new Float32Array(analyser.fftSize);
      }
      if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => {});
    } catch {
      // No Web Audio here: Buddy keeps its blips.
    }
  }

  /** Volume changes only the gain, never asks for new audio. */
  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.ctx && this.gain) this.gain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
  }

  /** Loudness of what is playing now, 0 to 1, for Buddy's mouth. */
  level(): number {
    if (!this.analyser || !this.wave || !this.current?.started) return 0;
    this.analyser.getFloatTimeDomainData(this.wave);
    let sum = 0;
    for (let i = 0; i < this.wave.length; i++) sum += this.wave[i] * this.wave[i];
    // Measured after the volume gain: scale back so quiet settings still move the mouth.
    const rms = Math.sqrt(sum / this.wave.length) / Math.max(0.15, this.volume);
    return Math.min(1, rms * 4.5);
  }

  /** True while a line is preparing or playing. */
  get active(): boolean {
    return Boolean(this.current && !this.current.settled);
  }

  /** True when this line can play again without a new request. */
  hasReplay(req: Pick<SpeakRequest, "voiceId" | "speed" | "text">): boolean {
    return this.memory.has(audioKey(req));
  }

  /** Stops speech at once and cancels its request. */
  stop(): void {
    this.current?.cancel();
    this.current = null;
  }

  speak(req: SpeakRequest, callbacks: SpeakCallbacks = {}): SpeakHandle {
    const key = audioKey(req);
    // The same line asked again while it is still coming (a double tap): keep the one request.
    if (this.current && !this.current.settled && this.current.key === key) {
      this.current.callbacks = callbacks;
      return this.current;
    }
    this.stop();
    this.unlock();
    const ctx = this.ctx;
    const output = this.gain;
    if (!ctx || !output) {
      const dead: SpeakHandle = { key, cancel() {}, progress: () => ({ played: 0, total: 0, complete: false }) };
      queueMicrotask(() => callbacks.onError?.(failure("no_audio", TEXT.unavailable, { quiet: true })));
      return dead;
    }
    // About 14 characters of Vietnamese per second at normal speed.
    const estimate = Math.max(1, req.text.length / (14 * req.speed));
    const onError = callbacks.onError;
    const watched: SpeakCallbacks = {
      ...callbacks,
      onError: (reason) => {
        if (RESTING_CODES.has(reason.code)) {
          this.restUntil = Date.now() + (reason.retryAfterSec ? reason.retryAfterSec * 1000 : REST_MS);
        }
        onError?.(reason);
      },
    };
    const playback = new Playback(key, watched, ctx, output, estimate, (done) => {
      if (this.current === done) this.current = null;
    });
    this.current = playback;
    void this.run(req, key, playback);
    return playback;
  }

  private async run(req: SpeakRequest, key: string, playback: Playback): Promise<void> {
    const ctx = playback.ctx;
    // Callbacks never fire inside speak(): the caller holds its handle first, even when
    // the line is replayed from memory with no request at all.
    await Promise.resolve();
    try {
      // Sound is still locked until the student taps the page: make nothing.
      if (ctx.state !== "running") {
        await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 250))]);
        if ((ctx.state as AudioContextState) !== "running") {
          playback.fail(failure("autoplay_blocked", TEXT.locked, { quiet: true }));
          return;
        }
      }
      const stored = this.memory.get(key) ?? (req.shareable ? await this.fromCache(req, key) : undefined);
      if (playback.settled) return;
      if (stored) {
        this.remember(key, stored);
        for (const chunk of stored.chunks) playback.add(chunk, stored.sampleRate);
        playback.finish(stored.sampleRate);
        return;
      }
      if (!req.asked && Date.now() < this.restUntil) {
        playback.fail(failure("resting", TEXT.unavailable, { quiet: true }));
        return;
      }
      // A reply nobody can see is never sent for speech.
      if (typeof document !== "undefined" && document.hidden) {
        playback.fail(failure("hidden", TEXT.unavailable, { quiet: true }));
        return;
      }
      if (!apiConfigured) {
        playback.fail(failure("not_configured", TEXT.notConfigured));
        return;
      }
      if (req.text.length > CLIENT_VOICE_LIMITS.maxChars) {
        playback.fail(failure("text_too_long", TEXT.tooLong));
        return;
      }
      // ElevenLabs counts the characters it speaks.
      const billed = req.text.length;
      if (req.purpose !== "preview" && this.sessionLines >= CLIENT_VOICE_LIMITS.linesPerSession) {
        playback.fail(failure("client_limit", TEXT.sessionLimit));
        return;
      }
      if (readUsage().chars + billed > CLIENT_VOICE_LIMITS.charsPerDay) {
        playback.fail(failure("daily_limit", TEXT.dailyLimit));
        return;
      }
      await this.stream(req, key, playback, billed);
    } catch (error) {
      if (playback.settled) return;
      const name = error instanceof Error ? error.name : "";
      if (name === "TimeoutError") playback.fail(failure("timeout", TEXT.timeout));
      else if (name === "InvalidAudio") playback.fail(failure("invalid_audio", TEXT.invalid));
      else playback.fail(failure("network", TEXT.network));
    }
  }

  private async stream(req: SpeakRequest, key: string, playback: Playback, billed: number): Promise<void> {
    const { signal } = playback.controller;
    let timer: number | undefined;
    let timedOut = false;
    const arm = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timedOut = true;
        playback.controller.abort();
      }, ms);
    };
    const timeoutError = () => Object.assign(new Error("voice timed out"), { name: "TimeoutError" });
    arm(FIRST_AUDIO_MS);
    try {
      const token = await getBearerToken();
      if (playback.settled) return;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
      let response: Response;
      try {
        response = await fetch(`${apiBaseUrl}/buddy-voice/speak`, {
          method: "POST",
          headers,
          // Only what the function needs: no conversation, context or account data.
          body: JSON.stringify({
            text: req.text,
            character: req.character,
            // The function reads the chosen voice from `voice` and accepts only curated ids.
            voice: req.voiceId,
            speed: req.speed,
            purpose: req.purpose,
            // Prewritten lines may be made once for everyone.
            ...(req.shareable ? { shareable: true } : {}),
          }),
          signal,
        });
      } catch (error) {
        if (timedOut) throw timeoutError();
        throw error;
      }
      if (playback.settled) return;
      if (req.purpose !== "preview") this.sessionLines++;
      if (!response.ok) {
        let message = TEXT.unavailable;
        let code = "voice_unavailable";
        try {
          const body = (await response.json()) as { error?: unknown; code?: unknown };
          if (typeof body.error === "string" && body.error.length < 200) message = body.error;
          if (typeof body.code === "string") code = body.code;
        } catch {
          // Not JSON: keep the general message.
        }
        const retry = Number(response.headers.get("Retry-After"));
        playback.fail(
          failure(code, message, Number.isFinite(retry) && retry > 0 ? { retryAfterSec: Math.ceil(retry) } : {}),
        );
        return;
      }
      const sampleRate = Number(response.headers.get("X-Sample-Rate"));
      if (
        response.headers.get("X-Stream-Format") !== "len32-frames" ||
        !(sampleRate >= 8000 && sampleRate <= 48000) ||
        !response.body
      ) {
        await response.body?.cancel().catch(() => {});
        playback.fail(failure("invalid_audio", TEXT.invalid));
        return;
      }
      addUsage(billed);
      const spoke = findVoice(response.headers.get("X-Voice-Id"))?.id ?? req.voiceId;
      noteSpokenVoice(req.voiceId, spoke);
      const chunks: Int16Array[] = [];
      let bytes = 0;
      const parser = createFrameParser((pcm) => {
        chunks.push(pcm);
        bytes += pcm.byteLength;
        playback.add(pcm, sampleRate);
        arm(STALL_MS);
      });
      const reader = response.body.getReader();
      try {
        for (;;) {
          let result: ReadableStreamReadResult<Uint8Array>;
          try {
            result = await reader.read();
          } catch (error) {
            if (timedOut) throw timeoutError();
            throw error;
          }
          if (playback.settled) return;
          if (result.done) break;
          let ended: boolean;
          try {
            ended = parser.push(result.value);
          } catch {
            throw Object.assign(new Error("invalid audio"), { name: "InvalidAudio" });
          }
          if (ended) break;
        }
      } finally {
        reader.cancel().catch(() => {});
      }
      if (!parser.ended) throw Object.assign(new Error("audio stream ended early"), { name: "InvalidAudio" });
      window.clearTimeout(timer);
      const stored: StoredAudio = { sampleRate, chunks, bytes };
      this.remember(key, stored);
      // Kept under the voice that spoke, so a stand-in never passes for the chosen voice later.
      if (req.shareable) void this.toCache(audioKey({ ...req, voiceId: spoke }), stored);
      playback.finish(sampleRate);
    } finally {
      window.clearTimeout(timer);
    }
  }

  private remember(key: string, audio: StoredAudio): void {
    const old = this.memory.get(key);
    if (old) {
      this.memory.delete(key);
      this.memoryBytes -= old.bytes;
    }
    this.memory.set(key, audio);
    this.memoryBytes += audio.bytes;
    while (this.memory.size > MEMORY_ENTRIES || this.memoryBytes > MEMORY_BYTES) {
      const oldest = this.memory.keys().next().value;
      if (oldest === undefined) break;
      this.memoryBytes -= this.memory.get(oldest)?.bytes ?? 0;
      this.memory.delete(oldest);
    }
  }

  private cacheUrl(key: string): string {
    const [voice, speed, ...rest] = key.split("|");
    return `https://voice-cache.invalid/${encodeURIComponent(voice)}/${speed}/${textHash(rest.join("|"))}`;
  }

  private openCache(): Promise<Cache> {
    if (!this.oldCachesDropped) {
      this.oldCachesDropped = true;
      for (const name of OLD_CACHE_NAMES) void caches.delete(name).catch(() => {});
    }
    return caches.open(CACHE_NAME);
  }

  private async fromCache(req: SpeakRequest, key: string): Promise<StoredAudio | undefined> {
    try {
      if (typeof caches === "undefined") return undefined;
      const cache = await this.openCache();
      const standIn = standInVoice(req.voiceId);
      const hit =
        (await cache.match(this.cacheUrl(key))) ??
        (standIn ? await cache.match(this.cacheUrl(audioKey({ ...req, voiceId: standIn }))) : undefined);
      if (!hit) return undefined;
      const sampleRate = Number(hit.headers.get("X-Sample-Rate"));
      const buffer = await hit.arrayBuffer();
      if (!(sampleRate >= 8000 && sampleRate <= 48000) || buffer.byteLength % 2 !== 0 || !buffer.byteLength) {
        return undefined;
      }
      return { sampleRate, chunks: [new Int16Array(buffer)], bytes: buffer.byteLength };
    } catch {
      return undefined;
    }
  }

  private async toCache(key: string, audio: StoredAudio): Promise<void> {
    try {
      if (typeof caches === "undefined") return;
      const cache = await this.openCache();
      const all = new Uint8Array(audio.bytes);
      let at = 0;
      for (const chunk of audio.chunks) {
        all.set(new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength), at);
        at += chunk.byteLength;
      }
      await cache.put(
        this.cacheUrl(key),
        new Response(all, { headers: { "Content-Type": "application/octet-stream", "X-Sample-Rate": String(audio.sampleRate) } }),
      );
      const keys = await cache.keys();
      for (const old of keys.slice(0, Math.max(0, keys.length - CACHE_ENTRIES))) await cache.delete(old);
    } catch {
      // Storage full or blocked: the line simply is not kept.
    }
  }
}

/** The one player for the page. */
export const buddyVoice = new BuddyVoicePlayer();
