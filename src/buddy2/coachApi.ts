/**
 * Buddy 2.0 AI Coach client powered by Groq `openai/gpt-oss-120b`
 * (with automatic server-side fallback to `openai/gpt-oss-20b` on model unavailability).
 *
 * INTELLIGENCE & QUOTA RULES:
 * - Primary model: `openai/gpt-oss-120b` via server-side secret `BUDDY_GROQ_API` (/api/ai/buddy or /functions/v1/chat/buddy).
 * - Adaptive reasoning effort:
 *     - `medium` for contextual study/focus coaching
 *     - `low` for simple conversations
 * - Simple reactions (greetings, thanks, quick acks, laughs, farewells, secret Easter egg, complex tutoring redirects)
 *   are handled locally with ZERO API calls. An "ok" or "haha" that answers a question Buddy just asked goes
 *   to the coach instead, so the conversation continues.
 * - Replies are strictly validated (expression, animation, safe action route) and clamped to BUDDY_MAX_MESSAGE_WORDS.
 * - Preserves caching, request deduplication, cooldowns, timeout protection, HTTP 429 backoff, and context-aware offline fallback.
 * - Every reply says where it came from (`source`): only text the model wrote is "ai"/"cache"; prewritten
 *   replies (local, offline fallback, the server's safety replies) are never labelled as AI.
 */

import { apiBaseUrl, apiConfigured, supabase } from "../cloud";
import {
  parseBuddyExpression,
  isSecretTrigger,
  type BuddyExpression,
} from "./stateMachine";
import type { LocalCoachingAction } from "./contextEvents";
import { betaForPath, readBeta } from "../foundation/beta";
import {
  ALLOWLISTED_ASSISTANT_ROUTES,
  detectDirectNavigationIntent,
  matchChallengeBank,
  matchStudyQuestion,
} from "./questionBank";

/** The pages the coach may send a student to (strictly allowlisted internal routes). */
const COACH_ROUTES = ALLOWLISTED_ASSISTANT_ROUTES;
/** Where an action kind goes when the model names no usable page. */
const KIND_ROUTE: Partial<Record<NonNullable<LocalCoachingAction["kind"]>, string>> = {
  "start-golden": "/tap-trung-vang",
  "open-research": "/nghien-cuu",
};

/** Pages of beta features that are switched off are never offered as an action. */
function availableRoute(route: string | undefined): string | undefined {
  if (!route) return undefined;
  const feature = betaForPath(route);
  return feature && !readBeta()[feature.id] ? undefined : route;
}

export const BUDDY_COACH_MODEL = "openai/gpt-oss-120b";
export const BUDDY_FALLBACK_MODEL = "openai/gpt-oss-20b";

export type ReasoningEffort = "low" | "medium";

export type BuddyCoachAnimation =
  | "idle"
  | "waving"
  | "pointing"
  | "curious"
  | "happy"
  | "confused"
  | "surprised"
  | "nervous"
  | "peeking_relieved";

export interface BuddyConversationTurn {
  role: "user" | "assistant";
  content: string;
}

export interface BuddyCoachReply {
  expression: BuddyExpression;
  animation?: BuddyCoachAnimation;
  message: string;
  action?: LocalCoachingAction;
  source: "ai" | "local" | "cache" | "fallback";
  modelUsed?: string;
  reasoningEffort?: ReasoningEffort;
  latencyMs?: number;
  retryAfterSec?: number;
  error?: string;
  /**
   * The same reply in Vietnamese for Buddy's AI voice, which speaks only
   * Vietnamese. Set only when the voice is on and the reply is in English.
   */
  speech?: string;
}

export interface BuddyCoachRequest {
  question: string;
  contextSummary: string;
  recentConversation?: BuddyConversationTurn[];
  english: boolean;
  signal?: AbortSignal;
  /** The Buddy character id (fox, owl…); its personality shapes the reply. */
  character?: string;
  /** True when Buddy's AI voice is on: English replies then also carry Vietnamese `speech`. */
  voice?: boolean;
}

const VALID_ANIMATIONS = new Set<BuddyCoachAnimation>([
  "idle",
  "waving",
  "pointing",
  "curious",
  "happy",
  "confused",
  "surprised",
  "nervous",
  "peeking_relieved",
]);

const EXPRESSION_DEFAULT_ANIMATION: Partial<
  Record<BuddyExpression, BuddyCoachAnimation>
> = {
  normal: "idle",
  happy: "happy",
  curious: "curious",
  confused: "confused",
  surprised: "surprised",
  relieved: "peeking_relieved",
  nervous: "nervous",
};

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 24;
/** Live calls start at least this far apart; a quick follow-up waits its turn. */
const COOLDOWN_MS = 2_500;
const REQUEST_TIMEOUT_MS = 18_000;

interface CacheEntry {
  reply: BuddyCoachReply;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<BuddyCoachReply>>();
let lastApiCallAt = 0;
let rateLimitedUntil = 0;

export function resetBuddyCoachClientState(): void {
  responseCache.clear();
  inFlight.clear();
  lastApiCallAt = 0;
  rateLimitedUntil = 0;
}

/** Detects long or complex homework/tutoring questions better suited for the main AI Tutor. */
export function isComplexTutoringQuestion(text: string): boolean {
  const clean = text.trim().toLowerCase();
  if (clean.length > 180) return true;
  const patterns = [
    /giải\s+(bài|phương\s*trình|hệ\s*phương\s*trình|toán|vật\s*l[ýí]|hóa)/i,
    /viết\s+(bài\s*văn|đoạn\s*văn|bài\s*luận|essay)/i,
    /phân\s*tích\s+(tác\s*phẩm|bài\s*thơ|nhân\s*vật)/i,
    /solve\s+(this|the|equation|math|problem|integral|quadratic)/i,
    /write\s+(an?\s*essay|a\s*paragraph|code|program)/i,
    /explain\s+in\s+detail/i,
  ];
  return patterns.some((re) => re.test(clean));
}

const SIMPLE_GREETING_RE =
  /^(?:xin\s*chào|chào(?:\s*bạn|\s*buddy|\s*cậu|\s*buổi\s*(?:sáng|chiều|tối))?|hello|hi|hey|yo|alo|good\s*(?:morning|afternoon|evening))(?:\s*(?:nhé|nha|ạ|nè|ơi|bạn|buddy))?[\s!.,?~]*$/i;
const SIMPLE_THANKS_RE =
  /^(?:cảm\s*ơn|cám\s*ơn|thanks?(?:\s*you)?|tks|ty|thank\s*u)(?:\s*(?:bạn|buddy|cậu|nhiều|lắm|nhé|nha|ạ|nè)){0,2}[\s!.,?~]*$/i;
const SIMPLE_ACK_RE =
  /^(?:ok|oke|okay|oki|ừ|ừm|uhm|vâng|dạ|rõ\s*rồi|hiểu\s*rồi|được\s*rồi|got\s*it|sure|alright|yep|yes)(?:\s*(?:nhé|nha|ạ|nè|bạn|buddy))?[\s!.,?~]*$/i;
const SIMPLE_LAUGH_PRAISE_RE =
  /^(?:ha(?:ha)+|hi(?:hi)+|he(?:he)+|lol|lmao|hay\s*quá|tuyệt(?:\s*vời)?|giỏi\s*quá|đỉnh\s*quá|nice|cool|awesome|great)(?:\s*(?:nhé|nha|ạ|nè|luôn|quá))?[\s!.,?~]*$/i;
const SIMPLE_BYE_RE =
  /^(?:bye|bye\s*bye|tạm\s*biệt|bai|ngủ\s*ngon|good\s*night|see\s*ya|hẹn\s*gặp\s*lại)(?:\s*(?:nhé|nha|ạ|nè|bạn|buddy))?[\s!.,?~]*$/i;

const CONTEXTUAL_COACHING_RE =
  /(tập\s*trung|sao\s*nhãng|mất\s*tập\s*trung|điện\s*thoại|tiktok|youtube|shorts|reels|popcorn|nhật\s*ký|dấu\s*chân\s*số|20\s*phút|kế\s*hoạch|lịch\s*học|ôn\s*thi|kiểm\s*tra|mệt|buồn\s*ngủ|lười|chán|trì\s*hoãn|áp\s*lực|căng\s*thẳng|không\s*nhớ|đọc\s*lướt|bỏ\s*dở|focus|distract|phone|scroll|journal|plan|study|exam|tired|procrastinat|stress|overwhelm|stuck|habit|routine|why|how\s+do\s+i|làm\s*sao|tại\s*sao|giúp\s*mình|nên\s*làm\s*gì|bắt\s*đầu\s*từ\s*đâu)/i;

/** Classifies a student message as local simple reaction, simple low-effort chat, or medium-effort contextual coaching. */
export function classifyBuddyIntent(
  question: string,
  contextSummary: string,
  recentConversation: BuddyConversationTurn[] = [],
): "local_reaction" | "simple_chat" | "contextual_coaching" {
  const clean = question.trim();
  if (
    SIMPLE_GREETING_RE.test(clean) ||
    SIMPLE_THANKS_RE.test(clean) ||
    SIMPLE_ACK_RE.test(clean) ||
    SIMPLE_LAUGH_PRAISE_RE.test(clean) ||
    SIMPLE_BYE_RE.test(clean)
  ) {
    return "local_reaction";
  }

  if (CONTEXTUAL_COACHING_RE.test(clean)) return "contextual_coaching";
  if (clean.split(/\s+/).length >= 9) return "contextual_coaching";
  if (recentConversation.length >= 2 && clean.split(/\s+/).length >= 4) {
    return "contextual_coaching";
  }
  if (
    contextSummary &&
    /(journal=|self_assessment_mean=|distract|interrupted|golden_stage=)/i.test(
      contextSummary,
    ) &&
    clean.split(/\s+/).length >= 5
  ) {
    return "contextual_coaching";
  }

  return "simple_chat";
}

/** True when Buddy's last line in the conversation asked the student something. */
export function buddyAskedLast(recentConversation: BuddyConversationTurn[] = []): boolean {
  const last = recentConversation.at(-1);
  return last?.role === "assistant" && last.content.includes("?");
}

/**
 * Handles trivial social reactions locally with ZERO API calls and expressive animations.
 * A short "ok", "yes" or "haha" right after Buddy asked a question is an answer, not
 * small talk, so it is left to the coach (returns null) to keep the conversation going.
 */
export function localReactionReply(
  question: string,
  english: boolean,
  contextSummary = "",
  recentConversation: BuddyConversationTurn[] = [],
): BuddyCoachReply | null {
  const clean = question.trim();
  if (!clean) return null;

  if (
    buddyAskedLast(recentConversation) &&
    (SIMPLE_ACK_RE.test(clean) || SIMPLE_LAUGH_PRAISE_RE.test(clean))
  ) {
    return null;
  }

  if (SIMPLE_GREETING_RE.test(clean)) {
    const onGolden = contextSummary.includes("/tap-trung-vang");
    return {
      expression: "happy",
      animation: "waving",
      message: english
        ? onGolden
          ? "Hi! Ready to pick your 20-minute offline paper task?"
          : "Hi! What are you studying today?"
        : onGolden
          ? "Chào bạn! Sẵn sàng chọn nhiệm vụ 20 phút trên giấy chưa nào?"
          : "Chào bạn! Hôm nay bạn định học môn gì?",
      source: "local",
    };
  }

  if (SIMPLE_THANKS_RE.test(clean)) {
    return {
      expression: "happy",
      animation: "happy",
      message: english
        ? "Anytime! Go crush that next focused step — I'm right here if you get stuck."
        : "Không có chi! Làm gọn bước học tiếp theo nhé, cần gỡ bí cứ gọi mình.",
      source: "local",
    };
  }

  if (SIMPLE_ACK_RE.test(clean)) {
    return {
      expression: "curious",
      animation: "idle",
      message: english
        ? "Deal! Try the first step now — call me if you get stuck."
        : "Chốt nhé! Làm thử bước đầu tiên luôn, vướng đâu cứ gọi mình.",
      source: "local",
    };
  }

  if (SIMPLE_LAUGH_PRAISE_RE.test(clean)) {
    return {
      expression: "happy",
      animation: "happy",
      message: english
        ? "Haha, glad that helped! Ask me if you need another tip."
        : "Haha, vui ghê! Cần mẹo gì nữa cứ hỏi mình nhé.",
      source: "local",
    };
  }

  if (SIMPLE_BYE_RE.test(clean)) {
    return {
      expression: "relieved",
      animation: "waving",
      message: english
        ? "See you soon! Rest your eyes away from screens and recharge well."
        : "Tạm biệt bạn! Nghỉ mắt rời màn hình và nạp lại năng lượng thật tốt nhé.",
      source: "local",
    };
  }

  return null;
}

export function parseBuddyAnimation(
  value: unknown,
  fallbackExpression: BuddyExpression,
): BuddyCoachAnimation {
  if (typeof value === "string") {
    const clean = value.trim().toLowerCase() as BuddyCoachAnimation;
    if (VALID_ANIMATIONS.has(clean)) return clean;
  }
  return EXPRESSION_DEFAULT_ANIMATION[fallbackExpression] ?? "idle";
}

/**
 * Validates and clamps structured JSON or plain text from the coach into a compact reply.
 * Returns null when nothing usable is left, so the caller falls back to a reply that is
 * labelled as prewritten instead of passing canned text off as the model's.
 */
export function parseStructuredCoachResponse(raw: unknown): {
  expression: BuddyExpression;
  animation: BuddyCoachAnimation;
  message: string;
  action?: LocalCoachingAction;
  modelUsed?: string;
  reasoningEffort?: ReasoningEffort;
  speech?: string;
} | null {
  let obj: Record<string, unknown> | null = null;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          obj = parsed as Record<string, unknown>;
        }
      } catch {
        /* fallback to plain string below */
      }
    }
    if (!obj && trimmed.length >= 2) {
      const message = clampShortCoachMessage(
        trimmed,
        BUDDY_MAX_MESSAGE_WORDS,
        BUDDY_MAX_MESSAGE_SENTENCES,
      );
      return message ? { expression: "normal", animation: "idle", message } : null;
    }
  } else if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    obj = raw as Record<string, unknown>;
  }

  if (!obj || typeof obj.message !== "string" || !obj.message.trim()) {
    return null;
  }

  const expression = parseBuddyExpression(obj.expression);
  const message = clampShortCoachMessage(
    obj.message,
    BUDDY_MAX_MESSAGE_WORDS,
    BUDDY_MAX_MESSAGE_SENTENCES,
  );
  let animation = parseBuddyAnimation(obj.animation, expression);

  let action: LocalCoachingAction | undefined;
  if (obj.action && typeof obj.action === "object" && !Array.isArray(obj.action)) {
    const a = obj.action as Record<string, unknown>;
    const label = typeof a.label === "string" ? a.label.trim().slice(0, 36) : "";
    // Only pages that exist: a model once answered "/tap-trong-vang".
    const named =
      typeof a.route === "string" && COACH_ROUTES.has(a.route) ? a.route : undefined;
    const kind =
      a.kind === "navigate" ||
      a.kind === "open-chat" ||
      a.kind === "start-golden" ||
      a.kind === "open-research"
        ? a.kind
        : named
          ? "navigate"
          : undefined;
    const route =
      kind === "open-chat"
        ? undefined
        : availableRoute(named ?? (kind ? KIND_ROUTE[kind] : undefined));
    // Every action but "open-chat" needs a page to open, or it would be a dead button.
    if (label && kind && (kind === "open-chat" || route)) {
      action = { label, route, kind };
      if (
        typeof obj.animation !== "string" &&
        (kind === "navigate" || kind === "start-golden")
      ) {
        animation = "pointing";
      }
    }
  }

  const modelUsed = typeof obj.model === "string" ? obj.model : undefined;
  const reasoningEffort: ReasoningEffort | undefined =
    obj.reasoningEffort === "low" || obj.reasoningEffort === "medium"
      ? obj.reasoningEffort
      : undefined;

  if (!message) return null;

  // Spoken Vietnamese for the AI voice (only sent when asked for); the voice
  // function checks it again before speaking.
  const speech =
    typeof obj.speech === "string" && obj.speech.trim()
      ? obj.speech.replace(/\s+/g, " ").trim().slice(0, 320)
      : undefined;

  return speech
    ? { expression, animation, message, action, modelUsed, reasoningEffort, speech }
    : { expression, animation, message, action, modelUsed, reasoningEffort };
}

/**
 * Longest coach message, the same as in supabase/functions/_shared/buddyPersona.ts
 * (a test keeps them equal). Most replies stay under 30 words; only a 20-minute
 * session task or the feedback after a session may run longer.
 */
export const BUDDY_MAX_MESSAGE_WORDS = 80;
export const BUDDY_MAX_MESSAGE_SENTENCES = 6;

/** Keeps Buddy output short (default max 29 words and 2 sentences). */
export function clampShortCoachMessage(text: string, maxWords = 29, maxSentences = 2): string {
  const singleLine = text
    .replace(/^```(?:json)?|```$/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!singleLine) return "";
  const sentences = singleLine.match(/[^.!?…]+[.!?…]?/g) ?? [singleLine];
  const kept = sentences
    .slice(0, maxSentences)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(" ");
  const words = kept.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return kept;
  const trimmed = words
    .slice(0, maxWords)
    .join(" ")
    .replace(/[,;:\-–\s]+$/, "");
  return /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}…`;
}

/** The page named in a context summary ("page=/x (…); …"). */
function pageOf(contextSummary: string): string {
  return contextSummary.match(/page=(\/[a-z0-9/-]*)/)?.[1] ?? "";
}

/**
 * Context-aware deterministic offline / rule-based focus coach fallback (zero API calls, <30 words).
 * These replies are prewritten: callers label them as such, never as AI. They cover a few common
 * topics; anything else gets an honest "this needs the AI" instead of a one-size-fits-all tip.
 */
export function offlineCoachReply(
  question: string,
  english: boolean,
  contextSummary = "",
  recentConversation: BuddyConversationTurn[] = [],
): BuddyCoachReply {
  const q = question.toLowerCase();
  const page = pageOf(contextSummary);
  // A button that opens the page the student is already on would do nothing.
  const offer = (action: LocalCoachingAction) =>
    action.route && action.route === page ? undefined : action;
  const hasDistractedJournal =
    /distracted study notes/i.test(contextSummary) &&
    !/(^|[^0-9])0 distracted study notes/i.test(contextSummary);

  // 1. Explicit navigation requests ("mở trang giải mã popcorn brain", "open 20-min challenges", etc.)
  const navMatch = detectDirectNavigationIntent(question, english, page);
  if (navMatch) {
    return {
      expression: "happy",
      animation: "pointing",
      message: clampShortCoachMessage(navMatch.shortMessage, 29),
      action: offer({
        label: english ? navMatch.destination.labelEn : navMatch.destination.labelVi,
        route: navMatch.destination.route,
        kind: navMatch.destination.kind,
      }),
      source: "fallback",
    };
  }

  // 2. Integrated 20-Minute Challenges from the project's question bank (CAU_HOI_CHATBOT)
  const challengeMatch = matchChallengeBank(question);
  if (challengeMatch) {
    const ch = challengeMatch.challenge;
    const msg = challengeMatch.wantsRubric
      ? english
        ? `Open the main AI Assistant for the full 10-point answer key to ${ch.titleEn}!`
        : `Mở Trợ lý AI để xem trọn bộ đáp án & thang điểm 10 cho ${ch.title} nhé!`
      : english
        ? `${ch.titleEn} has 5 tasks in 20 minutes—open Challenges or AI Assistant to practice!`
        : `${ch.title} gồm 5 nhiệm vụ trong 20 phút — mở trang Thử thách hoặc Trợ lý AI để làm ngay nhé!`;
    return {
      expression: "happy",
      animation: "pointing",
      message: clampShortCoachMessage(msg, 29),
      action:
        challengeMatch.wantsRubric
          ? {
              label: english ? "Open AI Assistant" : "Mở Trợ lý AI",
              kind: "open-chat",
            }
          : offer({
              label: english ? "Open 20-Min Challenges" : "Mở Thử thách 20 phút",
              route: "/thu-thach",
              kind: "navigate",
            }),
      source: "fallback",
    };
  }

  // 3. Subject-specific and Popcorn Brain focus guidance (e.g. Literature, Math, English, Science, History)
  const studyMatch = matchStudyQuestion(question, english, page);
  if (studyMatch && !(hasDistractedJournal && studyMatch.entry.id === "cut-short-videos")) {
    return {
      expression: studyMatch.entry.expression,
      animation: studyMatch.entry.animation,
      message: clampShortCoachMessage(studyMatch.shortMessage, 29),
      action:
        studyMatch.route && studyMatch.actionLabel
          ? offer({
              label: studyMatch.actionLabel,
              route: studyMatch.route,
              kind: studyMatch.actionKind ?? "navigate",
            })
          : undefined,
      source: "fallback",
    };
  }

  if (/(mệt|buồn ngủ|chán|lười|tired|sleepy|bored|burnout|exhausted)/i.test(q)) {
    return {
      expression: "relieved",
      animation: "peeking_relieved",
      message: english
        ? "Rest 5 minutes away from screens, drink water, then try one gentle level-1 paper task."
        : "Nghỉ mắt 5 phút rời màn hình, uống nước rồi thử một bài mức 1 trên giấy nhé.",
      action: offer({
        label: english ? "Gentle 20-min task" : "Chọn bài nhẹ",
        route: "/tap-trung-vang",
        kind: "start-golden",
      }),
      source: "fallback",
    };
  }

  if (
    /(sao nhãng|mất tập trung|điện thoại|tiktok|youtube|shorts|distract|phone|focus|popcorn)/i.test(
      q,
    )
  ) {
    return {
      expression: "curious",
      animation: "pointing",
      message: english
        ? hasDistractedJournal
          ? "Your log flags phone interruptions — put your phone in another room and run one 20-minute paper block."
          : "Turn on Do Not Disturb, move your phone out of reach, and start 20-Minute Golden Focus."
        : hasDistractedJournal
          ? "Nhật ký có dấu hiệu hay bị ngắt quãng — để điện thoại phòng khác và làm 20 phút trên giấy nhé."
          : "Bật Không làm phiền, để điện thoại ngoài tầm với và bắt đầu 20 phút tập trung vàng nhé.",
      action: offer({
        label: english ? "Start Golden Focus" : "Mở 20 phút vàng",
        route: "/tap-trung-vang",
        kind: "start-golden",
      }),
      source: "fallback",
    };
  }

  if (/(nhật ký|khảo sát|chỉ số|\bjournal\b|\bresearch\b|\blog\b|\breport\b)/i.test(q)) {
    return {
      expression: "happy",
      animation: "pointing",
      message: english
        ? "Log today's Digital Footprint honestly so Golden Focus tailors offline tasks to your real habits."
        : "Ghi Nhật ký Dấu chân số trung thực để hệ thống gợi ý nhiệm vụ sát thói quen của bạn nhé.",
      action: offer({
        label: english ? "Open Research Record" : "Mở hồ sơ nghiên cứu",
        route: "/nghien-cuu",
        kind: "open-research",
      }),
      source: "fallback",
    };
  }

  if (/(nhạc|music|âm thanh|lofi|mưa|rain)/i.test(q) && availableRoute("/am-nhac")) {
    return {
      expression: "happy",
      animation: "pointing",
      message: english
        ? "Soft rain or instrumental audio steadies your pace without pulling attention off your notebook."
        : "Tiếng mưa nhẹ hoặc nhạc không lời ở Góc âm nhạc giúp giữ nhịp học êm hơn đấy.",
      action: offer({
        label: english ? "Open Music" : "Mở góc âm nhạc",
        route: "/am-nhac",
        kind: "navigate",
      }),
      source: "fallback",
    };
  }

  const localSimple = localReactionReply(
    question,
    english,
    contextSummary,
    recentConversation,
  );
  if (localSimple) return localSimple;

  return {
    expression: "curious",
    animation: "curious",
    message: english
      ? "That one needs the AI, which isn't available right now. I can still help with subjects, focus habits, challenges, or navigation."
      : "Câu này cần AI trả lời mà lúc này AI chưa dùng được. Mình vẫn gợi ý được về môn học, tập trung, thử thách hay mở trang.",
    source: "fallback",
  };
}

/**
 * Where a reply came from, in words shown under it. Only text the model wrote
 * says "AI"; everything else says it was prewritten.
 */
export function replySourceLabel(
  reply: Pick<BuddyCoachReply, "source" | "modelUsed">,
  english: boolean,
): string {
  if (reply.source === "ai" || reply.source === "cache") {
    const model = (reply.modelUsed || BUDDY_COACH_MODEL).replace(/^openai\//, "");
    return english ? `AI reply · ${model}` : `AI trả lời · ${model}`;
  }
  return english ? "Prewritten reply · not AI" : "Câu soạn sẵn · không phải AI";
}

function sameOriginBuddyUrl(): string | null {
  if (typeof window === "undefined") return null;
  const host = window.location.hostname || "";
  if (host.endsWith(".github.io") || !/^https?:$/.test(window.location.protocol)) {
    return null;
  }
  const base = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");
  return `${base}/api/ai/buddy`;
}

/** A Supabase session token for Buddy's functions (a guest session when signed out). */
export async function getBearerToken(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) return data.session.access_token;
    const anon = await supabase.auth.signInAnonymously();
    return anon.data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

/** Short, stable fingerprint of a string (FNV-1a), so cache keys cover the whole context. */
function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

function abortError(): Error {
  const error = new Error("The Buddy request was cancelled.");
  error.name = "AbortError";
  return error;
}

/** Waits `ms`, or rejects at once when `signal` aborts. */
export function pauseFor(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function putCache(key: string, reply: BuddyCoachReply, now: number): void {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = responseCache.keys().next().value;
    if (oldest) responseCache.delete(oldest);
  }
  responseCache.set(key, {
    reply: { ...reply, source: "cache" },
    expiresAt: now + CACHE_TTL_MS,
  });
}

/**
 * Main entry point for Buddy 2.0 coaching questions.
 * Uses `openai/gpt-oss-120b` with adaptive medium/low reasoning effort,
 * handles simple reactions locally (0 API calls), deduplicates & caches requests,
 * enforces HTTP 429 backoff, and falls back gracefully offline. Live calls start at
 * least COOLDOWN_MS apart: a quick follow-up waits for its turn (Buddy is already
 * reading the note) rather than getting a canned reply.
 */
export async function askBuddyCoach(
  req: BuddyCoachRequest,
  fetcher: typeof fetch = fetch,
  nowFn: () => number = Date.now,
  pause: (ms: number, signal?: AbortSignal) => Promise<void> = pauseFor,
): Promise<BuddyCoachReply> {
  const question = req.question.trim().slice(0, 320);
  // The AI voice speaks only Vietnamese: an English reply also carries its
  // Vietnamese twin. Prewritten replies have one; the AI writes one when asked.
  const wantSpeech = Boolean(req.voice && req.english);
  const withSpeech = (
    reply: BuddyCoachReply,
    vietnamese: () => string | undefined,
  ): BuddyCoachReply => {
    if (!wantSpeech || !reply.message) return reply;
    const speech = vietnamese();
    return speech ? { ...reply, speech } : reply;
  };
  if (!question) {
    return withSpeech(
      {
        expression: "curious",
        animation: "curious",
        message: req.english
          ? "Ask me anything about staying focused or starting your next study block."
          : "Hỏi mình cách giữ tập trung hoặc bắt đầu phiên học 20 phút nhé.",
        source: "local",
      },
      () => "Hỏi mình cách giữ tập trung hoặc bắt đầu phiên học 20 phút nhé.",
    );
  }

  // Never consume AI quota on the secret easter egg trigger (a beta feature).
  if (readBeta().easterEggs && isSecretTrigger(question)) {
    return {
      expression: "scared",
      animation: "idle",
      message: "",
      source: "local",
    };
  }

  const recentConversation = (req.recentConversation ?? [])
    .slice(-6)
    .map((t) => ({
      role: t.role,
      content: t.content.trim().slice(0, 220),
    }))
    .filter((t) => Boolean(t.content));

  // Handle simple reactions locally with ZERO API calls.
  const localSimple = localReactionReply(
    question,
    req.english,
    req.contextSummary,
    recentConversation,
  );
  if (localSimple) {
    return withSpeech(
      localSimple,
      () =>
        localReactionReply(question, false, req.contextSummary, recentConversation)
          ?.message,
    );
  }

  // Homework questions go to the AI too: it answers short ones directly and
  // offers the main AI Tutor (action "open-chat") for long solutions.

  const intent = classifyBuddyIntent(
    question,
    req.contextSummary,
    recentConversation,
  );
  const reasoningEffort: ReasoningEffort =
    intent === "contextual_coaching" ? "medium" : "low";

  const now = nowFn();
  const context = req.contextSummary.slice(0, 420);
  // The whole context and conversation are part of the key: the same words mean
  // something else on another page or later in the chat.
  const character = req.character ?? "";
  const cacheKey = [
    req.english ? "en" : "vi",
    wantSpeech ? "speech" : "",
    character,
    reasoningEffort,
    question.toLowerCase(),
    fingerprint(context),
    fingerprint(JSON.stringify(recentConversation)),
  ].join("::");

  const cached = responseCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.reply;
  }

  // Deduplicate identical in-flight requests.
  const existing = inFlight.get(cacheKey);
  if (existing) return existing;

  /**
   * The AI was reached (or is rate-limited) but gave no answer. A topic tip
   * matched on keywords would often answer a different question, so Buddy
   * says plainly that it could not answer and asks to resend.
   */
  const busy = (why: string, extra: Partial<BuddyCoachReply> = {}): BuddyCoachReply => {
    const busyText = (english: boolean) =>
      english
        ? "I couldn't answer that just now because the AI is busy. Please send it again in a moment."
        : "Mình chưa trả lời được câu này vì AI đang bận. Bạn gửi lại sau ít giây nhé.";
    return withSpeech(
      {
        expression: "nervous",
        animation: "nervous",
        message: busyText(req.english),
        source: "fallback",
        ...extra,
        error: why,
      },
      () => busyText(false),
    );
  };

  /** A prewritten reply; `why` says why the AI did not answer (shown under the reply). */
  const fallback = (
    why: string,
    extra: Partial<BuddyCoachReply> = {},
  ): BuddyCoachReply =>
    withSpeech(
      {
        ...offlineCoachReply(question, req.english, req.contextSummary, recentConversation),
        ...extra,
        error: why,
      },
      () => offlineCoachReply(question, false, req.contextSummary, recentConversation).message,
    );
  const limitNote = (sec: number) =>
    req.english
      ? `AI question limit reached — try again in ${sec}s.`
      : `Đang hết lượt hỏi AI, thử lại sau ${sec} giây.`;

  // Respect HTTP 429 backoff window without spamming upstream.
  if (rateLimitedUntil > now) {
    const waitSec = Math.max(1, Math.ceil((rateLimitedUntil - now) / 1000));
    return busy(limitNote(waitSec), { retryAfterSec: waitSec });
  }

  // Offline check.
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return fallback(req.english ? "You're offline." : "Bạn đang ngoại tuyến.");
  }

  const proxyUrl = sameOriginBuddyUrl();
  const targetUrl =
    proxyUrl || (apiConfigured ? `${apiBaseUrl}/chat/buddy` : null);

  if (!targetUrl) {
    return fallback(
      req.english
        ? "This copy of the site isn't connected to the AI coach."
        : "Bản web này chưa kết nối trợ lý AI.",
    );
  }

  // Book the next free slot: live calls start at least COOLDOWN_MS apart.
  const slotAt = Math.max(now, lastApiCallAt + COOLDOWN_MS);
  if (slotAt - now > COOLDOWN_MS) {
    // Another message is already waiting for the slot (the bubble cancels the
    // previous message, so this takes several senders at once).
    return busy(
      req.english
        ? "Too many messages at once — try again in a few seconds."
        : "Bạn gửi nhanh quá, thử lại sau vài giây nhé.",
    );
  }
  const previousCallAt = lastApiCallAt;
  lastApiCallAt = slotAt;

  const run = (async (): Promise<BuddyCoachReply> => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onAbort = () => controller.abort();
    req.signal?.addEventListener("abort", onAbort, { once: true });
    let startedAt = nowFn();

    try {
      if (slotAt > startedAt) {
        try {
          await pause(slotAt - startedAt, req.signal);
        } catch (err) {
          // Cancelled while waiting: hand the slot back unless a later call queued behind it.
          if (lastApiCallAt === slotAt) lastApiCallAt = previousCallAt;
          throw err;
        }
        startedAt = nowFn();
      }
      timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      const token = await getBearerToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const payload = JSON.stringify({
        question,
        context,
        recentConversation,
        language: req.english ? "en" : "vi",
        reasoningEffort,
        model: BUDDY_COACH_MODEL,
        // Only the character id: the student's own name for Buddy is never sent.
        ...(character ? { character } : {}),
        ...(wantSpeech ? { voice: true } : {}),
      });

      let response = await fetcher(targetUrl, {
        method: "POST",
        headers,
        body: payload,
        signal: controller.signal,
      });

      // Fallback from local Express proxy to Supabase directly if proxy returned 404.
      if (response.status === 404 && proxyUrl && apiConfigured) {
        response = await fetcher(`${apiBaseUrl}/chat/buddy`, {
          method: "POST",
          headers,
          body: payload,
          signal: controller.signal,
        });
      }

      if (response.status === 429) {
        const retryHeader = Number(response.headers.get("Retry-After"));
        const retryAfterSec =
          Number.isFinite(retryHeader) && retryHeader > 0
            ? Math.min(300, Math.ceil(retryHeader))
            : 45;
        rateLimitedUntil = nowFn() + retryAfterSec * 1000;
        return busy(limitNote(retryAfterSec), {
          retryAfterSec,
          latencyMs: Math.max(0, nowFn() - startedAt),
        });
      }

      if (!response.ok) {
        return busy(
          req.english ? "The AI coach is busy right now." : "Trợ lý AI đang bận.",
          { latencyMs: Math.max(0, nowFn() - startedAt) },
        );
      }

      const data: unknown = await response.json();
      const parsed = parseStructuredCoachResponse(data);
      const latencyMs = Math.max(0, nowFn() - startedAt);
      if (!parsed) {
        return busy(
          req.english ? "The AI's answer was unreadable." : "AI trả lời sai định dạng.",
          { latencyMs },
        );
      }

      // A button that opens the page the student is already on would do nothing.
      const activePage = pageOf(context);
      if (parsed.action?.route && parsed.action.route === activePage) {
        parsed.action = undefined;
      }
      if (!parsed.action) {
        const directNav = detectDirectNavigationIntent(
          question,
          req.english,
          activePage,
        );
        if (directNav && directNav.destination.route !== activePage) {
          parsed.action = {
            label: req.english
              ? directNav.destination.labelEn
              : directNav.destination.labelVi,
            route: directNav.destination.route,
            kind: directNav.destination.kind,
          };
          parsed.animation = "pointing";
        }
      }

      // Both servers name the model only on text the model wrote. Their safety replies
      // (blocked words, crisis help, a blocked model answer) are prewritten.
      const body =
        data && typeof data === "object" ? (data as Record<string, unknown>) : {};
      if (!parsed.modelUsed || body.source === "prewritten") {
        return {
          expression: parsed.expression,
          animation: parsed.animation,
          message: parsed.message,
          action: parsed.action,
          source: "local",
          latencyMs,
          ...(wantSpeech && parsed.speech ? { speech: parsed.speech } : {}),
        };
      }

      const reply: BuddyCoachReply = {
        expression: parsed.expression,
        animation: parsed.animation,
        message: parsed.message,
        action: parsed.action,
        source: "ai",
        modelUsed: parsed.modelUsed,
        reasoningEffort: parsed.reasoningEffort ?? reasoningEffort,
        latencyMs,
        ...(wantSpeech && parsed.speech ? { speech: parsed.speech } : {}),
      };
      putCache(cacheKey, reply, nowFn());
      return reply;
    } catch (err) {
      if (req.signal?.aborted) {
        throw err;
      }
      return busy(
        req.english ? "Couldn't reach the AI coach." : "Chưa kết nối được trợ lý AI.",
        { latencyMs: Math.max(0, nowFn() - startedAt) },
      );
    } finally {
      clearTimeout(timer);
      req.signal?.removeEventListener("abort", onAbort);
      inFlight.delete(cacheKey);
    }
  })();

  inFlight.set(cacheKey, run);
  return run;
}
