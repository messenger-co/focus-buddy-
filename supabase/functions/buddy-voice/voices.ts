/**
 * Buddy's AI voices: the single source of truth for the buddy-voice Edge
 * Function and the web app (which imports this file for labels).
 *
 * Every id below was checked against VieNeu's live v4 catalogue
 * (GET https://api.vieneu.io/api/v1/voices?engine=v4, 707 voices) on
 * 2026-12-04. Names and styles are VieNeu's own catalogue text. The Edge
 * Function also re-checks the live catalogue at run time and refuses any voice
 * that is not in this list, so the browser can never pick an arbitrary voice.
 *
 * Plain data only (no Deno or browser APIs): it runs in both places.
 */

export const VIENEU_ENGINE = "v4";

/** The eight Buddy characters (CompanionKind in src/data.ts). */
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
  /** VieNeu v4 voice id (catalogue `id` / `slug`). */
  id: string;
  /** Display name from the VieNeu catalogue. */
  name: string;
  gender: "female" | "male";
  region: "north" | "south";
  /** VieNeu's catalogue description. */
  style: string;
}

/**
 * Young-sounding Vietnamese voices offered to students. The first eight are
 * the character defaults; the rest are extra choices for manual selection.
 */
export const BUDDY_VOICES: readonly BuddyVoice[] = [
  { id: "tri-phuong", name: "Trí Phương", gender: "male", region: "north", style: "Giọng nam miền Bắc trẻ trung, nhanh, cảm xúc và trìu mến" },
  { id: "huyen-trang", name: "Huyền Trang", gender: "female", region: "north", style: "Giọng nữ rõ ràng, trẻ trung, chậm rãi" },
  { id: "bich-dao", name: "Bích Đào", gender: "female", region: "north", style: "Nữ, vui vẻ, trẻ trung" },
  { id: "thuy-vien", name: "Thúy Viên", gender: "female", region: "north", style: "Giọng nữ trẻ nhẹ nhàng, gần gũi" },
  { id: "nhat-phong", name: "Nhật Phong", gender: "male", region: "north", style: "Giọng nam trẻ trìu mến, dễ gần" },
  { id: "hoang-long", name: "Hoàng Long", gender: "male", region: "north", style: "Giọng nam trẻ, giọng khỏe khoắn" },
  { id: "thanh-ngoc", name: "Thanh Ngọc", gender: "female", region: "south", style: "Giọng nữ tươi tắn, năng động" },
  { id: "hoang-nam", name: "Hoàng Nam", gender: "male", region: "north", style: "Giọng nam rõ ràng, trẻ trung" },
  { id: "an-nhien", name: "An Nhiên", gender: "male", region: "south", style: "Nhẹ nhàng, vui tươi" },
  { id: "khoi-nguyen", name: "Khôi Nguyên", gender: "male", region: "south", style: "Giọng nam rõ ràng, trẻ trung" },
  { id: "minh-hao", name: "Minh Hào", gender: "male", region: "south", style: "Giọng nam trẻ, lưu loát" },
  { id: "anh-tai", name: "Anh Tài", gender: "male", region: "north", style: "Nam, nhanh nhẹn, vui tươi" },
  { id: "ha-my", name: "Hà My", gender: "female", region: "north", style: "Giọng nữ rõ ràng, trẻ trung" },
  { id: "bao-ngoc", name: "Bảo Ngọc", gender: "female", region: "south", style: "Giọng nữ, trẻ trung, rõ ràng" },
  { id: "lan-huong", name: "Lan Hương", gender: "female", region: "south", style: "Giọng nữ vui tươi" },
  { id: "ai-trinh", name: "Ái Trinh", gender: "female", region: "north", style: "Nữ, trẻ trung, nhanh nhẹn" },
];

/**
 * Recommended voice per character, one different voice each. The app has no
 * gender field for its characters, so the voice gender follows each
 * character's description in src/data.ts (four male, four female voices):
 * - fox, Cáo Mây (curious, warm, always believes in you): a quick, warm young male voice.
 * - owl, Cú Mơ (calm, wise, loves good questions): a clear, unhurried young female voice.
 * - cat, Mèo Mít (gentle, funny, a great cheerleader): a cheerful young female voice.
 * - rabbit, Thỏ Bông (soft, loves flowers and new ideas): a gentle, close young female voice.
 * - panda, Gấu Trúc (a soft hug after every study hour): an affectionate, approachable young male voice.
 * - dragon, Rồng Đậu (tiny, with big dreams): a strong, energetic young male voice.
 * - axolotl, Kỳ giông Đào (a bag full of curious questions): a bright, lively young female voice.
 * - penguin, Cánh Cụt Băng (small steady steps): a clear young male voice.
 */
export const CHARACTER_VOICES: Readonly<Record<BuddyCharacterId, string>> = {
  fox: "tri-phuong",
  owl: "huyen-trang",
  cat: "bich-dao",
  rabbit: "thuy-vien",
  panda: "nhat-phong",
  dragon: "hoang-long",
  axolotl: "thanh-ngoc",
  penguin: "hoang-nam",
};

/** Speaking rate sent to VieNeu (its own pitch-preserving time-stretch). */
export const VOICE_SPEED = { min: 0.8, max: 1.25, default: 1 } as const;

/** The only text a voice preview ("Nghe thử") ever speaks; the server sets it. */
export const PREVIEW_TEXT = "Chào bạn! Mình là bạn đồng hành học tập của bạn. Mình cùng bắt đầu nhé?";

export function isCharacterId(value: unknown): value is BuddyCharacterId {
  return typeof value === "string" && (BUDDY_CHARACTER_IDS as readonly string[]).includes(value);
}

export function findVoice(id: unknown): BuddyVoice | undefined {
  return typeof id === "string" ? BUDDY_VOICES.find((v) => v.id === id) : undefined;
}
