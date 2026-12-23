/**
 * One number on a critically damped spring. It can be sent somewhere else at
 * any moment and turns without a jolt, because it keeps its speed.
 */
export class Glide {
  v = 0;
  constructor(public x = 0) {}

  to(target: number, seconds: number, pull = 7.5): number {
    const gap = this.x - target;
    const c = this.v + pull * gap;
    const fade = Math.exp(-pull * seconds);
    this.x = target + (gap + c * seconds) * fade;
    this.v = (this.v - pull * c * seconds) * fade;
    return this.x;
  }

  put(x: number): number {
    this.x = x;
    this.v = 0;
    return x;
  }
}
