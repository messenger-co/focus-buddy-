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
  /** Time the syllable owns, in ms (speaking steps only); the legato voice fills it. */
  spanMs: number;
  /**
   * Whether the voice releases after this syllable: at punctuation or the end of the text.
   * Between words the legato voice keeps going through the short word gap, like quick
   * babble; only phrase breaks fall silent.
   */
  phraseEnd: boolean;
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
    spanMs: 0,
    phraseEnd: false,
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
    const next = syllables[k + 1];
    // Characters between this syllable and the next: only spaces keep the voice going.
    const between = next ? chars.slice(syl.end, next.start) : [];
    const joined = !!next && between.every((ch) => /\s/.test(ch));
    const gapMs = joined ? between.reduce((sum, ch) => sum + (/\s/.test(ch) ? Math.round(spec.wordGap * tempo) : 0), 0) : 0;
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
        spanMs: onset ? Math.round(total) + gapMs : 0,
        phraseEnd: onset && !joined,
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
  /** Time the syllable owns (ms), from the speech plan; the legato voice fills it. */
  spanMs?: number;
  /** Whether the voice releases after this syllable (punctuation or end of text). */
  phraseEnd?: boolean;
  /** Start time on the audio clock (offline rendering); defaults to now. */
  at?: number;
}

/**
 * "legato" (default): connected, breathy babble with gliding pitch and formants, the
 * Animalese-inspired voice. "classic": the earlier one-blip-per-syllable voice, kept for
 * A/B comparison in the developer voice lab.
 */
export type VoiceEngine = "legato" | "classic";

/** Developer-lab adjustments; 1 means the tuned default for every factor. */
export interface VoiceTuning {
  /** Pitch multiplier. */
  pitch: number;
  /** Formant (mouth size) multiplier: above 1 is smaller and brighter. */
  formant: number;
  /** Consonant strength and length. */
  articulation: number;
  /** How far pitch moves between syllables (melody and jitter). */
  variation: number;
  /** Breath noise mixed into the voice. */
  breath: number;
}

export const DEFAULT_VOICE_TUNING: Readonly<VoiceTuning> = {
  pitch: 1,
  formant: 1,
  articulation: 1,
  variation: 1,
  breath: 1,
};

/* Legato voice constants (tuned with offline renders, see VoiceLab). */
const LEGATO_PITCH = 1.12; // small, raised voice
const LEGATO_FORMANT = 1.14; // shorter vocal tract than the classic voice
const LEGATO_LEVEL = 0.42;
const LEGATO_OVERLAP = 0.012; // seconds a syllable runs into the next inside a phrase
const JOIN_WINDOW = 0.03; // a syllable starting this soon after the last one continues it
const PITCH_JITTER = 0.025;
/** Wider sentence melody than the classic voice: Animalese-style speech is sing-song. */
const LEGATO_MELODY = 1.3;
const BREATH_LEVEL = 0.09;
/** Formant bandwidths (Hz): narrower than the classic voice for clearer vowel colour. */
const FORMANT_BW: readonly [number, number, number] = [110, 140, 210];
const LEGATO_FORMANT_GAIN: readonly [number, number, number] = [1, 0.72, 0.36];
/** Where F2 starts after a plosive (a rough average locus). */
const STOP_LOCUS = 1700;
const STOP_FADE = 0.012;

/** Short non-verbal sounds that go with Buddy's reactions. */
/**
 * Short non-speech cues. "prep" is the soft "getting ready to talk" murmur
 * played while the AI voice is being prepared; it stops the moment speech starts.
 */
export type BuddyCue = "gasp" | "phew" | "hmm" | "prep";

/**
 * Loudness trims per vowel, measured from rendered blips: open and front vowels pass more
 * energy through their formants than close back ones.
 */
const VOWEL_GAIN: Record<VowelClass, number> = { a: 1, e: 1.27, i: 0.81, o: 1.24, u: 0.75, c: 1.22 };

/** Peak level of one blip (tuned for about -13 dBFS peaks at volume 0.65). */
const BLIP_LEVEL = 0.5;

/** Real Animal Crossing voice sample banks shipped in /public/assets/aistudio/. */
export const ANIMAL_CROSSING_SAMPLE_PATHS = [
  "assets/aistudio/animal-crossing-isabelle-voice-clips-no-background-music-youtubemp3free_750820b8.mp3",
  "assets/aistudio/animal_crossing_a8a01859.mp3",
] as const;

export interface VoicedSampleSlice {
  startSec: number;
  durationSec: number;
  peak: number;
  /** Rough spectral brightness in [0, 1] from zero-crossing rate. */
  brightness: number;
}

interface SampleGrain extends VoicedSampleSlice {
  buffer: AudioBuffer;
}

/**
 * Pure PCM analyzer: extracts short, clean voiced syllable grains (55–105 ms)
 * from an Animal Crossing audio buffer, skipping silent gaps and cutting at
 * low-energy valleys so every text-synced blip sounds crisp with zero clicks.
 */
export function extractVoicedSlices(
  samples: Float32Array,
  sampleRate: number,
  options: { minMs?: number; maxMs?: number; targetMs?: number } = {},
): VoicedSampleSlice[] {
  if (!samples.length || !Number.isFinite(sampleRate) || sampleRate <= 0) return [];
  const minMs = options.minMs ?? 55;
  const maxMs = options.maxMs ?? 105;
  const targetMs = options.targetMs ?? 78;
  const frameLen = Math.max(1, Math.round(sampleRate * 0.01)); // 10 ms analysis hop
  const frameCount = Math.floor(samples.length / frameLen);
  if (frameCount === 0) return [];

  const rms = new Float32Array(frameCount);
  let maxRms = 0;
  for (let f = 0; f < frameCount; f++) {
    let sum = 0;
    const base = f * frameLen;
    for (let i = 0; i < frameLen; i++) {
      const v = samples[base + i];
      sum += v * v;
    }
    const r = Math.sqrt(sum / frameLen);
    rms[f] = r;
    if (r > maxRms) maxRms = r;
  }
  if (maxRms < 0.01) return [];

  const threshold = Math.max(0.018, maxRms * 0.16);
  const spans: Array<[number, number]> = [];
  let start = -1;
  for (let f = 0; f < frameCount; f++) {
    if (rms[f] >= threshold) {
      if (start < 0) start = f;
    } else if (start >= 0) {
      spans.push([start, f]);
      start = -1;
    }
  }
  if (start >= 0) spans.push([start, frameCount]);

  const minFrames = Math.max(2, Math.round(minMs / 10));
  const maxFrames = Math.max(minFrames + 1, Math.round(maxMs / 10));
  const targetFrames = Math.max(minFrames, Math.min(maxFrames, Math.round(targetMs / 10)));

  const rawSlices: Array<{ startSec: number; durationSec: number; peak: number; zcr: number }> = [];
  const pushSlice = (sFrame: number, eFrame: number) => {
    if (eFrame - sFrame < minFrames) return;
    const sIdx = sFrame * frameLen;
    const eIdx = Math.min(samples.length, eFrame * frameLen);
    let peak = 0;
    let crossings = 0;
    let prev = samples[sIdx] ?? 0;
    for (let i = sIdx; i < eIdx; i++) {
      const v = samples[i];
      const a = Math.abs(v);
      if (a > peak) peak = a;
      if ((v >= 0 && prev < 0) || (v < 0 && prev >= 0)) crossings++;
      prev = v;
    }
    if (peak < 0.02) return;
    const durSec = (eIdx - sIdx) / sampleRate;
    const zcr = crossings / Math.max(1, eIdx - sIdx);
    rawSlices.push({
      startSec: sIdx / sampleRate,
      durationSec: durSec,
      peak,
      zcr,
    });
  };

  for (const [s, e] of spans) {
    const len = e - s;
    if (len < minFrames) continue;
    if (len <= maxFrames) {
      pushSlice(s, e);
      continue;
    }
    // Split long voiced passages into syllable-sized grains at local RMS valleys.
    let cursor = s;
    while (e - cursor >= minFrames) {
      if (e - cursor <= maxFrames) {
        pushSlice(cursor, e);
        break;
      }
      const ideal = cursor + targetFrames;
      const lo = Math.max(cursor + minFrames, ideal - 2);
      const hi = Math.min(e - minFrames, cursor + maxFrames);
      let cut = Math.min(ideal, hi);
      let bestEnergy = Infinity;
      for (let f = lo; f <= hi; f++) {
        if (rms[f] < bestEnergy) {
          bestEnergy = rms[f];
          cut = f;
        }
      }
      pushSlice(cursor, cut);
      cursor = cut;
    }
  }

  if (rawSlices.length === 0) return [];
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const s of rawSlices) {
    if (s.zcr < minZ) minZ = s.zcr;
    if (s.zcr > maxZ) maxZ = s.zcr;
  }
  const spanZ = Math.max(1e-6, maxZ - minZ);
  return rawSlices.map((s) => ({
    startSec: s.startSec,
    durationSec: s.durationSec,
    peak: s.peak,
    brightness: Math.max(0, Math.min(1, (s.zcr - minZ) / spanZ)),
  }));
}

function resolvePublicAssetUrl(relativePath: string): string {
  const base =
    (typeof import.meta !== "undefined" &&
      (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
    "/";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  return `${normalizedBase}${relativePath.replace(/^\/+/, "")}`;
}

/**
 * Reusable Web Audio dialogue synthesizer.
 * Uses sliced Animal Crossing Animalese sample grains synced per syllable
 * (falling back seamlessly to the formant synth when samples are not loaded).
 * Zero TTS APIs, a single shared AudioContext.
 */
export class BuddyBlipSynth {
  private ctx: AudioContext | null = null;
  private bus: { ctx: BaseAudioContext; input: GainNode } | null = null;
  private wave: { ctx: BaseAudioContext; wave: PeriodicWave } | null = null;
  private noise: { ctx: BaseAudioContext; buffer: AudioBuffer } | null = null;
  private activeNodes = new Set<AudioNode>();
  private lastBlipTime = -1;
  private muted = false;
  private volume = 0.65;
  private blipCount = 0;
  private offline: BaseAudioContext | null = null;
  private engine: VoiceEngine = "legato";
  private tuning: VoiceTuning = { ...DEFAULT_VOICE_TUNING };
  private random: () => number = Math.random;
  private useSamples = true;
  private sampleGrains: SampleGrain[] = [];
  private sampleLoadPromise: Promise<number> | null = null;
  private sampleCursor = 0;
  /** End of the last legato syllable, so the next one can continue its pitch and vowel. */
  private lastVoice: {
    ctx: BaseAudioContext;
    endsAt: number;
    endHz: number;
    formants: readonly [number, number, number];
  } | null = null;

  get voiceEngine(): VoiceEngine {
    return this.engine;
  }

  get samplesReady(): boolean {
    return this.sampleGrains.length > 0;
  }

  get sampleGrainCount(): number {
    return this.sampleGrains.length;
  }

  setUseSamples(enabled: boolean): void {
    this.useSamples = enabled;
  }

  setEngine(engine: VoiceEngine): void {
    this.engine = engine;
    this.lastVoice = null;
  }

  setTuning(tuning: Partial<VoiceTuning>): void {
    this.tuning = { ...this.tuning, ...tuning };
  }

  /** Renders into an OfflineAudioContext instead of the live one (developer voice lab). */
  attachOfflineContext(ctx: BaseAudioContext, random: () => number = Math.random): void {
    this.offline = ctx;
    this.random = random;
    this.lastVoice = null;
  }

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
      if (this.useSamples && !this.samplesReady) {
        void this.preloadAnimalCrossingSamples();
      }
      return true;
    } catch {
      return false;
    }
  }

  /** Extracts voiced syllable grains from pre-decoded AudioBuffers (also used by unit tests). */
  loadSampleBuffers(buffers: readonly AudioBuffer[]): number {
    const grains: SampleGrain[] = [];
    for (const buffer of buffers) {
      if (!buffer || typeof buffer.getChannelData !== "function") continue;
      const samples = buffer.getChannelData(0);
      const slices = extractVoicedSlices(samples, buffer.sampleRate || 44100);
      for (const slice of slices) {
        grains.push({ ...slice, buffer });
      }
    }
    // Sort by brightness so vowel classes map cleanly to warmer vs. brighter Animalese grains.
    grains.sort((a, b) => a.brightness - b.brightness);
    this.sampleGrains = grains;
    return grains.length;
  }

  /** Asynchronously fetches & decodes the bundled Animal Crossing voice clips into syllable grains. */
  preloadAnimalCrossingSamples(fetcher: typeof fetch | undefined = typeof fetch === "function" ? fetch : undefined): Promise<number> {
    if (this.sampleGrains.length > 0) return Promise.resolve(this.sampleGrains.length);
    if (this.sampleLoadPromise) return this.sampleLoadPromise;
    const ctx = this.ctx;
    if (!ctx || typeof ctx.decodeAudioData !== "function" || !fetcher) {
      return Promise.resolve(0);
    }

    const load = (async () => {
      const decoded: AudioBuffer[] = [];
      for (const relPath of ANIMAL_CROSSING_SAMPLE_PATHS) {
        try {
          const url = resolvePublicAssetUrl(relPath);
          const res = await fetcher(url);
          if (!res.ok) continue;
          const arr = await res.arrayBuffer();
          if (!arr.byteLength) continue;
          const buf = await ctx.decodeAudioData(arr.slice(0));
          decoded.push(buf);
        } catch {
          /* ignore individual asset load/decode failure; synth fallback stays active */
        }
      }
      if (decoded.length > 0) {
        return this.loadSampleBuffers(decoded);
      }
      return 0;
    })().finally(() => {
      if (this.sampleGrains.length === 0) {
        this.sampleLoadPromise = null;
      }
    });

    this.sampleLoadPromise = load;
    return load;
  }

  private readyContext(): BaseAudioContext | null {
    if (this.offline) return this.offline;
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
  private busInput(ctx: BaseAudioContext): AudioNode {
    if (this.bus?.ctx === ctx) return this.bus.input;
    const input = ctx.createGain();
    input.gain.setValueAtTime(1, ctx.currentTime);
    input.connect(ctx.destination);
    this.bus = { ctx, input };
    return input;
  }

  /** Soft glottal-like source: harmonics falling off as 1/n^1.3. */
  private voiceSource(ctx: BaseAudioContext): OscillatorNode {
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

  private noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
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
    ctx: BaseAudioContext,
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

  /**
   * One syllable of the legato voice. Inside a word the voice fills the syllable's whole slot
   * and runs a little into the next one, which starts from the previous pitch and vowel
   * (coarticulation), so words sound like quick connected babble instead of separate beeps.
   * Consonants shape the start: a closure and burst for plosives, a hiss before the voice,
   * a nasal hum, or a soft glide. A breath layer goes through the same formants, pitch gets a
   * little random jitter, and longer syllables a slight vibrato.
   */
  private legato(
    ctx: BaseAudioContext,
    now: number,
    profile: BlipProfile,
    vowel: VowelClass,
    pitchRatio: number,
    options: BlipOptions,
  ): void {
    const t = this.tuning;
    const art = Math.max(0.3, t.articulation);
    const consonant = options.consonant ?? "none";
    const slot = Math.max(0.045, (options.spanMs ?? profile.durationMs * 1.25) / 1000);
    const wordEnd = options.phraseEnd ?? true;
    const stretch = Math.max(0.75, Math.min(1.2, options.length ?? 1));
    const dur = (wordEnd ? slot * 0.9 : slot + LEGATO_OVERLAP) * stretch;

    const melody = 1 + (pitchRatio - 1) * LEGATO_MELODY * t.variation;
    const jitter = 1 + (this.random() * 2 - 1) * PITCH_JITTER * t.variation;
    const hz = Math.max(140, Math.min(1000, profile.baseHz * LEGATO_PITCH * t.pitch * melody * jitter));
    const glide = (options.glide ?? 1) * (profile.pitchGlideRatio ?? 1);
    const endHz = Math.max(120, Math.min(1100, hz * glide));

    const prev = this.lastVoice;
    const continuous = !!prev && prev.ctx === ctx && now <= prev.endsAt + JOIN_WINDOW && now >= prev.endsAt - 0.2;
    const scale = profile.formantScale * LEGATO_FORMANT * t.formant;
    const target = VOWEL_FORMANTS[vowel].map((f) => f * scale) as unknown as readonly [number, number, number];
    const onset: readonly [number, number, number] =
      consonant === "hum"
        ? (HUM_FORMANTS.map((f) => f * scale) as unknown as readonly [number, number, number])
        : consonant === "stop"
          ? [target[0] * 0.55, STOP_LOCUS * scale, target[2]]
          : consonant === "soft"
            ? [target[0] * 0.75, target[1] * 0.8, target[2] * 0.95]
            : continuous && prev
              ? prev.formants
              : [target[0] * 0.85, target[1] * 0.95, target[2]];
    const startHz = continuous && prev ? prev.endHz : hz * (consonant === "stop" ? 1.05 : 0.96);

    const voiceAt =
      consonant === "hiss" ? now + 0.022 * art : consonant === "stop" ? now + 0.009 * art : now;
    const peak = Math.max(
      0.0002,
      LEGATO_LEVEL * this.volume * profile.gainScale * (options.accent ?? 1) * VOWEL_GAIN[vowel],
    );
    // Vowel-to-vowel joins never fall silent; consonants close the voice briefly.
    const from = continuous && (consonant === "none" || consonant === "soft") ? peak * 0.3 : 0.0001;
    const end = voiceAt + dur;

    const out = this.busInput(ctx);
    const osc = this.voiceSource(ctx);
    osc.frequency.setValueAtTime(startHz, voiceAt);
    osc.frequency.exponentialRampToValueAtTime(hz, voiceAt + Math.min(0.03, dur * 0.35));
    osc.frequency.exponentialRampToValueAtTime(endHz, end);
    const nodes: AudioNode[] = [osc];

    const mix = ctx.createGain();
    mix.gain.setValueAtTime(1, voiceAt);
    osc.connect(mix);
    nodes.push(mix);

    if (dur > 0.11) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.setValueAtTime(5.5, voiceAt);
      depth.gain.setValueAtTime(hz * 0.012, voiceAt);
      lfo.connect(depth);
      depth.connect(osc.frequency);
      lfo.start(voiceAt);
      lfo.stop(end + 0.02);
      nodes.push(lfo, depth);
    }

    if (t.breath > 0) {
      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuffer(ctx);
      breath.loop = true;
      const air = ctx.createGain();
      air.gain.setValueAtTime(BREATH_LEVEL * t.breath, voiceAt);
      breath.connect(air);
      air.connect(mix);
      breath.start(voiceAt, this.random() * 0.4);
      breath.stop(end + 0.02);
      nodes.push(breath, air);
    }

    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.setValueAtTime(profile.brightness * 1.15, voiceAt);
    const env = ctx.createGain();
    nodes.push(tone, env);
    const move = consonant === "hum" ? 0.03 : 0.022;
    target.forEach((freq, k) => {
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.setValueAtTime(onset[k], voiceAt);
      band.frequency.linearRampToValueAtTime(freq, voiceAt + Math.min(move * art, dur * 0.5));
      band.Q.setValueAtTime(Math.max(2.5, Math.min(14, freq / FORMANT_BW[k])), voiceAt);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(LEGATO_FORMANT_GAIN[k], voiceAt);
      mix.connect(band);
      band.connect(gain);
      gain.connect(tone);
      nodes.push(band, gain);
    });
    tone.connect(env);
    env.connect(out);

    // Rounded envelope: short attack, body, then either a soft word-final release or a
    // partial fade that the next syllable covers.
    env.gain.setValueAtTime(from, voiceAt);
    env.gain.linearRampToValueAtTime(peak, voiceAt + 0.01);
    // Each syllable keeps its own pulse (speech rhythm) while the dip between syllables
    // stays above silence inside a phrase.
    env.gain.setValueAtTime(peak, voiceAt + dur * 0.45);
    env.gain.exponentialRampToValueAtTime(wordEnd ? 0.0001 : peak * 0.18, end);
    if (!wordEnd) env.gain.linearRampToValueAtTime(0.0001, end + 0.01);

    osc.start(voiceAt);
    osc.stop(end + 0.02);
    this.track(nodes, osc);

    if (consonant === "stop") {
      const front = vowel === "i" || vowel === "e";
      this.noiseBurst(ctx, now, {
        dur: 0.012 * art,
        type: "bandpass",
        freq: front ? 3200 : vowel === "o" || vowel === "u" ? 1300 : 2200,
        q: 1.4,
        level: peak * 0.5 * art,
        attack: 0.002,
      });
    } else if (consonant === "hiss") {
      this.noiseBurst(ctx, now, {
        dur: 0.03 * art,
        type: "highpass",
        freq: 4500,
        q: 0.7,
        level: peak * 0.28 * art,
        attack: 0.006,
      });
    }
    this.lastVoice = { ctx, endsAt: end, endHz, formants: target };
  }

  /** Short filtered noise: consonant attacks, paper sounds and breaths. */
  private noiseBurst(
    ctx: BaseAudioContext,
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

  /**
   * Plays ONE short Animal Crossing syllable grain (55–110 ms) synced to a single
   * text reveal step. Never loops or plays a full recording—so any pause in text
   * output produces an immediate, natural silence.
   */
  private playSampleGrain(
    ctx: BaseAudioContext,
    now: number,
    profile: BlipProfile,
    vowel: VowelClass,
    pitchRatio: number,
    options: BlipOptions,
  ): void {
    const total = this.sampleGrains.length;
    if (total === 0) return;

    // Pick a brightness-matched slice bucket per vowel so speech sounds lively and natural.
    let lo = 0;
    let hi = total;
    if (total >= 6) {
      const third = Math.floor(total / 3);
      if (vowel === "o" || vowel === "u") {
        lo = 0;
        hi = Math.max(2, third + 1);
      } else if (vowel === "i" || vowel === "e") {
        lo = Math.max(0, total - third - 1);
        hi = total;
      } else {
        lo = Math.max(0, Math.floor(total * 0.2));
        hi = Math.min(total, Math.ceil(total * 0.85));
      }
    }
    const bucketLen = Math.max(1, hi - lo);
    const step = (this.sampleCursor % 2 === 0 ? 1 : 3);
    this.sampleCursor = (this.sampleCursor + step) % Math.max(1, total);
    const grain = this.sampleGrains[lo + (this.sampleCursor % bucketLen)];

    // Hard-cap duration to a single syllable slot so silence starts immediately when text pauses.
    const slotSec = (options.spanMs ?? profile.durationMs * 1.15) / 1000;
    const dur = Math.max(0.052, Math.min(0.115, Math.min(grain.durationSec, Math.max(0.068, slotSec * 0.92))));

    const moodRate = Math.max(0.86, Math.min(1.18, profile.baseHz / 370));
    const startRate = Math.max(
      0.82,
      Math.min(1.28, (0.96 + (pitchRatio - 1) * 0.5) * moodRate * this.tuning.pitch),
    );
    const glide = (options.glide ?? 1) * (profile.pitchGlideRatio ?? 1);
    const endRate = Math.max(0.78, Math.min(1.34, startRate * (0.6 + 0.4 * glide)));

    const src = ctx.createBufferSource();
    src.buffer = grain.buffer;
    if (src.playbackRate) {
      src.playbackRate.setValueAtTime(startRate, now);
      if (Math.abs(endRate - startRate) > 0.015 && typeof src.playbackRate.exponentialRampToValueAtTime === "function") {
        src.playbackRate.exponentialRampToValueAtTime(endRate, now + dur);
      }
    }

    const env = ctx.createGain();
    const norm = grain.peak > 0.015 ? Math.min(1.35, 0.55 / grain.peak) : 1;
    const peakGain = Math.max(
      0.0002,
      Math.min(0.85, 0.5 * norm * this.volume * profile.gainScale * (options.accent ?? 1)),
    );
    const attack = Math.min(0.007, dur * 0.16);
    const releaseStart = Math.max(now + attack + 0.01, now + dur - 0.015);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peakGain, now + attack);
    env.gain.setValueAtTime(peakGain, releaseStart);
    env.gain.linearRampToValueAtTime(0.0001, now + dur);

    src.connect(env);
    env.connect(this.busInput(ctx));
    src.start(now, grain.startSec, dur + 0.01);
    src.stop(now + dur + 0.015);
    this.track([src, env], src);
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

    const now = options.at ?? ctx.currentTime;
    // Never stack live blips on top of each other (offline renders are scheduled exactly).
    if (options.at === undefined && this.lastBlipTime >= 0 && now - this.lastBlipTime < 0.04) return false;
    this.lastBlipTime = now;

    try {
      if (!this.offline && this.useSamples && this.sampleGrains.length > 0 && !profile.muffled) {
        this.playSampleGrain(ctx, now, profile, vowel, pitchRatio, options);
        this.blipCount++;
        return true;
      }
      if (this.engine === "legato" && !profile.muffled) {
        this.legato(ctx, now, profile, vowel, pitchRatio, options);
        this.blipCount++;
        return true;
      }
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
      } else if (cue === "prep") {
        // A tiny, quiet two-note murmur ("m-hm") while the AI voice gets ready.
        const lift = 1 + (Math.random() - 0.5) * 0.08;
        this.voice(ctx, now, {
          hz: 360 * lift,
          endHz: 390 * lift,
          dur: 0.07,
          formants: HUM_FORMANTS,
          brightness: 1500,
          level: level * 0.26,
        });
        this.voice(ctx, now + 0.1, {
          hz: 410 * lift,
          endHz: 380 * lift,
          dur: 0.06,
          formants: HUM_FORMANTS,
          brightness: 1500,
          level: level * 0.2,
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
    this.lastVoice = null;
    const bus = this.bus;
    if (!bus || this.activeNodes.size === 0) {
      this.activeNodes.clear();
      return;
    }
    // Fade the bus out over a few milliseconds (a hard cut clicks), stop every source at the
    // end of the fade and give the next sound a fresh bus.
    const at = bus.ctx.currentTime + STOP_FADE;
    try {
      bus.input.gain.cancelScheduledValues?.(bus.ctx.currentTime);
      bus.input.gain.setValueAtTime(bus.input.gain.value ?? 1, bus.ctx.currentTime);
      bus.input.gain.linearRampToValueAtTime(0, at);
    } catch {
      /* fall through to stopping the sources */
    }
    this.bus = null;
    for (const node of this.activeNodes) {
      try {
        if ("stop" in node && typeof (node as OscillatorNode).stop === "function") {
          (node as OscillatorNode).stop(at);
        }
      } catch {
        /* ignore already stopped */
      }
    }
    this.activeNodes.clear();
    setTimeout(() => {
      try {
        bus.input.disconnect();
      } catch {
        /* ignore */
      }
    }, 80);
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

const MARKDOWN_SYNTAX_RE = /[*#`_~|>[\]()]/;

/**
 * Text-output-synchronized Animalese audio driver for streaming or typewriter
 * assistant replies. Plays short Animalese syllable grains ONLY while new
 * visible text is arriving, and pauses IMMEDIATELY whenever text stops appearing
 * (whitespace, punctuation, streaming stalls, completion, or mute).
 */
export class StreamingTextBlipSync {
  private synth: BuddyBlipSynth;
  private expression: BuddyExpression;
  private queue: string[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inWord = false;
  private charsSinceBlip = 0;
  private speaking = false;

  constructor(synth: BuddyBlipSynth = buddyBlipSynth, expression: BuddyExpression = "normal") {
    this.synth = synth;
    this.expression = expression;
  }

  get isSpeaking(): boolean {
    return this.speaking;
  }

  get pendingLength(): number {
    return this.queue.length;
  }

  setExpression(expression: BuddyExpression): void {
    this.expression = expression;
  }

  /** Feed newly appeared assistant text delta; resumes blips strictly for that new text. */
  feed(delta: string): void {
    if (!delta) return;
    const chars = Array.from(delta.normalize("NFC"));
    // Keep queue bounded so bursts never trail far behind visible text.
    if (this.queue.length > 96) {
      this.queue = this.queue.slice(-48);
    }
    this.queue.push(...chars);
    if (!this.timer) {
      this.speaking = true;
      this.step();
    }
  }

  /** Immediately halts playback and clears queued text (used on stop, mute, or unmount). */
  stop(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.queue = [];
    this.inWord = false;
    this.charsSinceBlip = 0;
    this.speaking = false;
    this.synth.stopAll();
  }

  private step(): void {
    this.timer = null;
    while (this.queue.length > 0) {
      const ch = this.queue.shift()!;
      if (MARKDOWN_SYNTAX_RE.test(ch)) {
        continue;
      }
      const p = analyzeCharPhonetics(ch);
      if (p.isWhitespace) {
        this.inWord = false;
        this.charsSinceBlip = 0;
        // Brief silent gap between words — pause cleanly if queue is now empty.
        if (this.queue.length > 0) {
          this.timer = setTimeout(() => this.step(), 32);
        } else {
          this.speaking = false;
        }
        return;
      }
      if (p.isPunctuation) {
        this.inWord = false;
        this.charsSinceBlip = 0;
        let pauseMs = /[.!?…\n]/.test(ch) ? 150 : 85;
        // Collapse repeated punctuation (e.g. "...") and trailing spaces into one clean pause.
        while (this.queue.length > 0) {
          const next = analyzeCharPhonetics(this.queue[0]);
          if (next.isPunctuation || next.isWhitespace) {
            if (/[.!?…\n]/.test(this.queue[0])) pauseMs = 150;
            this.queue.shift();
          } else {
            break;
          }
        }
        if (this.queue.length > 0) {
          this.timer = setTimeout(() => this.step(), pauseMs);
        } else {
          this.speaking = false;
        }
        return;
      }

      // Emit one Animalese grain at word onset or every ~4 letters inside long words.
      const shouldBlip = !this.inWord || this.charsSinceBlip >= 4;
      this.inWord = true;
      if (shouldBlip) {
        this.charsSinceBlip = 0;
        const pitchRatio = Math.max(0.86, Math.min(1.18, p.toneFactor));
        this.synth.playBlip(this.expression, p.vowel, pitchRatio, {
          spanMs: 82,
          phraseEnd: this.queue.length === 0,
        });
        this.timer = setTimeout(() => this.step(), 78);
        return;
      }
      this.charsSinceBlip++;
    }
    // Queue exhausted -> text stopped appearing -> pause immediately!
    this.speaking = false;
  }
}

/** Small seeded random generator, so offline renders are repeatable. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Renders `text` exactly as the dialogue would speak it (same plan, same timing) into an
 * AudioBuffer, for the developer voice lab and offline measurements. `rate` speeds the
 * whole plan up (above 1) or slows it down.
 */
export async function renderSpeech(
  text: string,
  expression: BuddyExpression,
  speed: Exclude<DialogueSpeed, "instant">,
  options: {
    engine: VoiceEngine;
    tuning?: Partial<VoiceTuning>;
    volume?: number;
    rate?: number;
    seed?: number;
    sampleRate?: number;
  },
): Promise<AudioBuffer | null> {
  const Offline =
    typeof window === "undefined"
      ? undefined
      : window.OfflineAudioContext ||
        (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!Offline) return null;
  const rate = Math.max(0.4, Math.min(2.5, options.rate ?? 1));
  const plan = buildSpeechPlan(text, expression, speed);
  const total = plan.reduce((sum, step) => sum + step.delayMs, 0) / rate / 1000 + 0.6;
  const sampleRate = options.sampleRate ?? 44100;
  const ctx = new Offline(1, Math.ceil(total * sampleRate), sampleRate);
  const synth = new BuddyBlipSynth();
  synth.attachOfflineContext(ctx, seededRandom(options.seed ?? 7));
  synth.setEngine(options.engine);
  synth.setTuning(options.tuning ?? {});
  synth.setVolume(options.volume ?? 0.65);
  let at = 0.05;
  for (const step of plan) {
    if (step.speak) {
      synth.playBlip(expression, step.vowel, step.pitchRatio, {
        consonant: step.consonant,
        glide: step.glide,
        accent: step.accent,
        length: step.length,
        spanMs: step.spanMs / rate,
        phraseEnd: step.phraseEnd,
        at,
      });
    }
    at += step.delayMs / rate / 1000;
  }
  return ctx.startRendering();
}
