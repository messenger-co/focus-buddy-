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
 *   are handled locally with ZERO API calls.
 * - Replies are strictly validated (expression, animation, safe action route) and clamped under 30 words.
 * - Preserves caching, request deduplication, cooldowns, timeout protection, HTTP 429 backoff, and context-aware offline fallback.
 */

import { apiBaseUrl, apiConfigured, supabase } from "../cloud";
import {
  parseBuddyExpression,
  isSecretTrigger,
  type BuddyExpression,
} from "./stateMachine";
import type { LocalCoachingAction } from "./contextEvents";
import { betaForPath, readBeta } from "../foundation/beta";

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
}

export interface BuddyCoachRequest {
  question: string;
  contextSummary: string;
  recentConversation?: BuddyConversationTurn[];
  english: boolean;
  signal?: AbortSignal;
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

/** Handles trivial social reactions locally with ZERO API calls and expressive animations. */
export function localReactionReply(
  question: string,
  english: boolean,
  contextSummary = "",
): BuddyCoachReply | null {
  const clean = question.trim();
  if (!clean) return null;

  if (SIMPLE_GREETING_RE.test(clean)) {
    const onGolden = contextSummary.includes("/tap-trung-vang");
    return {
      expression: "happy",
      animation: "waving",
      message: english
        ? onGolden
          ? "Hi! Ready to pick your 20-minute offline paper task?"
          : "Hi! Tell me what subject you're tackling and we'll plan a calm 20-minute start."
        : onGolden
          ? "Chào bạn! Sẵn sàng chọn nhiệm vụ 20 phút trên giấy chưa nào?"
          : "Chào bạn! Bạn sắp học môn gì để mình gợi ý bước mở đầu 20 phút gọn nhẹ nhé?",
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
        ? "Sounds like a plan! Start the first 2 minutes on paper right now."
        : "Chốt kèo nhé! Mở vở làm ngay 2 phút đầu tiên luôn nào.",
      source: "local",
    };
  }

  if (SIMPLE_LAUGH_PRAISE_RE.test(clean)) {
    return {
      expression: "happy",
      animation: "happy",
      message: english
        ? "Haha, glad that clicked! Ready to lock in for one clean 20-minute round?"
        : "Haha, vui quá! Giữ đà này vào ngay một phiên 20 phút tập trung vàng nhé?",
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

/** Validates and clamps structured JSON or plain text from the coach into a compact (<30 words) reply. */
export function parseStructuredCoachResponse(
  raw: unknown,
  english: boolean,
): {
  expression: BuddyExpression;
  animation: BuddyCoachAnimation;
  message: string;
  action?: LocalCoachingAction;
  modelUsed?: string;
  reasoningEffort?: ReasoningEffort;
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
      return {
        expression: "normal",
        animation: "idle",
        message: clampShortCoachMessage(trimmed),
      };
    }
  } else if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    obj = raw as Record<string, unknown>;
  }

  if (!obj || typeof obj.message !== "string" || !obj.message.trim()) {
    return null;
  }

  const expression = parseBuddyExpression(obj.expression);
  const message = clampShortCoachMessage(obj.message);
  let animation = parseBuddyAnimation(obj.animation, expression);

  let action: LocalCoachingAction | undefined;
  if (obj.action && typeof obj.action === "object" && !Array.isArray(obj.action)) {
    const a = obj.action as Record<string, unknown>;
    const label = typeof a.label === "string" ? a.label.trim().slice(0, 36) : "";
    const route = availableRoute(
      typeof a.route === "string" && /^\/[a-z0-9/-]{0,38}$/.test(a.route)
        ? a.route
        : undefined,
    );
    const kind =
      a.kind === "navigate" ||
      a.kind === "open-chat" ||
      a.kind === "start-golden" ||
      a.kind === "open-research"
        ? a.kind
        : route
          ? "navigate"
          : undefined;
    // A "navigate" action without a usable route would be a dead button.
    if (label && kind && (kind !== "navigate" || route)) {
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

  if (!message) {
    return {
      expression: "normal",
      animation: "idle",
      message: english
        ? "Pick one small offline task and try 20 steady minutes."
        : "Chọn một nhiệm vụ ngắn trên giấy và thử 20 phút tập trung nhé.",
      modelUsed,
      reasoningEffort,
    };
  }

  return { expression, animation, message, action, modelUsed, reasoningEffort };
}

/** Keeps Buddy output strictly under 30 words (default max 29 words, max 2 sentences). */
export function clampShortCoachMessage(text: string, maxWords = 29): string {
  const singleLine = text
    .replace(/^```(?:json)?|```$/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!singleLine) return "";
  const sentences = singleLine.match(/[^.!?…]+[.!?…]?/g) ?? [singleLine];
  const kept = sentences
    .slice(0, 2)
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

/** Context-aware deterministic offline / rule-based focus coach fallback (zero API calls, <30 words). */
export function offlineCoachReply(
  question: string,
  english: boolean,
  contextSummary = "",
): BuddyCoachReply {
  const q = question.toLowerCase();
  const hasDistractedJournal =
    /distracted study notes/i.test(contextSummary) &&
    !/0 distracted study notes/i.test(contextSummary);

  if (/(mệt|buồn ngủ|chán|lười|tired|sleepy|bored|burnout|exhausted)/i.test(q)) {
    return {
      expression: "relieved",
      animation: "peeking_relieved",
      message: english
        ? "Rest 5 minutes away from screens, drink water, then try one gentle level-1 paper task."
        : "Nghỉ mắt 5 phút rời màn hình, uống nước rồi thử một bài mức 1 trên giấy nhé.",
      action: {
        label: english ? "Gentle 20-min task" : "Chọn bài nhẹ",
        route: "/tap-trung-vang",
        kind: "start-golden",
      },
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
      action: {
        label: english ? "Start Golden Focus" : "Mở 20 phút vàng",
        route: "/tap-trung-vang",
        kind: "start-golden",
      },
      source: "fallback",
    };
  }

  if (/(nhật ký|khảo sát|chỉ số|journal|research|log|report)/i.test(q)) {
    return {
      expression: "happy",
      animation: "pointing",
      message: english
        ? "Log today's Digital Footprint honestly so Golden Focus tailors offline tasks to your real habits."
        : "Ghi Nhật ký Dấu chân số trung thực để hệ thống gợi ý nhiệm vụ sát thói quen của bạn nhé.",
      action: {
        label: english ? "Open Research Record" : "Mở hồ sơ nghiên cứu",
        route: "/nghien-cuu",
        kind: "open-research",
      },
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
      action: {
        label: english ? "Open Music" : "Mở góc âm nhạc",
        route: "/am-nhac",
        kind: "navigate",
      },
      source: "fallback",
    };
  }

  const localSimple = localReactionReply(question, english, contextSummary);
  if (localSimple) return localSimple;

  return {
    expression: "curious",
    animation: "pointing",
    message: english
      ? "Write one concrete target on paper and give it 20 uninterrupted minutes — ready to start?"
      : "Viết ra giấy một mục tiêu cụ thể rồi làm trọn 20 phút không gián đoạn — bắt đầu nhé?",
    action: {
      label: english ? "20-Min Golden Focus" : "20 phút tập trung vàng",
      route: "/tap-trung-vang",
      kind: "start-golden",
    },
    source: "fallback",
  };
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

async function getBearerToken(): Promise<string | null> {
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
 * enforces HTTP 429 backoff, and falls back gracefully offline.
 */
export async function askBuddyCoach(
  req: BuddyCoachRequest,
  fetcher: typeof fetch = fetch,
  nowFn: () => number = Date.now,
): Promise<BuddyCoachReply> {
  const question = req.question.trim().slice(0, 320);
  if (!question) {
    return {
      expression: "curious",
      animation: "curious",
      message: req.english
        ? "Ask me anything about staying focused or starting your next study block."
        : "Hỏi mình cách giữ tập trung hoặc bắt đầu phiên học 20 phút nhé.",
      source: "local",
    };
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

  // Handle simple reactions locally with ZERO API calls.
  const localSimple = localReactionReply(
    question,
    req.english,
    req.contextSummary,
  );
  if (localSimple) {
    return localSimple;
  }

  // Redirect complex tutoring/homework questions to the main AI Tutor.
  if (isComplexTutoringQuestion(question)) {
    return {
      expression: "curious",
      animation: "pointing",
      message: req.english
        ? "That needs step-by-step tutoring — open the main AI Tutor for a full walkthrough."
        : "Bài này cần hướng dẫn từng bước sâu hơn — mở Trợ lý AI chính để giải cùng bạn nhé.",
      action: {
        label: req.english ? "Open AI Tutor" : "Mở Trợ lý AI",
        kind: "open-chat",
      },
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

  const intent = classifyBuddyIntent(
    question,
    req.contextSummary,
    recentConversation,
  );
  const reasoningEffort: ReasoningEffort =
    intent === "contextual_coaching" ? "medium" : "low";

  const now = nowFn();
  const convoTag = recentConversation
    .slice(-2)
    .map((t) => `${t.role[0]}:${t.content.slice(0, 24)}`)
    .join("|");
  const cacheKey = `${req.english ? "en" : "vi"}::${reasoningEffort}::${question.toLowerCase()}::${req.contextSummary.slice(0, 64)}::${convoTag}`;

  const cached = responseCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.reply;
  }

  // Deduplicate identical in-flight requests.
  const existing = inFlight.get(cacheKey);
  if (existing) return existing;

  // Respect HTTP 429 backoff window without spamming upstream.
  if (rateLimitedUntil > now) {
    const waitSec = Math.max(1, Math.ceil((rateLimitedUntil - now) / 1000));
    const fb = offlineCoachReply(question, req.english, req.contextSummary);
    return {
      ...fb,
      retryAfterSec: waitSec,
      error: req.english
        ? `Coach is cooling down (${waitSec}s). Showing local advice.`
        : `Trợ lý đang nghỉ ngắn (${waitSec}s). Đang dùng gợi ý cục bộ.`,
    };
  }

  // Cooldown guard between live API requests.
  if (now - lastApiCallAt < COOLDOWN_MS) {
    return offlineCoachReply(question, req.english, req.contextSummary);
  }

  // Offline check.
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return offlineCoachReply(question, req.english, req.contextSummary);
  }

  const proxyUrl = sameOriginBuddyUrl();
  const targetUrl =
    proxyUrl || (apiConfigured ? `${apiBaseUrl}/chat/buddy` : null);

  if (!targetUrl) {
    return offlineCoachReply(question, req.english, req.contextSummary);
  }

  const run = (async (): Promise<BuddyCoachReply> => {
    const startedAt = nowFn();
    lastApiCallAt = startedAt;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const onAbort = () => controller.abort();
    req.signal?.addEventListener("abort", onAbort, { once: true });

    try {
      const token = await getBearerToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const payload = JSON.stringify({
        question,
        context: req.contextSummary.slice(0, 420),
        recentConversation,
        language: req.english ? "en" : "vi",
        reasoningEffort,
        model: BUDDY_COACH_MODEL,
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
        const fb = offlineCoachReply(question, req.english, req.contextSummary);
        return {
          ...fb,
          retryAfterSec,
          latencyMs: Math.max(0, nowFn() - startedAt),
          error: req.english
            ? `Rate limit reached (${retryAfterSec}s). Here is offline advice.`
            : `Đang quá lượt hỏi (${retryAfterSec}s). Tạm gửi bạn gợi ý ngoại tuyến nhé.`,
        };
      }

      if (!response.ok) {
        const fb = offlineCoachReply(question, req.english, req.contextSummary);
        return {
          ...fb,
          latencyMs: Math.max(0, nowFn() - startedAt),
          error: req.english
            ? "Online coach is unavailable right now — using local advice."
            : "Trợ lý trực tuyến tạm bận — mình gửi gợi ý ngoại tuyến nhé.",
        };
      }

      const data = await response.json();
      const parsed = parseStructuredCoachResponse(data, req.english);
      if (!parsed) {
        return offlineCoachReply(question, req.english, req.contextSummary);
      }

      const reply: BuddyCoachReply = {
        expression: parsed.expression,
        animation: parsed.animation,
        message: parsed.message,
        action: parsed.action,
        source: "ai",
        modelUsed: parsed.modelUsed ?? BUDDY_COACH_MODEL,
        reasoningEffort: parsed.reasoningEffort ?? reasoningEffort,
        latencyMs: Math.max(0, nowFn() - startedAt),
      };
      putCache(cacheKey, reply, nowFn());
      return reply;
    } catch (err) {
      if (req.signal?.aborted) {
        throw err;
      }
      const fb = offlineCoachReply(question, req.english, req.contextSummary);
      return {
        ...fb,
        latencyMs: Math.max(0, nowFn() - startedAt),
        error: req.english
          ? "Could not reach online coach — using local advice."
          : "Chưa kết nối được trợ lý trực tuyến — đang dùng gợi ý ngoại tuyến.",
      };
    } finally {
      clearTimeout(timer);
      req.signal?.removeEventListener("abort", onAbort);
      inFlight.delete(cacheKey);
    }
  })();

  inFlight.set(cacheKey, run);
  return run;
}
