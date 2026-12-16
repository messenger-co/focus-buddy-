/**
 * Buddy's AI voices: the single source of truth for the buddy-voice Edge
 * Function and the web app (which imports this file for labels).
 *
 * Speech comes from Azure AI Speech (text to speech, neural voices). Azure has
 * two Vietnamese neural voices, vi-VN-HoaiMyNeural and vi-VN-NamMinhNeural, and
 * those are the only ones offered here. The Edge Function also checks Azure's
 * live voice list for its region at run time and refuses any voice that is not
 * in this list, so the browser can never pick an arbitrary voice.
 *
 * Plain data only (no Deno or browser APIs): it runs in both places.
 */

/** Reported by /health and /voices so the app can tell which service speaks. */
export const VOICE_ENGINE = "azure";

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
  /** Azure voice ShortName, sent as <voice name="..."> in SSML. */
  id: string;
  /** Display name shown in the voice picker. */
  name: string;
  gender: "female" | "male";
  /** Accent, when known. Azure does not state one for its Vietnamese voices. */
  region?: "north" | "south";
  /** Short description shown to students. */
  style: string;
}

/** The two Vietnamese neural voices Azure AI Speech offers. */
export const BUDDY_VOICES: readonly BuddyVoice[] = [
  { id: "vi-VN-HoaiMyNeural", name: "Hoài My", gender: "female", style: "Giọng nữ (Azure)" },
  { id: "vi-VN-NamMinhNeural", name: "Nam Minh", gender: "male", style: "Giọng nam (Azure)" },
];

/**
 * Recommended voice per character. The app has no gender field for its
 * characters, so the voice follows each character's description in
 * src/data.ts: four male (fox, panda, dragon, penguin) and four female (owl,
 * cat, rabbit, axolotl). With only two Vietnamese voices, characters of the
 * same gender share one.
 */
export const CHARACTER_VOICES: Readonly<Record<BuddyCharacterId, string>> = {
  fox: "vi-VN-NamMinhNeural",
  owl: "vi-VN-HoaiMyNeural",
  cat: "vi-VN-HoaiMyNeural",
  rabbit: "vi-VN-HoaiMyNeural",
  panda: "vi-VN-NamMinhNeural",
  dragon: "vi-VN-NamMinhNeural",
  axolotl: "vi-VN-HoaiMyNeural",
  penguin: "vi-VN-NamMinhNeural",
};

/** Speaking rate, sent to Azure as an SSML prosody rate (1 = normal). */
export const VOICE_SPEED = { min: 0.8, max: 1.25, default: 1 } as const;

/** The only text a voice preview ("Nghe thử") ever speaks; the server sets it. */
export const PREVIEW_TEXT = "Chào bạn! Mình là bạn đồng hành học tập của bạn. Mình cùng bắt đầu nhé?";

export function isCharacterId(value: unknown): value is BuddyCharacterId {
  return typeof value === "string" && (BUDDY_CHARACTER_IDS as readonly string[]).includes(value);
}

export function findVoice(id: unknown): BuddyVoice | undefined {
  return typeof id === "string" ? BUDDY_VOICES.find((v) => v.id === id) : undefined;
}
