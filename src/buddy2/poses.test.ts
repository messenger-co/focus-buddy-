import { describe, expect, it } from "vitest";
import {
  ANATOMY,
  BUDDY_POSES,
  PAPER_PAW_TARGETS,
  computeArmJoints,
  resolveBuddyPose,
  solveArmIK,
} from "./poses";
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
    // 1. Reaching behind hip: right paw takes the folded note from behind the torso
    const reach = BUDDY_POSES.reaching_paper;
    expect(reach.rightArm.behindTorso).toBe(true);
    expect(reach.paper.visible).toBe(true);
    expect(reach.paper.behindTorso).toBe(true);
    expect(reach.paper.grip).toBe(0);
    expect(reach.paper.open).toBe(0);
    const reachRight = computeArmJoints("right", reach.rightArm);
    expect(
      Math.hypot(
        reachRight.pawTip.x - PAPER_PAW_TARGETS.rightHip.x,
        reachRight.pawTip.y - PAPER_PAW_TARGETS.rightHip.y,
      ),
    ).toBeLessThan(0.5);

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

  it("solves two-bone IK exactly for reachable targets on both sides", () => {
    const targets = [
      { x: 131, y: 231 },
      { x: 104, y: 179 },
      { x: 146, y: 221 },
      { x: 108, y: 191 },
    ];
    for (const target of targets) {
      const left = computeArmJoints("left", solveArmIK("left", target));
      expect(Math.hypot(left.pawTip.x - target.x, left.pawTip.y - target.y)).toBeLessThan(0.01);
      const mirrored = { x: 320 - target.x, y: target.y };
      const right = computeArmJoints("right", solveArmIK("right", mirrored));
      expect(Math.hypot(right.pawTip.x - mirrored.x, right.pawTip.y - mirrored.y)).toBeLessThan(0.01);
      // Elbows bend outward, away from the body's centre line.
      expect(left.elbow.x).toBeLessThan(Math.max(left.shoulder.x, left.pawTip.x) + 0.01);
      expect(right.elbow.x).toBeGreaterThan(Math.min(right.shoulder.x, right.pawTip.x) - 0.01);
    }
  });

  it("raises the inner brow ends for scared and worried faces", () => {
    for (const st of ["scared_freeze", "nervous", "embarrassed_hide"] as const) {
      const { brows } = BUDDY_POSES[st];
      expect(brows.leftRot).toBeLessThan(0);
      expect(brows.rightRot).toBeGreaterThan(0);
    }
  });
});
