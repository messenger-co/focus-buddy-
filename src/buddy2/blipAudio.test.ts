import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ANIMAL_CROSSING_SAMPLE_PATHS,
  BuddyBlipSynth,
  EXPRESSION_AUDIO_PROFILES,
  MIN_BLIP_GAP_MS,
  StreamingTextBlipSync,
  analyzeCharPhonetics,
  buildSpeechPlan,
  consonantClassOf,
  extractVoicedSlices,
  syllableOnsets,
  type SpeechStep,
} from "./blipAudio";
import type { BuddyExpression } from "./stateMachine";

function installFakeAudioContext() {
  let time = 1.0;
  const oscillators: Array<{ freq: number; stopped: boolean }> = [];
  const fakeCtx = {
    state: "running" as AudioContextState,
    get currentTime() {
      return time;
    },
    sampleRate: 44100,
    destination: {} as AudioDestinationNode,
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    createOscillator: vi.fn(() => {
      const rec = { freq: 0, stopped: false };
      oscillators.push(rec);
      return {
        type: "triangle",
        frequency: {
          setValueAtTime: vi.fn((v: number) => {
            rec.freq = v;
          }),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(() => {
          rec.stopped = true;
        }),
        disconnect: vi.fn(),
        onended: null as null | (() => void),
      };
    }),
    createBiquadFilter: vi.fn(() => ({
      type: "bandpass",
      frequency: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      Q: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createGain: vi.fn(() => ({
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createBuffer: vi.fn((_c: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    })),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      disconnect: vi.fn(),
      onended: null as null | (() => void),
    })),
  };

  const Ctor = vi.fn(() => fakeCtx);
  Object.defineProperty(window, "AudioContext", {
    value: Ctor,
    configurable: true,
    writable: true,
  });

  return {
    oscillators,
    fakeCtx,
    advanceTime: (sec: number) => {
      time += sec;
    },
  };
}

/** Milliseconds between consecutive blips in a plan. */
function blipGaps(plan: SpeechStep[]): number[] {
  const gaps: number[] = [];
  let since: number | null = null;
  for (const step of plan) {
    if (step.speak) {
      if (since !== null) gaps.push(since);
      since = 0;
    }
    if (since !== null) since += step.delayMs;
  }
  return gaps;
}

describe("Buddy 2.0 Web Audio dialogue blips (zero TTS)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("analyzes Vietnamese diacritics and tones via Unicode NFD without dropping non-ASCII characters", () => {
    const aSac = analyzeCharPhonetics("á");
    expect(aSac.vowel).toBe("a");
    expect(aSac.toneFactor).toBeGreaterThan(1.0);
    expect(aSac.isWhitespace).toBe(false);

    const oHuyen = analyzeCharPhonetics("ồ");
    expect(oHuyen.vowel).toBe("o");
    expect(oHuyen.toneFactor).toBeLessThan(1.0);

    const uNang = analyzeCharPhonetics("ự");
    expect(uNang.vowel).toBe("u");
    expect(uNang.toneFactor).toBeLessThan(0.92);

    const space = analyzeCharPhonetics(" ");
    expect(space.isWhitespace).toBe(true);

    const period = analyzeCharPhonetics(".");
    expect(period.isPunctuation).toBe(true);
  });

  it("builds timed speech plans skipping whitespace/punctuation blips and keeping mouth closed when scared", () => {
    const normalPlan = buildSpeechPlan("Chào bạn!", "normal", "normal");
    const fastPlan = buildSpeechPlan("Chào bạn!", "normal", "fast");
    expect(normalPlan.length).toBe("Chào bạn!".length);
    const spaceStep = normalPlan.find((s) => s.char === " ");
    const bangStep = normalPlan.find((s) => s.char === "!");
    expect(spaceStep?.speak).toBe(false);
    expect(bangStep?.speak).toBe(false);
    expect(bangStep!.delayMs).toBeGreaterThan(spaceStep!.delayMs);
    expect(fastPlan[0].delayMs).toBeLessThan(normalPlan[0].delayMs);
    expect(normalPlan.some((s) => s.speak)).toBe(true);

    // Scared & nervous expressions must never open mouth during speech plan
    const scaredPlan = buildSpeechPlan("Hả...", "scared", "normal");
    expect(scaredPlan.every((s) => s.mouthOpen === false)).toBe(true);
  });

  it("splits words into syllables so each syllable gets exactly one blip", () => {
    expect(syllableOnsets(Array.from("buddy"))).toEqual([0, 3]);
    expect(syllableOnsets(Array.from("twenty"))).toEqual([0, 4]);
    expect(syllableOnsets(Array.from("chào"))).toEqual([0]);
    expect(syllableOnsets(Array.from("20"))).toEqual([0, 1]);
    expect(syllableOnsets(Array.from("hmm"))).toEqual([0]);

    const vi = buildSpeechPlan("Chào bạn! Mình là Buddy nè.", "normal", "normal");
    // Chào, bạn, Mình, là, Bu, ddy, nè
    expect(vi.filter((s) => s.speak).map((s) => s.char)).toEqual(["C", "b", "M", "l", "B", "d", "n"]);
    expect(consonantClassOf("đ")).toBe("stop");
    expect(consonantClassOf("s")).toBe("hiss");
    expect(consonantClassOf("m")).toBe("hum");
    expect(consonantClassOf("a")).toBe("none");
  });

  it("keeps an even syllable rhythm with a safe gap between blips at every speed and mood", () => {
    const moods = Object.keys(EXPRESSION_AUDIO_PROFILES) as BuddyExpression[];
    const text = "Okay! Thử chia nhỏ bài 20 phút, rồi nghỉ 5 phút nhé? Let's focus, friend.";
    for (const speed of ["slow", "normal", "fast"] as const) {
      for (const mood of moods) {
        const plan = buildSpeechPlan(text, mood, speed);
        expect(plan.map((s) => s.char).join("")).toBe(text.normalize("NFC"));
        for (const gap of blipGaps(plan)) expect(gap).toBeGreaterThanOrEqual(MIN_BLIP_GAP_MS);
      }
    }
    // Normal speed lands in the lively Animalese-like range inside a phrase (8-13 per second).
    const gaps = blipGaps(buildSpeechPlan("Mình là Buddy, bạn học tốt lắm", "normal", "normal"));
    const insidePhrase = gaps.filter((g) => g < 160);
    const average = insidePhrase.reduce((a, b) => a + b, 0) / insidePhrase.length;
    expect(1000 / average).toBeGreaterThanOrEqual(8);
    expect(1000 / average).toBeLessThanOrEqual(13);
  });

  it("opens the mouth only on a syllable's blip and closes it before the next one", () => {
    const plan = buildSpeechPlan("Buddy reads notes.", "happy", "normal");
    plan.forEach((step, i) => {
      if (step.speak) expect(step.mouthOpen).toBe(true);
      if (!/[\p{L}\p{N}]/u.test(step.char)) expect(step.mouthOpen).toBe(false);
      // The mouth never stays open from one blip straight into the next.
      if (step.speak && i > 0 && /[\p{L}]/u.test(plan[i - 1].char)) {
        const prevSyllableClosed = plan.slice(0, i).reverse().some((p) => !p.mouthOpen);
        expect(prevSyllableClosed).toBe(true);
      }
    });
    for (let i = 1; i < plan.length; i++) {
      if (plan[i].speak && plan[i - 1].mouthOpen && !plan[i - 1].speak) {
        // A two-letter-or-longer syllable must have closed before the next blip.
        const start = plan.slice(0, i).map((p) => p.speak).lastIndexOf(true);
        expect(plan.slice(start, i).some((p) => !p.mouthOpen)).toBe(true);
      }
    }
  });

  it("follows the sentence melody: questions rise, statements settle", () => {
    const q = buildSpeechPlan("Bạn ổn không?", "normal", "normal").filter((s) => s.speak);
    expect(q[q.length - 1].pitchRatio).toBeGreaterThan(q[0].pitchRatio);
    expect(q[q.length - 1].glide).toBeGreaterThan(1);
    const st = buildSpeechPlan("Okay let us focus now.", "normal", "normal").filter((s) => s.speak);
    expect(st[st.length - 1].glide).toBeLessThanOrEqual(1.1);
    const instant = buildSpeechPlan("Hello there", "happy", "instant");
    expect(instant.every((s) => !s.speak && s.delayMs === 0 && !s.mouthOpen)).toBe(true);
  });

  it("keeps the mouth shut for scared and nervous speech while still humming", () => {
    for (const mood of ["scared", "nervous"] as const) {
      const plan = buildSpeechPlan("Hả... cái gì vậy?", mood, "normal");
      expect(plan.some((s) => s.speak)).toBe(true);
      expect(plan.every((s) => !s.mouthOpen)).toBe(true);
    }
    for (const mood of ["thinking", "sleeping"] as const) {
      const plan = buildSpeechPlan("Hmm hmm", mood, "normal");
      expect(plan.every((s) => !s.speak && !s.mouthOpen)).toBe(true);
    }
  });

  it("adds consonant attacks and plays reaction cues through the same safe synth", () => {
    const { oscillators, fakeCtx, advanceTime } = installFakeAudioContext();
    const synth = new BuddyBlipSynth();
    synth.unlock();
    expect(synth.voiceEngine).toBe("legato");
    // Legato voice: a breath layer plus the plosive burst.
    expect(synth.playBlip("normal", "a", 1, { consonant: "stop" })).toBe(true);
    expect(fakeCtx.createBufferSource).toHaveBeenCalledTimes(2);
    // Classic voice (kept for A/B): the burst only.
    synth.setEngine("classic");
    advanceTime(0.1);
    expect(synth.playBlip("normal", "a", 1, { consonant: "stop" })).toBe(true);
    expect(fakeCtx.createBufferSource).toHaveBeenCalledTimes(3);
    synth.setEngine("legato");
    // Blips never stack closer than 40 ms.
    advanceTime(0.02);
    expect(synth.playBlip("normal", "o", 1)).toBe(false);
    advanceTime(0.05);
    expect(synth.playBlip("scared", "o", 1)).toBe(true);
    const before = oscillators.length;
    expect(synth.playCue("gasp")).toBe(true);
    expect(synth.playCue("hmm")).toBe(true);
    expect(synth.playCue("phew")).toBe(true);
    expect(oscillators.length).toBeGreaterThan(before);
    synth.setMuted(true);
    expect(synth.playCue("gasp")).toBe(false);
    synth.dispose();
  });

  it("silences blips during thinking/sleeping expressions and obeys mute/volume/stop cleanly", () => {
    expect(EXPRESSION_AUDIO_PROFILES.thinking.silent).toBe(true);
    expect(EXPRESSION_AUDIO_PROFILES.sleeping.silent).toBe(true);
    expect(EXPRESSION_AUDIO_PROFILES.scared.muffled).toBe(true);

    const { oscillators, advanceTime } = installFakeAudioContext();
    const synth = new BuddyBlipSynth();
    expect(synth.unlock()).toBe(true);

    expect(synth.playBlip("happy", "a", 1.05)).toBe(true);
    expect(oscillators.length).toBe(1);
    expect(synth.emittedBlips).toBe(1);

    // Silent expressions never emit vocal blips
    advanceTime(0.1);
    expect(synth.playBlip("thinking", "a", 1)).toBe(false);
    expect(synth.playBlip("sleeping", "o", 1)).toBe(false);
    expect(oscillators.length).toBe(1);

    // Muted synth plays nothing
    synth.setMuted(true);
    advanceTime(0.1);
    expect(synth.playBlip("happy", "e", 1)).toBe(false);
    expect(oscillators.length).toBe(1);

    // Unmute & play subtle paper rustle
    synth.setMuted(false);
    expect(synth.playPaperRustle("unfold")).toBe(true);

    // Stop cancels active nodes cleanly
    synth.stopAll();
    expect(synth.emittedBlips).toBe(1);
    synth.dispose();
  });

  it("gives each syllable its time slot and keeps the voice going until punctuation", () => {
    const plan = buildSpeechPlan("Xin chào bạn, nhỏ!", "normal", "normal");
    const spoken = plan.filter((step) => step.speak);
    expect(spoken).toHaveLength(4);
    for (const step of spoken) expect(step.spanMs).toBeGreaterThan(40);
    // Releases only before the comma and at the end; word gaps are covered by the voice.
    expect(spoken.map((step) => step.phraseEnd)).toEqual([false, false, true, true]);
    expect(spoken[0].spanMs).toBeGreaterThan(plan[0].delayMs + plan[1].delayMs);
    expect(plan.filter((step) => !step.speak).every((step) => step.spanMs === 0)).toBe(true);
  });

  it("never touches window.speechSynthesis anywhere", () => {
    const speakSpy = vi.fn();
    Object.defineProperty(window, "speechSynthesis", {
      value: { speak: speakSpy },
      configurable: true,
    });
    const { advanceTime } = installFakeAudioContext();
    const synth = new BuddyBlipSynth();
    synth.unlock();
    synth.playBlip("curious", "o", 1.08);
    advanceTime(0.1);
    synth.playBlip("happy", "i", 1.12);
    expect(speakSpy).not.toHaveBeenCalled();
    synth.dispose();
  });

  it("extracts voiced syllable grains from Animal Crossing PCM and plays short synced grains instead of continuous audio", () => {
    expect(ANIMAL_CROSSING_SAMPLE_PATHS).toHaveLength(2);
    // Build a synthetic 0.6s PCM buffer: two voiced syllables separated by silence.
    const sr = 16000;
    const pcm = new Float32Array(Math.round(sr * 0.6));
    for (let i = Math.round(sr * 0.05); i < Math.round(sr * 0.18); i++) {
      pcm[i] = 0.6 * Math.sin((2 * Math.PI * 440 * i) / sr);
    }
    for (let i = Math.round(sr * 0.30); i < Math.round(sr * 0.52); i++) {
      pcm[i] = 0.5 * Math.sin((2 * Math.PI * 880 * i) / sr);
    }
    const slices = extractVoicedSlices(pcm, sr);
    expect(slices.length).toBeGreaterThanOrEqual(3);
    for (const s of slices) {
      expect(s.durationSec).toBeGreaterThanOrEqual(0.05);
      expect(s.durationSec).toBeLessThanOrEqual(0.115);
      // Silent gap (0.19s..0.29s) must never be included as a grain start.
      expect(s.startSec < 0.19 || s.startSec >= 0.29).toBe(true);
    }

    const { fakeCtx, advanceTime } = installFakeAudioContext();
    const synth = new BuddyBlipSynth();
    synth.unlock();
    const loaded = synth.loadSampleBuffers([
      { sampleRate: sr, getChannelData: () => pcm } as unknown as AudioBuffer,
    ]);
    expect(loaded).toBe(slices.length);
    expect(synth.samplesReady).toBe(true);

    expect(synth.playBlip("happy", "i", 1.05, { spanMs: 80 })).toBe(true);
    expect(fakeCtx.createBufferSource).toHaveBeenCalledTimes(1);
    const firstSource = fakeCtx.createBufferSource.mock.results[0].value;
    // Must pass (when, offset, shortDuration) — never full unclipped buffer playback!
    const [, startOffset, playDur] = firstSource.start.mock.calls[0];
    expect(startOffset).toBeGreaterThanOrEqual(0);
    expect(playDur).toBeLessThanOrEqual(0.13);

    advanceTime(0.09);
    expect(synth.playBlip("normal", "o", 0.96, { spanMs: 75 })).toBe(true);
    expect(fakeCtx.createBufferSource).toHaveBeenCalledTimes(2);
    synth.dispose();
  });

  it("syncs StreamingTextBlipSync strictly to incoming text and pauses immediately when text stops appearing", () => {
    vi.useFakeTimers();
    try {
      const { advanceTime } = installFakeAudioContext();
      const synth = new BuddyBlipSynth();
      synth.unlock();
      const sync = new StreamingTextBlipSync(synth, "normal");

      expect(sync.isSpeaking).toBe(false);
      sync.feed("Chào");
      expect(sync.isSpeaking).toBe(true);
      const afterFirst = synth.emittedBlips;
      expect(afterFirst).toBe(1);

      // Drain remaining characters of "Chào" -> text stops -> MUST pause automatically!
      advanceTime(0.1);
      vi.advanceTimersByTime(250);
      expect(sync.isSpeaking).toBe(false);
      const duringPause = synth.emittedBlips;

      // Stay silent during a 600ms streaming stall (no new text arriving)
      advanceTime(0.6);
      vi.advanceTimersByTime(600);
      expect(synth.emittedBlips).toBe(duringPause);
      expect(sync.isSpeaking).toBe(false);

      // Punctuation alone emits zero blips
      sync.feed("... ");
      vi.advanceTimersByTime(300);
      expect(synth.emittedBlips).toBe(duringPause);

      // New text arrives -> resumes speaking in sync!
      advanceTime(0.1);
      sync.feed("bạn!");
      expect(synth.emittedBlips).toBeGreaterThan(duringPause);

      sync.stop();
      expect(sync.isSpeaking).toBe(false);
      expect(sync.pendingLength).toBe(0);
      synth.dispose();
    } finally {
      vi.useRealTimers();
    }
  });
});

