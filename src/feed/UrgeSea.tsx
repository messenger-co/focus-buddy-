import { useEffect, useRef, type RefObject } from "react";
import { motionAllowed } from "../foundation/motion";
import { drawKernel } from "../ui/gather/sprite";
import { breath, levelX, slope, smooth, swell } from "./sea";
import { URGE_SECONDS } from "./urge";

export type SeaView =
  /** Rating: the kernel lies on a slope, at the level chosen; `earlier` leaves a mark at the first rating. */
  | { kind: "scale"; level: number | null; earlier: number | null }
  /** The 90 seconds: the kernel rides the whole wave from left to right. */
  | { kind: "ride"; startedAt: number; force: number };

/** Where the kernel waits before anything is chosen. */
const REST_X = 0.16;
/** Loose kernels in the air above the ride; each settles on the thread as the student passes under it. */
const LOOSE = 9;
const GOLD = "#ffc857";
const FOAM = "#8ff0cd";

type Ring = { x: number; at: number; force: number };

/**
 * The night sea behind the whole exercise. It fills its parent; the water moves
 * inside `band`, and below that it is deep enough to carry text and buttons.
 * `label` is carried along above the kernel. Runs only while on screen; with
 * reduced motion it draws still pictures, one for each change.
 */
export default function UrgeSea({
  view,
  tick,
  band,
  label,
}: {
  view: SeaView;
  /** Changes when a still picture has to be drawn again. */
  tick: number;
  band: RefObject<HTMLElement | null>;
  label: RefObject<HTMLElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const seen = useRef(view);
  const wake = useRef<() => void>(() => {});
  seen.current = view;

  useEffect(() => {
    wake.current();
  }, [view, tick]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || typeof ResizeObserver !== "function" || typeof IntersectionObserver !== "function") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const moving = motionAllowed();
    const big = drawKernel(4, 176);
    const small = Array.from({ length: 6 }, (_, i) => drawKernel(i, 84));
    let w = 0;
    let h = 0;
    /** The highest and the calmest the water gets, in pixels from the top. */
    let top = 0;
    let calm = 0;
    let ride = seen.current.kind === "ride" ? 1 : 0;
    let kx = REST_X;
    let force = 0.6;
    let shown = 0;
    let rings: Ring[] = [];
    let frame = 0;
    let last = 0;
    let visible = !moving;
    const settled = Array.from({ length: LOOSE }, () => 0);

    /** On a narrow screen the ride is a broad, lower wave: a hill to sit on, not a spike. */
    const height = (x: number) => {
      const p = smooth(ride);
      const low = Math.min(1, (w * 0.5) / Math.max(1, calm - top));
      return slope(x) * (1 - p) + swell(x, w < 700 ? 1.3 : 1) * (0.66 + 0.34 * force) * low * p;
    };
    const surface = (x: number, time: number, layer = 0) => {
      const up = height(x);
      const px = x * w;
      const size = (3.2 + 3.4 * up) * (1 + layer * 0.35);
      let y = calm - (calm - top) * up * (1 - layer * 0.1) - layer * 15;
      y += Math.sin(px * 0.0135 - time * (1.05 - layer * 0.25) + layer * 2.1) * size * 0.62;
      y += Math.sin(px * 0.024 + time * (0.7 + layer * 0.2) + layer) * size * 0.38;
      if (!layer)
        for (const ring of rings) {
          const age = time - ring.at;
          const far = Math.abs(px - ring.x);
          y += Math.cos(far * 0.075 - age * 7) * ring.force * Math.exp(-age * 2) * Math.exp(-((far / (46 + age * 130)) ** 2));
        }
      return y;
    };
    const trace = (time: number, layer: number, from = 0, to = 1, sink = 0) => {
      const steps = Math.max(2, Math.ceil(((to - from) * w) / 7));
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const x = from + ((to - from) * i) / steps;
        const y = surface(x, time, layer) + sink;
        if (i) ctx.lineTo(x * w, y);
        else ctx.moveTo(x * w, y);
      }
    };
    const fill = (time: number, layer: number, paint: string | CanvasGradient) => {
      trace(time, layer);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fillStyle = paint;
      ctx.fill();
    };
    const thread = (time: number, from: number, to: number, alpha: number) => {
      if (to - from < 0.004 || alpha < 0.01) return;
      ctx.strokeStyle = GOLD;
      ctx.lineCap = "round";
      for (const [width, share] of [[15, 0.12], [8, 0.2], [3, 1]] as const) {
        ctx.globalAlpha = alpha * share;
        ctx.lineWidth = width;
        trace(time, 0, from, to);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    const stamp = (sprite: HTMLCanvasElement | null, x: number, y: number, size: number, turn: number, alpha: number) => {
      if (!sprite || size < 1) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
      ctx.restore();
    };

    const draw = (now: number, dt: number) => {
      const v = seen.current;
      const time = moving ? now / 1000 : 0;
      ctx.clearRect(0, 0, w, h);
      if (!w || !h) return;
      const size = Math.min(66, 42 + w * 0.022);

      const deep = ctx.createLinearGradient(0, top, 0, h);
      deep.addColorStop(0, "#1b7a63");
      deep.addColorStop(0.45, "#0f5a47");
      deep.addColorStop(1, "#0a4436");
      ctx.globalAlpha = 0.3;
      fill(time, 2, "#1d8169");
      ctx.globalAlpha = 0.5;
      fill(time, 1, "#17715b");
      ctx.globalAlpha = 1;

      const at = (x: number) => surface(x, time) - size * 0.2;
      const lean = (x: number) => Math.atan2(surface(x + 0.02, time) - surface(x - 0.02, time), 0.04 * w) * 0.75;
      const y = at(kx);
      // A light round the kernel. During the ride it swells and fades with a slow breath.
      const lung = v.kind === "ride" ? (moving ? breath((Date.now() - v.startedAt) / 1000) : 0.4) : 0.18 + 0.14 * Math.sin(time * 2.4);
      const reach = size * (1.05 + 1.15 * Math.max(0, lung));
      const halo = ctx.createRadialGradient(kx * w, y, size * 0.2, kx * w, y, reach);
      halo.addColorStop(0, "rgba(255, 214, 128, 0.62)");
      halo.addColorStop(0.55, "rgba(255, 200, 87, 0.2)");
      halo.addColorStop(1, "rgba(255, 200, 87, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(kx * w - reach, y - reach, reach * 2, reach * 2);

      const earlier = v.kind === "scale" && v.level !== null ? v.earlier : null;
      if (earlier !== null) stamp(big, levelX(earlier) * w, at(levelX(earlier)), size * 0.9, lean(levelX(earlier)), 0.34 * shown);
      stamp(big, kx * w, y, size, lean(kx) + (moving ? Math.sin(time * 0.9) * 0.05 : 0), 1);

      ctx.globalAlpha = 0.93;
      fill(time, 0, deep);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = FOAM;
      ctx.lineCap = "round";
      for (const [sink, alpha, width] of [[64, 0.09, 1.5], [36, 0.15, 1.5], [15, 0.24, 1.5], [0, 0.85, 2.4]] as const) {
        ctx.globalAlpha = alpha;
        ctx.lineWidth = width;
        trace(time, 0, 0, 1, sink);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      const going = smooth(ride);
      if (v.kind === "ride") thread(time, 0, kx, going);
      else if (earlier !== null) thread(time, Math.min(kx, levelX(earlier)), Math.max(kx, levelX(earlier)), shown);

      // What is still in the air settles on the thread once the student has passed under it.
      for (let i = 0; i < LOOSE; i++) {
        const x = (i + 0.72) / (LOOSE + 0.35);
        const goal = v.kind === "ride" && going > 0.6 && kx > x ? 1 : 0;
        settled[i] = moving ? settled[i] + Math.max(-dt * 2, Math.min(dt * 0.55, goal - settled[i])) : goal;
        const down = smooth(settled[i]);
        const air = surface(x, time) - (i % 2 ? 78 : 52) - Math.sin(time * 0.6 + i * 1.7) * 7;
        const rest = surface(x, time) - 3;
        const scale = (i % 3 ? 25 : 31) * (1 - down * 0.58);
        stamp(small[i % small.length], x * w + Math.sin(time * 0.45 + i) * 6 * (1 - down), air + (rest - air) * down, scale, i + time * 0.18 * (1 - down), going * (0.86 + 0.14 * down));
      }

      const tag = label.current;
      if (tag) {
        const half = tag.offsetWidth / 2 + 10;
        const lx = Math.min(w - half, Math.max(half, kx * w));
        tag.style.transform = `translate(${lx.toFixed(1)}px, ${(y - size * 0.62).toFixed(1)}px)`;
      }
    };

    const step = (dt: number) => {
      const v = seen.current;
      const ease = (speed: number) => 1 - Math.exp(-dt * speed);
      ride += ((v.kind === "ride" ? 1 : 0) - ride) * ease(2.6);
      if (v.kind === "ride") force += (v.force / 10 - force) * ease(3);
      const goal =
        v.kind === "ride"
          ? Math.min(1, (Date.now() - v.startedAt) / 1000 / URGE_SECONDS) * 0.94 + 0.03
          : v.level === null
            ? REST_X + (moving ? Math.sin(performance.now() / 620) * 0.012 : 0)
            : levelX(v.level);
      kx += (goal - kx) * ease(v.kind === "ride" ? 3.4 : 9);
      const open = v.kind === "scale" && v.level !== null && v.earlier !== null ? 1 : 0;
      shown += (open - shown) * ease(open ? 2.4 : 12);
    };
    const tickFrame = (now: number) => {
      frame = 0;
      if (!visible) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      rings = rings.filter((ring) => now / 1000 - ring.at < 3);
      step(dt);
      draw(now, dt);
      frame = requestAnimationFrame(tickFrame);
    };
    const start = () => {
      if (!moving) {
        // Straight to where everything ends up.
        step(60);
        draw(0, 0);
      } else if (!frame && visible) {
        last = 0;
        frame = requestAnimationFrame(tickFrame);
      }
    };
    wake.current = () => {
      if (!moving) start();
    };

    const measure = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.width;
      h = box.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const room = band.current?.getBoundingClientRect();
      top = room ? room.top - box.top + 88 : h * 0.4;
      calm = room ? room.bottom - box.top - 14 : h * 0.7;
      if (moving) draw(performance.now(), 0);
      else start();
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(canvas);
    if (band.current) sizes.observe(band.current);
    measure();
    const watcher = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) start();
    });
    if (moving) watcher.observe(canvas);

    // Touch the water and it answers.
    let brushed = 0;
    const touch = (event: PointerEvent) => {
      const press = event.type === "pointerdown";
      const now = performance.now() / 1000;
      if (!press && (event.pointerType === "touch" || now - brushed < 0.14)) return;
      brushed = now;
      rings = [...rings.slice(-7), { x: event.clientX - canvas.getBoundingClientRect().left, at: now, force: press ? 15 : 4 }];
    };
    if (moving) {
      host.addEventListener("pointerdown", touch, { passive: true });
      host.addEventListener("pointermove", touch, { passive: true });
    }
    return () => {
      wake.current = () => {};
      if (frame) cancelAnimationFrame(frame);
      sizes.disconnect();
      watcher.disconnect();
      host.removeEventListener("pointerdown", touch);
      host.removeEventListener("pointermove", touch);
    };
  }, [band, label]);

  return <canvas ref={canvasRef} className="us-sea" aria-hidden="true" />;
}
