import { useEffect, useRef, type RefObject } from "react";
import { motionAllowed } from "../foundation/motion";
import { drawKernel } from "../ui/gather/sprite";
import { BOAT, drawBoat } from "./boat";
import { breath, dawnAt, levelX, slope, smooth, stormAt, stormDuring, swell } from "./sea";
import { URGE_SECONDS } from "./urge";

export type SeaView =
  /** Rating: the boat lies on a slope, at the level chosen; `earlier` leaves a mark at the first rating. */
  | { kind: "scale"; level: number | null; earlier: number | null; dawn: number }
  /** The 90 seconds: the boat rides the whole wave from left to right. */
  | { kind: "ride"; startedAt: number; force: number };

/** Where the boat waits before anything is chosen, and how rough it is there. */
const REST_X = 0.16;
const REST_STORM = 0.06;
/** Now and then it tries the slope and slides back, to show that it can be moved. 0 to 1. */
const nudge = (seconds: number) => Math.max(0, Math.sin(seconds * 0.95 - 1.2)) ** 3;
/** Loose kernels in the air above the ride; each settles on the thread as the student passes under it. */
const LOOSE = 9;
const DROPS = 150;
const GOLD = "#ffc857";

type Ring = { x: number; at: number; force: number };
type Colour = readonly [number, number, number];
/** The wave from its crest down: by night, and in the morning. */
const NIGHT: readonly Colour[] = [[38, 142, 116], [16, 92, 73], [9, 62, 50]];
const MORNING: readonly Colour[] = [[70, 170, 138], [18, 100, 80], [10, 72, 57]];
const mix = (a: Colour, b: Colour, t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(" ")})`;
/** The same scatter on every visit. */
const spread = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * The water in front of the river scene. It fills its parent; the wave moves
 * inside `band`, and below that it is deep enough to carry text and buttons.
 * `label` is carried along above the boat, and no rain falls over `words`. The
 * weather and the hour are handed to the scene as --storm and --dawn. Runs only
 * while on screen; with reduced motion it draws still pictures, one for each change.
 */
export default function UrgeSea({
  view,
  tick,
  band,
  label,
  words,
}: {
  view: SeaView;
  /** Changes when a still picture has to be drawn again. */
  tick: number;
  band: RefObject<HTMLElement | null>;
  label: RefObject<HTMLElement | null>;
  words: RefObject<HTMLElement | null>;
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
    const boat = drawBoat(460);
    const small = Array.from({ length: 6 }, (_, i) => drawKernel(i, 84));
    let w = 0;
    let h = 0;
    /** The highest and the calmest the water gets, in pixels from the top. */
    let top = 0;
    let calm = 0;
    /** Rain keeps off this corner. */
    let dry = { right: 0, bottom: 0 };
    const born = performance.now();
    let ride = seen.current.kind === "ride" ? 1 : 0;
    let kx = REST_X;
    let force = 0.6;
    let shown = 0;
    let storm = 0;
    let dawn = 0;
    const told = { storm: -1, dawn: -1 };
    let rings: Ring[] = [];
    let frame = 0;
    let last = 0;
    let visible = !moving;
    const settled = Array.from({ length: LOOSE }, () => 0);

    /** On a narrow screen the ride is a broad, lower wave: a hill to sit on, not a spike. */
    const height = (x: number) => {
      const p = smooth(ride);
      const low = Math.min(1, (w * 0.42) / Math.max(1, calm - top));
      return slope(x) * (1 - p) + swell(x, w < 700 ? 1.62 : 1) * (0.66 + 0.34 * force) * low * p;
    };
    const surface = (x: number, time: number, layer = 0) => {
      const up = height(x);
      const px = x * w;
      const size = (3 + 3.2 * up) * (1 + layer * 0.35) * (1 + storm * 1.15);
      let y = calm - (calm - top) * up * (1 - layer * 0.1) - layer * 13;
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
    /** Where a boat lies: in the middle of the water it covers, leaning with it. */
    const place = (x: number, wide: number, time: number) => {
      const half = wide / 2;
      const px = Math.min(w - half * 0.94, Math.max(half * 0.94, x * w));
      const reach = wide * 0.34;
      const left = surface((px - reach) / w, time);
      const right = surface((px + reach) / w, time);
      return { x: px, y: (surface(px / w, time) * 2 + left + right) / 4, turn: Math.atan2(right - left, reach * 2) * 0.88 };
    };
    const float = (at: ReturnType<typeof place>, wide: number, alpha: number) => {
      if (!boat) return;
      const scale = wide / BOAT.width;
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.rotate(at.turn);
      ctx.globalAlpha = alpha;
      ctx.drawImage(boat, -wide / 2, -BOAT.water * scale, wide, BOAT.height * scale);
      ctx.restore();
    };

    const rain = (time: number) => {
      const hard = smooth((storm - 0.34) / 0.6);
      if (hard < 0.02 || !moving) return;
      const from = Math.min(dry.bottom * 0.55, h * 0.2);
      const fall = calm - from;
      ctx.beginPath();
      for (let i = 0; i < DROPS * hard; i++) {
        const t = (spread(i) + time * (0.95 + spread(i + 400) * 0.5)) % 1;
        const x = spread(i + 900) * w * 1.12 - t * 46;
        const y = from + t * fall;
        if ((x < dry.right && y < dry.bottom) || x < 0 || x > w || y > surface(x / w, time) - 4) continue;
        const long = 13 + spread(i + 77) * 13;
        ctx.moveTo(x, y);
        ctx.lineTo(x + long * 0.17, y - long);
      }
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.36 * hard;
      ctx.strokeStyle = "#cdf5e6";
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const draw = (now: number, dt: number) => {
      const v = seen.current;
      const time = moving ? now / 1000 : 0;
      ctx.clearRect(0, 0, w, h);
      if (!w || !h) return;
      const wide = Math.min(150, 60 + w * 0.055);
      const scale = wide / BOAT.width;

      const deep = ctx.createLinearGradient(0, top, 0, h);
      [0, 0.45, 1].forEach((stop, i) => deep.addColorStop(stop, mix(NIGHT[i], MORNING[i], dawn)));
      ctx.globalAlpha = 0.42;
      fill(time, 2, mix([36, 128, 107], [116, 186, 152], dawn));
      ctx.globalAlpha = 0.62;
      fill(time, 1, mix([22, 108, 88], [66, 150, 120], dawn));
      ctx.globalAlpha = 1;
      rain(time);

      const at = place(kx, wide, time);
      at.turn += moving ? Math.sin(time * 0.9) * 0.03 : 0;
      const off = { x: (BOAT.lamp[0] - BOAT.width / 2) * scale, y: (BOAT.lamp[1] - BOAT.water) * scale };
      const lamp = {
        x: at.x + off.x * Math.cos(at.turn) - off.y * Math.sin(at.turn),
        y: at.y + off.x * Math.sin(at.turn) + off.y * Math.cos(at.turn),
      };
      // The lamp. During the ride its light grows and shrinks with a slow breath.
      const lung = v.kind === "ride" ? (moving ? breath((Date.now() - v.startedAt) / 1000) : 0.4) : 0.3 + 0.08 * Math.sin(time * 2.4);
      const reach = wide * (0.5 + 0.72 * lung);
      const halo = ctx.createRadialGradient(lamp.x, lamp.y, wide * 0.04, lamp.x, lamp.y, reach);
      halo.addColorStop(0, "rgba(255, 224, 150, 0.85)");
      halo.addColorStop(0.42, "rgba(255, 200, 87, 0.26)");
      halo.addColorStop(1, "rgba(255, 200, 87, 0)");

      const earlier = v.kind === "scale" && v.level !== null ? v.earlier : null;
      if (earlier !== null) float(place(levelX(earlier), wide * 0.86, time), wide * 0.86, 0.4 * shown);
      ctx.fillStyle = halo;
      ctx.fillRect(lamp.x - reach, lamp.y - reach, reach * 2, reach * 2);
      float(at, wide, 1);

      ctx.globalAlpha = 0.95;
      fill(time, 0, deep);
      // Light in the crest, and glints that run with the water.
      ctx.lineCap = "round";
      ctx.strokeStyle = mix([111, 224, 189], [255, 226, 168], dawn);
      ctx.globalAlpha = 0.034;
      for (let i = 1; i <= 7; i++) {
        ctx.lineWidth = i * 13;
        trace(time, 0, 0, 1, i * 6.5);
        ctx.stroke();
      }
      ctx.lineWidth = 2;
      for (const [sink, alpha, dash, speed] of [
        [20, 0.42, [26, 96, 12, 150], 16],
        [44, 0.28, [16, 130, 34, 190], 11],
        [74, 0.18, [12, 170, 22, 240], 7],
      ] as const) {
        ctx.globalAlpha = alpha;
        ctx.setLineDash([...dash]);
        ctx.lineDashOffset = -time * speed;
        trace(time, 0, 0, 1, sink);
        ctx.stroke();
      }
      if (storm > 0.1) {
        ctx.globalAlpha = 0.72 * storm;
        ctx.strokeStyle = "#effff8";
        ctx.lineWidth = 4.5;
        ctx.setLineDash([20, 74, 8, 52, 34, 120]);
        ctx.lineDashOffset = -time * 24;
        trace(time, 0, 0, 1, 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = mix([163, 246, 217], [255, 240, 204], dawn);
      ctx.lineWidth = 2.4;
      trace(time, 0);
      ctx.stroke();
      ctx.globalAlpha = 1;

      const going = smooth(ride);
      if (v.kind === "ride") thread(time, 0, at.x / w, going);
      else if (earlier !== null) thread(time, Math.min(kx, levelX(earlier)), Math.max(kx, levelX(earlier)), shown);

      // The lamp on the water under the bow.
      ctx.strokeStyle = "#ffd98a";
      ctx.lineWidth = 2.6;
      const foot = surface(Math.min(1, lamp.x / w), time);
      for (let i = 0; i < 5; i++) {
        const half = (15 - i * 2.2) * (0.72 + 0.28 * Math.sin(time * 2.1 + i * 1.9));
        const x = lamp.x + Math.sin(time * 1.3 + i * 2.4) * 3;
        ctx.globalAlpha = (0.62 - i * 0.11) * (0.55 + 0.45 * lung);
        ctx.beginPath();
        ctx.moveTo(x - half, foot + 9 + i * 9);
        ctx.lineTo(x + half, foot + 9 + i * 9);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // What is still in the air settles on the thread once the student has passed under it.
      for (let i = 0; i < LOOSE; i++) {
        const x = (i + 0.72) / (LOOSE + 0.35);
        const goal = v.kind === "ride" && going > 0.6 && at.x / w > x ? 1 : 0;
        settled[i] = moving ? settled[i] + Math.max(-dt * 2, Math.min(dt * 0.55, goal - settled[i])) : goal;
        const down = smooth(settled[i]);
        const air = surface(x, time) - (i % 2 ? 104 : 74) - Math.sin(time * 0.6 + i * 1.7) * 7;
        const rest = surface(x, time) - 3;
        const size = (i % 3 ? 25 : 31) * (1 - down * 0.58);
        stamp(small[i % small.length], x * w + Math.sin(time * 0.45 + i) * 6 * (1 - down), air + (rest - air) * down, size, i + time * 0.18 * (1 - down), going * (0.86 + 0.14 * down));
      }

      const tag = label.current;
      if (tag) {
        const half = tag.offsetWidth / 2 + 10;
        const lx = Math.min(w - half, Math.max(half, at.x));
        tag.style.transform = `translate(${lx.toFixed(1)}px, ${(at.y - wide * 0.52).toFixed(1)}px)`;
      }
      // The scene behind follows; only told when it can be seen.
      for (const [name, value] of [["storm", storm], ["dawn", dawn]] as const)
        if (Math.abs(told[name] - value) > 0.004) {
          told[name] = value;
          host.style.setProperty(`--${name}`, value.toFixed(3));
        }
    };

    const step = (dt: number) => {
      const v = seen.current;
      const ease = (speed: number) => 1 - Math.exp(-dt * speed);
      const share = v.kind === "ride" ? Math.min(1, (Date.now() - v.startedAt) / 1000 / URGE_SECONDS) : 0;
      ride += ((v.kind === "ride" ? 1 : 0) - ride) * ease(2.6);
      if (v.kind === "ride") force += (v.force / 10 - force) * ease(3);
      const goal =
        v.kind === "ride"
          ? share * 0.94 + 0.03
          : v.level === null
            ? REST_X + (moving ? nudge((performance.now() - born) / 1000) * 0.15 : 0)
            : levelX(v.level);
      kx += (goal - kx) * ease(v.kind === "ride" ? 3.4 : 9);
      const weather = v.kind === "ride" ? stormDuring(goal, v.force) : v.level === null ? REST_STORM : stormAt(v.level);
      storm += (weather - storm) * ease(2.4);
      dawn += ((v.kind === "ride" ? dawnAt(share) : v.dawn) - dawn) * ease(1.6);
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
      top = room ? room.top - box.top + (w < 700 ? 118 : 128) : h * 0.4;
      calm = room ? room.bottom - box.top - 14 : h * 0.7;
      dry = { right: 0, bottom: 0 };
      for (const line of words.current?.children ?? []) {
        const at = line.getBoundingClientRect();
        if (at.width > 2) dry = { right: Math.max(dry.right, at.right - box.left + 24), bottom: Math.max(dry.bottom, at.bottom - box.top + 18) };
      }
      host.style.setProperty("--calm", `${Math.round(calm)}px`);
      if (moving) draw(performance.now(), 0);
      else start();
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(canvas);
    for (const one of [band.current, words.current]) if (one) sizes.observe(one);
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
  }, [band, label, words]);

  return <canvas ref={canvasRef} className="us-sea" aria-hidden="true" />;
}
