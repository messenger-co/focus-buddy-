/**
 * Buddy's dialogue voice: original, Animal Crossing-inspired "speech blips" synthesized with
 * the Web Audio API.
 *
 * Policy:
 * - No text-to-speech of any kind (no speechSynthesis, no SpeechSynthesisUtterance, no
 *   recorded voices). Every sound is synthesized locally from oscillators and noise.
 * - One shared AudioContext, created or resumed only after a user gesture.
 *
 * How it sounds:
 * - Text is split into syllables. Each syllable gets one short voiced blip (a soft buzzy
 *   source through three vowel formant filters) with a consonant flavour at its onset, so
 *   speech reads as cute gibberish instead of a beep per letter.
 * - Pitch follows the sentence (gentle declination, a rise on questions, a lift on
 *   exclamations), Vietnamese tone marks and Buddy's mood, plus a small per-syllable melody.
 * - Scared and nervous speech is a closed-mouth, trembling hum; Buddy's mouth stays shut.
 * - Buddy's mouth opens only on a syllable's blip and closes again before the next one.
 */

import type { BuddyExpression } from "./stateMachine";

export type DialogueSpeed = "slow" | "normal" | "fast" | "instant";

export type VowelClass = "a" | "e" | "i" | "o" | "u" | "c";

/** Consonant family at a syllable onset; it shapes the first few milliseconds of a blip. */
export type ConsonantClass = "none" | "stop" | "hiss" | "hum" | "soft";

export interface SpeechStep {
  /** Grapheme / character revealed at this step. */
  char: string;
  /** Delay in milliseconds before the NEXT character reveals. */
  delayMs: number;
  /** Whether a syllable blip starts on this character. */
  speak: boolean;
  /** Whether Buddy's mouth is open while this character is shown. */
  mouthOpen: boolean;
  /** Mouth shape (0 = small round, 1 = medium, 2 = wide). */
  mouthVariant: 0 | 1 | 2;
  /** Pitch multiplier for the syllable (sentence melody, tone mark, mood). */
  pitchRatio: number;
  /** Vowel nucleus of the syllable, used to pick formant filters. */
  vowel: VowelClass;
  /** Onset consonant family of the syllable. */
  consonant: ConsonantClass;
  /** Pitch glide across the blip (end frequency / start frequency). */
  glide: number;
  /** Loudness accent, around 1 (stressed syllables are a little louder). */
  accent: number;
  /** Blip length multiplier (heavy tones and pauses make shorter or longer blips). */
  length: number;
}

export interface BlipProfile {
  baseHz: number;
  /** How far the per-syllable melody wanders, as a fraction of the pitch. */
  pitchSpread: number;
  durationMs: number;
  /** Formant scale: above 1 sounds smaller and brighter. */
  formantScale: number;
  /** Low-pass cutoff (Hz) that sets how bright the voice is. */
  brightness: number;
  gainScale: number;
  silent: boolean;
  /** Mood glide multiplied into every syllable's own glide. */
  pitchGlideRatio?: number;
  /** Voice tremble rate (Hz) for frightened speech. */
  tremoloHz?: number;
  /** Closed-mouth speech: the voice becomes a nasal hum and the mouth never opens. */
  muffled?: boolean;
  /** Syllable time multiplier (nervous speech is quicker, relieved speech slower). */
  tempo?: number;
}

export const EXPRESSION_AUDIO_PROFILES: Record<BuddyExpression, BlipProfile> = {
  normal: {
    baseHz: 380,
    pitchSpread: 0.08,
    durationMs: 64,
    formantScale: 1.12,
    brightness: 3600,
    gainScale: 1,
    silent: false,
    pitchGlideRatio: 0.97,
  },
  happy: {
    baseHz: 440,
    pitchSpread: 0.11,
    durationMs: 60,
    formantScale: 1.16,
    brightness: 4200,
    gainScale: 1.05,
    silent: false,
    pitchGlideRatio: 1.06,
    tempo: 0.94,
  },
  relieved: {
    baseHz: 360,
    pitchSpread: 0.06,
    durationMs: 72,
    formantScale: 1.08,
    brightness: 3000,
    gainScale: 0.9,
    silent: false,
    pitchGlideRatio: 0.94,
    tempo: 1.1,
  },
  curious: {
    baseHz: 400,
    pitchSpread: 0.09,
    durationMs: 64,
    formantScale: 1.14,
    brightness: 3800,
    gainScale: 0.95,
    silent: false,
    pitchGlideRatio: 1.08,
  },
  confused: {
    baseHz: 365,
    pitchSpread: 0.12,
    durationMs: 70,
    formantScale: 1.1,
    brightness: 3200,
    gainScale: 0.92,
    silent: false,
    pitchGlideRatio: 0.95,
    tempo: 1.06,
  },
  surprised: {
    baseHz: 470,
    pitchSpread: 0.1,
    durationMs: 56,
    formantScale: 1.18,
    brightness: 4400,
    gainScale: 1,
    silent: false,
    pitchGlideRatio: 1.12,
    tempo: 0.9,
  },
  nervous: {
    baseHz: 350,
    pitchSpread: 0.05,
    durationMs: 50,
    formantScale: 1.1,
    brightness: 2200,
    gainScale: 0.72,
    silent: false,
    tremoloHz: 11,
    muffled: true,
    tempo: 0.86,
  },
  scared: {
    baseHz: 310,
    pitchSpread: 0.04,
    durationMs: 48,
    formantScale: 1,
    brightness: 1600,
    gainScale: 0.62,
    silent: false,
    tremoloHz: 13,
    muffled: true,
    tempo: 0.9,
  },
  embarrassed: {
    baseHz: 330,
    pitchSpread: 0.06,
    durationMs: 62,
    formantScale: 1.06,
    brightness: 2400,
    gainScale: 0.62,
    silent: false,
    pitchGlideRatio: 0.9,
    tempo: 1.05,
  },
  thinking: {
    baseHz: 350,
    pitchSpread: 0.02,
    durationMs: 40,
    formantScale: 1,
    brightness: 2000,
    gainScale: 0,
    silent: true,
  },
  sleeping: {
    baseHz: 240,
    pitchSpread: 0.01,
    durationMs: 40,
    formantScale: 1,
    brightness: 1500,
    gainScale: 0,
    silent: true,
  },
};

/** Vowel formants (F1, F2, F3 in Hz) before the voice's formant scale is applied. */
export const VOWEL_FORMANTS: Record<VowelClass, readonly [number, number, number]> = {
  a: [800, 1300, 2600],
  e: [500, 1900, 2600],
  i: [320, 2300, 3000],
  o: [500, 900, 2500],
  u: [350, 800, 2400],
  c: [600, 1500, 2500],
};

/** Nasal "mm" resonances used for closed-mouth speech and m/n onsets. */
const HUM_FORMANTS: readonly [number, number, number] = [280, 1100, 2400];
const FORMANT_Q: readonly [number, number, number] = [4, 6, 7];
const FORMANT_GAIN: readonly [number, number, number] = [1, 0.55, 0.25];

interface SpeedSpec {
  /** Time per character inside a syllable (ms). */
  charMs: number;
  /** Shortest and longest syllable (ms); the shortest also spaces consecutive blips. */
  minSyllable: number;
  maxSyllable: number;
  /** Pause for a space between words (ms). */
  wordGap: number;
  /** Multiplier for punctuation pauses. */
  pause: number;
}

const SPEEDS: Record<Exclude<DialogueSpeed, "instant">, SpeedSpec> = {
  slow: { charMs: 40, minSyllable: 108, maxSyllable: 155, wordGap: 46, pause: 1.3 },
  normal: { charMs: 26, minSyllable: 76, maxSyllable: 110, wordGap: 30, pause: 1 },
  fast: { charMs: 19, minSyllable: 62, maxSyllable: 88, wordGap: 22, pause: 0.75 },
};

/** Shortest gap between two blips the plan ever produces (fast speed, quickest mood). */
export const MIN_BLIP_GAP_MS = Math.floor(
  SPEEDS.fast.minSyllable *
    Math.min(...Object.values(EXPRESSION_AUDIO_PROFILES).map((p) => p.tempo ?? 1)),
);

type Tone = "level" | "rising" | "falling" | "dipping" | "broken" | "heavy";

const TONE_SHAPE: Record<Tone, { pitch: number; glide: number; length: number }> = {
  level: { pitch: 1, glide: 1, length: 1 },
  rising: { pitch: 1.04, glide: 1.1, length: 1 }, // sắc
  falling: { pitch: 0.93, glide: 0.96, length: 1.05 }, // huyền
  dipping: { pitch: 0.96, glide: 1.05, length: 1.05 }, // hỏi
  broken: { pitch: 1.03, glide: 1.1, length: 1 }, // ngã
  heavy: { pitch: 0.9, glide: 0.92, length: 0.85 }, // nặng
};

function toneOf(char: string): Tone {
  const d = char.normalize("NFD");
  if (d.includes("́")) return "rising";
  if (d.includes("̀")) return "falling";
  if (d.includes("̉")) return "dipping";
  if (d.includes("̃")) return "broken";
  if (d.includes("̣")) return "heavy";
  return "level";
}

const TONE_FACTOR: Record<Tone, number> = {
  level: 1,
  rising: 1.09,
  falling: 0.92,
  dipping: 0.96,
  broken: 1.06,
  heavy: 0.89,
};

/**
 * Classifies a Unicode character (including Vietnamese diacritics) into a vowel class and
 * a pitch factor for its tone mark.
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
  const base = char.normalize("NFD")[0]?.toLowerCase() ?? "";
  let vowel: VowelClass = "c";
  if (base === "a") vowel = "a";
  else if (base === "e") vowel = "e";
  else if (base === "i" || base === "y") vowel = "i";
  else if (base === "o") vowel = "o";
  else if (base === "u") vowel = "u";
  return { vowel, toneFactor: TONE_FACTOR[toneOf(char)], isWhitespace: false, isPunctuation: false };
}

/** Consonant family of a syllable's first letter. */
export function consonantClassOf(char: string): ConsonantClass {
  const base = char.normalize("NFD")[0]?.toLowerCase() ?? "";
  if (/[aeiouy]/.test(base)) return "none";
  if (base === "đ" || /[bcdgkpqt]/.test(base)) return "stop";
  if (/[sxzfjh]/.test(base)) return "hiss";
  if (/[mn]/.test(base)) return "hum";
  if (/[lrvw]/.test(base)) return "soft";
  return /\p{N}/u.test(base) ? "stop" : "soft";
}

const isWordChar = (c: string) => /[\p{L}\p{N}]/u.test(c);
const isVowelChar = (c: string) => analyzeCharPhonetics(c).vowel !== "c";

/** Splits a word (array of characters) into syllables; returns each syllable's start index. */
export function syllableOnsets(word: string[]): number[] {
  if (word.length === 0) return [];
  if (word.every((c) => /\p{N}/u.test(c))) return word.map((_, i) => i);
  const onsets = [0];
  let seenVowel = false;
  let lastVowel = -1;
  for (let i = 0; i < word.length; i++) {
    if (!isVowelChar(word[i])) continue;
    if (seenVowel && i - 1 > lastVowel) {
      // Consonants sit between this vowel and the previous one: the syllable starts at the
      // last of them, or at a two-letter onset such as "ch", "th" or "nh".
      let onset = i - 1;
      const pair = (word[i - 2] ?? "") + word[i - 1];
      if (i - 2 > lastVowel && /^(ch|th|ph|sh|gh|kh|nh|ng|tr|qu|gi)$/i.test(pair)) onset = i - 2;
      if (onset > onsets[onsets.length - 1]) onsets.push(onset);
    }
    seenVowel = true;
    lastVowel = i;
  }
  return onsets;
}

/** Small deterministic hash in [-1, 1] that gives each syllable its own note. */
function melody(text: string): number {
  let h = 2166136261;
  for (const ch of text.toLowerCase()) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619);
  }
  return (((h >>> 0) % 2001) - 1000) / 1000;
}

const MOUTH_FOR_VOWEL: Record<VowelClass, 0 | 1 | 2> = { a: 2, e: 2, i: 1, o: 0, u: 0, c: 1 };

interface Syllable {
  start: number;
  end: number;
  vowel: VowelClass;
  consonant: ConsonantClass;
  tone: Tone;
  text: string;
  wordStart: boolean;
}

/**
 * Builds a deterministic reveal, blip and lip-sync plan for `text`. Safe for Vietnamese and
 * emoji (iterates code points after NFC normalisation).
 */
export function buildSpeechPlan(
  text: string,
  expression: BuddyExpression,
  speed: DialogueSpeed,
): SpeechStep[] {
  const chars = Array.from(text.normalize("NFC"));
  const profile = EXPRESSION_AUDIO_PROFILES[expression];
  const closedMouth = Boolean(profile.muffled) || expression === "sleeping" || expression === "thinking";

  const blank = (char: string, delayMs: number): SpeechStep => ({
    char,
    delayMs,
    speak: false,
    mouthOpen: false,
    mouthVariant: 1,
    pitchRatio: 1,
    vowel: "c",
    consonant: "none",
    glide: 1,
    accent: 1,
    length: 1,
  });

  if (speed === "instant") return chars.map((c) => blank(c, 0));
  const spec = SPEEDS[speed];
  const tempo = profile.tempo ?? 1;

  // 1. Syllables, grouped into sentences for intonation.
  const syllables: Syllable[] = [];
  const sentenceOf: number[] = [];
  const sentenceKind: Array<"statement" | "question" | "exclaim"> = [];
  let sentence = 0;
  let i = 0;
  while (i < chars.length) {
    const c = chars[i];
    if (isWordChar(c)) {
      let j = i;
      // Words may contain inner apostrophes ("let's") which stay silent.
      while (j < chars.length && (isWordChar(chars[j]) || (/['’]/.test(chars[j]) && isWordChar(chars[j + 1] ?? "")))) j++;
      const word = chars.slice(i, j);
      const onsets = syllableOnsets(word);
      onsets.forEach((on, k) => {
        const end = k + 1 < onsets.length ? onsets[k + 1] : word.length;
        const part = word.slice(on, end);
        const nucleus = part.find(isVowelChar);
        const marked = part.find((ch) => toneOf(ch) !== "level");
        syllables.push({
          start: i + on,
          end: i + end,
          vowel: nucleus ? analyzeCharPhonetics(nucleus).vowel : "c",
          consonant: consonantClassOf(part[0]),
          tone: marked ? toneOf(marked) : "level",
          text: part.join(""),
          wordStart: k === 0,
        });
        sentenceOf.push(sentence);
      });
      i = j;
      continue;
    }
    if (/[.!?…]/.test(c)) {
      sentenceKind[sentence] = c === "?" ? "question" : c === "!" ? "exclaim" : sentenceKind[sentence] ?? "statement";
      // Several closing marks in a row ("?!", "...") end one sentence.
      if (!/[.!?…]/.test(chars[i + 1] ?? "")) sentence++;
    }
    i++;
  }

  // 2. Melody per syllable.
  const perSentence = new Map<number, number[]>();
  syllables.forEach((_, k) => {
    const s = sentenceOf[k];
    perSentence.set(s, [...(perSentence.get(s) ?? []), k]);
  });
  const pitchOf: number[] = [];
  const glideOf: number[] = [];
  const accentOf: number[] = [];
  const lengthOf: number[] = [];
  for (const [s, members] of perSentence) {
    const kind = sentenceKind[s] ?? "statement";
    const n = members.length;
    members.forEach((k, idx) => {
      const syl = syllables[k];
      const p = n > 1 ? idx / (n - 1) : 0;
      const tone = TONE_SHAPE[syl.tone];
      let pitch = (1.05 - 0.09 * p) * tone.pitch * (1 + melody(syl.text) * profile.pitchSpread);
      let glide = tone.glide;
      let accent = syl.wordStart ? 1.06 : 1;
      if (kind === "question") {
        if (idx === n - 1) {
          pitch *= 1.2;
          glide *= 1.16;
        } else if (idx === n - 2) pitch *= 1.08;
      } else if (kind === "exclaim") {
        if (idx === 0) pitch *= 1.06;
        if (idx === n - 1) {
          pitch *= 1.12;
          glide *= 1.08;
          accent *= 1.15;
        }
      }
      if (expression === "confused") pitch *= idx % 2 === 0 ? 1.1 : 0.92;
      else if (expression === "happy") pitch *= idx % 2 === 0 ? 1.04 : 0.98;
      else if (expression === "embarrassed") pitch *= 1 - 0.12 * p;
      pitchOf[k] = pitch;
      glideOf[k] = glide;
      accentOf[k] = accent;
      lengthOf[k] = tone.length;
    });
  }

  // 3. Per-character steps: syllables share their time between their letters; the mouth is
  //    open for the first part of each syllable only, so it visibly closes between blips.
  const steps: SpeechStep[] = chars.map((c) => {
    if (/\s/.test(c)) return blank(c, Math.round(spec.wordGap * tempo));
    if (c === "…") return blank(c, Math.round(380 * spec.pause * tempo));
    if (/[.!?]/.test(c)) return blank(c, Math.round((c === "." ? 150 : 260) * spec.pause * tempo));
    if (/[,;:]/.test(c)) return blank(c, Math.round(170 * spec.pause * tempo));
    if (/[—–\-()[\]"“”‘’/\\]/.test(c)) return blank(c, Math.round(spec.charMs * tempo));
    return blank(c, Math.round(spec.charMs * tempo));
  });
  syllables.forEach((syl, k) => {
    const count = syl.end - syl.start;
    const total = Math.min(spec.maxSyllable, Math.max(spec.minSyllable, count * spec.charMs)) * tempo;
    let elapsed = 0;
    for (let c = syl.start; c < syl.end; c++) {
      const share = Math.round((total * (c - syl.start + 1)) / count) - Math.round((total * (c - syl.start)) / count);
      const onset = c === syl.start;
      steps[c] = {
        char: chars[c],
        delayMs: share,
        speak: onset && !profile.silent,
        mouthOpen: !closedMouth && elapsed < total * 0.45,
        mouthVariant: MOUTH_FOR_VOWEL[syl.vowel],
        pitchRatio: pitchOf[k],
        vowel: syl.vowel,
        consonant: syl.consonant,
        glide: glideOf[k],
        accent: accentOf[k],
        length: lengthOf[k],
      };
      elapsed += share;
    }
  });
  return steps;
}

export interface BlipOptions {
  consonant?: ConsonantClass;
  glide?: number;
  accent?: number;
  length?: number;
}

/** Short non-verbal sounds that go with Buddy's reactions. */
export type BuddyCue = "gasp" | "phew" | "hmm";

/**
 * Loudness trims per vowel, measured from rendered blips: open and front vowels pass more
 * energy through their formants than close back ones.
 */
const VOWEL_GAIN: Record<VowelClass, number> = { a: 1, e: 1.27, i: 0.81, o: 1.24, u: 0.75, c: 1.22 };

/** Peak level of one blip (tuned for about -13 dBFS peaks at volume 0.65). */
const BLIP_LEVEL = 0.5;

/**
 * Reusable Web Audio dialogue synthesizer.
 * Zero external files, zero TTS APIs, a single shared AudioContext.
 */
export class BuddyBlipSynth {
  private ctx: AudioContext | null = null;
  private bus: { ctx: AudioContext; input: GainNode } | null = null;
  private wave: { ctx: AudioContext; wave: PeriodicWave } | null = null;
  private noise: { ctx: AudioContext; buffer: AudioBuffer } | null = null;
  private activeNodes = new Set<AudioNode>();
  private lastBlipTime = -1;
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
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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

  private readyContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.01) return null;
    if (!this.ctx && !this.unlock()) return null;
    const ctx = this.ctx;
    if (!ctx || ctx.state === "closed") return null;
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    return ctx;
  }

  /**
   * Master bus. Levels are set per blip, so no compressor is used: a compressor's detector
   * starts from silence and would duck the first blip of a session.
   */
  private busInput(ctx: AudioContext): AudioNode {
    if (this.bus?.ctx === ctx) return this.bus.input;
    const input = ctx.createGain();
    input.gain.setValueAtTime(1, ctx.currentTime);
    input.connect(ctx.destination);
    this.bus = { ctx, input };
    return input;
  }

  /** Soft glottal-like source: harmonics falling off as 1/n^1.3. */
  private voiceSource(ctx: AudioContext): OscillatorNode {
    const osc = ctx.createOscillator();
    if (typeof ctx.createPeriodicWave === "function" && typeof osc.setPeriodicWave === "function") {
      if (this.wave?.ctx !== ctx) {
        const n = 28;
        const real = new Float32Array(n);
        const imag = new Float32Array(n);
        for (let k = 1; k < n; k++) imag[k] = 1 / Math.pow(k, 1.3);
        this.wave = { ctx, wave: ctx.createPeriodicWave(real, imag) };
      }
      osc.setPeriodicWave(this.wave.wave);
    } else {
      osc.type = "sawtooth";
    }
    return osc;
  }

  private noiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noise?.ctx === ctx) return this.noise.buffer;
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let k = 0; k < length; k++) data[k] = Math.random() * 2 - 1;
    this.noise = { ctx, buffer };
    return buffer;
  }

  private track(nodes: AudioNode[], ender: AudioScheduledSourceNode): void {
    for (const node of nodes) this.activeNodes.add(node);
    ender.onended = () => {
      for (const node of nodes) {
        this.activeNodes.delete(node);
        try {
          node.disconnect();
        } catch {
          /* already disconnected */
        }
      }
    };
  }

  /**
   * One voiced syllable: source -> three parallel formant band-passes -> low-pass -> envelope.
   * `at` is the AudioContext start time.
   */
  private voice(
    ctx: AudioContext,
    at: number,
    spec: {
      hz: number;
      endHz: number;
      dur: number;
      formants: readonly [number, number, number];
      onsetFormants?: readonly [number, number, number];
      brightness: number;
      level: number;
      tremoloHz?: number;
    },
  ): void {
    const out = this.busInput(ctx);
    const osc = this.voiceSource(ctx);
    osc.frequency.setValueAtTime(spec.hz, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, spec.endHz), at + spec.dur);
    const nodes: AudioNode[] = [osc];

    if (spec.tremoloHz) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.setValueAtTime(spec.tremoloHz, at);
      depth.gain.setValueAtTime(spec.hz * 0.035, at);
      lfo.connect(depth);
      depth.connect(osc.frequency);
      lfo.start(at);
      lfo.stop(at + spec.dur + 0.02);
      nodes.push(lfo, depth);
    }

    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.setValueAtTime(spec.brightness, at);
    const env = ctx.createGain();
    nodes.push(tone, env);
    spec.formants.forEach((freq, k) => {
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      const start = spec.onsetFormants?.[k] ?? freq;
      band.frequency.setValueAtTime(start, at);
      if (spec.onsetFormants) band.frequency.linearRampToValueAtTime(freq, at + Math.min(0.024, spec.dur * 0.4));
      band.Q.setValueAtTime(FORMANT_Q[k], at);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(FORMANT_GAIN[k], at);
      osc.connect(band);
      band.connect(gain);
      gain.connect(tone);
      nodes.push(band, gain);
    });
    tone.connect(env);
    env.connect(out);

    // Syllable envelope: quick attack, a short body, then a soft release.
    const peak = Math.max(0.0002, spec.level);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(peak, at + 0.007);
    env.gain.setValueAtTime(peak, at + spec.dur * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, at + spec.dur);

    osc.start(at);
    osc.stop(at + spec.dur + 0.02);
    this.track(nodes, osc);
  }

  /** Short filtered noise: consonant attacks, paper sounds and breaths. */
  private noiseBurst(
    ctx: AudioContext,
    at: number,
    spec: { dur: number; type: BiquadFilterType; freq: number; endFreq?: number; q: number; level: number; attack?: number },
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = spec.type;
    filter.frequency.setValueAtTime(spec.freq, at);
    if (spec.endFreq) filter.frequency.exponentialRampToValueAtTime(spec.endFreq, at + spec.dur);
    filter.Q.setValueAtTime(spec.q, at);
    const env = ctx.createGain();
    const attack = spec.attack ?? 0.003;
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(Math.max(0.0002, spec.level), at + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, at + spec.dur);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.busInput(ctx));
    const offset = Math.random() * 0.3;
    src.start(at, offset, spec.dur + 0.02);
    this.track([src, filter, env], src);
  }

  /** Plays one syllable blip for the given mood. Returns false when nothing was played. */
  playBlip(
    expression: BuddyExpression,
    vowel: VowelClass = "a",
    pitchRatio = 1,
    options: BlipOptions = {},
  ): boolean {
    const profile = EXPRESSION_AUDIO_PROFILES[expression];
    if (profile.silent || profile.gainScale <= 0) return false;
    const ctx = this.readyContext();
    if (!ctx) return false;

    const now = ctx.currentTime;
    // Never stack blips on top of each other.
    if (this.lastBlipTime >= 0 && now - this.lastBlipTime < 0.04) return false;
    this.lastBlipTime = now;

    try {
      const consonant = profile.muffled ? "hum" : options.consonant ?? "none";
      const dur = (profile.durationMs / 1000) * (options.length ?? 1);
      const hz = Math.max(140, Math.min(900, profile.baseHz * pitchRatio));
      const glide = (options.glide ?? 1) * (profile.pitchGlideRatio ?? 1);
      const scale = profile.formantScale;
      const target = (profile.muffled ? HUM_FORMANTS : VOWEL_FORMANTS[vowel]).map((f) => f * scale) as unknown as readonly [
        number,
        number,
        number,
      ];
      const onset =
        consonant === "hum"
          ? (HUM_FORMANTS.map((f) => f * scale) as unknown as readonly [number, number, number])
          : consonant === "soft"
            ? ([target[0] * 0.8, target[1] * 0.85, target[2]] as const)
            : undefined;
      const level =
        BLIP_LEVEL *
        this.volume *
        profile.gainScale *
        (options.accent ?? 1) *
        (profile.muffled ? 1 : VOWEL_GAIN[vowel]);
      const voiceAt = consonant === "hiss" ? now + 0.012 : now;
      this.voice(ctx, voiceAt, {
        hz,
        endHz: Math.max(120, Math.min(1100, hz * glide)),
        dur,
        formants: target,
        onsetFormants: onset,
        brightness: profile.brightness,
        level,
        tremoloHz: profile.tremoloHz,
      });
      if (consonant === "stop") {
        this.noiseBurst(ctx, now, { dur: 0.014, type: "bandpass", freq: 2400, q: 1.2, level: level * 0.45 });
      } else if (consonant === "hiss") {
        this.noiseBurst(ctx, now, { dur: 0.032, type: "highpass", freq: 4200, q: 0.7, level: level * 0.3, attack: 0.006 });
      }
      this.blipCount++;
      return true;
    } catch {
      return false;
    }
  }

  /** Non-verbal reaction sounds; all closed-mouth or breathy, never words. */
  playCue(cue: BuddyCue): boolean {
    const ctx = this.readyContext();
    if (!ctx) return false;
    try {
      const now = ctx.currentTime;
      const level = BLIP_LEVEL * this.volume;
      if (cue === "gasp") {
        // A startled, closed-mouth "mm!" squeak with a tremble.
        this.voice(ctx, now, {
          hz: 520,
          endHz: 760,
          dur: 0.11,
          formants: HUM_FORMANTS,
          brightness: 2000,
          level: level * 0.7,
          tremoloHz: 16,
        });
      } else if (cue === "phew") {
        // A soft relieved sigh: breath falling in pitch, with a faint hum underneath.
        this.noiseBurst(ctx, now, { dur: 0.42, type: "bandpass", freq: 1500, endFreq: 650, q: 1.1, level: level * 0.32, attack: 0.06 });
        this.voice(ctx, now + 0.03, {
          hz: 330,
          endHz: 250,
          dur: 0.34,
          formants: HUM_FORMANTS,
          brightness: 1400,
          level: level * 0.22,
        });
      } else {
        // "Hmm?": a short thoughtful hum that lifts at the end.
        this.voice(ctx, now, {
          hz: 300,
          endHz: 350,
          dur: 0.24,
          formants: HUM_FORMANTS,
          brightness: 1600,
          level: level * 0.42,
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  /** Subtle filtered-noise rustle for pulling, unfolding and folding the note. */
  playPaperRustle(kind: "pull" | "unfold" | "fold" = "unfold"): boolean {
    const ctx = this.readyContext();
    if (!ctx) return false;
    try {
      const dur = kind === "unfold" ? 0.15 : 0.1;
      this.noiseBurst(ctx, ctx.currentTime, {
        dur,
        type: "bandpass",
        freq: kind === "pull" ? 1600 : kind === "unfold" ? 2300 : 1300,
        endFreq: kind === "unfold" ? 3000 : undefined,
        q: 1.4,
        level: Math.min(0.08, this.volume * 0.09),
        attack: dur * 0.25,
      });
      return true;
    } catch {
      return false;
    }
  }

  /** Immediately silences and disconnects all active sounds (the master bus stays ready). */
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
    this.bus = null;
    this.wave = null;
    this.noise = null;
  }
}

export const buddyBlipSynth = new BuddyBlipSynth();
