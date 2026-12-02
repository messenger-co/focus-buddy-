import { describe, expect, it } from "vitest";
import {
  BuddyRig,
  EASES,
  EASE_PEAK,
  ELBOW_LO,
  PAPER_PHASE_MS,
  SHOULDER_LO,
  limbOutline,
  seededRandom,
  unwrapNear,
  wrapInto,
  type ArmFrame,
  type RigFrame,
  type RigInput,
} from "./rig";
import { ANATOMY, BUDDY_POSES } from "./poses";
import { STATE_DEFAULT_EXPRESSION, type BuddyState } from "./stateMachine";

const STATES = Object.keys(BUDDY_POSES) as BuddyState[];
const SIDES = ["left", "right"] as const;
const FRAME_MS = 16;

/** Per-frame paw travel limit: the planned-speed cap plus room for procedural overlays. */
const MAX_PAW_STEP = 11.5;

const input = (state: BuddyState, reduced = false): RigInput => ({
  state,
  expression: STATE_DEFAULT_EXPRESSION[state],
  pointDirection: "left",
  mouthOpen: false,
  reduced,
});

/** Runs a timed plan of state changes from a settled start pose and returns every frame. */
function run(
  plan: Array<[number, BuddyState]>,
  endMs: number,
  start: BuddyState = "idle",
  reduced = false,
): RigFrame[] {
  const rig = new BuddyRig(input(start, reduced), 0, seededRandom(11));
  for (let t = 0; t <= 1500; t += FRAME_MS) rig.step(t);
  const frames: RigFrame[] = [];
  let next = 0;
  for (let t = 0; t <= endMs; t += FRAME_MS) {
    const now = 1500 + t;
    while (next < plan.length && plan[next][0] <= t) {
      rig.update(input(plan[next][1], reduced), now);
      next++;
    }
    rig.step(now);
    frames.push(rig.frame());
  }
  return frames;
}

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

function maxPawStep(frames: RigFrame[]): number {
  let max = 0;
  for (let i = 1; i < frames.length; i++) {
    for (const side of SIDES) {
      max = Math.max(max, dist(frames[i].arms[side].paw, frames[i - 1].arms[side].paw));
    }
  }
  return max;
}

/** Interior angle at the elbow in degrees: 180 is a straight arm, 0 a forearm folded flat. */
function elbowInterior(arm: ArmFrame): number {
  const a = { x: arm.shoulder.x - arm.elbow.x, y: arm.shoulder.y - arm.elbow.y };
  const b = { x: arm.paw.x - arm.elbow.x, y: arm.paw.y - arm.elbow.y };
  const cos = (a.x * b.x + a.y * b.y) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y));
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

/** World positions of the open note's gripped edges, mirroring the rig's paper geometry. */
function noteEdges(frame: RigFrame) {
  const { paper } = frame;
  const half = ANATOMY.paperHalfWidth;
  const cos = Math.cos((paper.rotate * Math.PI) / 180);
  const sin = Math.sin((paper.rotate * Math.PI) / 180);
  const toWorld = (lx: number, ly: number) => ({
    x: paper.x + (cos * (lx + paper.shift) - sin * ly) * paper.scale,
    y: paper.y + (sin * (lx + paper.shift) + cos * ly) * paper.scale,
  });
  const extentRight = Math.max(0, half * paper.flap);
  return { left: toWorld(-half + 3, 3), right: toWorld(extentRight - 3, 3) };
}

// The component's schedule: the reply arrives a little after the minimum reading glance.
const READ_AT = PAPER_PHASE_MS.reach + PAPER_PHASE_MS.unfold;
const FOLD_AT = READ_AT + PAPER_PHASE_MS.minRead + 240;
const TALK_AT = FOLD_AT + PAPER_PHASE_MS.foldAndTuck;
const PAPER_PLAN: Array<[number, BuddyState]> = [
  [0, "reaching_paper"],
  [PAPER_PHASE_MS.reach, "unfolding_paper"],
  [READ_AT, "reading_paper"],
  [FOLD_AT, "folding_paper"],
  [TALK_AT, "talking"],
];

describe("Buddy rig engine", () => {
  it("starts and ends every ease exactly and respects each documented peak slope", () => {
    for (const [name, ease] of Object.entries(EASES) as Array<[keyof typeof EASES, (t: number) => number]>) {
      expect(ease(0)).toBeCloseTo(0, 6);
      expect(ease(1)).toBeCloseTo(1, 6);
      const n = 4000;
      let peak = 0;
      for (let i = 1; i <= n; i++) peak = Math.max(peak, Math.abs(ease(i / n) - ease((i - 1) / n)) * n);
      expect(peak).toBeLessThanOrEqual(EASE_PEAK[name] + 0.01);
    }
  });

  it("maps angles into joint windows and unwraps along the shortest arc", () => {
    expect(unwrapNear(350, 10)).toBe(-10);
    expect(unwrapNear(-170, 170)).toBe(190);
    expect(wrapInto(200, ELBOW_LO)).toBe(-160);
    expect(wrapInto(-180, ELBOW_LO)).toBe(-180);
    expect(wrapInto(-150, SHOULDER_LO.left)).toBe(210);
    expect(wrapInto(150, SHOULDER_LO.right)).toBe(-210);
  });

  it("keeps every state-to-state transition finite, smooth and anatomically valid", () => {
    // Violations are collected and asserted once: ~60k frames are checked.
    const problems: string[] = [];
    for (const from of STATES) {
      for (const to of STATES) {
        if (from === to) continue;
        const frames = run([[0, to]], 1400, from);
        const label = `${from} -> ${to}`;
        if (JSON.stringify(frames).includes("null")) problems.push(`${label}: non-finite value`);
        const step = maxPawStep(frames);
        if (step > MAX_PAW_STEP) problems.push(`${label}: paw moved ${step.toFixed(1)} units in one frame`);
        for (let i = 0; i < frames.length; i++) {
          for (const side of SIDES) {
            const arm = frames[i].arms[side];
            // Fixed bone lengths: no stretching, ever.
            const upper = dist(arm.shoulder, arm.elbow);
            const fore = dist(arm.elbow, arm.paw);
            if (Math.abs(upper - ANATOMY.upperArmLength) > 1e-3 || Math.abs(fore - ANATOMY.forearmLength) > 1e-3) {
              problems.push(`${label}: ${side} arm stretched`);
            }
            // The forearm never folds back through the upper arm.
            if (elbowInterior(arm) < 25) problems.push(`${label}: ${side} elbow folded flat`);
            // Arms change layer only at the flank waypoints, outside the torso silhouette.
            if (i > 0 && arm.behind !== frames[i - 1].arms[side].behind) {
              const outside = side === "right" ? arm.paw.x >= 213 : arm.paw.x <= 107;
              if (!outside) problems.push(`${label}: ${side} arm changed layer over the torso`);
            }
          }
          const { scaleX, scaleY } = frames[i].body;
          if (Math.min(scaleX, scaleY) < 0.94 || Math.max(scaleX, scaleY) > 1.06) {
            problems.push(`${label}: body squash out of range`);
          }
        }
      }
    }
    expect([...new Set(problems)]).toEqual([]);
  }, 30_000);

  it("retrieves the note from behind the hip, reads it in both paws, then tucks it away", () => {
    const frames = run(PAPER_PLAN, 3000);
    expect(maxPawStep(frames)).toBeLessThanOrEqual(7);
    const at = (ms: number) => frames[Math.round(ms / FRAME_MS)];

    // Reaching: the note appears only once the paw is behind the hip.
    const firstVisible = frames.find((f) => f.paper.visible)!;
    expect(firstVisible.paper.behind).toBe(true);
    expect(firstVisible.arms.right.behind).toBe(true);

    // Reading: fully open, in front, and both paws locked onto the sheet's edges.
    for (let ms = READ_AT + 32; ms <= FOLD_AT - 20; ms += FRAME_MS) {
      const f = at(ms);
      expect(f.paper.visible).toBe(true);
      expect(f.paper.behind).toBe(false);
      expect(f.paper.flap).toBeCloseTo(1, 2);
      const edges = noteEdges(f);
      expect(dist(f.arms.left.paw, edges.left)).toBeLessThan(0.75);
      expect(dist(f.arms.right.paw, edges.right)).toBeLessThan(0.75);
    }

    // Folded and carried behind the body before Buddy starts to speak.
    const talk = at(TALK_AT);
    expect(!talk.paper.visible || talk.paper.behind).toBe(true);
    expect(talk.paper.flap).toBeLessThan(-0.9);

    // Tucked away for good; the paw comes back to the front.
    const end = frames[frames.length - 1];
    expect(end.paper.visible).toBe(false);
    expect(end.arms.right.behind).toBe(false);
    expect(end.arms.left.behind).toBe(false);
  });

  it("folds and tucks the note away whenever the reply flow is cut short", () => {
    const problems: string[] = [];
    const plans: Array<[string, Array<[number, BuddyState]>, number]> = [];
    for (const cancelAt of [200, 520, 760, 980, READ_AT + 200, FOLD_AT + 150]) {
      const plan = PAPER_PLAN.filter(([t]) => t < cancelAt);
      plans.push([`cancel at ${cancelAt}`, [...plan, [cancelAt, "idle"]], cancelAt]);
    }
    // The reply's gesture starts while the paw is still carrying the note.
    plans.push(["gesture mid-tuck", [...PAPER_PLAN, [TALK_AT + 60, "pointing"]], FOLD_AT]);
    plans.push(["second interruption", [...PAPER_PLAN.slice(0, 3), [READ_AT + 200, "idle"], [READ_AT + 330, "waving"]], READ_AT + 200]);
    for (const [label, plan, from] of plans) {
      const frames = run(plan, from + 1800);
      const step = maxPawStep(frames);
      if (step > MAX_PAW_STEP) problems.push(`${label}: paw moved ${step.toFixed(1)} units in one frame`);
      for (const f of frames.slice(Math.round(from / FRAME_MS))) {
        // In front of the body the note is either fully there or gone: it never fades mid-air.
        if (f.paper.visible && !f.paper.behind && f.paper.opacity < 0.95) {
          problems.push(`${label}: note faded in front of the body`);
          break;
        }
      }
      const end = frames[frames.length - 1];
      if (end.paper.visible) problems.push(`${label}: note still visible at the end`);
      if (end.arms.right.behind) problems.push(`${label}: right paw left behind the hip`);
    }
    expect(problems).toEqual([]);
  });

  it("never leaves the note floating when reading starts without an unfold step", () => {
    const frames = run([[0, "reading_paper"]], 1500, "waving");
    expect(maxPawStep(frames)).toBeLessThanOrEqual(MAX_PAW_STEP);
    const settled = frames[frames.length - 1];
    const edges = noteEdges(settled);
    expect(dist(settled.arms.left.paw, edges.left)).toBeLessThan(0.75);
    expect(dist(settled.arms.right.paw, edges.right)).toBeLessThan(0.75);
  });

  it("absorbs rapid interruptions mid-choreography without limb jumps", () => {
    const rng = seededRandom(5);
    const plan: Array<[number, BuddyState]> = [];
    let t = 0;
    while (t < 5000) {
      plan.push([t, STATES[Math.floor(rng() * STATES.length)]]);
      t += 48 + Math.floor(rng() * 220);
    }
    const frames = run(plan, 5600);
    expect(JSON.stringify(frames).includes("null")).toBe(false);
    expect(maxPawStep(frames)).toBeLessThanOrEqual(MAX_PAW_STEP);
    for (const f of frames) {
      for (const side of SIDES) expect(elbowInterior(f.arms[side])).toBeGreaterThanOrEqual(25);
    }
  });

  it("settles quickly and then holds perfectly still under reduced motion", () => {
    const frames = run([[0, "waving"], [900, "scared_freeze"]], 1800, "idle", true);
    const still = (from: number, to: number) => {
      const a = frames[Math.round(from / FRAME_MS)];
      for (let ms = from; ms <= to; ms += FRAME_MS) {
        const f = frames[Math.round(ms / FRAME_MS)];
        expect(f.body).toEqual(a.body);
        expect(f.arms.left.paw).toEqual(a.arms.left.paw);
        expect(f.arms.right.paw).toEqual(a.arms.right.paw);
        expect(f.tail.rotate).toBeCloseTo(a.tail.rotate, 6);
      }
    };
    still(400, 880);
    still(1300, 1800);
  });

  it("draws a closed, finite tapered limb outline", () => {
    const d = limbOutline({ x: 121, y: 203 }, { x: 118, y: 219 }, { x: 131, y: 231 }, 0, 9, 6);
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    expect(d.includes("NaN")).toBe(false);
  });
});
