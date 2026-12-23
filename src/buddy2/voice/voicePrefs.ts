import { useSyncExternalStore } from "react";
import {
  BUDDY_CHARACTER_IDS,
  CHARACTER_VOICES,
  VOICE_SPEED,
  findVoice,
  isCharacterId,
  type BuddyCharacterId,
} from "../../../supabase/functions/buddy-voice/voices.ts";

/**
 * Settings for Buddy's AI voice ("Giọng nói của Buddy"). On by default; kept
 * on this device only. No key or account data is ever stored here: speech is
 * made by the buddy-voice Edge Function, which holds the ElevenLabs key.
 */
export const VOICE_PREFS_KEY = "focus-buddy-ai-voice-v2";
/**
 * v1 was the beta: off by default, with other voices. Read once when there is no
 * v2 yet: volume, speed and an explicit "off" carry over, a hand-picked voice
 * does not, so everyone first hears Buddy's new voice.
 */
const BETA_PREFS_KEY = "focus-buddy-ai-voice-v1";
export const VOICE_PREFS_EVENT = "focus-buddy-ai-voice-changed";

export interface VoicePrefs {
  /** "Giọng nói của Buddy". When off, Buddy keeps its original dialogue blips. */
  enabled: boolean;
  /** "Tự động chọn giọng": each character speaks with its recommended voice. */
  autoVoice: boolean;
  /** Voices picked by hand, per character (used when autoVoice is off). */
  manualVoices: Partial<Record<BuddyCharacterId, string>>;
  /** Playback volume, 0 to 1. Changing it never asks for new audio. */
  volume: number;
  /** Speaking rate sent to ElevenLabs, within VOICE_SPEED. */
  speed: number;
  /** "Tự động đọc phản hồi": read new replies aloud without pressing "Phát lại". */
  autoSpeak: boolean;
}

export const DEFAULT_VOICE_PREFS: VoicePrefs = {
  enabled: true,
  autoVoice: true,
  manualVoices: {},
  volume: 0.9,
  speed: VOICE_SPEED.default,
  autoSpeak: true,
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Speed rounded to 0.05 steps inside the allowed range. */
export function cleanSpeed(value: unknown): number {
  const n = typeof value === "number" && Number.isFinite(value) ? value : VOICE_SPEED.default;
  return Math.round(clamp(n, VOICE_SPEED.min, VOICE_SPEED.max) * 20) / 20;
}

export function cleanVoicePrefs(raw: unknown): VoicePrefs {
  const prefs: VoicePrefs = { ...DEFAULT_VOICE_PREFS, manualVoices: {} };
  if (!raw || typeof raw !== "object") return prefs;
  const data = raw as Record<string, unknown>;
  prefs.enabled = data.enabled !== false;
  prefs.autoVoice = data.autoVoice !== false;
  prefs.autoSpeak = data.autoSpeak !== false;
  if (typeof data.volume === "number" && Number.isFinite(data.volume)) {
    prefs.volume = Math.round(clamp(data.volume, 0, 1) * 100) / 100;
  }
  prefs.speed = cleanSpeed(data.speed);
  if (data.manualVoices && typeof data.manualVoices === "object") {
    for (const id of BUDDY_CHARACTER_IDS) {
      const voice = (data.manualVoices as Record<string, unknown>)[id];
      // Only curated voices survive: an edited value can never pick another voice.
      if (findVoice(voice)) prefs.manualVoices[id] = voice as string;
    }
  }
  return prefs;
}

/** The saved settings as text: v2, or what carries over from the beta. */
function storedPrefs(): string | null {
  const raw = localStorage.getItem(VOICE_PREFS_KEY);
  if (raw !== null) return raw;
  const beta = localStorage.getItem(BETA_PREFS_KEY);
  if (beta === null) return null;
  const { manualVoices: _picked, autoVoice: _auto, ...kept } = (JSON.parse(beta) ?? {}) as Record<string, unknown>;
  return JSON.stringify(kept);
}

export function readVoicePrefs(): VoicePrefs {
  try {
    return cleanVoicePrefs(JSON.parse(storedPrefs() ?? "null"));
  } catch {
    // Unreadable or blocked storage: the defaults.
    return cleanVoicePrefs(null);
  }
}

export function writeVoicePrefs(patch: Partial<VoicePrefs>): VoicePrefs {
  const next = cleanVoicePrefs({ ...readVoicePrefs(), ...patch });
  try {
    localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the change still applies to this page.
    memory = next;
  }
  window.dispatchEvent(new Event(VOICE_PREFS_EVENT));
  return next;
}

/**
 * The voice character a companion speaks as. The Focus Buddy robot ("bot") is
 * not one of the eight voice characters the buddy-voice function accepts, so it
 * uses the voice slot of the fox, the default companion before it: same
 * recommended voice and same saved manual choice.
 */
export function voiceCharacter(character: string): BuddyCharacterId {
  return isCharacterId(character) ? character : "fox";
}

/** The voice a character speaks with: its manual choice, or the recommended one. */
export function voiceForCharacter(character: string, prefs: VoicePrefs): string {
  const id = voiceCharacter(character);
  const manual = prefs.autoVoice ? undefined : prefs.manualVoices[id];
  return manual && findVoice(manual) ? manual : CHARACTER_VOICES[id];
}

/** "Khôi phục mặc định": the character goes back to its recommended voice and normal speed. */
export function resetVoiceChoice(character: string): VoicePrefs {
  const prefs = readVoicePrefs();
  const manualVoices = { ...prefs.manualVoices };
  delete manualVoices[voiceCharacter(character)];
  return writeVoicePrefs({ autoVoice: true, manualVoices, speed: VOICE_SPEED.default });
}

let memory: VoicePrefs | null = null;
let cachedRaw: string | null | undefined;
let cached: VoicePrefs = cleanVoicePrefs(null);
const serverPrefs = cleanVoicePrefs(null);

function snapshot(): VoicePrefs {
  let raw: string | null;
  try {
    raw = localStorage.getItem(VOICE_PREFS_KEY);
  } catch {
    return memory ?? cached;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = readVoicePrefs();
  }
  return cached;
}

function subscribe(notify: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === VOICE_PREFS_KEY || e.key === null) notify();
  };
  window.addEventListener(VOICE_PREFS_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(VOICE_PREFS_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}

/** Current AI voice settings; every Buddy view in this tab (and other tabs) stays in sync. */
export function useVoicePrefs(): VoicePrefs {
  return useSyncExternalStore(subscribe, snapshot, () => serverPrefs);
}
