/** What a test gets from the room around it: a way to say that it is over, and what came out. */
export type Play = { done: (mark: string) => void };

export const seconds = (value: number): string => value.toFixed(1).replace(".", ",");
export const mean = (list: readonly number[]): number => list.reduce((sum, one) => sum + one, 0) / Math.max(1, list.length);
export function shuffled<T>(list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
