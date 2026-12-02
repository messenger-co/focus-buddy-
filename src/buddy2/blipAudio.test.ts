import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BuddyBlipSynth,
  EXPRESSION_AUDIO_PROFILES,
  analyzeCharPhonetics,
  buildSpeechPlan,
} from "./blipAudio";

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
      frequency: { setValueAtTime: vi.fn() },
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
    advanceTime: (sec: number) => {
      time += sec;
    },
  };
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
});
