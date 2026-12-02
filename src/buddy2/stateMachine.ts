/**
 * Buddy 2.0 animation & interaction state machine.
 * Pure, deterministic, interruption-safe state transitions with epoch tracking
 * so stale async timers can never leave Buddy stuck in an orphaned state.
 */

export type BuddyState =
  | "hidden"
  | "flying_in"
  | "idle"
  | "peeking"
  | "waving"
  | "pointing"
  | "curious"
  | "reaching_paper"
  | "unfolding_paper"
  | "reading_paper"
  | "folding_paper"
  | "talking"
  | "happy"
  | "confused"
  | "surprised"
  | "nervous"
  | "scared_freeze"
  | "jumping_to_nav"
  | "grabbing_nav"
  | "dragging_nav"
  | "returning_from_nav"
  | "pulling_video"
  | "throwing_video"
  | "embarrassed_hide"
  | "peeking_relieved"
  | "sleeping"
  | "flying_out";

export type BuddyExpression =
  | "normal"
  | "happy"
  | "curious"
  | "thinking"
  | "confused"
  | "surprised"
  | "nervous"
  | "scared"
  | "embarrassed"
  | "sleeping"
  | "relieved";

export type PointDirection = "left" | "right" | "up" | "down";

export interface BuddyMachineSnapshot {
  state: BuddyState;
  expression: BuddyExpression;
  /** Monotonic counter incremented on every interrupting transition to invalidate stale timers. */
  epoch: number;
  pointDirection: PointDirection;
  /** True only when Buddy is in an uninterruptible-by-idle sequence (paper or easter egg). */
  busy: boolean;
}

export const INITIAL_SNAPSHOT: BuddyMachineSnapshot = {
  state: "flying_in",
  expression: "happy",
  epoch: 1,
  pointDirection: "left",
  busy: false,
};

/** Default facial expression coupled to each animation state. */
export const STATE_DEFAULT_EXPRESSION: Record<BuddyState, BuddyExpression> = {
  hidden: "normal",
  flying_in: "happy",
  idle: "normal",
  peeking: "curious",
  waving: "happy",
  pointing: "curious",
  curious: "curious",
  reaching_paper: "curious",
  unfolding_paper: "thinking",
  reading_paper: "thinking",
  folding_paper: "normal",
  talking: "normal",
  happy: "happy",
  confused: "confused",
  surprised: "surprised",
  nervous: "nervous",
  scared_freeze: "scared",
  jumping_to_nav: "scared",
  grabbing_nav: "scared",
  dragging_nav: "nervous",
  returning_from_nav: "relieved",
  pulling_video: "scared",
  throwing_video: "scared",
  embarrassed_hide: "embarrassed",
  peeking_relieved: "relieved",
  sleeping: "sleeping",
  flying_out: "happy",
};

const BUSY_STATES = new Set<BuddyState>([
  "reaching_paper",
  "unfolding_paper",
  "reading_paper",
  "folding_paper",
  "scared_freeze",
  "jumping_to_nav",
  "grabbing_nav",
  "dragging_nav",
  "returning_from_nav",
  "pulling_video",
  "throwing_video",
  "embarrassed_hide",
]);

const EASTER_EGG_STATES = new Set<BuddyState>([
  "scared_freeze",
  "jumping_to_nav",
  "grabbing_nav",
  "dragging_nav",
  "returning_from_nav",
  "pulling_video",
  "throwing_video",
  "embarrassed_hide",
  "peeking_relieved",
]);

export const PAPER_STATES = new Set<BuddyState>([
  "reaching_paper",
  "unfolding_paper",
  "reading_paper",
  "folding_paper",
]);

export function isEasterEggState(state: BuddyState): boolean {
  return EASTER_EGG_STATES.has(state);
}

export function isPaperState(state: BuddyState): boolean {
  return PAPER_STATES.has(state);
}

/** Mouth must NEVER open during scared, nervous, nav-drag, sleeping, or reading states. */
export function allowsOpenMouth(
  state: BuddyState,
  expression: BuddyExpression,
): boolean {
  if (
    state === "scared_freeze" ||
    state === "jumping_to_nav" ||
    state === "grabbing_nav" ||
    state === "dragging_nav" ||
    state === "pulling_video" ||
    state === "throwing_video" ||
    state === "nervous" ||
    state === "sleeping" ||
    state === "reading_paper" ||
    state === "unfolding_paper" ||
    state === "reaching_paper" ||
    state === "embarrassed_hide"
  ) {
    return false;
  }
  if (
    expression === "scared" ||
    expression === "nervous" ||
    expression === "sleeping" ||
    expression === "thinking"
  ) {
    return false;
  }
  return true;
}

export interface TransitionOptions {
  expression?: BuddyExpression;
  pointDirection?: PointDirection;
  /** Force transition even during busy sequences (e.g., Golden Focus hide, user dismiss, new message). */
  force?: boolean;
  /** Optional expected epoch; if provided and mismatched, the transition is ignored as stale. */
  expectedEpoch?: number;
}

/**
 * Pure transition function.
 * Prevents conflicting animations, ignores stale timer callbacks via epoch checks,
 * and allows high-priority overrides (hidden, flying_out, new message paper flow, easter egg).
 */
export function transitionBuddy(
  current: BuddyMachineSnapshot,
  nextState: BuddyState,
  options: TransitionOptions = {},
): BuddyMachineSnapshot {
  if (
    options.expectedEpoch !== undefined &&
    options.expectedEpoch !== current.epoch
  ) {
    return current;
  }

  const highPriority =
    options.force === true ||
    nextState === "hidden" ||
    nextState === "flying_out" ||
    nextState === "peeking" ||
    nextState === "scared_freeze" ||
    nextState === "reaching_paper";

  // While hidden, only explicit wake transitions are allowed.
  if (
    current.state === "hidden" &&
    nextState !== "flying_in" &&
    nextState !== "peeking" &&
    nextState !== "idle" &&
    !options.force
  ) {
    return current;
  }

  // While minimized/peeking, ignore ambient idle/sleep/talking noise unless explicitly woken.
  if (
    current.state === "peeking" &&
    !highPriority &&
    nextState !== "flying_in" &&
    nextState !== "idle" &&
    nextState !== "waving"
  ) {
    return current;
  }

  // Prevent ambient triggers from interrupting active paper-reading or easter egg sequences.
  if (current.busy && !highPriority) {
    const allowedInPaper =
      isPaperState(current.state) &&
      (isPaperState(nextState) ||
        nextState === "talking" ||
        nextState === "confused" ||
        nextState === "idle");
    const allowedInEgg =
      isEasterEggState(current.state) &&
      (isEasterEggState(nextState) || nextState === "idle");
    if (!allowedInPaper && !allowedInEgg) {
      return current;
    }
  }

  // Determine whether this transition represents an interrupting boundary (bumps epoch).
  const isSequentialStep =
    (isPaperState(current.state) &&
      (isPaperState(nextState) ||
        nextState === "talking" ||
        nextState === "confused")) ||
    (isEasterEggState(current.state) &&
      (isEasterEggState(nextState) || nextState === "idle"));

  const shouldBumpEpoch =
    options.force === true ||
    !isSequentialStep ||
    nextState === "hidden" ||
    nextState === "flying_out" ||
    nextState === "scared_freeze" ||
    nextState === "reaching_paper";

  const nextExpression =
    options.expression ?? STATE_DEFAULT_EXPRESSION[nextState];

  return {
    state: nextState,
    expression: nextExpression,
    epoch: shouldBumpEpoch ? current.epoch + 1 : current.epoch,
    pointDirection: options.pointDirection ?? current.pointDirection,
    busy: BUSY_STATES.has(nextState),
  };
}

/** Validated expression parser for AI responses and external inputs. */
const VALID_EXPRESSIONS = new Set<BuddyExpression>([
  "normal",
  "happy",
  "curious",
  "thinking",
  "confused",
  "surprised",
  "nervous",
  "scared",
  "embarrassed",
  "sleeping",
  "relieved",
]);

export function parseBuddyExpression(raw: unknown): BuddyExpression {
  if (typeof raw === "string") {
    const clean = raw.trim().toLowerCase() as BuddyExpression;
    if (VALID_EXPRESSIONS.has(clean)) return clean;
  }
  return "normal";
}

/** Levenshtein edit distance for resilient typo matching on the secret trigger phrase. */
function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

/**
 * Normalizes capitalization, apostrophes, punctuation and minor spelling variations
 * to detect the secret Easter egg phrase: "what's media pending approval".
 * Handled 100% locally with zero AI quota usage.
 */
export function isSecretTrigger(raw: string): boolean {
  if (!raw || typeof raw !== "string") return false;
  const cleaned = raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/['’`´]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return false;

  const canonicals = [
    "whats media pending approval",
    "what is media pending approval",
    "what media pending approval",
    "whats the media pending approval",
    "what is the media pending approval",
  ];
  for (const target of canonicals) {
    if (cleaned === target || cleaned.includes(target)) return true;
  }

  const tokens = cleaned.split(" ").filter((t) => t !== "the" && t !== "a");
  if (tokens.length < 4 || tokens.length > 6) return false;

  const hasWhat =
    tokens[0] === "whats" ||
    tokens[0] === "what" ||
    editDistance(tokens[0], "whats") <= 1 ||
    editDistance(tokens[0], "what") <= 1;
  if (!hasWhat) return false;

  const rest =
    tokens[0] === "what" && (tokens[1] === "is" || tokens[1] === "s")
      ? tokens.slice(2)
      : tokens.slice(1);
  if (rest.length !== 3) return false;

  return (
    editDistance(rest[0], "media") <= 2 &&
    editDistance(rest[1], "pending") <= 2 &&
    editDistance(rest[2], "approval") <= 2
  );
}
