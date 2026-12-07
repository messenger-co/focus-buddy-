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

