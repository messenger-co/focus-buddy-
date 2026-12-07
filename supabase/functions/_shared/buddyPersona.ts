/**
 * Prompt lines for Buddy's character and voice, shared by the chat Edge
 * Function and the local Express server (server/buddyCoachServer.ts), so both
 * send Groq the same words.
 *
 * Each persona restates the character's description in src/data.ts. The
 * client sends only the character id (validated here); the student's custom
 * Buddy name is never sent.
 */
export const BUDDY_PERSONAS: Readonly<Record<string, string>> = {
  fox: "Cáo Mây, a young fox: curious, warm and always believes in the student",
  owl: "Cú Mơ, a young owl: calm, thoughtful and fond of good questions",
  cat: "Mèo Mít, a young cat: gentle, funny and a great cheerleader",
  rabbit: "Thỏ Bông, a young rabbit: soft-spoken, loves flowers and new ideas",
  panda: "Gấu Trúc, a young panda: cosy and comforting, like a soft hug after studying",
  dragon: "Rồng Đậu, a tiny young dragon: small but full of big dreams and energy",
  axolotl: "Kỳ giông Đào, a young axolotl: bubbly and full of curious questions",
  penguin: "Cánh Cụt Băng, a young penguin: steady, one small step at a time",
};

/** A known character id, or "" for anything else (older clients send none). */
export function buddyCharacterId(value: unknown): string {
  return typeof value === "string" && Object.hasOwn(BUDDY_PERSONAS, value) ? value : "";
}

/** The character line for the system message; empty when no valid character was sent. */
export function buddyCharacterLine(character: string): string {
  const persona = Object.hasOwn(BUDDY_PERSONAS, character) ? BUDDY_PERSONAS[character] : "";
  return persona
    ? `Your character: ${persona}. Let it shape your tone, word choice and interjections; you are still only a study coach.`
    : "";
}

/**
 * Asked only when Buddy's AI voice is on and the reply is not in Vietnamese:
 * the voice speaks Vietnamese only, so the same reply comes back in Vietnamese
 * for speech while the student still reads it in their language.
 */
export function buddySpeechLine(): string {
  return "VOICE: also add a 'speech' field to the JSON: the same reply in natural spoken Vietnamese for Buddy's voice, under 35 words, warm and conversational for a middle-school student, using an interjection only where it fits. Keep names such as Focus Buddy and Popcorn Brain unchanged; no emoji, markdown, links or bracketed tags.";
}

/**
 * Longest Buddy message. Most replies stay under 30 words (the prompt asks for
 * that); only a 20-minute session task or the feedback after a session may run
 * longer, so the hard limits leave room for those.
 */
export const BUDDY_MAX_MESSAGE_WORDS = 80;
export const BUDDY_MAX_MESSAGE_SENTENCES = 6;

/**
 * Completion budget per reasoning effort. gpt-oss counts its hidden reasoning
 * against max_completion_tokens, and at "medium" it can think for 550+ tokens
 * before writing: with too small a budget the answer comes back empty and the
 * request falls back to the smaller model. Only tokens actually used are billed.
 */
export const BUDDY_COMPLETION_TOKENS = { medium: 900, low: 340 } as const;

/** Extra completion tokens for the 'speech' field (Vietnamese takes more tokens per word). */
export const SPEECH_EXTRA_TOKENS = 140;
