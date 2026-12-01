/** Small browser polyfills for older school devices (iOS Safari < 16,
 * older Chromebooks). Loaded once before the app renders. */
type Radii = number | DOMPointInit | Iterable<number | DOMPointInit>;

function firstRadius(radii: Radii | undefined): number {
  if (typeof radii === "number") return radii;
  if (radii && typeof radii === "object") {
    if (Symbol.iterator in radii) {
      for (const value of radii as Iterable<number | DOMPointInit>)
        return typeof value === "number" ? value : (value.x ?? 0);
      return 0;
    }
    return (radii as DOMPointInit).x ?? 0;
  }
  return 0;
}

/** Same path as CanvasRenderingContext2D.roundRect for a single radius. */
export function roundRectPath(
  path: Pick<CanvasPath, "moveTo" | "arcTo" | "closePath">,
  x: number,
  y: number,
  width: number,
  height: number,
  radii?: Radii,
) {
  const r = Math.max(
    0,
    Math.min(firstRadius(radii), Math.abs(width) / 2, Math.abs(height) / 2),
  );
  path.moveTo(x + r, y);
  path.arcTo(x + width, y, x + width, y + height, r);
  path.arcTo(x + width, y + height, x, y + height, r);
  path.arcTo(x, y + height, x, y, r);
  path.arcTo(x, y, x + width, y, r);
  path.closePath();
}

/** RFC 4122 version 4 id from 16 random bytes. */
export function uuidFromBytes(bytes: Uint8Array): string {
  const b = Uint8Array.from(bytes.subarray(0, 16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function installCompat() {
  // crypto.randomUUID only exists on HTTPS/localhost. Classroom devices that
  // open the dev server by LAN address (http://192.168…) still need ids to
  // start a focus session.
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID !== "function" &&
    typeof crypto.getRandomValues === "function"
  ) {
    try {
      Object.defineProperty(crypto, "randomUUID", {
        configurable: true,
        value: () => uuidFromBytes(crypto.getRandomValues(new Uint8Array(16))),
      });
    } catch {
      /* Read-only crypto object: callers keep their own fallbacks. */
    }
  }
  if (
    typeof AbortSignal !== "undefined" &&
    typeof AbortSignal.timeout !== "function"
  ) {
    AbortSignal.timeout = (ms: number) => {
      const controller = new AbortController();
      setTimeout(
        () => controller.abort(new DOMException("Timed out", "TimeoutError")),
        ms,
      );
      return controller.signal;
    };
  }
  if (
    typeof CanvasRenderingContext2D !== "undefined" &&
    typeof CanvasRenderingContext2D.prototype.roundRect !== "function"
  ) {
    CanvasRenderingContext2D.prototype.roundRect = function (
      this: CanvasRenderingContext2D,
      x: number,
      y: number,
      width: number,
      height: number,
      radii?: Radii,
    ) {
      roundRectPath(this, x, y, width, height, radii);
    };
  }
}
