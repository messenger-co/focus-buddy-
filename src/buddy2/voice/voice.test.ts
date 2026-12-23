import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../cloud", () => ({
  apiBaseUrl: "https://example.supabase.co/functions/v1",
  apiConfigured: true,
  cloudConfigured: true,
  supabase: null,
}));

import { DEFAULT_VOICE_LIMITS, validateSpeakBody } from "../../../supabase/functions/buddy-voice/handler.ts";
import { BUDDY_VOICES, BUDDY_VOICE_ID, CHARACTER_VOICES } from "../../../supabase/functions/buddy-voice/voices.ts";
import { COMPANIONS } from "../../data";
import { askBuddyCoach, resetBuddyCoachClientState } from "../coachApi";
import { numberToWords, toSpokenVietnamese } from "./speechText";
import { BuddyVoicePlayer, createFrameParser, standInVoice, type VoiceFailure } from "./voicePlayer";
import {
  DEFAULT_VOICE_PREFS,
  VOICE_PREFS_KEY,
  cleanVoicePrefs,
  readVoicePrefs,
  resetVoiceChoice,
  voiceCharacter,
  voiceForCharacter,
  writeVoicePrefs,
} from "./voicePrefs";

/** Jessica and Will, premade ElevenLabs voices from the function's curated list. */
const FEMALE_VOICE = "cgSgspJ2msm6clMCkdW9";
const MALE_VOICE = "bIHbv24MWmeRgasZH58o";

describe("spoken Vietnamese", () => {
  it("reads numbers the Vietnamese way", () => {
    expect(numberToWords(2026)).toBe("hai nghìn không trăm hai mươi sáu");
    expect(numberToWords(105)).toBe("một trăm lẻ năm");
    expect(numberToWords(21)).toBe("hai mươi mốt");
    expect(numberToWords(15)).toBe("mười lăm");
    expect(numberToWords(1_000_005)).toBe("một triệu không trăm lẻ năm");
  });

  it("drops markdown, emoji, links and bracket tags, and writes units, times and dates as words", () => {
    expect(toSpokenVietnamese("Ồ! Bạn đã học **25 phút** rồi 🎉. Nghỉ 5 phút nhé! [cười]").text).toBe(
      "Ồ! Bạn đã học hai mươi lăm phút rồi. Nghỉ năm phút nhé!",
    );
    expect(toSpokenVietnamese("Hẹn bạn lúc 19:30 ngày 12/5/2026, xem https://example.com nha :)").text).toBe(
      "Hẹn bạn lúc mười chín giờ ba mươi phút ngày mười hai tháng năm năm hai nghìn không trăm hai mươi sáu, xem đường liên kết nha.",
    );
    expect(toSpokenVietnamese("Tăng 15%, nặng 3,5 kg, nghỉ 5-10 phút, 5 - 3 = 2").text).toBe(
      "Tăng mười lăm phần trăm, nặng ba phẩy năm ki lô gam, nghỉ năm đến mười phút, năm trừ ba bằng hai.",
    );
    expect(toSpokenVietnamese("VD: x^2 + 2x = 0").text).toBe("ví dụ x bình phương cộng hai x bằng không.");
    expect(toSpokenVietnamese("Làm BTVN trong SGK, k sao đâu").text).toBe(
      "Làm bài tập về nhà trong sách giáo khoa, không sao đâu.",
    );
    expect(toSpokenVietnamese("<speak>Chào</speak> <break/> bạn").text).toBe("Chào bạn.");
  });

  it("never reads code or tables aloud and points to the screen instead", () => {
    const code = toSpokenVietnamese("Đây là đoạn mã mẫu.\n```js\nconst a = 1;\n```\nBạn chạy thử nhé.");
    expect(code.summarized).toBe(true);
    expect(code.text).not.toMatch(/const|=|;/);
    expect(code.text).toMatch(/màn hình/);
    expect(toSpokenVietnamese("```\nx = 1\n```").text).toBe("Bạn xem chi tiết trên màn hình nhé.");
  });

  it("keeps long replies short and leaves nothing to say for emoji only", () => {
    const long = Array.from({ length: 12 }, (_, i) => `Ý thứ ${i + 1} của bài hôm nay khá quan trọng với bạn.`).join(" ");
    const spoken = toSpokenVietnamese(long);
    expect(spoken.summarized).toBe(true);
    expect(spoken.text.length).toBeLessThanOrEqual(280);
    expect(spoken.text.endsWith("Phần còn lại bạn xem trên màn hình nhé.")).toBe(true);
    expect(toSpokenVietnamese("🎉🎉 👍").text).toBe("");
  });
});

describe("voice settings", () => {
  beforeEach(() => localStorage.clear());

  it("are on by default, stay off once turned off, and keep only curated voices", () => {
    expect(readVoicePrefs()).toEqual(DEFAULT_VOICE_PREFS);
    expect(DEFAULT_VOICE_PREFS.enabled).toBe(true);
    writeVoicePrefs({ enabled: false });
    expect(readVoicePrefs().enabled).toBe(false);
    writeVoicePrefs({ volume: 0.4 });
    expect(readVoicePrefs()).toMatchObject({ enabled: false, volume: 0.4 });
    localStorage.setItem(
      VOICE_PREFS_KEY,
      JSON.stringify({ enabled: true, autoVoice: false, manualVoices: { fox: "not-a-voice", owl: MALE_VOICE }, speed: 9, volume: 4 }),
    );
    const prefs = readVoicePrefs();
    expect(prefs.enabled).toBe(true);
    expect(prefs.manualVoices).toEqual({ owl: MALE_VOICE });
    expect(prefs.speed).toBe(1.2);
    expect(prefs.volume).toBe(1);
    expect(cleanVoicePrefs("garbage")).toEqual(DEFAULT_VOICE_PREFS);
  });

  it("carry volume, speed and an explicit off over from the beta, but not its hand-picked voice", () => {
    const beta = (value: object) => localStorage.setItem("focus-buddy-ai-voice-v1", JSON.stringify(value));
    beta({ enabled: true, autoVoice: false, manualVoices: { fox: FEMALE_VOICE }, volume: 0.5, speed: 1.1 });
    expect(readVoicePrefs()).toEqual({ ...DEFAULT_VOICE_PREFS, volume: 0.5, speed: 1.1 });
    beta({ enabled: false });
    expect(readVoicePrefs().enabled).toBe(false);
    localStorage.setItem("focus-buddy-ai-voice-v1", "broken");
    expect(readVoicePrefs()).toEqual(DEFAULT_VOICE_PREFS);
  });

  it("give every character Buddy's voice unless another one was picked by hand", () => {
    // The Focus Buddy robot has no voice character of its own; see the next test.
    const ids = COMPANIONS.map((c) => c.id).filter((id) => id !== "bot");
    expect(new Set(ids)).toEqual(new Set(Object.keys(CHARACTER_VOICES)));
    const defaults = ids.map((id) => voiceForCharacter(id, DEFAULT_VOICE_PREFS));
    for (const id of defaults) expect(BUDDY_VOICES.some((v) => v.id === id)).toBe(true);
    expect(new Set(defaults)).toEqual(new Set([BUDDY_VOICE_ID]));

    expect(CHARACTER_VOICES.cat).not.toBe(MALE_VOICE);
    writeVoicePrefs({ autoVoice: false, manualVoices: { cat: MALE_VOICE } });
    expect(voiceForCharacter("cat", readVoicePrefs())).toBe(MALE_VOICE);
    expect(voiceForCharacter("owl", readVoicePrefs())).toBe(CHARACTER_VOICES.owl);
    resetVoiceChoice("cat");
    expect(readVoicePrefs().autoVoice).toBe(true);
    expect(voiceForCharacter("cat", readVoicePrefs())).toBe(CHARACTER_VOICES.cat);
  });

  it("let the Focus Buddy robot speak in the fox's voice slot, which buddy-voice accepts", () => {
    expect(voiceCharacter("bot")).toBe("fox");
    expect(voiceCharacter("owl")).toBe("owl");
    expect(voiceForCharacter("bot", DEFAULT_VOICE_PREFS)).toBe(CHARACTER_VOICES.fox);
    writeVoicePrefs({ autoVoice: false, manualVoices: { fox: FEMALE_VOICE } });
    expect(voiceForCharacter("bot", readVoicePrefs())).toBe(FEMALE_VOICE);
    resetVoiceChoice("bot");
    expect(voiceForCharacter("bot", readVoicePrefs())).toBe(CHARACTER_VOICES.fox);
  });
});

/** A len32-frames body: each frame is a 4-byte big-endian length then PCM; 0 ends it. */
function framesBody(frames: number[][], end = true): Uint8Array<ArrayBuffer> {
  const parts: number[] = [];
  for (const samples of frames) {
    const size = samples.length * 2;
    parts.push((size >>> 24) & 255, (size >>> 16) & 255, (size >>> 8) & 255, size & 255);
    for (const s of samples) parts.push(s & 255, (s >> 8) & 255);
  }
  if (end) parts.push(0, 0, 0, 0);
  return new Uint8Array(parts);
}

describe("frame parser", () => {
  it("splits frames across chunk boundaries and stops at the end marker", () => {
    const got: number[][] = [];
    const parser = createFrameParser((pcm) => got.push([...pcm]));
    const body = framesBody([[1, -2, 3], [4]]);
    expect(parser.push(body.slice(0, 5))).toBe(false);
    expect(parser.push(body.slice(5, 13))).toBe(false);
    expect(parser.push(body.slice(13))).toBe(true);
    expect(got).toEqual([[1, -2, 3], [4]]);
  });

  it("rejects an odd frame length", () => {
    const parser = createFrameParser(() => {});
    expect(() => parser.push(new Uint8Array([0, 0, 0, 3, 1, 2, 3]))).toThrow(/invalid audio frame/);
  });
});

class FakeAudioContext {
  static sources: Array<{ start: ReturnType<typeof vi.fn>; stopped: boolean }> = [];
  state = "running";
  currentTime = 0;
  destination = {};
  createGain() {
    return { gain: { value: 1, setTargetAtTime: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() };
  }
  createAnalyser() {
    return {
      fftSize: 64,
      smoothingTimeConstant: 0,
      connect: vi.fn(),
      getFloatTimeDomainData: (wave: Float32Array) => wave.fill(0.2),
    };
  }
  createBuffer(_channels: number, length: number, rate: number) {
    const data = new Float32Array(length);
    return { duration: length / rate, getChannelData: () => data };
  }
  createBufferSource() {
    const source = {
      buffer: null,
      onended: null,
      stopped: false,
      start: vi.fn(),
      stop() {
        this.stopped = true;
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
    };
    FakeAudioContext.sources.push(source);
    return source;
  }
  resume() {
    return Promise.resolve();
  }
}

const SAMPLE_RATE = 8000;
const pcm = (seconds: number) => Array.from({ length: Math.round(SAMPLE_RATE * seconds) }, (_, i) => (i % 40) * 200);

function audioResponse(body: Uint8Array<ArrayBuffer>, headers: Record<string, string> = {}) {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "X-Sample-Rate": String(SAMPLE_RATE),
      "X-Stream-Format": "len32-frames",
      ...headers,
    },
  });
}

describe("voice player", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    localStorage.clear();
    FakeAudioContext.sources = [];
    vi.stubGlobal("AudioContext", FakeAudioContext);
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => vi.unstubAllGlobals());

  const request = {
    text: "Chào bạn! Mình cùng học nhé.",
    character: "fox",
    voiceId: MALE_VOICE,
    speed: 1,
    purpose: "reply" as const,
    shareable: false,
  };

  const play = (player: BuddyVoicePlayer, req = request) =>
    new Promise<{ started: boolean; failure?: VoiceFailure }>((resolve) => {
      let started = false;
      player.speak(req, {
        onStart: () => (started = true),
        onEnd: () => resolve({ started }),
        onError: (failure) => resolve({ started, failure }),
      });
    });

  it("streams PCM frames, sends only the line's data and replays from memory without a new request", async () => {
    fetchMock.mockResolvedValue(audioResponse(framesBody([pcm(0.12), pcm(0.12)])));
    const player = new BuddyVoicePlayer();
    expect(await play(player)).toEqual({ started: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://example.supabase.co/functions/v1/buddy-voice/speak");
    expect(JSON.parse(String(init.body))).toEqual({
      text: request.text,
      character: "fox",
      voice: MALE_VOICE,
      speed: 1,
      purpose: "reply",
    });
    // Two 0.12 s frames are joined into one 0.24 s buffer (no tiny buffers between them).
    expect(FakeAudioContext.sources).toHaveLength(1);
    expect(player.hasReplay(request)).toBe(true);
    expect(await play(player)).toEqual({ started: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sends a hand-picked voice as `voice`, the field the function reads", async () => {
    writeVoicePrefs({ autoVoice: false, manualVoices: { fox: FEMALE_VOICE } });
    const voiceId = voiceForCharacter("fox", readVoicePrefs());
    expect(voiceId).toBe(FEMALE_VOICE);
    expect(voiceId).not.toBe(CHARACTER_VOICES.fox);
    fetchMock.mockResolvedValue(audioResponse(framesBody([pcm(0.12)])));
    expect(await play(new BuddyVoicePlayer(), { ...request, voiceId })).toEqual({ started: true });
    const body = JSON.parse(String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body));
    expect(body).toMatchObject({ character: "fox", voice: FEMALE_VOICE });
    expect(body).not.toHaveProperty("voiceId");
    // The function's own check keeps the pick instead of falling back to the character's voice.
    expect(validateSpeakBody(body, DEFAULT_VOICE_LIMITS).voiceId).toBe(FEMALE_VOICE);
  });

  it("never replays a line kept before hand-picked voices reached the function", async () => {
    const opened: string[] = [];
    const dropped: string[] = [];
    vi.stubGlobal("caches", {
      open: async (name: string) => {
        opened.push(name);
        return {
          // An old entry answers for any line: only the new cache name keeps it out.
          match: async () =>
            name === "focus-buddy-voice-v1"
              ? new Response(new Uint8Array(4_800), { headers: { "X-Sample-Rate": "24000" } })
              : undefined,
          put: async () => {},
          keys: async () => [],
          delete: async () => true,
        };
      },
      delete: async (name: string) => {
        dropped.push(name);
        return true;
      },
    });
    fetchMock.mockResolvedValue(audioResponse(framesBody([pcm(0.12)])));
    const result = await play(new BuddyVoicePlayer(), { ...request, voiceId: FEMALE_VOICE, shareable: true });
    expect(result).toEqual({ started: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(opened).not.toContain("focus-buddy-voice-v1");
    expect(opened).not.toContain("focus-buddy-voice-v3");
    expect(dropped).toEqual(["focus-buddy-voice-v1", "focus-buddy-voice-v3"]);
  });

  it("reports the function's Vietnamese error and never plays anything", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: "Giọng nói AI tạm thời không khả dụng.", code: "voice_busy" }), {
        status: 503,
        headers: { "Content-Type": "application/json", "Retry-After": "30" },
      }),
    );
    const result = await play(new BuddyVoicePlayer());
    expect(result.started).toBe(false);
    expect(result.failure).toMatchObject({ code: "voice_busy", message: "Giọng nói AI tạm thời không khả dụng.", retryAfterSec: 30 });
    expect(FakeAudioContext.sources).toHaveLength(0);
  });

  it("treats a stream without its end marker as broken audio", async () => {
    fetchMock.mockResolvedValue(audioResponse(framesBody([pcm(0.3)], false)));
    const result = await play(new BuddyVoicePlayer());
    expect(result.failure?.code).toBe("invalid_audio");
    expect(FakeAudioContext.sources.every((s) => s.stopped)).toBe(true);
  });

  it("stop() cancels the request and the audio at once", async () => {
    let signal: AbortSignal | undefined;
    fetchMock.mockImplementation((_url: string, init: RequestInit) => {
      signal = init.signal ?? undefined;
      return new Promise(() => {});
    });
    const player = new BuddyVoicePlayer();
    const onError = vi.fn();
    player.speak(request, { onError });
    await vi.waitFor(() => expect(signal).toBeDefined());
    expect(player.active).toBe(true);
    player.stop();
    expect(signal?.aborted).toBe(true);
    expect(player.active).toBe(false);
    expect(onError).not.toHaveBeenCalled();
  });

  it("asks for nothing while the sound is still locked or the page is hidden", async () => {
    class LockedContext extends FakeAudioContext {
      state = "suspended";
    }
    vi.stubGlobal("AudioContext", LockedContext);
    const locked = await play(new BuddyVoicePlayer());
    expect(locked.failure).toMatchObject({ code: "autoplay_blocked", quiet: true });

    vi.stubGlobal("AudioContext", FakeAudioContext);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    const result = await play(new BuddyVoicePlayer());
    hidden.mockRestore();
    expect(result.failure).toMatchObject({ code: "hidden", quiet: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("names the stand-in when the function speaks with another voice, and forgets it once the voice works", async () => {
    const wanted = { ...request, voiceId: BUDDY_VOICE_ID };
    fetchMock.mockResolvedValueOnce(audioResponse(framesBody([pcm(0.3)]), { "X-Voice-Id": MALE_VOICE }));
    expect(await play(new BuddyVoicePlayer(), wanted)).toEqual({ started: true });
    expect(standInVoice(BUDDY_VOICE_ID)).toBe(MALE_VOICE);
    expect(standInVoice(FEMALE_VOICE)).toBeNull();

    fetchMock.mockResolvedValueOnce(audioResponse(framesBody([pcm(0.3)]), { "X-Voice-Id": BUDDY_VOICE_ID }));
    await play(new BuddyVoicePlayer(), wanted);
    expect(standInVoice(BUDDY_VOICE_ID)).toBeNull();
  });

  it("rests after a refusal that would repeat, but still tries when the student asks", async () => {
    fetchMock.mockImplementation(async () =>
      new Response(JSON.stringify({ error: "Hết lượt.", code: "daily_limit" }), {
        status: 429,
        headers: { "Retry-After": "600" },
      }),
    );
    const player = new BuddyVoicePlayer();
    expect((await play(player)).failure).toMatchObject({ code: "daily_limit" });
    expect((await play(player, { ...request, text: "Câu tiếp theo nhé." })).failure).toMatchObject({
      code: "resting",
      quiet: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await play(player, { ...request, asked: true } as typeof request);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps a daily character budget on this device", async () => {
    localStorage.setItem(
      "focus-buddy-ai-voice-usage-v1",
      JSON.stringify({ day: new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10), chars: 3490 }),
    );
    const result = await play(new BuddyVoicePlayer());
    expect(result.failure?.code).toBe("daily_limit");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("Buddy coach speech", () => {
  beforeEach(() => resetBuddyCoachClientState());

  it("sends the character and keeps the AI's Vietnamese reply", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          expression: "happy",
          message: "Bạn thử một nhiệm vụ trên giấy 20 phút trước nhé.",
          model: "openai/gpt-oss-120b",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    const reply = await askBuddyCoach(
      {
        question: "Làm sao để thôi xem điện thoại khi ôn Lịch sử?",
        contextSummary: "page=/ (home)",
        character: "owl",
      },
      fetcher,
      () => 1_000_000,
      async () => {},
    );
    const body = JSON.parse(String((fetcher.mock.calls[0] as [string, RequestInit])[1].body));
    expect(body).toMatchObject({ character: "owl" });
    expect(body.voice).toBeUndefined();
    expect(reply.source).toBe("ai");
    expect(reply.message).toBe("Bạn thử một nhiệm vụ trên giấy 20 phút trước nhé.");
    expect(reply.speech).toBeUndefined();
  });
});
