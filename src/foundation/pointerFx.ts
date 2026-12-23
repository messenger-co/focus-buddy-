import { useEffect } from "react";
import { prefersLessMotion } from "./useHashTarget";

/**
 * Pointer-led depth for mouse and trackpad users: a soft lamp glow that
 * trails the cursor, a spotlight inside cards, a slight tilt on choosable
 * cards and a magnetic pull on primary buttons.
 *
 * One delegated pointermove listener drives everything, at most once per
 * frame. Elements only receive custom properties (--mx/--my, --rx/--ry,
 * --mag-x/--mag-y) and a class while the pointer is over them; the visual
 * rules live in premium.css. Nothing runs on touch screens, with reduced
 * motion, or when the app's motion setting is off or minimal.
 */

const SPOT =
  ".card, .rec-card, .ms-card, .campaign-story-card, .golden-card, .ui-fold, .ui-rows > li, .ui-pick, .hm-tile, .sp-panel";
const TILT = ".ms-card, .rec-card, .game-card, .campaign-story-card, .golden-card, .ui-poster, .ch-front";
const MAGNET = ".button.primary, .ui-btn[data-kind='gold'], .ui-btn[data-size='lg']";
const PRESSABLE = "a, button, input, label, select, summary, textarea";
/** Largest tilt in degrees and magnetic pull in pixels. */
const TILT_MAX = 3.5;
const PULL_MAX = 6;

/**
 * The lamp lights the dark fields. It stays off coloured ground and off whatever
 * can be pressed or written in, because it would wash out their colour. A field
 * that answers the pointer in its own way opts out with data-lamp="off".
 */
function lampOn(el: Element | null): boolean {
  if (!el || el.closest(PRESSABLE) || el.closest("[data-lamp='off']")) return false;
  const ground = el.closest<HTMLElement>("[data-ground]")?.dataset.ground;
  return !ground || ground === "night" || ground === "deep";
}

function finePointer(): boolean {
  return window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches ?? false;
}

export function usePointerFx(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined" || !finePointer()) return;
    if (prefersLessMotion()) return;

    const glow = document.createElement("div");
    glow.className = "fx-cursor-glow";
    glow.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);

    let frame = 0;
    let x = -999;
    let y = -999;
    let target: Element | null = null;
    let spot: HTMLElement | null = null;
    let tilt: HTMLElement | null = null;
    let magnet: HTMLElement | null = null;

    const release = (el: HTMLElement | null, props: string[], cls: string) => {
      if (!el) return;
      for (const p of props) el.style.removeProperty(p);
      el.classList.remove(cls);
    };

    const paint = () => {
      frame = 0;
      glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      glow.classList.toggle("is-on", lampOn(target));

      const nextSpot = (target?.closest(SPOT) as HTMLElement | null) ?? null;
      if (nextSpot !== spot) {
        release(spot, [], "fx-spot");
        spot = nextSpot;
        spot?.classList.add("fx-spot");
      }
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${x - r.left}px`);
        spot.style.setProperty("--my", `${y - r.top}px`);
      }

      const nextTilt = (target?.closest(TILT) as HTMLElement | null) ?? null;
      if (nextTilt !== tilt) {
        release(tilt, ["--rx", "--ry"], "fx-tilt");
        tilt = nextTilt;
        tilt?.classList.add("fx-tilt");
      }
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const px = (x - r.left) / r.width - 0.5;
        const py = (y - r.top) / r.height - 0.5;
        tilt.style.setProperty("--rx", `${(-py * TILT_MAX * 2).toFixed(2)}deg`);
        tilt.style.setProperty("--ry", `${(px * TILT_MAX * 2).toFixed(2)}deg`);
      }

      const nextMagnet = (target?.closest(MAGNET) as HTMLElement | null) ?? null;
      if (nextMagnet !== magnet) {
        release(magnet, ["--mag-x", "--mag-y"], "fx-magnet");
        magnet = nextMagnet;
        magnet?.classList.add("fx-magnet");
      }
      if (magnet && !(magnet as HTMLButtonElement).disabled) {
        const r = magnet.getBoundingClientRect();
        const dx = (x - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (y - (r.top + r.height / 2)) / (r.height / 2);
        magnet.style.setProperty("--mag-x", `${(dx * PULL_MAX).toFixed(1)}px`);
        magnet.style.setProperty("--mag-y", `${(dy * PULL_MAX * 0.6).toFixed(1)}px`);
      }
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      x = event.clientX;
      y = event.clientY;
      target = event.target instanceof Element ? event.target : null;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const leave = () => {
      glow.classList.remove("is-on");
      target = null;
      if (!frame) frame = requestAnimationFrame(paint);
    };

    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      if (frame) cancelAnimationFrame(frame);
      release(spot, [], "fx-spot");
      release(tilt, ["--rx", "--ry"], "fx-tilt");
      release(magnet, ["--mag-x", "--mag-y"], "fx-magnet");
      glow.remove();
    };
  }, [enabled]);
}
