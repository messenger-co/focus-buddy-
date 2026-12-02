/**
 * Original Animal Crossing / Undertale-inspired Web Audio API dialogue blip synthesizer.
 *
 * STRICT POLICY:
 * - ZERO Text-to-Speech (no speechSynthesis, no SpeechSynthesisUtterance, no TTS APIs).
 * - All audio generated locally using Web Audio oscillators + vowel formant filters.
 * - Single reusable AudioContext initialized only after user interaction.
 * - Properly handles Vietnamese Unicode characters and tone contours.
 */

import type { BuddyExpression } from "./stateMachine";

export type DialogueSpeed = "slow" | "normal" | "fast" | "instant";

export interface SpeechStep {
  /** Grapheme / character revealed at this step. */
  char: string;
  /** Delay in milliseconds before the NEXT character reveals. */
  delayMs: number;
  /** Whether to emit a melodic blip for this character. */
  speak: boolean;
  /** Whether Buddy's mouth should animate open on this step. */
  mouthOpen: boolean;
  /** Optional mouth shape variant (0=small, 1=medium, 2=wide). */
  mouthVariant: 0 | 1 | 2;
  /** Base frequency multiplier derived from vowel/tone/expression. */
  pitchRatio: number;
  /** Vowel class used to pick F1/F2 formant filters. */
  vowel: VowelClass;
}

export type VowelClass = "a" | "e" | "i" | "o" | "u" | "c";

export interface BlipProfile {
  baseHz: number;
  pitchSpread: number;
  durationMs: number;
  waveform: OscillatorType;
  gainScale: number;
  silent: boolean;
  tremoloHz?: number;
  pitchGlideRatio?: number;
  muffled?: boolean;
}

export const EXPRESSION_AUDIO_PROFILES: Record<BuddyExpression, BlipProfile> = {
  normal: {
    baseHz: 370,
    pitchSpread: 55,
    durationMs: 56,
    waveform: "triangle",
    gainScale: 1.0,
    silent: false,
  },
  happy: {
    baseHz: 470,
    pitchSpread: 85,
    durationMs: 52,
    waveform: "triangle",
    gainScale: 1.05,
    silent: false,
    pitchGlideRatio: 1.12,
  },
  relieved: {
    baseHz: 395,
    pitchSpread: 45,
    durationMs: 62,
    waveform: "sine",
    gainScale: 0.9,
    silent: false,
    pitchGlideRatio: 0.96,
  },
  curious: {
    baseHz: 400,
    pitchSpread: 70,
    durationMs: 58,
    waveform: "triangle",
    gainScale: 0.95,
    silent: false,
    pitchGlideRatio: 1.16,
  },
  confused: {
    baseHz: 345,
    pitchSpread: 115,
    durationMs: 64,
    waveform: "triangle",
    gainScale: 0.92,
    silent: false,
    pitchGlideRatio: 0.88,
  },
  surprised: {
    baseHz: 510,
    pitchSpread: 75,
    durationMs: 46,
    waveform: "sine",
    gainScale: 0.95,
    silent: false,
    pitchGlideRatio: 1.24,
  },
  nervous: {
    baseHz: 335,
    pitchSpread: 40,
    durationMs: 42,
    waveform: "sine",
    gainScale: 0.72,
    silent: false,
    tremoloHz: 26,
  },
  scared: {
    baseHz: 268,
    pitchSpread: 28,
    durationMs: 38,
    waveform: "sine",
    gainScale: 0.52,
    silent: false,
    tremoloHz: 30,
    muffled: true,
  },
  embarrassed: {
    baseHz: 315,
    pitchSpread: 35,
    durationMs: 54,
    waveform: "sine",
    gainScale: 0.6,
    silent: false,
    pitchGlideRatio: 0.84,
  },
  thinking: {
    baseHz: 350,
    pitchSpread: 20,
    durationMs: 40,
    waveform: "sine",
    gainScale: 0,
    silent: true,
  },
  sleeping: {
    baseHz: 240,
    pitchSpread: 10,
    durationMs: 40,
    waveform: "sine",
    gainScale: 0,
    silent: true,
  },
};

/** Soft vowel formant frequencies (F1, F2) to make synthetic blips warm and syllable-like. */
export const VOWEL_FORMANTS: Record<VowelClass, readonly [number, number]> = {
  a: [780, 1280],
  e: [540, 1860],
  i: [340, 2240],
  o: [490, 920],
  u: [350, 790],
  c: [620, 1450],
};

const SPEED_BASE_MS: Record<DialogueSpeed, number> = {
  slow: 54,
  normal: 34,
  fast: 20,
  instant: 0,
};

/**
 * Classifies a Unicode character (including Vietnamese diacritics) into a vowel class
 * and returns a subtle pitch contour multiplier based on Vietnamese tone marks.
 */
export function analyzeCharPhonetics(char: string): {
  vowel: VowelClass;
  toneFactor: number;
  isWhitespace: boolean;
  isPunctuation: boolean;
} {
  if (!char || /\s/.test(char)) {
    return { vowel: "c", toneFactor: 1, isWhitespace: true, isPunctuation: false };
  }
  if (/^[.,!?;:…—–\-()[\]"'“”‘’/\\]$/.test(char)) {
    return { vowel: "c", toneFactor: 1, isWhitespace: false, isPunctuation: true };
  }

  const decomposed = char.normalize("NFD");
  const base = decomposed[0]?.toLowerCase() ?? "";
  let toneFactor = 1.0;

  // Combining marks for Vietnamese tones:
  // U+0301 acute (sắc), U+0300 grave (huyền), U+0309 hook (hỏi), U+0303 tilde (ngã), U+0323 dot below (nặng)
  if (decomposed.includes("\u0301")) toneFactor = 1.09;
  else if (decomposed.includes("\u0303")) toneFactor = 1.06;
  else if (decomposed.includes("\u0309")) toneFactor = 0.96;
  else if (decomposed.includes("\u0300")) toneFactor = 0.92;
  else if (decomposed.includes("\u0323")) toneFactor = 0.89;

  let vowel: VowelClass = "c";
  if (base === "a") vowel = "a";
  else if (base === "e") vowel = "e";
  else if (base === "i" || base === "y") vowel = "i";
  else if (base === "o") vowel = "o";
  else if (base === "u") vowel = "u";

  return { vowel, toneFactor, isWhitespace: false, isPunctuation: false };
}

/**
 * Generates a deterministic character-by-character reveal & lip-sync plan.
 * Properly iterates Unicode code points (safe for Vietnamese & emoji).
 */
export function buildSpeechPlan(
  text: string,
  expression: BuddyExpression,
  speed: DialogueSpeed,
): SpeechStep[] {
  const chars = Array.from(text);
  const baseDelay = SPEED_BASE_MS[speed];
  const profile = EXPRESSION_AUDIO_PROFILES[expression];
  const closedMouthOnly =
    expression === "scared" ||
    expression === "nervous" ||
    expression === "sleeping" ||
    expression === "thinking";

  let spokenIndex = 0;

  return chars.map((char, idx) => {
    const { vowel, toneFactor, isWhitespace, isPunctuation } =
      analyzeCharPhonetics(char);

    let delayMs = baseDelay;
    if (speed !== "instant") {
      if (isWhitespace) {
        delayMs = Math.max(12, Math.round(baseDelay * 0.65));
      } else if (/[.!?…]/.test(char)) {
        delayMs = Math.round(baseDelay * 4.6);
      } else if (/[,;:]/.test(char)) {
        delayMs = Math.round(baseDelay * 2.7);
      } else if (expression === "scared" || expression === "nervous") {
        delayMs = Math.round(baseDelay * 1.25);
      }
    }

    // Speak every 2nd visible letter (or vowel clusters) so gibberish sounds rhythmic & melodic rather than buzz-like.
    const isLetterOrDigit = !isWhitespace && !isPunctuation;
    let speak = false;
    if (isLetterOrDigit && !profile.silent && speed !== "instant") {
      speak = spokenIndex % 2 === 0 || (vowel !== "c" && spokenIndex % 3 === 1);
      spokenIndex++;
    }

    // Deterministic gentle melodic hash per character position.
    const code = char.codePointAt(0) ?? 65;
    const wave = Math.sin(idx * 1.15 + (code % 13) * 0.45);
    let pitchRatio = toneFactor * (1 + wave * 0.08);
    if (expression === "confused") {
      pitchRatio *= idx % 3 === 0 ? 1.14 : idx % 3 === 1 ? 0.87 : 1.04;
    } else if (expression === "embarrassed") {
      const progress = chars.length > 1 ? idx / (chars.length - 1) : 0;
      pitchRatio *= 1.04 - progress * 0.16;
    }

    const mouthOpen =
      isLetterOrDigit &&
      !closedMouthOnly &&
      speed !== "instant" &&
      (speak || vowel !== "c");

    const mouthVariant: 0 | 1 | 2 =
      vowel === "a" || vowel === "e"
        ? 2
        : vowel === "o" || vowel === "u"
          ? 0
          : 1;

    return {
      char,
      delayMs,
      speak,
      mouthOpen,
      mouthVariant,
      pitchRatio,
      vowel,
    };
  });
}

/**
 * Reusable Web Audio API dialogue blip synthesizer.
 * Zero external files, zero TTS APIs, single shared AudioContext.
 */
export class BuddyBlipSynth {
  private ctx: AudioContext | null = null;
  private activeNodes = new Set<AudioNode>();
  private lastBlipTime = 0;
  private muted = false;
  private volume = 0.65;
  private blipCount = 0;

  /** Expose count for automated QA/unit verification. */
  get emittedBlips(): number {
    return this.blipCount;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  get currentVolume(): number {
    return this.volume;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.stopAll();
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  /** Must be invoked inside or after a user gesture to unlock Web Audio. */
  unlock(): boolean {
    if (typeof window === "undefined") return false;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return false;
    try {
      if (!this.ctx || this.ctx.state === "closed") {
        this.ctx = new Ctor();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  /** Plays a single formant-filtered syllable blip for the given expression. */
  playBlip(
    expression: BuddyExpression,
    vowel: VowelClass = "a",
    pitchRatio = 1,
  ): boolean {
    if (this.muted || this.volume <= 0.01) return false;
    const profile = EXPRESSION_AUDIO_PROFILES[expression];
    if (profile.silent || profile.gainScale <= 0) return false;

    if (!this.ctx) {
      if (!this.unlock()) return false;
    }
    const ctx = this.ctx;
    if (!ctx || ctx.state === "closed") return false;
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    // Prevent harsh overlapping sound stacking.
    if (now - this.lastBlipTime < 0.036) return false;
    this.lastBlipTime = now;

    try {
      const dur = profile.durationMs / 1000;
      const baseFreq = Math.max(
        150,
        Math.min(
          980,
          (profile.baseHz + (pitchRatio - 1) * profile.pitchSpread * 2.2) *
            pitchRatio,
        ),
      );

      const osc = ctx.createOscillator();
      osc.type = profile.waveform;
      osc.frequency.setValueAtTime(baseFreq, now);
      if (profile.pitchGlideRatio) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(140, Math.min(1100, baseFreq * profile.pitchGlideRatio)),
          now + dur,
        );
      }

      // Optional subtle nervous/scared vibrato.
      let lfo: OscillatorNode | null = null;
      let lfoGain: GainNode | null = null;
      if (profile.tremoloHz) {
        lfo = ctx.createOscillator();
        lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(profile.tremoloHz, now);
        lfoGain.gain.setValueAtTime(14, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
      }

      // Parallel vowel formant filters for softer, characterful Animal Crossing-like voice.
      const [f1Hz, f2Hz] = VOWEL_FORMANTS[vowel];
      const f1 = ctx.createBiquadFilter();
      f1.type = "bandpass";
      f1.frequency.setValueAtTime(f1Hz, now);
      f1.Q.setValueAtTime(2.8, now);

      const f2 = ctx.createBiquadFilter();
      f2.type = "bandpass";
      f2.frequency.setValueAtTime(f2Hz, now);
      f2.Q.setValueAtTime(3.2, now);

      const warmth = ctx.createBiquadFilter();
      warmth.type = "lowpass";
      warmth.frequency.setValueAtTime(profile.muffled ? 950 : 2400, now);

      const env = ctx.createGain();
      // Hard safety ceiling so audio is never jarring or loud.
      const peakGain = Math.min(0.18, this.volume * profile.gainScale * 0.16);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peakGain, now + 0.009);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(f1);
      osc.connect(f2);
      f1.connect(warmth);
      f2.connect(warmth);
      warmth.connect(env);
      env.connect(ctx.destination);

      const tracked: AudioNode[] = [osc, f1, f2, warmth, env];
      if (lfo) tracked.push(lfo);
      if (lfoGain) tracked.push(lfoGain);
      for (const node of tracked) this.activeNodes.add(node);

      osc.onended = () => {
        for (const node of tracked) {
          this.activeNodes.delete(node);
          try {
            node.disconnect();
          } catch {
            /* already disconnected */
          }
        }
      };

      osc.start(now);
      lfo?.start(now);
      osc.stop(now + dur + 0.015);
      lfo?.stop(now + dur + 0.015);
      this.blipCount++;
      return true;
    } catch {
      return false;
    }
  }

  /** Subtle filtered white-noise rustle for pulling/unfolding/folding paper. */
  playPaperRustle(kind: "pull" | "unfold" | "fold" = "unfold"): boolean {
    if (this.muted || this.volume <= 0.01) return false;
    if (!this.ctx && !this.unlock()) return false;
    const ctx = this.ctx;
    if (!ctx || ctx.state === "closed") return false;
    try {
      const dur = kind === "unfold" ? 0.14 : 0.095;
      const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        // Gentle tapered noise
        const env = Math.sin((i / sampleCount) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(
        kind === "pull" ? 1600 : kind === "unfold" ? 2300 : 1300,
        ctx.currentTime,
      );
      filter.Q.setValueAtTime(1.4, ctx.currentTime);

      const gain = ctx.createGain();
      const peak = Math.min(0.06, this.volume * 0.05);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(peak, ctx.currentTime + dur * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      const tracked: AudioNode[] = [src, filter, gain];
      for (const n of tracked) this.activeNodes.add(n);
      src.onended = () => {
        for (const n of tracked) {
          this.activeNodes.delete(n);
          try {
            n.disconnect();
          } catch {
            /* ignore */
          }
        }
      };

      src.start();
      return true;
    } catch {
      return false;
    }
  }

  /** Immediately silences and disconnects all active audio nodes. */
  stopAll(): void {
    for (const node of this.activeNodes) {
      try {
        if ("stop" in node && typeof (node as OscillatorNode).stop === "function") {
          (node as OscillatorNode).stop();
        }
      } catch {
        /* ignore already stopped */
      }
      try {
        node.disconnect();
      } catch {
        /* ignore */
      }
    }
    this.activeNodes.clear();
  }

  /** Full teardown on app unmount. */
  dispose(): void {
    this.stopAll();
    if (this.ctx && this.ctx.state !== "closed") {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}

export const buddyBlipSynth = new BuddyBlipSynth();
