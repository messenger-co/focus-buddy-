import { useEffect, useRef } from "react";
import { motionAllowed } from "../../foundation/motion";
import {
  arrived,
  makeKernels,
  placeKernels,
  pointOn,
  seeded,
  SPRITES,
  type Course,
  type Place,
  type Shape,
  type Zone,
} from "./kernels";

/** One popped kernel, drawn once per variant and then stamped: soft lobes, no outlines. */
function drawSprite(variant: number, size: number): HTMLCanvasElement | null {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const random = seeded(variant * 131 + 17);
  const c = size / 2;
  const turn = random() * Math.PI * 2;
  // One big burst and a few smaller ones pushed out on uneven sides, as a real kernel pops.
  const lobes = [{ a: turn, d: 0.07, r: 0.235 }];
  const extra = 3 + (variant % 3);
  for (let i = 0; i < extra; i++)
    lobes.push({
      a: turn + 0.8 + (i / extra) * Math.PI * 1.9 + (random() - 0.5) * 0.7,
      d: 0.17 + random() * 0.09,
      r: 0.12 + random() * 0.085,
    });
  const at = (l: { a: number; d: number }) => [c + Math.cos(l.a) * l.d * size, c + Math.sin(l.a) * l.d * size] as const;
  const disc = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.fillStyle = "#e9bd74";
  for (const l of lobes) {
    const [x, y] = at(l);
    disc(x + size * 0.012, y + size * 0.022, l.r * size);
  }
  for (const l of lobes) {
    const [x, y] = at(l);
    const r = l.r * size * 0.95;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r);
    g.addColorStop(0, "#fffefa");
    g.addColorStop(0.55, "#fff6e0");
    g.addColorStop(0.86, "rgba(255, 233, 190, 0.92)");
    g.addColorStop(1, "rgba(250, 218, 156, 0.35)");
    ctx.fillStyle = g;
    disc(x, y, r);
  }
  // A fleck of the hull it popped from.
  const [hx, hy] = at(lobes[1]);
  ctx.fillStyle = "rgba(186, 118, 38, 0.5)";
  ctx.beginPath();
  ctx.ellipse((hx + c) / 2, (hy + c) / 2, size * 0.05, size * 0.024, turn, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

/**
 * The field of kernels. `gathered` pulls them onto the thread or ring; letting
 * go scatters them again. With `alive`, a mouse pointer makes nearby kernels
 * dodge, as attention does when it is chased. Kernels keep clear of anything in
 * the same parent marked data-gather-clear, so they never drift behind text.
 * Runs only while on screen; with reduced motion it draws the finished picture
 * and stays still.
 */
export default function GatherCanvas({
  gathered,
  shape = "thread",
  count = 44,
  seed = 7,
  zone,
  narrow,
  places,
  line: lined = true,
  radius,
  course,
  alive = false,
  rest = false,
  color = "#ffc857",
  className = "",
  onProgress,
}: {
  gathered: boolean;
  shape?: Shape;
  count?: number;
  seed?: number;
  /** The part of the field the kernels drift in while scattered. */
  zone?: Zone;
  /** Fewer kernels in another part of the field when it is narrower than 700 px. */
  narrow?: { count: number; zone: Zone };
  /** Every kernel set by hand, instead of `count` of them spread over `zone`. */
  places?: readonly Place[];
  /** Draw the thread or ring the kernels gather on; false when the page draws it. */
  line?: boolean;
  /** Ring radius as a share of the smaller side. */
  radius?: number;
  /** Where the thread runs, when it has to keep off what lies over the middle. */
  course?: Course;
  alive?: boolean;
  /** Stop drawing once settled: for a screen that is meant to be left alone. */
  rest?: boolean;
  /** Colour of the thread or ring, as #rrggbb. */
  color?: string;
  className?: string;
  /** 0 scattered, 1 gathered; called as it changes. */
  onProgress?: (g: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef(gathered);
  const report = useRef(onProgress);
  const resting = useRef(rest);
  const wake = useRef<() => void>(() => {});
  report.current = onProgress;

  useEffect(() => {
    target.current = gathered;
    resting.current = rest;
    wake.current();
  }, [gathered, rest]);

  const zoneKey = JSON.stringify([zone, narrow, course, places]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver !== "function" || typeof IntersectionObserver !== "function") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const moving = motionAllowed();
    const small = Boolean(narrow) && canvas.getBoundingClientRect().width < 700;
    const kernels = places
      ? placeKernels(places, seed)
      : small
        ? makeKernels(narrow!.count, seed, narrow!.zone)
        : makeKernels(count, seed, zone);
    const push = kernels.map(() => ({ x: 0, y: 0 }));
    /** Where each one really drifts, in pixels, once it has been moved off the text. */
    let homes = kernels.map(() => ({ x: 0, y: 0 }));
    const sprites = Array.from({ length: SPRITES }, (_, i) => drawSprite(i, 72));
    let w = 0;
    let h = 0;
    let g = target.current ? 1 : 0;
    let told = -1;
    let frame = 0;
    let last = 0;
    let visible = !moving;
    let pointer: { x: number; y: number } | null = null;

    const tell = () => {
      if (Math.abs(g - told) < 0.002 && !(g === 0 || g === 1)) return;
      if (told === g) return;
      told = g;
      report.current?.(g);
    };

    const line = (alpha: number, time: number) => {
      const steps = shape === "ring" ? 90 : 56;
      const upTo = shape === "ring" ? alpha : 1;
      const path = () => {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const [x, y] = pointOn(shape, (i / steps) * upTo, w, h, radius, course);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
      };
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      let paint: string | CanvasGradient = color;
      if (shape === "thread") {
        const fade = ctx.createLinearGradient(0, 0, w, 0);
        fade.addColorStop(0, `${color}00`);
        fade.addColorStop(0.16, color);
        fade.addColorStop(0.84, color);
        fade.addColorStop(1, `${color}00`);
        paint = fade;
      }
      ctx.strokeStyle = paint;
      for (const [width, share] of [[16, 0.1], [8, 0.2], [2.6, 1]] as const) {
        ctx.globalAlpha = alpha * share;
        ctx.lineWidth = width;
        path();
        ctx.stroke();
      }
      if (moving && alpha > 0.9) {
        // A spark that keeps running along what is being held together.
        const [x, y] = pointOn(shape, (time * 0.00016) % 1, w, h, radius, course);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 15);
        glow.addColorStop(0, "rgba(255, 246, 220, 0.95)");
        glow.addColorStop(1, "rgba(255, 205, 100, 0)");
        ctx.globalAlpha = alpha;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h);
      if (!w || !h) return;
      const thread = Math.max(0, (g - 0.35) / 0.65);
      if (lined && thread > 0.01) line(thread * thread * (3 - 2 * thread), time);
      const drift = moving ? time * 0.001 : 0;
      kernels.forEach((k, i) => {
        const p = arrived(g, k.lag);
        const free = 1 - p;
        const nudge = push[i];
        if (pointer && free > 0.2) {
          const kx = homes[i].x + nudge.x;
          const ky = homes[i].y + nudge.y;
          const dx = kx - pointer.x;
          const dy = ky - pointer.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 120) {
            const away = ((120 - d) / 120) ** 2 * 9;
            nudge.x += (dx / d) * away;
            nudge.y += (dy / d) * away;
          }
        }
        nudge.x *= 0.94;
        nudge.y *= 0.94;
        const hx = homes[i].x + Math.sin(drift * k.speed + k.phase) * 16 + nudge.x;
        const hy = homes[i].y + Math.cos(drift * k.speed * 0.83 + k.phase * 1.7) * 12 + nudge.y;
        const [tx, ty] = pointOn(shape, k.t, w, h, radius, course);
        // Not a straight line in: each one swings round a little on its way.
        const swing = Math.sin(p * Math.PI) * (k.spin * 90);
        const x = hx + (tx - hx) * p - ((ty - hy) / (h || 1)) * swing;
        const y = hy + (ty - hy) * p + ((tx - hx) / (w || 1)) * swing;
        const size = k.r * 2.7 * (1 - p * 0.72);
        const sprite = sprites[k.sprite];
        if (!sprite || size < 0.6) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(k.phase + drift * k.spin * (0.4 + free));
        ctx.globalAlpha = (k.r < 7 ? 0.62 : 0.96) * (1 - p * 0.25);
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
        ctx.restore();
      });
      ctx.globalAlpha = 1;
    };

    const tick = (time: number) => {
      frame = 0;
      if (!visible) return;
      const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
      last = time;
      const goal = target.current ? 1 : 0;
      g += (goal - g) * (1 - Math.exp(-dt * (goal ? 2.9 : 4.4)));
      if (Math.abs(goal - g) < 0.006) g = goal;
      tell();
      draw(time);
      if (resting.current && g === goal) return;
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!moving) {
        g = target.current ? 1 : 0;
        tell();
        draw(0);
        return;
      }
      if (!frame && visible) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };
    wake.current = start;

    const host = canvas.parentElement;
    /** Kernels whose place falls on marked text move to the nearest free side. */
    const clear = (box: DOMRect) => {
      const zones = [...(host?.querySelectorAll<HTMLElement>("[data-gather-clear]") ?? [])].map((el) => {
        const r = el.getBoundingClientRect();
        return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top };
      });
      homes = kernels.map((k) => {
        const spot = { x: k.x * w, y: k.y * h };
        const room = 20 + k.r * 1.4;
        for (const z of zones) {
          if (spot.x < z.l - room || spot.x > z.r + room || spot.y < z.t - room || spot.y > z.b + room) continue;
          const ways = [
            { gap: spot.y - z.t + room, x: spot.x, y: z.t - room },
            { gap: z.b - spot.y + room, x: spot.x, y: z.b + room },
            { gap: z.r - spot.x + room, x: z.r + room, y: spot.y },
          ].filter((way) => way.x < w - 6 && way.y > 6 && way.y < h - 6);
          const best = ways.sort((a, b) => a.gap - b.gap)[0];
          if (best) Object.assign(spot, { x: best.x, y: best.y });
        }
        return spot;
      });
    };
    const resize = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.width;
      h = box.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      clear(box);
      draw(0);
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    resize();
    const seen = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) start();
    });
    if (moving) seen.observe(canvas);
    else start();

    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const leave = () => {
      pointer = null;
    };
    if (alive && moving && host) {
      host.addEventListener("pointermove", move, { passive: true });
      host.addEventListener("pointerleave", leave);
    }
    return () => {
      wake.current = () => {};
      if (frame) cancelAnimationFrame(frame);
      sizes.disconnect();
      seen.disconnect();
      host?.removeEventListener("pointermove", move);
      host?.removeEventListener("pointerleave", leave);
    };
    // The zones and the course are compared by value: callers write them inline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape, count, seed, zoneKey, lined, radius, alive, color]);

  return <canvas ref={canvasRef} className={`ui-gather ${className}`.trim()} aria-hidden="true" />;
}
