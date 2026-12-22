/**
 * The picture behind the site's one signature motion: popcorn kernels drift
 * about, the way attention does, and gather into a golden thread (or the ring
 * of the 20 minutes) when the visitor holds on to one thing. Pure geometry, so
 * it can be tested without a canvas.
 */
export type Kernel = {
  /** Where it drifts while scattered, as a share of the field. */
  x: number;
  y: number;
  /** Its place along the thread or ring, 0 to 1. */
  t: number;
  /** Radius in pixels. */
  r: number;
  /** Phase and speed of the drift. */
  phase: number;
  speed: number;
  spin: number;
  sprite: number;
  /** How late it answers the pull, 0 to MAX_LAG. */
  lag: number;
};

export type Shape = "thread" | "ring";
export type Zone = { x0: number; x1: number; y0: number; y1: number };

export const SPRITES = 6;
export const MAX_LAG = 0.38;
const WHOLE: Zone = { x0: 0.03, x1: 0.97, y0: 0.06, y1: 0.94 };

/** Small repeatable random source: the same seed always scatters the same way. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Kernels spread over the zone without clumps: one per cell of a loose grid,
 * nudged about inside its cell.
 */
export function makeKernels(count: number, seed = 7, zone: Zone = WHOLE): Kernel[] {
  const random = seeded(seed);
  const cols = Math.max(1, Math.ceil(Math.sqrt(count * 1.7)));
  const rows = Math.max(1, Math.ceil(count / cols));
  const cells = Array.from({ length: cols * rows }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.slice(0, count).map((cell, i) => {
    const cx = ((cell % cols) + 0.12 + random() * 0.76) / cols;
    const cy = (Math.floor(cell / cols) + 0.12 + random() * 0.76) / rows;
    const big = random();
    return {
      x: zone.x0 + cx * (zone.x1 - zone.x0),
      y: zone.y0 + cy * (zone.y1 - zone.y0),
      t: (i + 0.5) / count,
      r: big > 0.82 ? 13 + random() * 5 : big > 0.42 ? 8 + random() * 4 : 3.5 + random() * 3,
      phase: random() * Math.PI * 2,
      speed: 0.25 + random() * 0.5,
      spin: (random() - 0.5) * 0.7,
      sprite: Math.floor(random() * SPRITES),
      lag: random() * MAX_LAG,
    };
  });
}

/** One kernel put somewhere on purpose: its place as shares of the field, and its radius in pixels. */
export type Place = readonly [x: number, y: number, r: number];

/** Kernels set by hand, for a field that has to keep off what is drawn in it. */
export const placeKernels = (places: readonly Place[], seed = 7): Kernel[] =>
  makeKernels(places.length, seed).map((k, i) => ({ ...k, x: places[i][0], y: places[i][1], r: places[i][2] }));

/** Where the thread runs: its height in the field and how far it swells, as shares of the field. */
export type Course = { y: number; swell: number };
const MIDDLE: Course = { y: 0.52, swell: 0.17 };

/** The thread of the key visual: it swells once, dips, and runs on to the desk. */
export function threadPoint(t: number, w: number, h: number, course: Course = MIDDLE): [number, number] {
  const y = course.y - course.swell * Math.sin(t * Math.PI * 1.9 + 0.35) * (1 - t * 0.35);
  return [t * w, y * h];
}

/** A point of the field, as shares of its width and height. */
export type Spot = readonly [x: number, y: number];
const CENTRE: Spot = [0.5, 0.5];

/** The ring of 20 minutes, starting at twelve o'clock. */
export function ringPoint(t: number, w: number, h: number, radius = 0.36, centre: Spot = CENTRE): [number, number] {
  const angle = -Math.PI / 2 + t * Math.PI * 2;
  const r = Math.min(w, h) * radius;
  return [w * centre[0] + Math.cos(angle) * r, h * centre[1] + Math.sin(angle) * r];
}

export const pointOn = (shape: Shape, t: number, w: number, h: number, radius?: number, course?: Course, centre?: Spot) =>
  shape === "ring" ? ringPoint(t, w, h, radius, centre) : threadPoint(t, w, h, course);

/**
 * One kernel that keeps popping out of `from`: how far it has flown towards its
 * place (0 to 1), its size and its opacity, at `life` (0 to 1) of one flight.
 */
export function flight(life: number): { out: number; size: number; alpha: number } {
  const rise = Math.min(1, life / 0.6);
  return {
    out: 1 - (1 - rise) ** 3,
    size: Math.min(1, 0.25 + life / 0.16),
    alpha: Math.min(1, life / 0.05) * Math.min(1, (1 - life) / 0.2),
  };
}

/** How far one kernel has come when the whole field is at `g`, eased at both ends. */
export function arrived(g: number, lag: number): number {
  const p = Math.max(0, Math.min(1, (g - lag) / (1 - lag)));
  return p * p * (3 - 2 * p);
}
