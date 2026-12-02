/**
 * Buddy 2.0 — Authoritative Character Pose & Fixed-Length Kinematics Library.
 *
 * Guarantees anatomical integrity across every animation state:
 * - Fixed-length 2-bone forelimbs (shoulder -> elbow -> paw): zero limb stretching.
 * - Poses are authored as paw targets and solved with analytic two-bone IK, so every
 *   pose is reachable and props (the study note) are gripped at their real edges.
 * - Volume-preserving squash & stretch capped strictly inside [0.95, 1.05].
 * - Expression faces (brows, lids, pupils, ears, blush, tail energy) are authored
 *   separately from body poses, so any state can be combined with any expression.
 */

import type { BuddyExpression, BuddyState, PointDirection } from "./stateMachine";

export const ANATOMY = {
  /** Ground contact under the feet; squash & stretch keeps the feet planted. */
  bodyPivot: { x: 160, y: 262 },
  /** Neck pivot under the chin. */
  headPivot: { x: 160, y: 186 },
  leftShoulder: { x: 121, y: 203 },
  rightShoulder: { x: 199, y: 203 },
  upperArmLength: 16,
  forearmLength: 16,
  totalArmLength: 32,
  /** Thickness of the rounded forelimb stroke. */
  limbWidth: 12.5,
  pawRadius: 7.4,
  minScale: 0.95,
  maxScale: 1.05,
  /** Where the open study note is held, in front of the chest. */
  paperCenter: { x: 160, y: 215 },
  /** Half width of the fully open note (the note is 52 x 40 units). */
  paperHalfWidth: 26,
  paperHalfHeight: 20,
  tailPivot: { x: 205, y: 238 },
  leftEarPivot: { x: 133, y: 98 },
  rightEarPivot: { x: 187, y: 98 },
} as const;

export interface ArmPose {
  /** Rotation in degrees at the shoulder (0 = hanging straight down, + swings toward -x). */
  shoulderDeg: number;
  /** Bend at the elbow relative to the upper arm, in degrees. */
  elbowDeg: number;
  /** Paw rotation relative to the forearm, in degrees. */
  wristDeg: number;
  /** Renders the limb behind the torso (reaching behind the back). */
  behindTorso?: boolean;
}

/**
 * How the study note is carried in a pose.
 * grip 0 = folded note held in the right paw; grip 1 = note held open between both paws.
 */
export interface PaperPose {
  visible: boolean;
  grip: number;
  /** 0 = folded in half, 1 = fully open. */
  open: number;
  scale: number;
  opacity: number;
  /** Rendered behind the torso while the right paw is behind the back. */
  behindTorso?: boolean;
}

export interface BuddyPose {
  body: {
    x: number;
    y: number;
    rotate: number;
    scaleX: number;
    scaleY: number;
  };
  head: {
    x: number;
    y: number;
    rotate: number;
  };
  leftArm: ArmPose;
  rightArm: ArmPose;
  /**
   * Brow offsets: Y moves the brow (negative = raised); Rot is the SVG rotation in degrees.
   * A negative left / positive right rotation lifts the inner ends (worried, scared);
   * the opposite lowers them (focused, cross).
   */
  brows: {
    leftY: number;
    leftRot: number;
    rightY: number;
    rightRot: number;
  };
  pupils: {
    x: number;
    y: number;
    scale: number;
  };
  paper: PaperPose;
  /** Resting tail rotation around the hip in degrees (+ lowers / tucks the tail). */
  tail: number;
  /** Optional ear spread override (+ flattens outward, - perks up). */
  ears?: { left: number; right: number };
}

export type ClosedEyeStyle = "happy" | "sleep" | "squeeze";

export interface FacePose {
  brows: BuddyPose["brows"];
  /** 1 = eyes open, 0 = lids closed. */
  eyeOpen: number;
  closedStyle: ClosedEyeStyle;
  /** 0 = relaxed, 1 = widened (startle). */
  eyeWide: number;
  pupilScale: number;
  /** Ear spread per side: + flattens outward/back, - perks up. */
  ears: { left: number; right: number };
  /** Blush strength 0..1. */
  blush: number;
  /** Tail wag energy 0..1. */
  wag: number;
}

const HIDDEN_PAPER: PaperPose = {
  visible: false,
  grip: 0,
  open: 0,
  scale: 0.62,
  opacity: 0,
  behindTorso: true,
};

function shoulderOf(side: "left" | "right") {
  return side === "left" ? ANATOMY.leftShoulder : ANATOMY.rightShoulder;
}

/** Direction angle in this rig's convention: 0 = down, +90 = toward -x. */
function directionDeg(dx: number, dy: number): number {
  return (Math.atan2(-dx, dy) * 180) / Math.PI;
}

function normalizeDeg(deg: number): number {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export type ElbowBend = "out" | "in" | "down" | "up";

export interface ArmIKSolution {
  shoulderDeg: number;
  elbowDeg: number;
  elbow: { x: number; y: number };
}

/**
 * Both analytic two-bone IK solutions for a paw target (clamped to the limb's reach).
 * The two solutions mirror the elbow across the shoulder-paw line, so their elbow angles
 * have opposite signs.
 */
export function solveArmIKBoth(
  side: "left" | "right",
  target: { x: number; y: number },
): [ArmIKSolution, ArmIKSolution] {
  const s = shoulderOf(side);
  const l1 = ANATOMY.upperArmLength;
  const l2 = ANATOMY.forearmLength;
  const dx = target.x - s.x;
  const dy = target.y - s.y;
  const dist = Math.max(4, Math.min(Math.hypot(dx, dy), (l1 + l2) * 0.985));
  const base = directionDeg(dx, dy);
  const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
  const alpha = (Math.acos(Math.max(-1, Math.min(1, cosA))) * 180) / Math.PI;

  const solve = (upper: number): ArmIKSolution => {
    const r1 = (upper * Math.PI) / 180;
    const elbow = { x: s.x - l1 * Math.sin(r1), y: s.y + l1 * Math.cos(r1) };
    // Forearm points from the elbow to the (clamped) target.
    const ux = dx / Math.hypot(dx, dy || 1e-9);
    const uy = dy / Math.hypot(dx, dy || 1e-9);
    const paw = { x: s.x + ux * dist, y: s.y + uy * dist };
    const fore = directionDeg(paw.x - elbow.x, paw.y - elbow.y);
    return {
      shoulderDeg: normalizeDeg(upper),
      elbowDeg: normalizeDeg(fore - upper),
      elbow,
    };
  };
  return [solve(base + alpha), solve(base - alpha)];
}

/**
 * Analytic two-bone IK. Returns shoulder/elbow angles that place the paw on the target
 * (clamped to the limb's reach) with the elbow on the requested side.
 */
export function solveArmIK(
  side: "left" | "right",
  target: { x: number; y: number },
  bend: ElbowBend = "out",
  wristDeg = 0,
): ArmPose {
  const candidates = solveArmIKBoth(side, target).map((c) => ({
    upper: c.shoulderDeg,
    elbowRel: c.elbowDeg,
    elbow: c.elbow,
  }));

  const outward = (x: number) => (side === "left" ? -x : x);
  const pick = candidates.reduce((best, c) => {
    const score =
      bend === "out"
        ? outward(c.elbow.x)
        : bend === "in"
          ? -outward(c.elbow.x)
          : bend === "down"
            ? c.elbow.y
            : -c.elbow.y;
    const bestScore =
      bend === "out"
        ? outward(best.elbow.x)
        : bend === "in"
          ? -outward(best.elbow.x)
          : bend === "down"
            ? best.elbow.y
            : -best.elbow.y;
    return score > bestScore ? c : best;
  });

  return { shoulderDeg: pick.upper, elbowDeg: pick.elbowRel, wristDeg };
}

function arm(
  side: "left" | "right",
  x: number,
  y: number,
  bend: ElbowBend = "out",
  extra: { wrist?: number; behind?: boolean } = {},
): ArmPose {
  const pose = solveArmIK(side, { x, y }, bend, extra.wrist ?? 0);
  return extra.behind ? { ...pose, behindTorso: true } : pose;
}

/**
 * Forward kinematics for a fixed-length 2-segment SVG arm.
 * In SVG (+X right, +Y down), rotating (0, L) clockwise by +deg yields:
 *   dx = -L * sin(deg), dy = +L * cos(deg).
 */
export function computeArmJoints(
  side: "left" | "right",
  arm: ArmPose,
): {
  shoulder: { x: number; y: number };
  elbow: { x: number; y: number };
  pawTip: { x: number; y: number };
  upperLength: number;
  forearmLength: number;
  totalReach: number;
} {
  const shoulder = shoulderOf(side);
  const r1 = (arm.shoulderDeg * Math.PI) / 180;
  const r2 = ((arm.shoulderDeg + arm.elbowDeg) * Math.PI) / 180;

  const elbow = {
    x: shoulder.x - ANATOMY.upperArmLength * Math.sin(r1),
    y: shoulder.y + ANATOMY.upperArmLength * Math.cos(r1),
  };

  const pawTip = {
    x: elbow.x - ANATOMY.forearmLength * Math.sin(r2),
    y: elbow.y + ANATOMY.forearmLength * Math.cos(r2),
  };

  const upperLength = Math.hypot(elbow.x - shoulder.x, elbow.y - shoulder.y);
  const forearmLength = Math.hypot(pawTip.x - elbow.x, pawTip.y - elbow.y);
  const totalReach = Math.hypot(pawTip.x - shoulder.x, pawTip.y - shoulder.y);

  return { shoulder, elbow, pawTip, upperLength, forearmLength, totalReach };
}

/** Waypoints at the flanks, outside the torso silhouette, used to switch arm layers invisibly. */
export const ARM_SIDE_WAYPOINT = {
  left: arm("left", 99, 226, "out"),
  right: arm("right", 221, 226, "out"),
} as const;

/** Paw targets used by the paper choreography (chest meeting point and tuck behind the hip). */
export const PAPER_PAW_TARGETS = {
  rightChest: { x: 170, y: 219 },
  leftChest: { x: 146, y: 221 },
  rightHip: { x: 206, y: 232 },
} as const;

const REST_LEFT = arm("left", 131, 231, "out", { wrist: 4 });
const REST_RIGHT = arm("right", 189, 231, "out", { wrist: -4 });

const NEUTRAL_BROWS = { leftY: 0, leftRot: 0, rightY: 0, rightRot: 0 };

/**
 * Handcrafted pose-to-pose key poses for every Buddy state.
 * All arm poses are solved from paw targets; all body scales stay within [0.95, 1.05].
 */
export const BUDDY_POSES: Record<BuddyState, BuddyPose> = {
  hidden: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    head: { x: 0, y: 0, rotate: 0 },
    leftArm: REST_LEFT,
    rightArm: REST_RIGHT,
    brows: NEUTRAL_BROWS,
    pupils: { x: 0, y: 0, scale: 1 },
    paper: HIDDEN_PAPER,
    tail: 0,
  },

  idle: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    head: { x: 0, y: 0, rotate: 0 },
    leftArm: REST_LEFT,
    rightArm: REST_RIGHT,
    brows: NEUTRAL_BROWS,
    pupils: { x: 0, y: 0, scale: 1 },
    paper: HIDDEN_PAPER,
    tail: 0,
  },

  flying_in: {
    body: { x: 0, y: -4, rotate: -6, scaleX: 0.97, scaleY: 1.03 },
    head: { x: 0, y: -1, rotate: 4 },
    leftArm: arm("left", 97, 205, "down"),
    rightArm: arm("right", 223, 205, "down"),
    brows: { leftY: -2, leftRot: -4, rightY: -2, rightRot: 4 },
    pupils: { x: 2, y: -1, scale: 1 },
    paper: HIDDEN_PAPER,
    tail: 8,
    ears: { left: 10, right: 10 },
  },

  flying_out: {
    body: { x: 0, y: -6, rotate: 7, scaleX: 0.97, scaleY: 1.03 },
    head: { x: 0, y: -1, rotate: -4 },
    leftArm: arm("left", 101, 184, "out"),
    rightArm: arm("right", 219, 184, "out"),
    brows: { leftY: -2, leftRot: -4, rightY: -2, rightRot: 4 },
    pupils: { x: -2, y: -1, scale: 1 },
    paper: HIDDEN_PAPER,
    tail: 8,
    ears: { left: 10, right: 10 },
  },

  peeking: {
    body: { x: 0, y: 1, rotate: -5, scaleX: 1, scaleY: 1 },
    head: { x: -2, y: 0, rotate: -4 },
    leftArm: arm("left", 108, 191, "out"),
    rightArm: REST_RIGHT,
    brows: { leftY: -1, leftRot: 0, rightY: -2, rightRot: 4 },
    pupils: { x: -3, y: -1, scale: 1 },
    paper: HIDDEN_PAPER,
    tail: -4,
  },

  waving: {
    body: { x: 0, y: -2, rotate: -2, scaleX: 0.99, scaleY: 1.01 },
    head: { x: 0, y: -1, rotate: 5 },
    leftArm: REST_LEFT,
    // Paw raised beside the cheek, outside the head silhouette; waves from the elbow.
    rightArm: arm("right", 222, 184, "out", { wrist: -8 }),
    brows: { leftY: -2, leftRot: -4, rightY: -2, rightRot: 4 },
    pupils: { x: 1, y: -1, scale: 1 },
    paper: HIDDEN_PAPER,
    tail: -3,
  },

  pointing: {
    body: { x: -3, y: -1, rotate: -3, scaleX: 1, scaleY: 1 },
    head: { x: -1, y: 0, rotate: -4 },
    leftArm: arm("left", 91, 198, "down"),
    rightArm: REST_RIGHT,
    brows: { leftY: -2, leftRot: -4, rightY: 0, rightRot: 2 },
    pupils: { x: -4, y: -1, scale: 1 },
    paper: HIDDEN_PAPER,
    tail: -2,
  },

  curious: {
    body: { x: 0, y: -1, rotate: 2, scaleX: 1, scaleY: 1 },
    head: { x: 1, y: -1, rotate: 8 },
    leftArm: REST_LEFT,
    // Paw resting thoughtfully under the chin.
    rightArm: arm("right", 177, 197, "down", { wrist: 10 }),
    brows: { leftY: 0, leftRot: 2, rightY: -4, rightRot: -6 },
    pupils: { x: 3, y: -2, scale: 1.03 },
    paper: HIDDEN_PAPER,
    tail: -6,
  },

  // --- Paper-reading sequence (runs while the coach request is in flight) ---
  // 1. Right paw reaches behind the hip and takes the folded note.
  reaching_paper: {
    body: { x: -2, y: 1, rotate: -5, scaleX: 1.01, scaleY: 0.99 },
    head: { x: 1, y: 1, rotate: 6 },
    leftArm: arm("left", 128, 232, "out"),
    rightArm: arm("right", PAPER_PAW_TARGETS.rightHip.x, PAPER_PAW_TARGETS.rightHip.y, "out", {
      wrist: 10,
      behind: true,
    }),
    brows: { leftY: -1, leftRot: 2, rightY: -2, rightRot: -4 },
    pupils: { x: 3.5, y: 2.5, scale: 0.96 },
    paper: {
      visible: true,
      grip: 0,
      open: 0,
      scale: 0.62,
      opacity: 1,
      behindTorso: true,
    },
    tail: 4,
  },

  // 2. Note brought to the chest and opened between both paws.
  unfolding_paper: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    head: { x: 0, y: 2, rotate: -1 },
    leftArm: arm("left", 134, 217, "out"),
    rightArm: arm("right", 186, 217, "out"),
    brows: { leftY: -1, leftRot: 3, rightY: -1, rightRot: -3 },
    pupils: { x: 0, y: 4, scale: 0.95 },
    paper: {
      visible: true,
      grip: 1,
      open: 1,
      scale: 1,
      opacity: 1,
      behindTorso: false,
    },
    tail: 0,
  },

  // 3. Note held close to the chest while the eyes scan line by line.
  reading_paper: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    head: { x: 0, y: 3, rotate: 0 },
    leftArm: arm("left", 134, 215, "out"),
    rightArm: arm("right", 186, 215, "out"),
    brows: { leftY: 1, leftRot: 4, rightY: 1, rightRot: -4 },
    pupils: { x: 0, y: 4.5, scale: 0.94 },
    paper: {
      visible: true,
      grip: 1,
      open: 1,
      scale: 1,
      opacity: 1,
      behindTorso: false,
    },
    tail: 0,
  },

  // 4. Note folded shut and tucked back behind the hip before Buddy answers.
  folding_paper: {
    body: { x: -1, y: 1, rotate: -3, scaleX: 1.01, scaleY: 0.99 },
    head: { x: 0, y: 1, rotate: 2 },
    leftArm: REST_LEFT,
    rightArm: arm("right", PAPER_PAW_TARGETS.rightHip.x, PAPER_PAW_TARGETS.rightHip.y, "out", {
      wrist: 6,
      behind: true,
    }),
    brows: NEUTRAL_BROWS,
    pupils: { x: 2, y: 2, scale: 1 },
    paper: {
      visible: true,
      grip: 0,
      open: 0,
      scale: 0.62,
      opacity: 0,
      behindTorso: true,
    },
    tail: 2,
  },

  talking: {
    body: { x: 0, y: -1, rotate: 0, scaleX: 0.995, scaleY: 1.005 },
    head: { x: 0, y: -0.5, rotate: 1.5 },
    // One paw lifted in a small explaining gesture.
    leftArm: arm("left", 139, 214, "out", { wrist: 6 }),
    rightArm: REST_RIGHT,
    brows: { leftY: -1, leftRot: -2, rightY: -1, rightRot: 2 },
    pupils: { x: 0, y: 0, scale: 1 },
    paper: HIDDEN_PAPER,
    tail: -2,
  },

  happy: {
    body: { x: 0, y: -4, rotate: 0, scaleX: 0.97, scaleY: 1.03 },
    head: { x: 0, y: -2, rotate: 2 },
    leftArm: arm("left", 104, 179, "out"),
    rightArm: arm("right", 216, 179, "out"),
    brows: { leftY: -3, leftRot: -5, rightY: -3, rightRot: 5 },
    pupils: { x: 0, y: -1, scale: 1.04 },
    paper: HIDDEN_PAPER,
    tail: -6,
  },

  confused: {
    body: { x: 0, y: 0, rotate: -3, scaleX: 1, scaleY: 1 },
    head: { x: -1, y: 0, rotate: -8 },
    leftArm: REST_LEFT,
    // Paw lifted to the cheek, never stretched across the head.
    rightArm: arm("right", 214, 183, "out", { wrist: -12 }),
    brows: { leftY: -4, leftRot: -6, rightY: 2, rightRot: 7 },
    pupils: { x: -2, y: -2.5, scale: 0.92 },
    paper: HIDDEN_PAPER,
    tail: 3,
  },

  surprised: {
    body: { x: 0, y: -4, rotate: 0, scaleX: 0.96, scaleY: 1.04 },
    head: { x: 0, y: -2, rotate: 0 },
    leftArm: arm("left", 106, 187, "out"),
    rightArm: arm("right", 214, 187, "out"),
    brows: { leftY: -6, leftRot: -8, rightY: -6, rightRot: 8 },
    pupils: { x: 0, y: -1, scale: 0.66 },
    paper: HIDDEN_PAPER,
    tail: -8,
  },

  nervous: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 0.99, scaleY: 1.01 },
    head: { x: 0, y: 1, rotate: -2 },
    leftArm: arm("left", 146, 218, "out"),
    rightArm: arm("right", 174, 218, "out"),
    brows: { leftY: -4, leftRot: -9, rightY: -4, rightRot: 9 },
    pupils: { x: -3, y: 0, scale: 0.6 },
    paper: HIDDEN_PAPER,
    tail: 6,
  },

  // --- Scared & nav-bar Easter egg poses ---
  scared_freeze: {
    body: { x: 0, y: 2, rotate: 0, scaleX: 1.02, scaleY: 0.98 },
    head: { x: 0, y: 1, rotate: 0 },
    // Paws pulled tight to the chest.
    leftArm: arm("left", 143, 207, "down"),
    rightArm: arm("right", 177, 207, "down"),
    brows: { leftY: -6, leftRot: -12, rightY: -6, rightRot: 12 },
    pupils: { x: 0, y: 0, scale: 0.52 },
    paper: HIDDEN_PAPER,
    tail: 2,
  },

  jumping_to_nav: {
    body: { x: 0, y: -4, rotate: -6, scaleX: 0.96, scaleY: 1.04 },
    head: { x: 0, y: -2, rotate: 4 },
    leftArm: arm("left", 112, 178, "out"),
    rightArm: arm("right", 208, 178, "out"),
    brows: { leftY: -5, leftRot: -10, rightY: -5, rightRot: 10 },
    pupils: { x: -2, y: -3, scale: 0.56 },
    paper: HIDDEN_PAPER,
    tail: 8,
    ears: { left: 18, right: 18 },
  },

  grabbing_nav: {
    body: { x: 2, y: 1, rotate: 5, scaleX: 1.02, scaleY: 0.98 },
    head: { x: 1, y: 1, rotate: -3 },
    // Both paws reach down-left to grip the edge of the bar.
    leftArm: arm("left", 101, 229, "out"),
    rightArm: arm("right", 179, 231, "out"),
    brows: { leftY: -4, leftRot: -10, rightY: -4, rightRot: 10 },
    pupils: { x: -4, y: 1, scale: 0.56 },
    paper: HIDDEN_PAPER,
    tail: 8,
  },

  dragging_nav: {
    body: { x: 3, y: 2, rotate: 9, scaleX: 1.03, scaleY: 0.97 },
    head: { x: 2, y: 1, rotate: -6 },
    // Leaning back with both short arms braced on the bar.
    leftArm: arm("left", 97, 224, "out"),
    rightArm: arm("right", 175, 227, "out"),
    brows: { leftY: -3, leftRot: -12, rightY: -3, rightRot: 12 },
    pupils: { x: -4.5, y: 0.5, scale: 0.56 },
    paper: HIDDEN_PAPER,
    tail: 10,
  },

  returning_from_nav: {
    body: { x: 0, y: -3, rotate: 5, scaleX: 0.97, scaleY: 1.03 },
    head: { x: 0, y: -1, rotate: -3 },
    leftArm: arm("left", 101, 189, "out"),
    rightArm: arm("right", 219, 189, "out"),
    brows: { leftY: -1, leftRot: -3, rightY: -1, rightRot: 3 },
    pupils: { x: 0, y: 2, scale: 0.96 },
    paper: HIDDEN_PAPER,
    tail: 6,
    ears: { left: 12, right: 12 },
  },

  // Backward-compatible legacy states (clean anatomical poses)
  pulling_video: {
    body: { x: -2, y: 1, rotate: -5, scaleX: 1.01, scaleY: 0.99 },
    head: { x: 1, y: 1, rotate: 4 },
    leftArm: arm("left", 128, 232, "out"),
    rightArm: arm("right", PAPER_PAW_TARGETS.rightHip.x, PAPER_PAW_TARGETS.rightHip.y, "out", {
      behind: true,
    }),
    brows: { leftY: -5, leftRot: -10, rightY: -5, rightRot: 10 },
    pupils: { x: 3, y: 1, scale: 0.56 },
    paper: HIDDEN_PAPER,
    tail: 8,
  },

  throwing_video: {
    body: { x: 2, y: -2, rotate: 6, scaleX: 0.98, scaleY: 1.02 },
    head: { x: 1, y: -1, rotate: -3 },
    leftArm: arm("left", 126, 230, "out"),
    rightArm: arm("right", 222, 181, "out"),
    brows: { leftY: -5, leftRot: -10, rightY: -5, rightRot: 10 },
    pupils: { x: -2, y: -2, scale: 0.56 },
    paper: HIDDEN_PAPER,
    tail: 8,
  },

  embarrassed_hide: {
    body: { x: 0, y: 6, rotate: -3, scaleX: 1.03, scaleY: 0.97 },
    head: { x: 0, y: 7, rotate: -5 },
    // Paws pressed to the cheeks while the head ducks between them.
    leftArm: arm("left", 121, 177, "out"),
    rightArm: arm("right", 199, 177, "out"),
    brows: { leftY: 1, leftRot: -8, rightY: 1, rightRot: 8 },
    pupils: { x: 0, y: 1, scale: 0.9 },
    paper: HIDDEN_PAPER,
    tail: -8,
  },

  peeking_relieved: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    head: { x: 0, y: 0, rotate: 3 },
    leftArm: REST_LEFT,
    // "Phew" — paw pressed to the chest.
    rightArm: arm("right", 177, 213, "down", { wrist: 8 }),
    brows: { leftY: -1, leftRot: -4, rightY: -1, rightRot: 4 },
    pupils: { x: 0, y: 0, scale: 1 },
    paper: HIDDEN_PAPER,
    tail: 2,
  },

  sleeping: {
    body: { x: 0, y: 2, rotate: 2, scaleX: 1.02, scaleY: 0.98 },
    head: { x: 1, y: 4, rotate: 7 },
    leftArm: arm("left", 141, 227, "out"),
    rightArm: arm("right", 179, 227, "out"),
    brows: { leftY: 2, leftRot: 2, rightY: 2, rightRot: -2 },
    pupils: { x: 0, y: 2, scale: 1 },
    paper: HIDDEN_PAPER,
    tail: 14,
  },
};

/** Returns a pose with directional pointing resolved for left, right, up or down. */
export function resolveBuddyPose(
  state: BuddyState,
  pointDirection: PointDirection = "left",
): BuddyPose {
  const base = BUDDY_POSES[state] ?? BUDDY_POSES.idle;
  if (state !== "pointing") return base;

  if (pointDirection === "right") {
    return {
      ...base,
      body: { ...base.body, x: 3, rotate: 3 },
      head: { ...base.head, x: 1, rotate: 4 },
      leftArm: REST_LEFT,
      rightArm: arm("right", 229, 198, "down"),
      pupils: { x: 4, y: -1, scale: 1 },
    };
  }
  if (pointDirection === "up") {
    return {
      ...base,
      body: { ...base.body, x: 0, y: -2, rotate: 0 },
      head: { ...base.head, x: 0, y: -2, rotate: 0 },
      leftArm: REST_LEFT,
      rightArm: arm("right", 209, 174, "out"),
      pupils: { x: 0, y: -4, scale: 1 },
    };
  }
  if (pointDirection === "down") {
    return {
      ...base,
      body: { ...base.body, x: 0, y: 1, rotate: 0 },
      head: { ...base.head, x: 0, y: 2, rotate: -2 },
      leftArm: REST_LEFT,
      rightArm: arm("right", 222, 228, "out"),
      pupils: { x: 3, y: 4, scale: 1 },
    };
  }
  return base;
}

/** Expression faces: brows, lids, pupils, ears, blush and tail energy for each emotion. */
export const EXPRESSION_FACES: Record<BuddyExpression, FacePose> = {
  normal: {
    brows: NEUTRAL_BROWS,
    eyeOpen: 1,
    closedStyle: "happy",
    eyeWide: 0,
    pupilScale: 1,
    ears: { left: 0, right: 0 },
    blush: 0.7,
    wag: 0.3,
  },
  happy: {
    brows: { leftY: -3, leftRot: -5, rightY: -3, rightRot: 5 },
    eyeOpen: 0,
    closedStyle: "happy",
    eyeWide: 0,
    pupilScale: 1.04,
    ears: { left: -4, right: -4 },
    blush: 0.95,
    wag: 1,
  },
  relieved: {
    brows: { leftY: -1, leftRot: -4, rightY: -1, rightRot: 4 },
    eyeOpen: 0,
    closedStyle: "happy",
    eyeWide: 0,
    pupilScale: 1,
    ears: { left: 5, right: 5 },
    blush: 0.85,
    wag: 0.5,
  },
  curious: {
    brows: { leftY: 0, leftRot: 2, rightY: -4, rightRot: -6 },
    eyeOpen: 1,
    closedStyle: "happy",
    eyeWide: 0.25,
    pupilScale: 1.04,
    ears: { left: -7, right: -5 },
    blush: 0.7,
    wag: 0.45,
  },
  thinking: {
    brows: { leftY: 1, leftRot: 4, rightY: 1, rightRot: -4 },
    eyeOpen: 0.8,
    closedStyle: "happy",
    eyeWide: 0,
    pupilScale: 0.95,
    ears: { left: -3, right: -3 },
    blush: 0.65,
    wag: 0.15,
  },
  confused: {
    brows: { leftY: -4, leftRot: -6, rightY: 2, rightRot: 7 },
    eyeOpen: 0.92,
    closedStyle: "happy",
    eyeWide: 0.1,
    pupilScale: 0.92,
    ears: { left: -5, right: 14 },
    blush: 0.7,
    wag: 0.1,
  },
  surprised: {
    brows: { leftY: -6, leftRot: -8, rightY: -6, rightRot: 8 },
    eyeOpen: 1,
    closedStyle: "happy",
    eyeWide: 1,
    pupilScale: 0.66,
    ears: { left: -9, right: -9 },
    blush: 0.6,
    wag: 0,
  },
  nervous: {
    brows: { leftY: -4, leftRot: -9, rightY: -4, rightRot: 9 },
    eyeOpen: 1,
    closedStyle: "squeeze",
    eyeWide: 0.55,
    pupilScale: 0.6,
    ears: { left: 15, right: 15 },
    blush: 0.85,
    wag: 0,
  },
  scared: {
    brows: { leftY: -6, leftRot: -12, rightY: -6, rightRot: 12 },
    eyeOpen: 1,
    closedStyle: "squeeze",
    eyeWide: 1,
    pupilScale: 0.52,
    ears: { left: 24, right: 24 },
    blush: 0.55,
    wag: 0,
  },
  embarrassed: {
    brows: { leftY: 1, leftRot: -8, rightY: 1, rightRot: 8 },
    eyeOpen: 0,
    closedStyle: "squeeze",
    eyeWide: 0,
    pupilScale: 0.9,
    ears: { left: 10, right: 10 },
    blush: 1,
    wag: 0,
  },
  sleeping: {
    brows: { leftY: 2, leftRot: 2, rightY: 2, rightRot: -2 },
    eyeOpen: 0,
    closedStyle: "sleep",
    eyeWide: 0,
    pupilScale: 1,
    ears: { left: 12, right: 12 },
    blush: 0.6,
    wag: 0,
  },
};

/**
 * Combines a state pose with an expression face. A state keeps its own authored brows and
 * pupil size while showing its native expression; other expressions use the expression face.
 */
export function resolveFace(
  state: BuddyState,
  expression: BuddyExpression,
  nativeExpression: BuddyExpression,
  pose: BuddyPose,
): FacePose {
  const face = EXPRESSION_FACES[expression] ?? EXPRESSION_FACES.normal;
  const native = expression === nativeExpression;
  let eyeOpen = face.eyeOpen;
  let closedStyle = face.closedStyle;
  if (state === "sleeping") {
    eyeOpen = 0;
    closedStyle = "sleep";
  } else if (state === "embarrassed_hide") {
    eyeOpen = 0;
    closedStyle = "squeeze";
  } else if (state === "reading_paper" || state === "unfolding_paper") {
    // Reading needs open eyes even when the reply mood is happy.
    eyeOpen = Math.max(0.78, Math.min(eyeOpen === 0 ? 0.82 : eyeOpen, 0.86));
  }
  return {
    ...face,
    brows: native ? pose.brows : face.brows,
    pupilScale: native ? pose.pupils.scale : face.pupilScale,
    ears: pose.ears ?? face.ears,
    eyeOpen,
    closedStyle,
  };
}
