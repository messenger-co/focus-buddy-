import { describe, expect, it } from "vitest";
import {
  INITIAL_SNAPSHOT,
  STATE_DEFAULT_EXPRESSION,
  allowsOpenMouth,
  isEasterEggState,
  isPaperState,
  isSecretTrigger,
  parseBuddyExpression,
  transitionBuddy,
} from "./stateMachine";

describe("Buddy 2.0 state machine", () => {
  it("increments epoch on interrupting transitions and ignores stale expectedEpoch", () => {
    const s1 = transitionBuddy(INITIAL_SNAPSHOT, "curious");
    expect(s1.state).toBe("curious");
    expect(s1.expression).toBe("curious");
    expect(s1.epoch).toBe(INITIAL_SNAPSHOT.epoch + 1);

    // Stale expectedEpoch is ignored safely
    const stale = transitionBuddy(s1, "sleeping", {
      expectedEpoch: INITIAL_SNAPSHOT.epoch,
    });
    expect(stale).toBe(s1);

    const s2 = transitionBuddy(s1, "reaching_paper");
    expect(s2.state).toBe("reaching_paper");
    expect(s2.busy).toBe(true);
    expect(isPaperState(s2.state)).toBe(true);

    const s3 = transitionBuddy(s2, "reading_paper");
    expect(s3.state).toBe("reading_paper");
    expect(s3.expression).toBe("thinking");
    // Sequential paper steps preserve epoch while busy
    expect(s3.epoch).toBe(s2.epoch);
  });

  it("strictly enforces closed mouth during scared, nav-drag, nervous, sleeping, and reading states", () => {
    expect(allowsOpenMouth("scared_freeze", "scared")).toBe(false);
    expect(allowsOpenMouth("jumping_to_nav", "scared")).toBe(false);
    expect(allowsOpenMouth("grabbing_nav", "scared")).toBe(false);
    expect(allowsOpenMouth("dragging_nav", "scared")).toBe(false);
    expect(allowsOpenMouth("pulling_video", "scared")).toBe(false);
    expect(allowsOpenMouth("throwing_video", "scared")).toBe(false);
    expect(allowsOpenMouth("nervous", "nervous")).toBe(false);
    expect(allowsOpenMouth("sleeping", "sleeping")).toBe(false);
    expect(allowsOpenMouth("reading_paper", "thinking")).toBe(false);
    expect(allowsOpenMouth("talking", "happy")).toBe(true);
    expect(allowsOpenMouth("talking", "scared")).toBe(false);
  });

  it("identifies paper and secret nav-bar Giga Gallery egg states cleanly", () => {
    expect(isPaperState("reaching_paper")).toBe(true);
    expect(isPaperState("unfolding_paper")).toBe(true);
    expect(isPaperState("reading_paper")).toBe(true);
    expect(isPaperState("folding_paper")).toBe(true);
    expect(isPaperState("idle")).toBe(false);

    expect(isEasterEggState("scared_freeze")).toBe(true);
    expect(isEasterEggState("jumping_to_nav")).toBe(true);
    expect(isEasterEggState("grabbing_nav")).toBe(true);
    expect(isEasterEggState("dragging_nav")).toBe(true);
    expect(isEasterEggState("returning_from_nav")).toBe(true);
    expect(isEasterEggState("embarrassed_hide")).toBe(true);
    expect(isEasterEggState("peeking_relieved")).toBe(true);
    expect(isEasterEggState("happy")).toBe(false);
  });

  it("maps every state to an appropriate expression and parses AI expression strings safely", () => {
    expect(STATE_DEFAULT_EXPRESSION.scared_freeze).toBe("scared");
    expect(STATE_DEFAULT_EXPRESSION.peeking_relieved).toBe("relieved");
    expect(parseBuddyExpression("happy")).toBe("happy");
    expect(parseBuddyExpression("CURIOUS")).toBe("curious");
    expect(parseBuddyExpression("unknown_value")).toBe("normal");
    expect(parseBuddyExpression(null)).toBe("normal");
  });

  it("matches secret video trigger across case, punctuation, curly apostrophes, and minor typos", () => {
    expect(isSecretTrigger("what's media pending approval")).toBe(true);
    expect(isSecretTrigger("What’s media pending approval???")).toBe(true);
    expect(isSecretTrigger("WHAT'S MEDIA PENDING APPROVAL?!")).toBe(true);
    expect(isSecretTrigger("whats media pending approval")).toBe(true);
    expect(isSecretTrigger("what is media pending approval")).toBe(true);
    expect(isSecretTrigger("whats medai pending aproval")).toBe(true);
    expect(isSecretTrigger("what's media pending approval please")).toBe(true);
    expect(isSecretTrigger("how do I focus on math")).toBe(false);
    expect(isSecretTrigger("media")).toBe(false);
  });
});
