/**
 * Buddy's AI voices: the single source of truth for the buddy-voice Edge
 * Function and the web app (which imports this file for labels).
 *
 * Speech comes from ElevenLabs (Flash v2.5 model, Vietnamese). Every character
 * speaks with Tom, a Vietnamese voice from ElevenLabs' Voice Library. ElevenLabs
 * decides by the account's plan whether a library voice may be used through the
 * API; when it refuses, the Edge Function speaks with BACKUP_VOICE_ID instead
 * and names the voice that spoke in X-Voice-Id. The other voices are premade
 * ones that every plan can use; the Edge Function checks them against the
 * account's GET /v1/voices list. A voice that is not in this file is always
 * refused, so the browser can never pick an arbitrary voice.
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
  /** Vietnamese accent, when the voice has one. */
  region?: "north" | "south";
  /** Short description shown to students. */
  style: string;
  /** From the Voice Library: works only when the account's plan allows it. */
  library?: true;
}

/** Buddy's voice: Tom, a warm Vietnamese male voice with a southern accent. */
export const BUDDY_VOICE_ID = "Jm5cgWlt6F9yZdt6v8PC";
/** Speaks when ElevenLabs does not let the account use the chosen library voice. */
export const BACKUP_VOICE_ID = "bIHbv24MWmeRgasZH58o";

export const BUDDY_VOICES: readonly BuddyVoice[] = [
  {
    id: BUDDY_VOICE_ID,
    name: "Tom",
    gender: "male",
    region: "south",
    style: "Giọng nam miền Nam, ấm áp, chân thành",
    library: true,
  },
  { id: "cgSgspJ2msm6clMCkdW9", name: "Jessica", gender: "female", style: "Giọng nữ trẻ, tươi vui" },
  { id: "Xb7hH8MSUJpSbSDYk0k2", name: "Alice", gender: "female", style: "Giọng nữ rõ ràng, như cô giáo" },
  { id: "bIHbv24MWmeRgasZH58o", name: "Will", gender: "male", style: "Giọng nam trẻ, thoải mái" },
  { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie", gender: "male", style: "Giọng nam trầm, nhiều năng lượng" },
];

/** Recommended voice per character: Buddy has one voice, whichever character is on screen. */
export const CHARACTER_VOICES: Readonly<Record<BuddyCharacterId, string>> = {
  fox: BUDDY_VOICE_ID,
  owl: BUDDY_VOICE_ID,
  cat: BUDDY_VOICE_ID,
  rabbit: BUDDY_VOICE_ID,
  panda: BUDDY_VOICE_ID,
  dragon: BUDDY_VOICE_ID,
  axolotl: BUDDY_VOICE_ID,
  penguin: BUDDY_VOICE_ID,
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
