/**
 * The water a student rides in "90 giây với cơn muốn lướt". Pure shapes, so
 * they can be tested without a canvas: x runs from 0 to 1 across the water,
 * height from 0 (calm) to 1 (the top of the swell). The wave is a picture of
 * staying with a feeling; it is not a measurement of the student.
 */
const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));
export const smooth = (p: number) => {
  const c = clamp(p);
  return c * c * (3 - 2 * c);
};

/** The slope the kernel slides along to say how strong the urge is: calm at the left, high at the right. */
export const slope = (x: number) => 0.05 + 0.95 * clamp(x) ** 1.75;

/**
 * The wave of the 90 seconds: it rises, crests a little before the middle, then
 * settles. `wide` spreads it for a narrow screen, where it would stand up like a spike.
 */
export function swell(x: number, wide = 1) {
  const from = clamp(x) - 0.42;
  return Math.exp(-((from / ((from < 0 ? 0.19 : 0.24) * wide)) ** 2));
}

/** Where a level from 1 to 10 sits across the water, and the level under a finger. */
export const levelX = (level: number) => (clamp(level, 1, 10) - 0.5) / 10;
export const levelAt = (x: number) => clamp(Math.floor(clamp(x) * 10) + 1, 1, 10);

/** A slow breath: 1 at the end of the 4 seconds in, back to 0 after the 6 seconds out. */
export const BREATH_IN = 4;
export const BREATH_OUT = 6;
export function breath(seconds: number) {
  const s = Math.max(0, seconds) % (BREATH_IN + BREATH_OUT);
  return smooth(s < BREATH_IN ? s / BREATH_IN : 1 - (s - BREATH_IN) / BREATH_OUT);
}

/** The weather over the water, 0 to 1: still at level 1, heavy cloud and rain at level 10. */
export const stormAt = (level: number) => smooth((clamp(level, 1, 10) - 1) / 9);

/** During the ride the weather holds until the crest, and clears on the way down. `x` is the place on the wave. */
export const stormDuring = (x: number, level: number) => stormAt(level) * (x < 0.42 ? 1 : swell(x));

/** How much of the morning has come after a share of the 90 seconds. The night lasts until the crest. */
export const dawnAt = (share: number) => smooth((clamp(share) - 0.4) / 0.55);
