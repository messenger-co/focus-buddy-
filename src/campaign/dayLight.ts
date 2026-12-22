/** Between `a` and `b` something grows from 0 to 1, softly at both ends. */
const grow = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The light over the river at an hour of the day, each part 0 to 1. `low` is the
 * glow of the morning and the evening, and stays on under the `day` that covers
 * it; `warm` is only the time around sunrise and sunset; `dark` is the night. The
 * sun rises at 6 and sets at 18. An hour past 24 is the day after.
 */
export function lightAt(hour: number) {
  const height = Math.sin(((hour - 6) / 12) * Math.PI);
  return {
    day: grow(0.02, 0.44, height),
    low: grow(-0.44, -0.02, height),
    warm: Math.exp(-(((height - 0.02) / 0.25) ** 2)),
    dark: 1 - grow(-0.36, 0.04, height),
  };
}

/** The same, as the custom properties the window is painted with. `--sun` turns the sun and the moon about the horizon. */
export function skyAt(hour: number): Record<string, string> {
  const light = Object.entries(lightAt(hour)).map(([name, share]) => [`--${name}`, share.toFixed(3)]);
  return { ...Object.fromEntries(light), "--sun": `${((hour - 12) * 15).toFixed(2)}deg` };
}
