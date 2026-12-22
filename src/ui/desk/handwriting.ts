import { seeded } from "../gather/kernels";

/** Joined-up letter shapes in units of 1: how far each one moves the pen on, and its strokes. */
const LETTERS: readonly (readonly [width: number, strokes: readonly (readonly number[])[]])[] = [
  // a round one, a hump, a cup, a tall loop, a tail
  [3, [[2.6, -0.6, 4.6, -5.4, 2.2, -5.6], [-2.2, -0.1, -3.2, 5.6, 0.8, 5.6]]],
  [4.4, [[0.5, -2.6, 1, -5, 2.2, -5], [1.3, 0, 0.7, 4.8, 2.2, 5]]],
  [4.7, [[0, 0, 0.2, -4.5, 0.8, -4.8], [-0.3, 2, -0.6, 4.8, 1, 4.8], [1.2, 0, 1.6, -2.4, 1.9, -4.6], [-0.2, 1.8, -0.3, 4.4, 1, 4.6]]],
  [3.6, [[3, -2, 5.2, -11.5, 2.8, -12.3], [-2.2, -0.4, -3, 12, 0.8, 12.3]]],
  [4.8, [[0.6, -3.5, 3.6, -5.2, 4, -2.6], [0.2, 3, -1, 9.5, -2.6, 10], [-1.8, 0.2, 0.3, -6, 3.4, -7.4]]],
];
/** Round letters and humps come up most, tall ones and tails now and then. */
const ORDER = [0, 1, 2, 0, 1, 3, 2, 0, 1, 4];
const n = (v: number) => Number(v.toFixed(1));

/**
 * One line of handwriting as an SVG path: short words with a mark over some of
 * them, as Vietnamese has, the same every time for the same seed. It is only
 * ever a picture of writing, so it spells nothing.
 */
export function handwriting(seed: number, x0: number, y: number, x1: number, size = 1.5): string {
  const random = seeded(seed);
  let path = "";
  let x = x0;
  while (x < x1 - size * 9) {
    const start = x;
    path += `M${n(x)} ${n(y)}`;
    const letters = 2 + Math.floor(random() * 4);
    for (let i = 0; i < letters; i++) {
      const [wide, strokes] = LETTERS[ORDER[Math.floor(random() * ORDER.length)]];
      for (const stroke of strokes) path += `c${stroke.map((v) => n(v * size)).join(" ")}`;
      x += wide * size;
    }
    if (random() > 0.4) path += `M${n((start + x) / 2)} ${n(y - 8.4 * size)}l${n(2 * size)} ${n((random() > 0.5 ? -1.5 : 1.5) * size)}`;
    x += (3.4 + random() * 1.4) * size;
  }
  return path;
}
