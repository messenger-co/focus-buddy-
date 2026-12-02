/**
 * Buddy 2.0 rig engine.
 *
 * A small deterministic animation engine that drives Buddy's SVG rig once per frame:
 * - Every rig parameter is a Channel that tweens from its current value, so poses never
 *   snap, and an interrupted move simply continues from wherever it is.
 * - Secondary motion (breathing, wagging, trembling, waving) is procedural: phase
 *   accumulators with eased amplitudes, so switching loops blends instead of jumping.
 * - Forelimbs are fixed-length two-bone chains. Props attach through IK: while Buddy holds
 *   the open note, both paws are solved onto the note's real edges every frame.
 * - Arms switch between the front and back layers only at flank waypoints outside the
 *   torso silhouette, so a paw never pops through the body.
 *
 * The engine has no DOM dependency; `frame()` returns plain numbers and path strings.
 */

import {
  ANATOMY,
  ARM_SIDE_WAYPOINT,
  PAPER_PAW_TARGETS,
  resolveBuddyPose,
  resolveFace,
  solveArmIK,
  solveArmIKBoth,
  type ArmPose,
  type BuddyPose,
  type ClosedEyeStyle,
} from "./poses";
import {
  STATE_DEFAULT_EXPRESSION,
  type BuddyExpression,
  type BuddyState,
  type PointDirection,
} from "./stateMachine";

export type EaseName =
  | "linear"
  | "sine"
  | "in"
  | "out"
  | "inOut"
  | "outSoft"
  | "outBack"
  | "inBack";

const BACK = 1.15;

export const EASES: Record<EaseName, (t: number) => number> = {
  linear: (t) => t,
  sine: (t) => (1 - Math.cos(Math.PI * t)) / 2,
  in: (t) => t * t * t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outSoft: (t) => 1 - Math.pow(1 - t, 4.2),
  outBack: (t) =>
    1 + (BACK + 1) * Math.pow(t - 1, 3) + BACK * Math.pow(t - 1, 2),
  inBack: (t) => (BACK + 1) * t * t * t - BACK * t * t,
};

/** Peak slope of each ease: the fastest moment relative to the average speed of a move. */
export const EASE_PEAK: Record<EaseName, number> = {
  linear: 1,
  sine: Math.PI / 2,
  in: 3,
  out: 3,
  inOut: 3,
  outSoft: 4.2,
  outBack: BACK + 3,
  inBack: BACK + 3,
};

/**
 * Fastest planned paw speed in viewBox units per ms (about 10 units per 60 Hz frame).
 * Faster sweeps read as limbs teleporting, so long arm moves get softer, longer timing.
 */
export const MAX_PAW_SPEED = 0.62;
/** Upper bound for an automatically lengthened arm move (ms). */
const MAX_ARM_MS = 640;

/**
 * Paper-reading phase lengths (ms) that the component schedules against this rig's
 * choreography: the paw reaches behind the hip and brings the folded note out, both paws
 * unfold it, Buddy reads for at least a short glance, then folds the note and carries it
 * back behind the hip. Speech starts only once the note is behind the body.
 */
export const PAPER_PHASE_MS = {
  reach: 440,
  unfold: 680,
  minRead: 360,
  foldAndTuck: 600,
} as const;

/**
 * Joint ranges. Shoulders rotate within a 360° window whose seam points up and inward,
 * across the face, so an arm never swings through the head or torso to reach a pose.
 * Elbows stay within (-180°, 180°): a forearm can straighten and bend the other way, but
 * it never folds back through the upper arm.
 */
export const SHOULDER_LO = { left: -135, right: -225 } as const;
export const ELBOW_LO = -180;

/** Maps `deg` into the window [lo, lo + 360). */
export function wrapInto(deg: number, lo: number): number {
  let d = deg;
  while (d < lo) d += 360;
  while (d >= lo + 360) d -= 360;
  return d;
}

export interface Seg {
  to: number;
  dur: number;
  ease?: EaseName;
}

/** A single animatable number. Segments always start from the current value. */
export class Channel {
  value: number;
  private segs: Seg[] = [];
  private index = 0;
  private from = 0;
  private startedAt = 0;

  constructor(value: number) {
    this.value = value;
  }

  get active(): boolean {
    return this.index < this.segs.length;
  }

  /** Replaces any running animation with a sequence starting from the current value. */
  play(now: number, segs: Seg[]): void {
    this.segs = segs;
    this.index = 0;
    this.from = this.value;
    this.startedAt = now;
    if (segs.length === 0) return;
    this.step(now);
  }

  to(now: number, to: number, dur: number, ease: EaseName = "inOut"): void {
    this.play(now, [{ to, dur, ease }]);
  }

  /** Tweens an angle along the shortest arc. */
  toAngle(now: number, to: number, dur: number, ease: EaseName = "inOut"): void {
    this.to(now, unwrapNear(to, this.value), dur, ease);
  }

  jump(value: number): void {
    this.value = value;
    this.segs = [];
    this.index = 0;
  }

  step(now: number): void {
    while (this.index < this.segs.length) {
      const seg = this.segs[this.index];
      const dur = Math.max(0, seg.dur);
      const p = dur === 0 ? 1 : (now - this.startedAt) / dur;
      if (p >= 1) {
        this.value = seg.to;
        this.from = seg.to;
        this.startedAt += dur;
        this.index++;
        continue;
      }
      const e = EASES[seg.ease ?? "inOut"](Math.max(0, p));
      this.value = this.from + (seg.to - this.from) * e;
      return;
    }
  }
}

/** Returns the angle equivalent to `deg` (± 360k) that lies closest to `ref`. */
export function unwrapNear(deg: number, ref: number): number {
  let d = deg;
  while (d - ref > 180) d -= 360;
  while (d - ref < -180) d += 360;
  return d;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const TAU = Math.PI * 2;
const rad = (deg: number) => (deg * Math.PI) / 180;

export interface Point {
  x: number;
  y: number;
}

export interface RigInput {
  state: BuddyState;
  expression: BuddyExpression;
  pointDirection: PointDirection;
  mouthOpen: boolean;
  reduced: boolean;
}

export interface ArmFrame {
  shoulder: Point;
  elbow: Point;
  paw: Point;
  /** Full limb path (shoulder to paw), a single smooth quadratic curve. */
  path: string;
  /** Lower limb portion used for the darker "sock" colouring. */
  sockPath: string;
  /** Paw rotation in degrees (forearm direction + wrist). */
  pawRotate: number;
  behind: boolean;
}

export interface EyeFrame {
  /** Effective lid opening after blinking, 0..1. */
  open: number;
  /** How strongly the expression's closed-eye drawing replaces the eyelid line, 0..1. */
  closedMix: number;
  closedStyle: ClosedEyeStyle;
  wide: number;
  pupilX: number;
  pupilY: number;
  pupilScale: number;
}

export interface RigFrame {
  body: { x: number; y: number; rotate: number; scaleX: number; scaleY: number };
  head: { x: number; y: number; rotate: number };
  arms: { left: ArmFrame; right: ArmFrame };
  ears: { left: number; right: number };
  tail: { rotate: number; scale: number };
  eyes: { left: EyeFrame; right: EyeFrame };
  brows: { leftY: number; leftRot: number; rightY: number; rightRot: number };
  blush: number;
  mouthJitter: number;
  paper: {
    visible: boolean;
    behind: boolean;
    x: number;
    y: number;
    rotate: number;
    scale: number;
    /** Flap scaleX: -1 folded over, 1 fully open. */
    flap: number;
    /** Local x shift that keeps the visible sheet centred on its anchor. */
    shift: number;
    opacity: number;
  };
  shadow: { scaleX: number; opacity: number };
  glint: { bob: number; spin: number };
  /** Wing / flight flutter, -1..1 scaled by how airborne Buddy is. */
  flutter: number;
}

interface Secondary {
  breath: number;
  breathRate: number;
  bounce: number;
  tremble: number;
  sway: number;
  wave: number;
  cheer: number;
  fidget: number;
  gesture: number;
  scan: number;
  flutter: number;
  squirm: number;
  nod: number;
  effort: number;
}

const QUIET: Secondary = {
  breath: 1,
  breathRate: 0.28,
  bounce: 0,
  tremble: 0,
  sway: 0,
  wave: 0,
  cheer: 0,
  fidget: 0,
  gesture: 0,
  scan: 0,
  flutter: 0,
  squirm: 0,
  nod: 0,
  effort: 0,
};

const SECONDARY: Partial<Record<BuddyState, Partial<Secondary>>> = {
  hidden: { breath: 0 },
  idle: { sway: 0.5 },
  peeking: { sway: 0.6 },
  waving: { breath: 0.6, wave: 1, sway: 0.4 },
  pointing: { breath: 0.6 },
  curious: { breath: 0.8, gesture: 0.45, sway: 0.3 },
  reaching_paper: { breath: 0.3 },
  unfolding_paper: { breath: 0.3 },
  reading_paper: { breath: 0.7, scan: 1, nod: 0.3 },
  folding_paper: { breath: 0.3 },
  talking: { breath: 0.7, gesture: 1, sway: 0.5 },
  happy: { breath: 0, bounce: 1, cheer: 1 },
  confused: { breath: 0.8, sway: 0.9 },
  surprised: { breath: 0.3 },
  nervous: { breath: 0.5, tremble: 0.45, fidget: 1 },
  scared_freeze: { breath: 0.35, breathRate: 0.9, tremble: 1 },
  jumping_to_nav: { breath: 0, flutter: 1 },
  grabbing_nav: { breath: 0.3, tremble: 0.5 },
  dragging_nav: { breath: 0.3, tremble: 0.6, effort: 1 },
  returning_from_nav: { breath: 0, flutter: 1 },
  pulling_video: { breath: 0.3, tremble: 0.5 },
  throwing_video: { breath: 0.3, tremble: 0.4 },
  embarrassed_hide: { breath: 0.5, squirm: 1 },
  peeking_relieved: { breath: 1.25, breathRate: 0.24 },
  sleeping: { breath: 1.6, breathRate: 0.2, nod: 0.6 },
  flying_in: { breath: 0, flutter: 1 },
  flying_out: { breath: 0, flutter: 1 },
};

/** Base pose transition time per state (ms); reduced motion uses a short cross-fade. */
const ENTER_MS: Record<BuddyState, number> = {
  hidden: 200,
  flying_in: 260,
  flying_out: 240,
  idle: 420,
  peeking: 380,
  waving: 360,
  pointing: 320,
  curious: 380,
  reaching_paper: 380,
  unfolding_paper: 560,
  reading_paper: 420,
  folding_paper: 540,
  talking: 300,
  happy: 320,
  confused: 380,
  surprised: 200,
  nervous: 300,
  scared_freeze: 240,
  jumping_to_nav: 260,
  grabbing_nav: 200,
  dragging_nav: 320,
  returning_from_nav: 260,
  pulling_video: 360,
  throwing_video: 300,
  embarrassed_hide: 360,
  peeking_relieved: 420,
  sleeping: 900,
};

/** Energetic poses settle with a small overshoot (follow-through). */
const SNAPPY = new Set<BuddyState>([
  "waving",
  "pointing",
  "happy",
  "surprised",
  "curious",
  "confused",
]);

const AIRBORNE = new Set<BuddyState>([
  "flying_in",
  "flying_out",
  "jumping_to_nav",
  "returning_from_nav",
]);

const PAPER_STATES = new Set<BuddyState>([
  "reaching_paper",
  "unfolding_paper",
  "reading_paper",
  "folding_paper",
]);

/** States where idle eye darts and ear twitches look natural. */
const AMBIENT = new Set<BuddyState>([
  "idle",
  "peeking",
  "talking",
  "curious",
  "pointing",
  "waving",
  "peeking_relieved",
  "confused",
]);

const PAPER_W = ANATOMY.paperHalfWidth; // half width of the open sheet (26)
const PAPER_H = ANATOMY.paperHalfHeight; // half height (20)

/** Mulberry32: tiny deterministic PRNG so tests can replay randomness. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ScheduledEvent {
  at: number;
  run: (at: number) => void;
  /** Tagged events can survive a state change (e.g. finishing tucking the note away). */
  tag?: string;
}

/**
 * Inverse of a sine ease-in-out: the time fraction at which the paw has covered `u` of its
 * path. The sine profile peaks at ~1.6x the average speed, which keeps planned reaches soft.
 */
function invInOut(u: number): number {
  const v = Math.max(0, Math.min(1, u));
  return Math.acos(1 - 2 * v) / Math.PI;
}

/** Forward kinematics for the paw from shoulder/elbow angles (rig convention). */
function pawFromAngles(shoulder: Point, shoulderDeg: number, elbowDeg: number): Point {
  const r1 = (shoulderDeg * Math.PI) / 180;
  const r2 = ((shoulderDeg + elbowDeg) * Math.PI) / 180;
  const ex = shoulder.x - ANATOMY.upperArmLength * Math.sin(r1);
  const ey = shoulder.y + ANATOMY.upperArmLength * Math.cos(r1);
  return {
    x: ex - ANATOMY.forearmLength * Math.sin(r2),
    y: ey + ANATOMY.forearmLength * Math.cos(r2),
  };
}

type Side = "left" | "right";

interface JointAngles {
  s: number;
  e: number;
}

/** IK pose for `target` whose elbow bends to the side given by `sign` (+1 / -1). */
function solveWithBend(side: Side, target: Point, sign: number): JointAngles {
  const [a, b] = solveArmIKBoth(side, target);
  const pick = (Math.sign(a.elbowDeg) || sign) === sign ? a : b;
  return { s: wrapInto(pick.shoulderDeg, SHOULDER_LO[side]), e: wrapInto(pick.elbowDeg, ELBOW_LO) };
}

/** Joint-space distance used to find where two elbow bends nearly coincide. */
function jointDistance(a: JointAngles, b: JointAngles): number {
  return Math.abs(unwrapNear(b.s, a.s) - a.s) + Math.abs(b.e - a.e);
}

const bendOf = (e: number, fallback: number) => Math.sign(wrapInto(e, ELBOW_LO)) || fallback;

function quadPoint(a: Point, c: Point, b: Point, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}

const fmt = (n: number) => (Math.round(n * 100) / 100).toString();

/**
 * Closed outline of a tapered limb that follows the smooth shoulder -> elbow -> paw curve
 * from `t0` to the paw, `w0` wide at the shoulder and `w1` wide at the wrist, with round
 * ends. Used to draw one soft, seamless forelimb instead of jointed segments.
 */
export function limbOutline(
  shoulder: Point,
  elbow: Point,
  paw: Point,
  t0: number,
  w0: number,
  w1: number,
  samples = 10,
): string {
  const ctrl = {
    x: 2 * elbow.x - (shoulder.x + paw.x) / 2,
    y: 2 * elbow.y - (shoulder.y + paw.y) / 2,
  };
  const left: Point[] = [];
  const right: Point[] = [];
  let lastDir = { x: paw.x - shoulder.x, y: paw.y - shoulder.y };
  for (let i = 0; i <= samples; i++) {
    const t = t0 + (1 - t0) * (i / samples);
    const pt = quadPoint(shoulder, ctrl, paw, t);
    let dx = 2 * (1 - t) * (ctrl.x - shoulder.x) + 2 * t * (paw.x - ctrl.x);
    let dy = 2 * (1 - t) * (ctrl.y - shoulder.y) + 2 * t * (paw.y - ctrl.y);
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) {
      dx = lastDir.x;
      dy = lastDir.y;
    }
    const norm = Math.hypot(dx, dy) || 1;
    dx /= norm;
    dy /= norm;
    lastDir = { x: dx, y: dy };
    const half = lerp(w0, w1, t) / 2;
    left.push({ x: pt.x - dy * half, y: pt.y + dx * half });
    right.push({ x: pt.x + dy * half, y: pt.y - dx * half });
  }
  const p = (pt: Point) => `${fmt(pt.x)} ${fmt(pt.y)}`;
  const through = (pts: Point[]) => {
    let d = "";
    for (let i = 1; i < pts.length - 1; i++) {
      const mid = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 };
      d += `Q${p(pts[i])} ${p(mid)}`;
    }
    return `${d}L${p(pts[pts.length - 1])}`;
  };
  const startHalf = lerp(w0, w1, t0) / 2;
  const endHalf = w1 / 2;
  const back = [...right].reverse();
  return (
    `M${p(left[0])}${through(left)}` +
    `A${fmt(endHalf)} ${fmt(endHalf)} 0 0 0 ${p(right[right.length - 1])}` +
    `${through(back)}` +
    `A${fmt(startHalf)} ${fmt(startHalf)} 0 0 0 ${p(left[0])}Z`
  );
}

export class BuddyRig {
  private input: RigInput;
  private rng: () => number;
  private lastStep = 0;
  private events: ScheduledEvent[] = [];

  // Layering (discrete): which arms are currently drawn behind the torso.
  leftBehind = false;
  rightBehind = false;

  // Pose channels
  readonly bx = new Channel(0);
  readonly by = new Channel(0);
  readonly brot = new Channel(0);
  readonly bsx = new Channel(1);
  readonly bsy = new Channel(1);
  readonly hx = new Channel(0);
  readonly hy = new Channel(0);
  readonly hrot = new Channel(0);
  readonly lS = new Channel(0);
  readonly lE = new Channel(0);
  readonly lW = new Channel(0);
  readonly rS = new Channel(0);
  readonly rE = new Channel(0);
  readonly rW = new Channel(0);
  readonly lIk = new Channel(0);
  readonly rIk = new Channel(0);
  readonly earL = new Channel(0);
  readonly earR = new Channel(0);
  readonly twitchL = new Channel(0);
  readonly twitchR = new Channel(0);
  readonly tail = new Channel(0);
  readonly tailPuff = new Channel(1);
  readonly browLY = new Channel(0);
  readonly browLR = new Channel(0);
  readonly browRY = new Channel(0);
  readonly browRR = new Channel(0);
  readonly lidL = new Channel(1);
  readonly lidR = new Channel(1);
  readonly blink = new Channel(0);
  readonly wide = new Channel(0);
  readonly px = new Channel(0);
  readonly py = new Channel(0);
  readonly sacX = new Channel(0);
  readonly sacY = new Channel(0);
  readonly ps = new Channel(1);
  readonly blush = new Channel(0.7);
  readonly pGrip = new Channel(0);
  readonly pOpen = new Channel(0);
  readonly pScale = new Channel(0.62);
  readonly pOpacity = new Channel(0);
  readonly squash = new Channel(0);
  readonly jolt = new Channel(0);
  readonly talk = new Channel(0);
  readonly crouch = new Channel(0);

  // Secondary amplitudes
  private amp: Record<keyof Secondary, Channel>;
  readonly wagAmp = new Channel(3);
  readonly wagRate = new Channel(0.35);

  // Oscillator phases (radians) and the reading-scan clock (seconds)
  private phase = {
    breath: 0,
    bounce: 0,
    sway: 0,
    wave: 0,
    cheer: 0,
    fidget: 0,
    gesture: 0,
    flutter: 0,
    squirm: 0,
    nod: 0,
    wag: 0,
    effort: 0,
    glint: 0,
  };
  private scanClock = 0;
  /** When the tucked note is fully hidden behind the hip; 0 while no tuck is running. */
  private tuckDoneAt = 0;
  /** Where the right paw goes once a tuck that outlived its state has finished. */
  private tuckReturn: { pose: ArmPose; dur: number } | null = null;
  private trembleClock = 0;
  /** Last IK grip solved by frame(), used to hand a locked paw back to FK without a jump. */
  private lastIk: Record<Side, { s: number; e: number; w: number } | null> = { left: null, right: null };
  private talkSide = 1;

  private closedStyle: ClosedEyeStyle = "happy";
  private nextBlinkAt = 0;
  private nextSaccadeAt = 0;
  private nextTwitchAt = 0;
  private nextPeekAt = 0;

  constructor(input: RigInput, now = 0, rng: () => number = Math.random) {
    this.input = input;
    this.rng = rng;
    this.lastStep = now;
    this.amp = Object.fromEntries(
      (Object.keys(QUIET) as Array<keyof Secondary>).map((k) => [
        k,
        new Channel(QUIET[k]),
      ]),
    ) as Record<keyof Secondary, Channel>;
    this.snapTo(input, now);
  }

  get currentInput(): RigInput {
    return this.input;
  }

  private rand(lo: number, hi: number): number {
    return lo + (hi - lo) * this.rng();
  }

  private at(time: number, run: (at: number) => void, tag?: string): void {
    this.events.push({ at: time, run, tag });
    this.events.sort((a, b) => a.at - b.at);
  }

  private channelList: Channel[] | null = null;

  private allChannels(): Channel[] {
    if (!this.channelList) {
      this.channelList = [
        this.bx, this.by, this.brot, this.bsx, this.bsy,
        this.hx, this.hy, this.hrot,
        this.lS, this.lE, this.lW, this.rS, this.rE, this.rW, this.lIk, this.rIk,
        this.earL, this.earR, this.twitchL, this.twitchR, this.tail, this.tailPuff,
        this.browLY, this.browLR, this.browRY, this.browRR,
        this.lidL, this.lidR, this.blink, this.wide, this.px, this.py, this.sacX, this.sacY, this.ps,
        this.blush, this.pGrip, this.pOpen, this.pScale, this.pOpacity,
        this.squash, this.jolt, this.talk, this.crouch,
        this.wagAmp, this.wagRate,
        ...Object.values(this.amp),
      ];
    }
    return this.channelList;
  }

  /** Places the rig directly in the pose for `input` without animating. */
  private snapTo(input: RigInput, now: number): void {
    const pose = resolveBuddyPose(input.state, input.pointDirection);
    this.bx.jump(pose.body.x);
    this.by.jump(pose.body.y);
    this.brot.jump(pose.body.rotate);
    this.bsx.jump(pose.body.scaleX);
    this.bsy.jump(pose.body.scaleY);
    this.hx.jump(pose.head.x);
    this.hy.jump(pose.head.y);
    this.hrot.jump(pose.head.rotate);
    this.setArmImmediate("left", pose.leftArm);
    this.setArmImmediate("right", pose.rightArm);
    this.leftBehind = Boolean(pose.leftArm.behindTorso);
    this.rightBehind = Boolean(pose.rightArm.behindTorso);
    const ik = input.state === "reading_paper" || input.state === "unfolding_paper" ? 1 : 0;
    this.lIk.jump(ik);
    this.rIk.jump(ik);
    this.tail.jump(pose.tail);
    this.px.jump(pose.pupils.x);
    this.py.jump(pose.pupils.y);
    this.pGrip.jump(pose.paper.grip);
    this.pOpen.jump(pose.paper.open);
    this.pScale.jump(pose.paper.scale);
    this.pOpacity.jump(pose.paper.visible ? pose.paper.opacity : 0);
    this.applyFace(input, pose, now, true);
    this.applySecondary(input, now, true);
    this.scheduleAmbient(now);
  }

  private setArmImmediate(side: Side, arm: ArmPose): void {
    const [s, e, w] = side === "left" ? [this.lS, this.lE, this.lW] : [this.rS, this.rE, this.rW];
    s.jump(arm.shoulderDeg);
    e.jump(arm.elbowDeg);
    w.jump(arm.wristDeg);
  }

  private armChannels(side: Side): [Channel, Channel, Channel] {
    return side === "left" ? [this.lS, this.lE, this.lW] : [this.rS, this.rE, this.rW];
  }

  /** Re-expresses the arm's current angles inside the joint ranges (no visible change). */
  private normalizeArm(side: Side): JointAngles {
    const [s, e] = this.armChannels(side);
    s.value = wrapInto(s.value, SHOULDER_LO[side]);
    e.value = wrapInto(e.value, ELBOW_LO);
    return { s: s.value, e: e.value };
  }

  /**
   * Tweens an arm's FK angles to a pose inside the joint ranges (fixed bone lengths).
   * Long sweeps get a gentler ease and, when needed, more time, so the paw never moves
   * faster than MAX_PAW_SPEED. Returns the time the move ends.
   */
  private armTo(side: Side, arm: ArmPose, now: number, dur: number, ease: EaseName = "inOut"): number {
    const [s, e, w] = this.armChannels(side);
    const from = this.normalizeArm(side);
    const s1 = wrapInto(arm.shoulderDeg, SHOULDER_LO[side]);
    const e1 = wrapInto(arm.elbowDeg, ELBOW_LO);
    let useEase = ease;
    let useDur = dur;
    if (!this.input.reduced) {
      // Steepest stretch of the paw's path per unit of tween progress.
      const shoulder = side === "left" ? ANATOMY.leftShoulder : ANATOMY.rightShoulder;
      const samples = 16;
      let slope = 0;
      let prev = pawFromAngles(shoulder, from.s, from.e);
      for (let i = 1; i <= samples; i++) {
        const u = i / samples;
        const p = pawFromAngles(shoulder, lerp(from.s, s1, u), lerp(from.e, e1, u));
        slope = Math.max(slope, Math.hypot(p.x - prev.x, p.y - prev.y) * samples);
        prev = p;
      }
      if ((slope * EASE_PEAK[useEase]) / Math.max(1, useDur) > MAX_PAW_SPEED) {
        if (EASE_PEAK.sine < EASE_PEAK[useEase]) useEase = "sine";
        const needed = (slope * EASE_PEAK[useEase]) / MAX_PAW_SPEED;
        useDur = Math.max(useDur, Math.min(MAX_ARM_MS, needed));
      }
    }
    s.to(now, s1, useDur, useEase);
    e.to(now, e1, useDur, useEase);
    w.toAngle(now, arm.wristDeg, useDur, useEase);
    return now + useDur;
  }

  /**
   * Moves an arm to a pose. When the pose changes layer (front <-> behind the back), the
   * paw travels along a planned path through a flank waypoint outside the torso, switches
   * layer there, then continues, so the limb never visibly passes through the body. The
   * path is sampled with IK so the paw moves on a controlled line instead of swinging.
   */
  private routeArm(
    side: Side,
    arm: ArmPose,
    now: number,
    dur: number,
    ease: EaseName = "inOut",
    tag?: string,
  ): number {
    const wantBehind = Boolean(arm.behindTorso);
    const isBehind = side === "left" ? this.leftBehind : this.rightBehind;
    if (wantBehind === isBehind) return this.armTo(side, arm, now, dur, ease);

    const lo = SHOULDER_LO[side];
    const shoulder = side === "left" ? ANATOMY.leftShoulder : ANATOMY.rightShoulder;
    const waypoint = ARM_SIDE_WAYPOINT[side];
    const startJ = this.normalizeArm(side);
    const wayJ = { s: wrapInto(waypoint.shoulderDeg, lo), e: wrapInto(waypoint.elbowDeg, ELBOW_LO) };
    const endJ = { s: wrapInto(arm.shoulderDeg, lo), e: wrapInto(arm.elbowDeg, ELBOW_LO) };
    const start = pawFromAngles(shoulder, startJ.s, startJ.e);
    const mid = pawFromAngles(shoulder, wayJ.s, wayJ.e);
    const end = pawFromAngles(shoulder, endJ.s, endJ.e);
    const legA = Math.hypot(mid.x - start.x, mid.y - start.y);
    const legB = Math.hypot(end.x - mid.x, end.y - mid.y);
    const total = Math.max(1e-3, legA + legB);

    // IK keys along a straight paw line. The elbow keeps one bend; when the two ends bend
    // opposite ways, the bend flips where both IK solutions nearly coincide (arm almost
    // straight), so the flip never throws the paw off the line.
    const keys: Array<{ u: number; pose: JointAngles }> = [];
    const leg = (from: Point, to: Point, fromJ: JointAngles, toJ: JointAngles, u0: number, len: number) => {
      const steps = Math.max(1, Math.ceil(len / 9));
      const fromBend = bendOf(fromJ.e, 1);
      const toBend = bendOf(toJ.e, fromBend);
      const pts = Array.from({ length: steps + 1 }, (_, i) => ({
        x: lerp(from.x, to.x, i / steps),
        y: lerp(from.y, to.y, i / steps),
      }));
      const withFrom = pts.map((p, i) => (i === 0 ? fromJ : solveWithBend(side, p, fromBend)));
      const withTo = pts.map((p, i) => (i === steps ? toJ : solveWithBend(side, p, toBend)));
      let flip = steps;
      if (fromBend !== toBend) {
        let best = Infinity;
        for (let i = 0; i <= steps; i++) {
          const d = jointDistance(withFrom[i], withTo[i]);
          if (d < best) {
            best = d;
            flip = i;
          }
        }
      }
      for (let i = 1; i <= steps; i++) {
        keys.push({ u: (u0 + (len * i) / steps) / total, pose: i >= flip ? withTo[i] : withFrom[i] });
      }
    };
    leg(start, mid, startJ, wayJ, 0, legA);
    leg(mid, end, wayJ, endJ, legA, legB);
    const switchU = legA / total;

    // Sine timing along the path; long paths get enough time to stay under the speed cap.
    const routeDur = this.input.reduced
      ? dur
      : Math.max(dur, Math.min(MAX_ARM_MS, (EASE_PEAK.sine * total) / MAX_PAW_SPEED));
    const timeAt = (u: number) => routeDur * invInOut(u);
    const [sCh, eCh, wCh] = this.armChannels(side);
    const segsS: Seg[] = [];
    const segsE: Seg[] = [];
    let prevS = startJ.s;
    let prevT = 0;
    for (const key of keys) {
      const t = timeAt(key.u);
      const segDur = Math.max(1, t - prevT);
      prevS = unwrapNear(key.pose.s, prevS);
      segsS.push({ to: prevS, dur: segDur, ease: "linear" });
      segsE.push({ to: key.pose.e, dur: segDur, ease: "linear" });
      prevT = t;
    }
    sCh.play(now, segsS);
    eCh.play(now, segsE);
    wCh.toAngle(now, arm.wristDeg, routeDur, "inOut");
    this.at(
      now + timeAt(switchU),
      () => {
        if (side === "left") this.leftBehind = wantBehind;
        else this.rightBehind = wantBehind;
      },
      tag,
    );
    return now + routeDur;
  }

  /** Feeds new props to the rig; state changes trigger choreography from the current pose. */
  update(input: RigInput, now: number): void {
    const prev = this.input;
    this.input = input;
    if (input.reduced !== prev.reduced) {
      this.applySecondary(input, now, false);
      this.applyFace(input, resolveBuddyPose(input.state, input.pointDirection), now, false);
    }
    const stateChanged =
      prev.state !== input.state || prev.pointDirection !== input.pointDirection;
    if (stateChanged) {
      this.enterState(prev.state, input, now);
    } else if (prev.expression !== input.expression) {
      const pose = resolveBuddyPose(input.state, input.pointDirection);
      this.applyFace(input, pose, now, false);
    }
    if (input.mouthOpen && !prev.mouthOpen && !input.reduced) {
      this.talkSide *= -1;
      this.talk.play(now, [
        { to: 1, dur: 55, ease: "out" },
        { to: 0, dur: 150, ease: "inOut" },
      ]);
    }
  }

  private enterState(from: BuddyState, input: RigInput, now: number): void {
    const to = input.state;
    const pose = resolveBuddyPose(to, input.pointDirection);
    const reduced = input.reduced;
    // Leaving the paper flow while the note is still out (a reply, a cancel, an interruption):
    // the paws fold it if it is open and the right paw tucks it behind the hip, instead of
    // letting it vanish mid-air. A tuck that is already under way keeps its tagged steps.
    const leavingWithNote = !reduced && !PAPER_STATES.has(to) && this.pOpacity.value > 0.01;
    const tuckUnderway = leavingWithNote && now < this.tuckDoneAt;
    const noteBehind = this.rightBehind && this.pGrip.value < 0.5;
    const startTuck = leavingWithNote && !tuckUnderway && !noteBehind;
    const finishingTuck = tuckUnderway || startTuck;
    // Cancel pending choreography from the previous state; layers stay as they are now.
    this.events = tuckUnderway ? this.events.filter((e) => e.tag === "tuck") : [];
    if (!tuckUnderway) {
      this.tuckDoneAt = 0;
      this.tuckReturn = null;
    }

    const D = reduced ? 140 : ENTER_MS[to];
    const snappy = !reduced && SNAPPY.has(to);
    const bodyEase: EaseName = snappy ? "outBack" : "inOut";

    // Body: anticipation for take-offs, landing squash after airborne states.
    if (!reduced && (to === "jumping_to_nav" || to === "flying_out")) {
      this.crouch.play(now, [
        { to: 1, dur: 110, ease: "inOut" },
        { to: 0, dur: 170, ease: "out" },
      ]);
    }
    if (!reduced && AIRBORNE.has(from) && !AIRBORNE.has(to) && to !== "hidden") {
      this.squash.play(now, [
        { to: 1, dur: 70, ease: "out" },
        { to: 0, dur: 280, ease: "outBack" },
      ]);
    }
    if (!reduced && to === "scared_freeze" && from !== "scared_freeze") {
      this.jolt.play(now, [
        { to: 1, dur: 80, ease: "out" },
        { to: 0, dur: 320, ease: "inOut" },
      ]);
    }
    if (!reduced && to === "happy") {
      this.crouch.play(now, [
        { to: 0.7, dur: 90, ease: "inOut" },
        { to: 0, dur: 160, ease: "out" },
      ]);
    }

    this.bx.to(now, pose.body.x, D, bodyEase);
    this.by.to(now, pose.body.y, D, bodyEase);
    this.brot.toAngle(now, pose.body.rotate, D, bodyEase);
    this.bsx.to(now, pose.body.scaleX, D, "inOut");
    this.bsy.to(now, pose.body.scaleY, D, "inOut");

    // Head follows the body slightly later (overlapping action).
    const headDelay = reduced ? 0 : 45;
    const headDur = reduced ? D : D + 60;
    this.at(now + headDelay, (t) => {
      this.hx.to(t, pose.head.x, headDur, snappy ? "outBack" : "outSoft");
      this.hy.to(t, pose.head.y, headDur, snappy ? "outBack" : "outSoft");
      this.hrot.toAngle(t, pose.head.rotate, headDur, snappy ? "outBack" : "outSoft");
    });

    // Tail drags behind the body (follow-through).
    const tailDelay = reduced ? 0 : 90;
    this.at(now + tailDelay, (t) => {
      this.tail.to(t, pose.tail, reduced ? D : D * 1.4, "outSoft");
      this.tailPuff.to(t, to === "scared_freeze" ? 1.1 : 1, 220, "outSoft");
    });

    this.applyFace(input, pose, now, false);
    this.applySecondary(input, now, false);

    if (PAPER_STATES.has(to) && !reduced) {
      this.choreographPaper(to, pose, now);
    } else if (PAPER_STATES.has(to)) {
      this.reducedPaper(to, pose, now);
    } else {
      const armDelay = reduced ? 0 : 30;
      const armEase: EaseName = snappy ? "outBack" : "inOut";
      if (startTuck) {
        // The fold steps release the paws' grips in time with the closing sheet.
        this.foldAndTuck(now, pose.leftArm);
      } else {
        // Hand any paw that still grips the note back to FK exactly where it is drawn, so the
        // next move starts there. Under reduced motion, or while the paw holds the note behind
        // the hip, the note just fades out of view.
        if (this.pOpacity.value > 0.01 && !tuckUnderway) {
          this.pOpacity.to(now, 0, 100, "out");
          this.pOpen.to(now, 0, 160, "inOut");
        }
        this.bakeIk("left");
        if (!tuckUnderway) this.bakeIk("right");
        this.at(now + armDelay, (t) => this.routeArm("left", pose.leftArm, t, D, armEase));
      }
      if (finishingTuck) {
        this.tuckReturn = { pose: pose.rightArm, dur: Math.max(D, 320) };
      } else {
        this.at(now + armDelay, (t) => this.routeArm("right", pose.rightArm, t, D, armEase));
      }
    }

    this.scheduleAmbient(now);
  }

  private reducedPaper(to: BuddyState, pose: BuddyPose, now: number): void {
    const p = pose.paper;
    this.leftBehind = Boolean(pose.leftArm.behindTorso);
    this.rightBehind = Boolean(pose.rightArm.behindTorso);
    this.armTo("left", pose.leftArm, now, 120);
    this.armTo("right", pose.rightArm, now, 120);
    const ik = to === "reading_paper" || to === "unfolding_paper" ? 1 : 0;
    this.lIk.to(now, ik, 120);
    this.rIk.to(now, ik, 120);
    this.pGrip.to(now, p.grip, 120);
    this.pOpen.to(now, p.open, 120);
    this.pScale.to(now, p.scale, 120);
    this.pOpacity.to(now, p.visible ? p.opacity : 0, 120);
  }

  /**
   * Releases a paw's IK grip by writing the currently drawn (FK/IK blended) angles into its
   * FK channels, then dropping the lock. The paw stays exactly where it is on screen.
   */
  private bakeIk(side: Side): void {
    const lockCh = side === "left" ? this.lIk : this.rIk;
    const lock = clamp(lockCh.value, 0, 1);
    const ik = this.lastIk[side];
    if (lock > 0 && ik) {
      const [s, e, w] = this.armChannels(side);
      const lo = SHOULDER_LO[side];
      s.jump(lerp(wrapInto(s.value, lo), wrapInto(ik.s, lo), lock));
      e.jump(lerp(wrapInto(e.value, ELBOW_LO), wrapInto(ik.e, ELBOW_LO), lock));
      w.jump(lerp(w.value, ik.w, lock));
    }
    lockCh.jump(0);
  }

  /** Resets the note to its folded, in-paw state; invisible notes snap, fading ones settle quickly. */
  private resetNote(now: number, grip: number): void {
    if (this.pOpacity.value < 0.02) {
      this.pGrip.jump(grip);
      this.pOpen.jump(0);
      this.pScale.jump(0.62);
    } else {
      this.pGrip.to(now, grip, 140);
      this.pOpen.to(now, 0, 140);
      this.pScale.to(now, 0.62, 140);
    }
  }

  /** Retrieve -> unfold -> read -> fold & tuck: every step starts from the current pose. */
  private choreographPaper(to: BuddyState, pose: BuddyPose, now: number): void {
    const holding = this.pOpacity.value > 0.5;
    const rightChest = solveArmIK("right", PAPER_PAW_TARGETS.rightChest, "out", -6);
    const leftChest = solveArmIK("left", PAPER_PAW_TARGETS.leftChest, "out", 6);

    if (to === "reaching_paper") {
      this.bakeIk("left");
      this.bakeIk("right");
      this.armTo("left", pose.leftArm, now, 360);
      if (holding) {
        // A new question arrived while the note is out: fold it and keep it in the right paw.
        this.pOpen.to(now, 0, 180);
        this.pGrip.to(now, 0, 200);
        this.pScale.to(now, 0.62, 200);
        this.pOpacity.to(now, 1, 120);
        this.routeArm("right", rightChest, now, 260);
        return;
      }
      this.resetNote(now, 0);
      const done = this.routeArm("right", pose.rightArm, now, 400, "inOut");
      // The note appears in the paw only once the paw is hidden behind the hip.
      this.at(done - 60, (t) => this.pOpacity.to(t, 1, 120, "out"));
      return;
    }

    if (to === "unfolding_paper") {
      this.unfold(pose, now, holding, rightChest, leftChest);
      return;
    }

    if (to === "reading_paper") {
      const locked = Math.min(this.lIk.value, this.rIk.value) > 0.95;
      if (locked) {
        // Normal flow: the sheet is already open between both paws.
        this.pGrip.to(now, 1, 160);
        this.pOpen.to(now, 1, 220, "outSoft");
        this.pScale.to(now, 1, 220, "outSoft");
        this.armTo("left", pose.leftArm, now, 240);
        this.armTo("right", pose.rightArm, now, 240);
        return;
      }
      // Jumped straight to reading (no unfold step): run the same bring-meet-open
      // choreography so the sheet is never left floating between the paws.
      this.bakeIk("left");
      this.bakeIk("right");
      this.unfold(pose, now, holding, rightChest, leftChest);
      return;
    }

    // folding_paper: close the sheet, hand it to the right paw, tuck it behind the hip.
    this.foldAndTuck(now, pose.leftArm);
  }

  /**
   * Folds the note (when it is open or gripped) and carries it behind the hip in the right
   * paw, where it fades out of view; the left paw settles on `leftArm`. The steps are tagged
   * "tuck" so that a state change lets them finish; `tuckReturn` then names the right paw's
   * next pose.
   */
  private foldAndTuck(now: number, leftArm: ArmPose): void {
    const hip = resolveBuddyPose("folding_paper", "left").rightArm;
    const gripped =
      this.pOpen.value > 0.05 || this.pGrip.value > 0.5 || Math.max(this.lIk.value, this.rIk.value) > 0.05;
    let tuckStart = now;
    if (gripped) {
      const rightChest = solveArmIK("right", PAPER_PAW_TARGETS.rightChest, "out", -6);
      const leftChest = solveArmIK("left", PAPER_PAW_TARGETS.leftChest, "out", 6);
      this.pOpen.to(now, 0, 210, "inOut");
      this.pScale.to(now, 0.62, 230, "inOut");
      this.armTo("right", rightChest, now, 200);
      this.armTo("left", leftChest, now, 200);
      this.at(
        now + 170,
        (t) => {
          this.lIk.to(t, 0, 150, "inOut");
          this.rIk.to(t, 0, 150, "inOut");
        },
        "tuck",
      );
      this.at(now + 230, (t) => this.pGrip.to(t, 0, 120, "inOut"), "tuck");
      this.at(now + 260, (t) => this.armTo("left", leftArm, t, 260, "inOut"));
      tuckStart = now + 300;
    } else {
      // Still folded in the paw: carry it straight back.
      this.bakeIk("left");
      this.bakeIk("right");
      this.pScale.to(now, 0.62, 160, "inOut");
      this.at(now + 30, (t) => this.routeArm("left", leftArm, t, 300, "inOut"));
    }
    const tuckDur = 380;
    this.tuckDoneAt = tuckStart + tuckDur + 60;
    this.at(
      tuckStart,
      (t) => {
        const done = this.routeArm("right", hip, t, tuckDur, "inOut", "tuck");
        this.tuckDoneAt = done + 60;
        this.at(done - 40, (t2) => this.pOpacity.to(t2, 0, 100, "out"), "tuck");
        this.at(
          done + 60,
          (t2) => {
            const back = this.tuckReturn;
            this.tuckReturn = null;
            this.tuckDoneAt = 0;
            if (back) this.routeArm("right", back.pose, t2, back.dur, "inOut");
          },
          "tuck",
        );
      },
      "tuck",
    );
  }

  /**
   * Brings the folded note round to the chest in the right paw, meets it with the left paw,
   * locks both paws onto its edges and opens it, then settles FK on `pose` underneath the
   * IK grip so a later release never jumps.
   */
  private unfold(pose: BuddyPose, now: number, holding: boolean, rightChest: ArmPose, leftChest: ArmPose): void {
    if (!holding) {
      this.resetNote(now, 0);
      this.pOpacity.to(now, 1, 120, "out");
    }
    // A. Bring the folded note round to the chest; the left paw comes to meet it.
    const arrive = this.routeArm("right", rightChest, now, 380, "inOut");
    this.at(now + 70, (t) => this.armTo("left", leftChest, t, 260, "inOut"));
    // B. Hand-off: the note settles at the chest anchor and both paws lock onto its edges.
    this.at(arrive - 20, (t) => {
      this.pGrip.to(t, 1, 130, "inOut");
      this.lIk.to(t, 1, 150, "inOut");
      this.rIk.to(t, 1, 150, "inOut");
    });
    // C. Open the flap; the locked paws are carried apart to the sheet's edges.
    this.at(arrive + 60, (t) => {
      this.pOpen.to(t, 1, 230, "outSoft");
      this.pScale.to(t, 1, 230, "outSoft");
    });
    // Keep FK angles near the final grip so releasing IK later never jumps.
    this.at(arrive + 120, (t) => {
      this.armTo("left", pose.leftArm, t, 200);
      this.armTo("right", pose.rightArm, t, 200);
    });
  }

  private applyFace(input: RigInput, pose: BuddyPose, now: number, immediate: boolean): void {
    const face = resolveFace(
      input.state,
      input.expression,
      STATE_DEFAULT_EXPRESSION[input.state],
      pose,
    );
    this.closedStyle = face.closedStyle;
    const quick = input.reduced ? 100 : input.state === "scared_freeze" || input.state === "surprised" ? 110 : 220;
    const set = (ch: Channel, v: number, dur: number, ease: EaseName = "outSoft") =>
      immediate ? ch.jump(v) : ch.to(now, v, dur, ease);
    set(this.browLY, face.brows.leftY, quick);
    set(this.browLR, face.brows.leftRot, quick);
    set(this.browRY, face.brows.rightY, quick);
    set(this.browRR, face.brows.rightRot, quick);
    // Closing into a drawn closed-eye style (happy arcs, sleep) is quick, so the half-shut
    // in-between never reads as a squint. A startle pops the eyes open within a frame or two,
    // in time with the body jolt.
    const startle = !input.reduced && (input.state === "scared_freeze" || input.state === "surprised");
    // Squeezing shut into happy or relieved arcs is blink-fast, and wide eyes narrow in step,
    // so a half-lidded wide eye never reads as a smirk.
    const closing = face.eyeOpen < 0.3;
    const lidDur = input.reduced ? 100 : startle ? 50 : closing ? 80 : 170;
    const lidEase: EaseName = startle ? "out" : "inOut";
    set(this.lidL, face.eyeOpen, lidDur, lidEase);
    set(this.lidR, face.eyeOpen, startle || closing ? lidDur : lidDur + 20, lidEase);
    set(this.wide, face.eyeWide, closing && !input.reduced ? lidDur : quick);
    set(this.ps, face.pupilScale, input.reduced ? 100 : 150);
    set(this.earL, face.ears.left, input.reduced ? 100 : 240, input.reduced ? "outSoft" : "outBack");
    set(this.earR, face.ears.right, input.reduced ? 100 : 260, input.reduced ? "outSoft" : "outBack");
    set(this.blush, face.blush, 320);
    set(this.px, pose.pupils.x, input.reduced ? 100 : 200);
    set(this.py, pose.pupils.y, input.reduced ? 100 : 200);
    // Tail energy follows the mood; trembling states keep the tail tucked and still.
    const tense =
      input.state === "scared_freeze" ||
      input.state === "nervous" ||
      input.expression === "scared" ||
      input.expression === "nervous";
    // Reduced motion: the tail rests in its pose instead of wagging.
    const wagAmp = input.reduced ? 0 : tense ? 1.2 : 3 + 9 * face.wag;
    const wagRate = tense ? 6.5 : 0.35 + 2.1 * face.wag * face.wag;
    set(this.wagAmp, wagAmp, 400);
    set(this.wagRate, wagRate, 400);
  }

  private applySecondary(input: RigInput, now: number, immediate: boolean): void {
    const spec: Secondary = input.reduced
      ? { ...QUIET, breath: 0 }
      : { ...QUIET, ...(SECONDARY[input.state] ?? {}) };
    for (const key of Object.keys(spec) as Array<keyof Secondary>) {
      const ch = this.amp[key];
      if (immediate) ch.jump(spec[key]);
      else ch.to(now, spec[key], key === "breathRate" ? 600 : 320, "inOut");
    }
  }

  private scheduleAmbient(now: number): void {
    const st = this.input.state;
    const tense = st === "scared_freeze" || st === "nervous";
    this.nextBlinkAt = now + (tense ? this.rand(2600, 4200) : this.rand(1400, 3600));
    this.nextSaccadeAt = now + (tense ? this.rand(260, 520) : this.rand(700, 1800));
    this.nextTwitchAt = now + this.rand(2600, 6200);
    this.nextPeekAt = now + this.rand(1400, 2200);
  }

  private runAmbient(now: number): void {
    const { state, reduced } = this.input;
    if (reduced) return;
    const tense = state === "scared_freeze" || state === "nervous" || state === "grabbing_nav" || state === "dragging_nav";

    if (now >= this.nextBlinkAt) {
      const eyesOpen = Math.min(this.lidL.value, this.lidR.value) > 0.55;
      if (eyesOpen && state !== "hidden") {
        const double = this.rng() < 0.18;
        const segs: Seg[] = [
          { to: 1, dur: 65, ease: "in" },
          { to: 1, dur: 25, ease: "linear" },
          { to: 0, dur: 115, ease: "out" },
        ];
        if (double) segs.push({ to: 0, dur: 90 }, { to: 1, dur: 60, ease: "in" }, { to: 0, dur: 110, ease: "out" });
        this.blink.play(now, segs);
      }
      this.nextBlinkAt =
        now + (tense ? this.rand(3800, 6200) : state === "reading_paper" ? this.rand(1600, 3000) : this.rand(2300, 5600));
    }

    if (now >= this.nextSaccadeAt) {
      if (tense) {
        // Darting, startled glances.
        const x = this.rng() < 0.5 ? this.rand(-3.6, -2) : this.rand(2, 3.6);
        this.sacX.to(now, x, 70, "out");
        this.sacY.to(now, this.rand(-0.8, 0.4), 70, "out");
        this.nextSaccadeAt = now + this.rand(380, 900);
      } else if (AMBIENT.has(state)) {
        const home = this.rng() < 0.38;
        this.sacX.to(now, home ? 0 : this.rand(-2.6, 2.6), 85, "out");
        this.sacY.to(now, home ? 0 : this.rand(-1.2, 1), 85, "out");
        this.nextSaccadeAt = now + this.rand(900, 3200);
      } else {
        if (this.sacX.value !== 0 || this.sacY.value !== 0) {
          this.sacX.to(now, 0, 120, "out");
          this.sacY.to(now, 0, 120, "out");
        }
        this.nextSaccadeAt = now + 600;
      }
    }

    if (now >= this.nextTwitchAt) {
      if (AMBIENT.has(state) && state !== "talking") {
        const ear = this.rng() < 0.5 ? this.twitchL : this.twitchR;
        ear.play(now, [
          { to: 9, dur: 70, ease: "out" },
          { to: 0, dur: 220, ease: "outBack" },
        ]);
      }
      this.nextTwitchAt = now + this.rand(3500, 8200);
    }

    if (state === "embarrassed_hide" && now >= this.nextPeekAt) {
      // Peek: one eye opens a little toward the screen, then squeezes shut again.
      this.lidL.play(now, [
        { to: 0.55, dur: 170, ease: "out" },
        { to: 0.55, dur: 560, ease: "linear" },
        { to: 0, dur: 180, ease: "inOut" },
      ]);
      this.sacX.play(now, [
        { to: -2.4, dur: 170, ease: "out" },
        { to: -2.4, dur: 560, ease: "linear" },
        { to: 0, dur: 180, ease: "inOut" },
      ]);
      this.nextPeekAt = now + this.rand(2200, 3400);
    }
  }

  /** Advances the rig to `now` (ms). Safe to call with irregular frame times. */
  step(now: number): void {
    const dt = Math.max(0, Math.min(64, now - this.lastStep)) / 1000;
    this.lastStep = now;
    // Run due choreography events at their exact scheduled time.
    while (this.events.length && this.events[0].at <= now) {
      const ev = this.events.shift()!;
      for (const ch of this.allChannels()) ch.step(ev.at);
      ev.run(ev.at);
    }
    for (const ch of this.allChannels()) ch.step(now);
    this.runAmbient(now);

    const a = this.amp;
    const ph = this.phase;
    ph.breath += dt * TAU * Math.max(0.05, a.breathRate.value);
    ph.bounce += dt * (Math.PI / 0.86);
    ph.sway += dt * TAU * 0.18;
    ph.wave += dt * TAU * 2.1;
    ph.cheer = ph.bounce;
    ph.fidget += dt * TAU * 1.5;
    ph.gesture += dt * TAU * 0.72;
    ph.flutter += dt * TAU * 3.1;
    ph.squirm += dt * TAU * 0.6;
    ph.nod += dt * TAU * 0.24;
    ph.wag += dt * TAU * Math.max(0.05, this.wagRate.value);
    ph.effort += dt * TAU * 1.1;
    ph.glint += dt * TAU * 0.7;
    this.trembleClock += dt;
    if (this.input.state === "reading_paper") this.scanClock += dt;
    else if (a.scan.value < 0.01) this.scanClock = 0;
  }

  private armFrame(side: Side, angles: { s: number; e: number; w: number }, behind: boolean): ArmFrame {
    const shoulder = side === "left" ? ANATOMY.leftShoulder : ANATOMY.rightShoulder;
    const r1 = rad(angles.s);
    const r2 = rad(angles.s + angles.e);
    const elbow = {
      x: shoulder.x - ANATOMY.upperArmLength * Math.sin(r1),
      y: shoulder.y + ANATOMY.upperArmLength * Math.cos(r1),
    };
    const paw = {
      x: elbow.x - ANATOMY.forearmLength * Math.sin(r2),
      y: elbow.y + ANATOMY.forearmLength * Math.cos(r2),
    };
    // Control point chosen so the curve passes exactly through the elbow at t = 0.5.
    const ctrl = {
      x: 2 * elbow.x - (shoulder.x + paw.x) / 2,
      y: 2 * elbow.y - (shoulder.y + paw.y) / 2,
    };
    const path = `M${fmt(shoulder.x)} ${fmt(shoulder.y)}Q${fmt(ctrl.x)} ${fmt(ctrl.y)} ${fmt(paw.x)} ${fmt(paw.y)}`;
    // Split at t = 0.58 (de Casteljau) for the lower-limb sock segment.
    const t = 0.58;
    const start = quadPoint(shoulder, ctrl, paw, t);
    const sockCtrl = { x: lerp(ctrl.x, paw.x, t), y: lerp(ctrl.y, paw.y, t) };
    const sockPath = `M${fmt(start.x)} ${fmt(start.y)}Q${fmt(sockCtrl.x)} ${fmt(sockCtrl.y)} ${fmt(paw.x)} ${fmt(paw.y)}`;
    const foreDeg = (Math.atan2(-(paw.x - elbow.x), paw.y - elbow.y) * 180) / Math.PI;
    return {
      shoulder: { ...shoulder },
      elbow,
      paw,
      path,
      sockPath,
      pawRotate: foreDeg + angles.w,
      behind,
    };
  }

  /** Computes the drawable frame for the current rig state. */
  frame(): RigFrame {
    const a = this.amp;
    const ph = this.phase;
    const st = this.input.state;
    const tc = this.trembleClock;

    // --- Body ---------------------------------------------------------------
    const breath = Math.sin(ph.breath) * a.breath.value;
    const bounce = Math.abs(Math.sin(ph.bounce)) * a.bounce.value;
    const contact = Math.pow(1 - Math.abs(Math.sin(ph.bounce)), 6) * a.bounce.value;
    const tremble =
      ((Math.sin(tc * TAU * 9.7) + 0.55 * Math.sin(tc * TAU * 15.3 + 1.1)) / 1.55) *
      a.tremble.value;
    const sway = Math.sin(ph.sway) * a.sway.value;
    const squirm = Math.sin(ph.squirm) * a.squirm.value;
    const effort = Math.sin(ph.effort) * a.effort.value;
    const sq = this.squash.value;
    const jolt = this.jolt.value;
    const crouch = this.crouch.value;
    const talk = this.talk.value;

    const body = {
      x: this.bx.value + tremble * 0.6 + effort * 1.4,
      y: this.by.value - bounce * 5.5 - jolt * 5 + crouch * 3,
      rotate: this.brot.value + sway * 0.9 + squirm * 1.6 + effort * 1.6,
      scaleX:
        this.bsx.value - breath * 0.006 + contact * 0.04 + sq * 0.045 - jolt * 0.03 + crouch * 0.035,
      scaleY:
        this.bsy.value + breath * 0.012 - contact * 0.04 - sq * 0.045 + jolt * 0.035 - crouch * 0.04 + talk * 0.006,
    };
    body.scaleX = clamp(body.scaleX, 0.94, 1.06);
    body.scaleY = clamp(body.scaleY, 0.94, 1.06);

    // --- Head ---------------------------------------------------------------
    const scanOn = a.scan.value;
    const lineDur = 0.95;
    const lineT = (this.scanClock % lineDur) / lineDur;
    const lineIdx = Math.floor(this.scanClock / lineDur) % 3;
    const scanX =
      lineT < 0.8
        ? lerp(-3.6, 3.6, EASES.inOut(lineT / 0.8))
        : lerp(3.6, -3.6, EASES.inOut((lineT - 0.8) / 0.2));
    const scanY = -1.2 + lineIdx * 1.3;
    const gazeX = this.px.value + this.sacX.value + scanX * scanOn;
    const gazeY = this.py.value + this.sacY.value + scanY * scanOn;
    const nod = Math.sin(ph.nod) * a.nod.value;

    const head = {
      x: this.hx.value + tremble * 0.25,
      y:
        this.hy.value -
        breath * 0.9 -
        talk * 0.9 +
        sq * 1.6 +
        nod * 0.8 +
        scanOn * lineIdx * 0.35,
      rotate:
        this.hrot.value +
        sway * 1.2 +
        squirm * 2 +
        talk * 0.8 * this.talkSide +
        nod * 1.4 +
        tremble * 0.35 +
        gazeX * (st === "reading_paper" ? 0.35 : 0.22),
    };

    // --- Arms (FK + procedural + IK prop lock) --------------------------------
    const wave = Math.sin(ph.wave) * a.wave.value;
    const cheer = Math.sin(ph.cheer * 2) * a.cheer.value;
    const fidget = Math.sin(ph.fidget) * a.fidget.value;
    const gesture = Math.sin(ph.gesture) * a.gesture.value;
    const flutter = Math.sin(ph.flutter) * a.flutter.value;

    const left = {
      s: this.lS.value + gesture * 5 + flutter * 7 + cheer * 4,
      e: this.lE.value + gesture * 7 + fidget * 6 + cheer * -9,
      w: this.lW.value,
    };
    const right = {
      s: this.rS.value + wave * 4 - flutter * 7 - cheer * 4,
      e: this.rE.value + wave * 22 - fidget * 6 + cheer * 9,
      w: this.rW.value + wave * 8,
    };

    // Paper anchors: held upright in the right paw, or open at the chest.
    const fkRight = this.armFrame("right", right, this.rightBehind);
    const scale = this.pScale.value;
    const flap = clamp(2 * this.pOpen.value - 1, -1, 1);
    const extentRight = Math.max(0, PAPER_W * flap);
    const shift = -(-PAPER_W + extentRight) / 2;
    const heldRot = clamp(8 - (fkRight.pawRotate % 360) * 0.18, -18, 22);
    const held = {
      x: fkRight.paw.x - 1,
      y: fkRight.paw.y - PAPER_H * scale + 4,
    };
    const readSway = Math.sin(ph.breath) * 1.1 * scanOn;
    const chest = {
      x: ANATOMY.paperCenter.x,
      y: ANATOMY.paperCenter.y - 1 - readSway - (st === "reading_paper" ? 1.5 : 0),
    };
    const grip = clamp(this.pGrip.value, 0, 1);
    const paperRot = lerp(heldRot, Math.sin(ph.gesture) * 0.9 * scanOn, grip);
    const paper = {
      x: lerp(held.x, chest.x, grip),
      y: lerp(held.y, chest.y, grip),
      rotate: paperRot,
      scale,
      flap,
      shift,
    };
    const cosR = Math.cos(rad(paper.rotate));
    const sinR = Math.sin(rad(paper.rotate));
    const toWorld = (lx: number, ly: number): Point => ({
      x: paper.x + (cosR * (lx + shift) - sinR * ly) * scale,
      y: paper.y + (sinR * (lx + shift) + cosR * ly) * scale,
    });
    const leftEdge = toWorld(-PAPER_W + 3, 3);
    const rightEdge = toWorld(extentRight - 3, 3);

    const lockLeft = clamp(this.lIk.value, 0, 1);
    const lockRight = clamp(this.rIk.value, 0, 1);
    // Blend FK toward the IK grip inside the joint ranges. Both sides of the blend are
    // expressed in the same angle window, so the blend can never jump by a full turn.
    if (lockLeft > 0) {
      const ik = solveArmIK("left", leftEdge, "out", 6);
      this.lastIk.left = { s: ik.shoulderDeg, e: ik.elbowDeg, w: 6 };
      const lo = SHOULDER_LO.left;
      left.s = lerp(wrapInto(left.s, lo), wrapInto(ik.shoulderDeg, lo), lockLeft);
      left.e = lerp(wrapInto(left.e, ELBOW_LO), wrapInto(ik.elbowDeg, ELBOW_LO), lockLeft);
      left.w = lerp(left.w, 6, lockLeft);
    }
    if (lockRight > 0) {
      const ik = solveArmIK("right", rightEdge, "out", -6);
      this.lastIk.right = { s: ik.shoulderDeg, e: ik.elbowDeg, w: -6 };
      const lo = SHOULDER_LO.right;
      right.s = lerp(wrapInto(right.s, lo), wrapInto(ik.shoulderDeg, lo), lockRight);
      right.e = lerp(wrapInto(right.e, ELBOW_LO), wrapInto(ik.elbowDeg, ELBOW_LO), lockRight);
      right.w = lerp(right.w, -6, lockRight);
    }
    const leftArm = this.armFrame("left", left, this.leftBehind);
    const rightArm = lockRight > 0 ? this.armFrame("right", right, this.rightBehind) : fkRight;

    // --- Face -----------------------------------------------------------------
    const blink = this.blink.value;
    const wide = clamp(this.wide.value + jolt * 0.25, 0, 1.3);
    const ps = this.ps.value * (1 - jolt * 0.12);
    const eye = (lid: number): EyeFrame => ({
      open: clamp(lid * (1 - blink), 0, 1),
      closedMix: clamp((0.45 - lid) / 0.3, 0, 1),
      closedStyle: this.closedStyle,
      wide,
      pupilX: clamp(gazeX, -4.6, 4.6),
      pupilY: clamp(gazeY, -4, 5.4),
      pupilScale: ps,
    });

    const earTremble = tremble * 1.6;
    const ears = {
      left: this.earL.value - jolt * 10 + this.twitchL.value + earTremble + flutter * 2,
      right: this.earR.value - jolt * 10 + this.twitchR.value - earTremble + flutter * 2,
    };

    const wag = Math.sin(ph.wag) * this.wagAmp.value;
    const tail = {
      rotate: this.tail.value + wag + flutter * 5 - bounce * 4,
      scale: this.tailPuff.value,
    };

    const paperOpacity = clamp(this.pOpacity.value, 0, 1);
    const airborne = AIRBORNE.has(st) ? 1 : 0;

    return {
      body,
      head,
      arms: { left: leftArm, right: rightArm },
      ears,
      tail,
      eyes: { left: eye(this.lidL.value), right: eye(this.lidR.value) },
      brows: {
        leftY: this.browLY.value - jolt * 2,
        leftRot: this.browLR.value,
        rightY: this.browRY.value - jolt * 2,
        rightRot: this.browRR.value,
      },
      blush: this.blush.value,
      mouthJitter: tremble * 0.8,
      paper: {
        visible: paperOpacity > 0.005,
        behind: this.rightBehind && grip < 0.5,
        x: paper.x,
        y: paper.y,
        rotate: paper.rotate,
        scale: paper.scale,
        flap: paper.flap,
        shift: paper.shift,
        opacity: paperOpacity,
      },
      shadow: {
        scaleX: clamp(1 - airborne * 0.3 - bounce * 0.14 + sq * 0.06, 0.55, 1.1),
        opacity: clamp(0.15 - airborne * 0.08 - bounce * 0.05, 0.04, 0.2),
      },
      glint: this.input.reduced
        ? { bob: 0, spin: 0 }
        : { bob: Math.sin(ph.glint), spin: Math.sin(ph.glint * 0.5) },
      flutter,
    };
  }
}
