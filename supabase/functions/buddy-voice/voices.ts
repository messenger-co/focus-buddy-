/**
 * Buddy's AI voices: the single source of truth for the buddy-voice Edge
 * Function and the web app (which imports this file for labels).
 *
 * Speech comes from ElevenLabs (Flash v2.5 model, Vietnamese). The free plan
 * can only use ElevenLabs' premade voices through the API, not Voice Library
 * voices, so the voices here are premade multilingual voices reading
 * Vietnamese. The ids come from the account's GET /v1/voices list. The Edge
 * Function also checks that list at run time and refuses any voice that is not
 * in this list, so the browser can never pick an arbitrary voice.
 *
 * Plain data only (no Deno or browser APIs): it runs in both places.
 */

/** Reported by /health and /voices so the app can tell which service speaks. */
export const VOICE_ENGINE = "elevenlabs";

/** The Buddy characters with a voice of their own (CompanionKind in src/data.ts, except the robot). */
export const BUDDY_CHARACTER_IDS = [
  "fox",
  "owl",
  "cat",
  "rabbit",
  "panda",
  "dragon",
  "axolotl",
  "penguin",
] as const;
export type BuddyCharacterId = (typeof BUDDY_CHARACTER_IDS)[number];

export interface BuddyVoice {
  /** ElevenLabs voice_id. */
  id: string;
  /** Display name shown in the voice picker. */
  name: string;
  gender: "female" | "male";
  /** Accent, when known. The premade voices have no Vietnamese accent. */
  region?: "north" | "south";
  /** Short description shown to students. */
  style: string;
  /**
   * How much higher Buddy speaks than the voice does, so it sounds like a child
   * (1.2 is about three semitones). The audio is asked for this much slower and
   * played this much faster, so the speaking pace stays the same.
   */
  pitch: number;
}

/**
 * The youngest-sounding premade ElevenLabs voices the free plan can use through
 * the API, raised in pitch so Buddy sounds like a child.
 */
export const BUDDY_VOICES: readonly BuddyVoice[] = [
  { id: "cgSgspJ2msm6clMCkdW9", name: "Jessica", gender: "female", style: "Bé gái tươi vui", pitch: 1.15 },
  { id: "FGY2WhTYpPnrIDTdsKH5", name: "Laura", gender: "female", style: "Bé gái tinh nghịch", pitch: 1.15 },
  { id: "bIHbv24MWmeRgasZH58o", name: "Will", gender: "male", style: "Bé trai thoải mái", pitch: 1.25 },
  { id: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam", gender: "male", style: "Bé trai nhiều năng lượng", pitch: 1.25 },
];

/**
 * Recommended voice per character. The app has no gender field for its
 * characters, so the voice follows each character's description in
 * src/data.ts: four male (fox, panda, dragon, penguin) and four female (owl,
 * cat, rabbit, axolotl). Each voice is shared by two characters.
 */
export const CHARACTER_VOICES: Readonly<Record<BuddyCharacterId, string>> = {
  fox: "bIHbv24MWmeRgasZH58o",
  owl: "FGY2WhTYpPnrIDTdsKH5",
  cat: "cgSgspJ2msm6clMCkdW9",
  rabbit: "cgSgspJ2msm6clMCkdW9",
  panda: "TX3LPaxmHKxFdv7VOQHJ",
  dragon: "TX3LPaxmHKxFdv7VOQHJ",
  axolotl: "FGY2WhTYpPnrIDTdsKH5",
  penguin: "bIHbv24MWmeRgasZH58o",
};

/** Speaking rate, sent to ElevenLabs as voice_settings.speed (1 = normal; ElevenLabs allows up to 1.2). */
export const VOICE_SPEED = { min: 0.8, max: 1.2, default: 1 } as const;

/** The only text a voice preview ("Nghe thử") ever speaks; the server sets it. */
export const PREVIEW_TEXT = "Chào bạn! Mình là bạn đồng hành học tập của bạn. Mình cùng bắt đầu nhé?";

export function isCharacterId(value: unknown): value is BuddyCharacterId {
  return typeof value === "string" && (BUDDY_CHARACTER_IDS as readonly string[]).includes(value);
}

export function findVoice(id: unknown): BuddyVoice | undefined {
  return typeof id === "string" ? BUDDY_VOICES.find((v) => v.id === id) : undefined;
}
