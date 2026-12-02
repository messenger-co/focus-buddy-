import { describe, expect, it } from "vitest";
import { ANATOMY, BUDDY_POSES, computeArmJoints, resolveBuddyPose } from "./poses";
import { allowsOpenMouth, STATE_DEFAULT_EXPRESSION, type BuddyState } from "./stateMachine";

const ALL_STATES = Object.keys(BUDDY_POSES) as BuddyState[];

describe("Buddy 2.0 anatomical pose & kinematics invariants", () => {
  it("enforces exact fixed-length 2-segment arms with zero stretching across every state", () => {
    for (const state of ALL_STATES) {
      const pose = resolveBuddyPose(state);
      const left = computeArmJoints("left", pose.leftArm);
      const right = computeArmJoints("right", pose.rightArm);

      expect(left.upperLength).toBeCloseTo(ANATOMY.upperArmLength, 4);
      expect(left.forearmLength).toBeCloseTo(ANATOMY.forearmLength, 4);
      expect(left.totalReach).toBeLessThanOrEqual(ANATOMY.totalArmLength + 0.001);

      expect(right.upperLength).toBeCloseTo(ANATOMY.upperArmLength, 4);
      expect(right.forearmLength).toBeCloseTo(ANATOMY.forearmLength, 4);
      expect(right.totalReach).toBeLessThanOrEqual(ANATOMY.totalArmLength + 0.001);
    }
  });

  it("caps body squash & stretch strictly inside [0.95, 1.05] and preserves volume", () => {
    for (const state of ALL_STATES) {
      const { scaleX, scaleY } = BUDDY_POSES[state].body;
      expect(scaleX).toBeGreaterThanOrEqual(ANATOMY.minScale);
      expect(scaleX).toBeLessThanOrEqual(ANATOMY.maxScale);
      expect(scaleY).toBeGreaterThanOrEqual(ANATOMY.minScale);
      expect(scaleY).toBeLessThanOrEqual(ANATOMY.maxScale);

      const volume = scaleX * scaleY;
      expect(volume).toBeGreaterThanOrEqual(0.97);
      expect(volume).toBeLessThanOrEqual(1.03);
    }
  });

  it("attaches paper directly to short paws during reaching, unfolding, and reading", () => {
    // 1. Reaching behind hip: right arm & paper behind torso, paper near right paw
    const reach = BUDDY_POSES.reaching_paper;
    expect(reach.rightArm.behindTorso).toBe(true);
    expect(reach.paper.visible).toBe(true);
    expect(reach.paper.behindTorso).toBe(true);
    const reachRight = computeArmJoints("right", reach.rightArm);
    const reachPaperCenterX = ANATOMY.paperCenter.x + reach.paper.x;
    const reachPaperCenterY = ANATOMY.paperCenter.y + reach.paper.y;
    expect(Math.hypot(reachRight.pawTip.x - reachPaperCenterX, reachRight.pawTip.y - reachPaperCenterY)).toBeLessThan(14);

    // 2. Unfolding & Reading: both short paws physically grip left & right paper edges
    for (const st of ["unfolding_paper", "reading_paper"] as const) {
      const pose = BUDDY_POSES[st];
      expect(pose.paper.visible).toBe(true);
      expect(pose.paper.behindTorso).toBe(false);
      expect(pose.leftArm.behindTorso).toBeFalsy();
      expect(pose.rightArm.behindTorso).toBeFalsy();

      const left = computeArmJoints("left", pose.leftArm);
      const right = computeArmJoints("right", pose.rightArm);
      const paperLeftEdge = ANATOMY.paperCenter.x - ANATOMY.paperHalfWidth;
      const paperRightEdge = ANATOMY.paperCenter.x + ANATOMY.paperHalfWidth;

      expect(Math.abs(left.pawTip.x - paperLeftEdge)).toBeLessThanOrEqual(12);
      expect(Math.abs(right.pawTip.x - paperRightEdge)).toBeLessThanOrEqual(12);
      expect(left.pawTip.y).toBeGreaterThanOrEqual(202);
      expect(left.pawTip.y).toBeLessThanOrEqual(226);
      expect(right.pawTip.y).toBeCloseTo(left.pawTip.y, 2);
    }
  });

  it("keeps scared and nav-drag poses tense with shrunk pupils, chest/nav paw placement, and closed mouth", () => {
    for (const st of ["scared_freeze", "jumping_to_nav", "grabbing_nav", "dragging_nav"] as const) {
      const pose = BUDDY_POSES[st];
      expect(pose.pupils.scale).toBeLessThanOrEqual(0.6);
      expect(allowsOpenMouth(st, STATE_DEFAULT_EXPRESSION[st])).toBe(false);
    }

    // Scared freeze keeps both short paws tucked tightly inward near chest
    const scaredLeft = computeArmJoints("left", BUDDY_POSES.scared_freeze.leftArm);
    const scaredRight = computeArmJoints("right", BUDDY_POSES.scared_freeze.rightArm);
    expect(scaredLeft.pawTip.x).toBeGreaterThan(ANATOMY.leftShoulder.x);
    expect(scaredRight.pawTip.x).toBeLessThan(ANATOMY.rightShoulder.x);
  });

  it("mirrors pointing cleanly for left, right, and up directions without altering arm length", () => {
    const leftDir = resolveBuddyPose("pointing", "left");
    const rightDir = resolveBuddyPose("pointing", "right");
    const upDir = resolveBuddyPose("pointing", "up");

    expect(computeArmJoints("left", leftDir.leftArm).pawTip.x).toBeLessThan(ANATOMY.leftShoulder.x);
    expect(computeArmJoints("right", rightDir.rightArm).pawTip.x).toBeGreaterThan(ANATOMY.rightShoulder.x);
    expect(computeArmJoints("right", upDir.rightArm).pawTip.y).toBeLessThan(ANATOMY.rightShoulder.y);
  });
});
