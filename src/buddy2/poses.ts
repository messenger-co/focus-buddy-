/**
 * Buddy 2.0 — Authoritative Character Pose & Fixed-Length Kinematics Library.
 *
 * Guarantees anatomical integrity across every animation state:
 * - Fixed-length 2-segment arms (shoulder -> elbow -> paw tip): ZERO limb stretching.
 * - Volume-preserving subtle squash & stretch capped strictly inside [0.95, 1.05].
 * - Handcrafted key poses for body, head, eyebrows, pupils, arms, and physical paper prop.
 * - Mathematically verifiable hand-to-paper attachment via forward kinematics.
 */

import type { BuddyState, PointDirection } from "./stateMachine";

export const ANATOMY = {
  bodyPivot: { x: 160, y: 254 },
  headPivot: { x: 160, y: 182 },
  leftShoulder: { x: 118, y: 204 },
  rightShoulder: { x: 202, y: 204 },
  upperArmLength: 14,
  forearmLength: 15,
  totalArmLength: 29,
  minScale: 0.95,
  maxScale: 1.05,
  paperCenter: { x: 160, y: 214 },
  paperHalfWidth: 30, // Paper spans x: 130..190 when unfolded
} as const;

export interface ArmPose {
  /** Rotation in degrees at shoulder pivot (0 = hanging straight down). */
  shoulderDeg: number;
  /** Relative bend in degrees at elbow pivot. */
  elbowDeg: number;
  /** Subtle wrist rotation in degrees. */
  wristDeg: number;
  /** Renders arm behind torso when reaching behind back. */
  behindTorso?: boolean;
}

export interface PaperPose {
  visible: boolean;
  x: number;
  y: number;
  rotate: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  /** Renders behind torso edge during initial reach behind back. */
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
}

const HIDDEN_PAPER: PaperPose = {
  visible: false,
  x: 34,
  y: 12,
  rotate: 12,
  scaleX: 0.34,
  scaleY: 0.72,
  opacity: 0,
  behindTorso: true,
};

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
  const shoulder =
    side === "left" ? ANATOMY.leftShoulder : ANATOMY.rightShoulder;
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

/**
 * Handcrafted pose-to-pose keyframes for every Buddy state.
 * All arm poses use fixed-length segments; all body scales stay within [0.95, 1.05].
 */
export const BUDDY_POSES: Record<BuddyState, BuddyPose> = {
  hidden: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    head: { x: 0, y: 0, rotate: 0 },
    leftArm: { shoulderDeg: 14, elbowDeg: -10, wristDeg: 0 },
    rightArm: { shoulderDeg: -14, elbowDeg: 10, wristDeg: 0 },
    brows: { leftY: 0, leftRot: 0, rightY: 0, rightRot: 0 },
    pupils: { x: 0, y: 0, scale: 1 },
    paper: HIDDEN_PAPER,
  },

  idle: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    head: { x: 0, y: 0, rotate: 0 },
    leftArm: { shoulderDeg: 16, elbowDeg: -12, wristDeg: 4 },
    rightArm: { shoulderDeg: -16, elbowDeg: 12, wristDeg: -4 },
    brows: { leftY: 0, leftRot: 0, rightY: 0, rightRot: 0 },
    pupils: { x: 0, y: 0, scale: 1 },
    paper: HIDDEN_PAPER,
  },

  flying_in: {
    body: { x: 0, y: -4, rotate: -6, scaleX: 0.97, scaleY: 1.03 },
    head: { x: 0, y: -1, rotate: 4 },
    leftArm: { shoulderDeg: 46, elbowDeg: -18, wristDeg: -8 },
    rightArm: { shoulderDeg: -46, elbowDeg: 18, wristDeg: 8 },
    brows: { leftY: -2, leftRot: -4, rightY: -2, rightRot: 4 },
    pupils: { x: 2, y: -1, scale: 1 },
    paper: HIDDEN_PAPER,
  },

  flying_out: {
    body: { x: 0, y: -6, rotate: 7, scaleX: 0.97, scaleY: 1.03 },
    head: { x: 0, y: -1, rotate: -4 },
    leftArm: { shoulderDeg: 52, elbowDeg: -16, wristDeg: -6 },
    rightArm: { shoulderDeg: -52, elbowDeg: 16, wristDeg: 6 },
    brows: { leftY: -2, leftRot: -4, rightY: -2, rightRot: 4 },
    pupils: { x: -2, y: -1, scale: 1 },
    paper: HIDDEN_PAPER,
  },

  peeking: {
    body: { x: 0, y: 1, rotate: -5, scaleX: 1, scaleY: 1 },
    head: { x: -2, y: 0, rotate: -4 },
    leftArm: { shoulderDeg: 24, elbowDeg: -26, wristDeg: 0 },
    rightArm: { shoulderDeg: -12, elbowDeg: 14, wristDeg: 0 },
    brows: { leftY: -1, leftRot: 0, rightY: -2, rightRot: 4 },
    pupils: { x: -3, y: -1, scale: 1 },
    paper: HIDDEN_PAPER,
  },

  waving: {
    body: { x: 0, y: -2, rotate: -2, scaleX: 0.99, scaleY: 1.01 },
    head: { x: 0, y: -1, rotate: 5 },
    leftArm: { shoulderDeg: 18, elbowDeg: -14, wristDeg: 0 },
    // Short arm raised cleanly beside cheek — waves from elbow!
    rightArm: { shoulderDeg: -122, elbowDeg: -28, wristDeg: -8 },
    brows: { leftY: -2, leftRot: -4, rightY: -2, rightRot: 4 },
    pupils: { x: 1, y: -1, scale: 1 },
    paper: HIDDEN_PAPER,
  },

  pointing: {
    body: { x: -3, y: -1, rotate: -3, scaleX: 1, scaleY: 1 },
    head: { x: -1, y: 0, rotate: -4 },
    leftArm: { shoulderDeg: 78, elbowDeg: -12, wristDeg: 0 },
    rightArm: { shoulderDeg: -14, elbowDeg: 16, wristDeg: 0 },
    brows: { leftY: -2, leftRot: -4, rightY: 0, rightRot: 2 },
    pupils: { x: -4, y: -1, scale: 1 },
    paper: HIDDEN_PAPER,
  },

  curious: {
    body: { x: 0, y: -1, rotate: 2, scaleX: 1, scaleY: 1 },
    head: { x: 1, y: -1, rotate: 8 },
    leftArm: { shoulderDeg: 12, elbowDeg: -14, wristDeg: 0 },
    // Short right paw gently near chin
    rightArm: { shoulderDeg: 32, elbowDeg: 86, wristDeg: 8 },
    brows: { leftY: 0, leftRot: 2, rightY: -4, rightRot: -6 },
    pupils: { x: 3, y: -2, scale: 1.03 },
    paper: HIDDEN_PAPER,
  },

  // --- Handcrafted 4-step Paper-Reading Sequence ---
  // 1. Reach behind hip with short right arm; folded paper peeks at right paw
  reaching_paper: {
    body: { x: -2, y: 1, rotate: -5, scaleX: 1.01, scaleY: 0.99 },
    head: { x: 1, y: 1, rotate: 6 },
    leftArm: { shoulderDeg: 20, elbowDeg: -18, wristDeg: 0 },
    rightArm: {
      shoulderDeg: -38,
      elbowDeg: 26,
      wristDeg: 10,
      behindTorso: true,
    },
    brows: { leftY: -1, leftRot: 2, rightY: -2, rightRot: -4 },
    pupils: { x: 3.5, y: 2.5, scale: 0.96 },
    paper: {
      visible: true,
      x: 46,
      y: 12,
      rotate: 16,
      scaleX: 0.34,
      scaleY: 0.72,
      opacity: 0.96,
      behindTorso: true,
    },
  },

  // 2. Bring paper forward & unfold cleanly between both short paws
  unfolding_paper: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    head: { x: 0, y: 2, rotate: -1 },
    // Left paw grips x ≈ 134, y ≈ 218; Right paw grips x ≈ 186, y ≈ 218
    leftArm: { shoulderDeg: -22, elbowDeg: -56, wristDeg: 10 },
    rightArm: { shoulderDeg: 22, elbowDeg: 56, wristDeg: -10 },
    brows: { leftY: -1, leftRot: 3, rightY: -1, rightRot: -3 },
    pupils: { x: 0, y: 4, scale: 0.95 },
    paper: {
      visible: true,
      x: 0,
      y: 0,
      rotate: 0,
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
      behindTorso: false,
    },
  },

  // 3. Hold unfolded paper close at chest while eyes scan left-to-right
  reading_paper: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    head: { x: 0, y: 3, rotate: 0 },
    leftArm: { shoulderDeg: -24, elbowDeg: -58, wristDeg: 12 },
    rightArm: { shoulderDeg: 24, elbowDeg: 58, wristDeg: -12 },
    brows: { leftY: 1, leftRot: 4, rightY: 1, rightRot: -4 },
    pupils: { x: -3.5, y: 4.5, scale: 0.94 },
    paper: {
      visible: true,
      x: 0,
      y: 0,
      rotate: 0,
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
      behindTorso: false,
    },
  },

  // 4. Fold paper smoothly & tuck away with right paw
  folding_paper: {
    body: { x: -1, y: 1, rotate: -3, scaleX: 1.01, scaleY: 0.99 },
    head: { x: 0, y: 1, rotate: 2 },
    leftArm: { shoulderDeg: 8, elbowDeg: -22, wristDeg: 4 },
    rightArm: { shoulderDeg: -18, elbowDeg: 32, wristDeg: -6 },
    brows: { leftY: 0, leftRot: 0, rightY: 0, rightRot: 0 },
    pupils: { x: 2, y: 2, scale: 1 },
    paper: {
      visible: true,
      x: 34,
      y: 12,
      rotate: 12,
      scaleX: 0.34,
      scaleY: 0.72,
      opacity: 0.35,
      behindTorso: false,
    },
  },

  talking: {
    body: { x: 0, y: -1, rotate: 0, scaleX: 0.995, scaleY: 1.005 },
    head: { x: 0, y: -0.5, rotate: 1.5 },
    leftArm: { shoulderDeg: 24, elbowDeg: -34, wristDeg: 6 },
    rightArm: { shoulderDeg: -28, elbowDeg: 38, wristDeg: -6 },
    brows: { leftY: -1, leftRot: -2, rightY: -1, rightRot: 2 },
    pupils: { x: 0, y: 0, scale: 1 },
    paper: HIDDEN_PAPER,
  },

  happy: {
    body: { x: 0, y: -4, rotate: 0, scaleX: 0.97, scaleY: 1.03 },
    head: { x: 0, y: -2, rotate: 2 },
    leftArm: { shoulderDeg: 132, elbowDeg: 18, wristDeg: 6 },
    rightArm: { shoulderDeg: -132, elbowDeg: -18, wristDeg: -6 },
    brows: { leftY: -3, leftRot: -5, rightY: -3, rightRot: 5 },
    pupils: { x: 0, y: -1, scale: 1.04 },
    paper: HIDDEN_PAPER,
  },

  confused: {
    body: { x: 0, y: 0, rotate: -3, scaleX: 1, scaleY: 1 },
    head: { x: -1, y: 0, rotate: -8 },
    leftArm: { shoulderDeg: 16, elbowDeg: -16, wristDeg: 0 },
    // Short right paw lifted gently toward cheek/ear — NO stretchy arm across head!
    rightArm: { shoulderDeg: -120, elbowDeg: -50, wristDeg: -12 },
    brows: { leftY: -4, leftRot: -6, rightY: 2, rightRot: 7 },
    pupils: { x: -2, y: -2.5, scale: 0.92 },
    paper: HIDDEN_PAPER,
  },

  surprised: {
    body: { x: 0, y: -4, rotate: 0, scaleX: 0.96, scaleY: 1.04 },
    head: { x: 0, y: -2, rotate: 0 },
    leftArm: { shoulderDeg: 86, elbowDeg: 46, wristDeg: 8 },
    rightArm: { shoulderDeg: -86, elbowDeg: -46, wristDeg: -8 },
    brows: { leftY: -6, leftRot: -8, rightY: -6, rightRot: 8 },
    pupils: { x: 0, y: -1, scale: 0.66 },
    paper: HIDDEN_PAPER,
  },

  nervous: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 0.99, scaleY: 1.01 },
    head: { x: 0, y: 1, rotate: -2 },
    leftArm: { shoulderDeg: -14, elbowDeg: -48, wristDeg: 8 },
    rightArm: { shoulderDeg: 14, elbowDeg: 48, wristDeg: -8 },
    brows: { leftY: -4, leftRot: 9, rightY: -4, rightRot: -9 },
    pupils: { x: -3, y: 0, scale: 0.62 },
    paper: HIDDEN_PAPER,
  },

  // --- Handcrafted Scared & Nav-Bar Drag Easter Egg Poses ---
  scared_freeze: {
    body: { x: 0, y: -3, rotate: 0, scaleX: 0.97, scaleY: 1.03 },
    head: { x: 0, y: -1, rotate: 0 },
    // Short tense paws held tight & close to chest — NO distorted limbs!
    leftArm: { shoulderDeg: -34, elbowDeg: -82, wristDeg: 12 },
    rightArm: { shoulderDeg: 34, elbowDeg: 82, wristDeg: -12 },
    brows: { leftY: -6, leftRot: 12, rightY: -6, rightRot: -12 },
    pupils: { x: 0, y: 0, scale: 0.54 },
    paper: HIDDEN_PAPER,
  },

  jumping_to_nav: {
    body: { x: 0, y: -4, rotate: -6, scaleX: 0.96, scaleY: 1.04 },
    head: { x: 0, y: -2, rotate: 4 },
    leftArm: { shoulderDeg: 58, elbowDeg: -20, wristDeg: -8 },
    rightArm: { shoulderDeg: -58, elbowDeg: 20, wristDeg: 8 },
    brows: { leftY: -5, leftRot: 10, rightY: -5, rightRot: -10 },
    pupils: { x: -2, y: -3, scale: 0.58 },
    paper: HIDDEN_PAPER,
  },

  grabbing_nav: {
    body: { x: 2, y: 1, rotate: 5, scaleX: 1.02, scaleY: 0.98 },
    head: { x: 1, y: 1, rotate: -3 },
    // Both short paws reach left-forward firmly gripping the nav bar edge
    leftArm: { shoulderDeg: 82, elbowDeg: -12, wristDeg: 8 },
    rightArm: { shoulderDeg: 52, elbowDeg: 18, wristDeg: 6 },
    brows: { leftY: -4, leftRot: 10, rightY: -4, rightRot: -10 },
    pupils: { x: -4, y: 1, scale: 0.58 },
    paper: HIDDEN_PAPER,
  },

  dragging_nav: {
    body: { x: 3, y: 2, rotate: 8, scaleX: 1.03, scaleY: 0.97 },
    head: { x: 2, y: 1, rotate: -6 },
    // Pulling firmly right/back while short arms hold the nav bar handle!
    leftArm: { shoulderDeg: 92, elbowDeg: -8, wristDeg: 6 },
    rightArm: { shoulderDeg: 64, elbowDeg: 14, wristDeg: 6 },
    brows: { leftY: -3, leftRot: 12, rightY: -3, rightRot: -12 },
    pupils: { x: -4.5, y: 0.5, scale: 0.58 },
    paper: HIDDEN_PAPER,
  },

  returning_from_nav: {
    body: { x: 0, y: -3, rotate: 5, scaleX: 0.97, scaleY: 1.03 },
    head: { x: 0, y: -1, rotate: -3 },
    leftArm: { shoulderDeg: 44, elbowDeg: -18, wristDeg: 0 },
    rightArm: { shoulderDeg: -44, elbowDeg: 18, wristDeg: 0 },
    brows: { leftY: -1, leftRot: -3, rightY: -1, rightRot: 3 },
    pupils: { x: 0, y: 2, scale: 0.96 },
    paper: HIDDEN_PAPER,
  },

  // Backward-compatible legacy states (clean anatomical poses)
  pulling_video: {
    body: { x: -2, y: 1, rotate: -5, scaleX: 1.01, scaleY: 0.99 },
    head: { x: 1, y: 1, rotate: 4 },
    leftArm: { shoulderDeg: 22, elbowDeg: -18, wristDeg: 0 },
    rightArm: {
      shoulderDeg: -38,
      elbowDeg: 26,
      wristDeg: 8,
      behindTorso: true,
    },
    brows: { leftY: -5, leftRot: 10, rightY: -5, rightRot: -10 },
    pupils: { x: 3, y: 1, scale: 0.56 },
    paper: HIDDEN_PAPER,
  },

  throwing_video: {
    body: { x: 2, y: -2, rotate: 6, scaleX: 0.98, scaleY: 1.02 },
    head: { x: 1, y: -1, rotate: -3 },
    leftArm: { shoulderDeg: 38, elbowDeg: -22, wristDeg: 0 },
    rightArm: { shoulderDeg: -88, elbowDeg: -14, wristDeg: 0 },
    brows: { leftY: -5, leftRot: 10, rightY: -5, rightRot: -10 },
    pupils: { x: -2, y: -2, scale: 0.58 },
    paper: HIDDEN_PAPER,
  },

  embarrassed_hide: {
    body: { x: 0, y: 6, rotate: -3, scaleX: 1.03, scaleY: 0.97 },
    head: { x: 0, y: 3, rotate: -5 },
    // Short paws raised gently over cheeks
    leftArm: { shoulderDeg: 152, elbowDeg: 54, wristDeg: 10 },
    rightArm: { shoulderDeg: -152, elbowDeg: -54, wristDeg: -10 },
    brows: { leftY: 1, leftRot: 8, rightY: 1, rightRot: -8 },
    pupils: { x: 0, y: 1, scale: 0.9 },
    paper: HIDDEN_PAPER,
  },

  peeking_relieved: {
    body: { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    head: { x: 0, y: 0, rotate: 3 },
    leftArm: { shoulderDeg: 14, elbowDeg: -14, wristDeg: 0 },
    rightArm: { shoulderDeg: -14, elbowDeg: 14, wristDeg: 0 },
    brows: { leftY: -1, leftRot: -4, rightY: -1, rightRot: 4 },
    pupils: { x: 0, y: 0, scale: 1 },
    paper: HIDDEN_PAPER,
  },

  sleeping: {
    body: { x: 0, y: 2, rotate: 2, scaleX: 1.02, scaleY: 0.98 },
    head: { x: 1, y: 3, rotate: 6 },
    leftArm: { shoulderDeg: 10, elbowDeg: -22, wristDeg: 4 },
    rightArm: { shoulderDeg: -10, elbowDeg: 22, wristDeg: -4 },
    brows: { leftY: 2, leftRot: 2, rightY: 2, rightRot: -2 },
    pupils: { x: 0, y: 2, scale: 1 },
    paper: HIDDEN_PAPER,
  },
};

/** Returns a pose with directional pointing mirrored cleanly when pointing right/up/down. */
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
      leftArm: { shoulderDeg: 14, elbowDeg: -16, wristDeg: 0 },
      rightArm: { shoulderDeg: -78, elbowDeg: 12, wristDeg: 0 },
      pupils: { x: 4, y: -1, scale: 1 },
    };
  }
  if (pointDirection === "up") {
    return {
      ...base,
      body: { ...base.body, x: 0, y: -2, rotate: 0 },
      head: { ...base.head, x: 0, y: -2, rotate: 0 },
      leftArm: { shoulderDeg: 16, elbowDeg: -14, wristDeg: 0 },
      rightArm: { shoulderDeg: -132, elbowDeg: -12, wristDeg: 0 },
      pupils: { x: 0, y: -4, scale: 1 },
    };
  }
  return base;
}
