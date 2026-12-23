import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import AnimatedBuddySvg from "../buddy2/AnimatedBuddySvg";
import type { BuddyAccessory, CompanionColor, CompanionKind } from "../data";
import { motionAllowed } from "../foundation/motion";
import { useDialogFocus } from "../foundation/useDialogFocus";
import { Glide } from "./glide";
import { layout, type Layout } from "./place";
import { placeOf, stopsFor, type Place, type Stop } from "./stops";
import "./tour.css";

/** A thing taller than the light is shown to its end: the page waits this long, then moves on at this speed. */
const PAN_AFTER_MS = 1100;
const PAN_PX_PER_S = 130;

const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);

type Glides = Record<"top" | "x" | "y" | "w" | "h" | "r" | "cx" | "cy" | "bx" | "by", Glide>;
const glides = (): Glides =>
  Object.fromEntries(["top", "x", "y", "w", "h", "r", "cx", "cy", "bx", "by"].map((k) => [k, new Glide()])) as Glides;

/**
 * A look round the home page with Buddy. The page goes dark, one light glides
 * from place to place while the page scrolls under it, and Buddy walks along
 * and says one thing about each. What stands in the light is the real page: it
 * can be pressed. It never starts by itself; it is open while the address says
 * so, which is why the Back button closes it.
 */
export default function Tour({
  state,
  buddyName,
  kind,
  color,
  accessory,
}: {
  state: "open" | "closing";
  buddyName: string;
  kind: CompanionKind;
  color: CompanionColor;
  accessory: BuddyAccessory;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [stops, setStops] = useState<Stop[]>([]);
  const [i, setI] = useState(0);
  const [here, setHere] = useState<Place | null>(null);
  const [arrived, setArrived] = useState(false);
  const [side, setSide] = useState<Layout["side"]>("up");
  const [tail, setTail] = useState<Layout["tail"]>("left");
  const [calm] = useState(() => !motionAllowed());
  const open = state === "open";
  const size = typeof window !== "undefined" && window.innerWidth < 760 ? 88 : 116;

  const wall = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGRectElement>(null);
  const card = useRef<HTMLElement>(null);
  const buddy = useRef<HTMLButtonElement>(null);
  const onward = useRef<HTMLButtonElement>(null);
  const thing = useRef<HTMLElement | null>(null);
  const place = useRef<Place | null>(null);
  const finished = useRef(false);
  /** Set while the light is under way; the loop clears it on arrival. */
  const moving = useRef(true);
  const walk = useRef({ g: glides(), started: false, steps: 0, arrivedAt: 0 });

  const show = useCallback((stop: Stop | undefined) => {
    const found = stop && placeOf(stop);
    if (!found) return false;
    thing.current = found.thing;
    place.current = found.place;
    moving.current = true;
    setArrived(false);
    setHere(found.place);
    return true;
  }, []);

  // The page may still be on its way in when the tour is opened from another page.
  useEffect(() => {
    if (!open || stops.length) return;
    let frame = 0;
    let tries = 0;
    const look = () => {
      const found = stopsFor(buddyName).filter(placeOf);
      if (found.length > 2 || tries > 40) {
        if (found.length) {
          setStops(found);
          show(found[0]);
        } else navigate("/", { replace: true });
        return;
      }
      tries++;
      frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  }, [open, stops.length, buddyName, show, navigate]);

  /** Out of the tour, on to the home page without it. A press on a link goes on from there. */
  const leave = useCallback(
    (how: "done" | "skip" | "away") => {
      const start = how === "done" && stops[0] ? placeOf(stops[0]) : null;
      if (start) {
        // The light goes home to the start button while the day comes back.
        finished.current = true;
        thing.current = start.thing;
        place.current = start.place;
        moving.current = true;
        if (calm) window.scrollTo(0, 0);
      }
      const pushed = (location.state as { here?: boolean } | null)?.here;
      if (pushed && how !== "away") navigate(-1);
      else navigate("/", { replace: true });
    },
    [calm, location.state, navigate, stops],
  );
  const go = (to: number) => {
    if (to >= stops.length) return leave("done");
    if (to < 0 || !show(stops[to])) return;
    setI(to);
  };

  useDialogFocus(card, { open: open && here !== null, initial: onward });
  // "Quay lại" is not there on the first stop: focus must not go with it.
  useEffect(() => {
    if (open && here && !card.current?.contains(document.activeElement)) onward.current?.focus({ preventScroll: true });
  }, [open, here]);

  const keys = useRef<(event: KeyboardEvent) => void>(() => {});
  keys.current = (event) => {
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.preventDefault();
      leave("skip");
      return;
    }
    // Inside the lit thing the keys belong to it (the five steps use the arrows).
    if (thing.current?.contains(event.target as Node)) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      if (event.key === "ArrowRight") go(i + 1);
      else go(i - 1);
    } else if (SCROLL_KEYS.has(event.key)) event.preventDefault();
  };
  useEffect(() => {
    if (!open) return;
    const press = (event: KeyboardEvent) => keys.current(event);
    // The page is moved by the walk, not by the wheel or a finger.
    const hold = (event: WheelEvent | TouchEvent) => {
      const zoom = "touches" in event ? event.touches.length > 1 : event.ctrlKey;
      const box = card.current;
      const long = box && box.contains(event.target as Node) && box.scrollHeight > box.clientHeight + 1;
      if (event.cancelable && !zoom && !long) event.preventDefault();
    };
    // Pressing something in the light goes there, and the walk is over (the five steps can be tried on the spot).
    const pick = (event: MouseEvent) => {
      const target = event.target as Element;
      if (place.current?.live || !thing.current?.contains(target) || !target.closest("a[href], button")) return;
      leave("away");
    };
    document.addEventListener("keydown", press);
    document.addEventListener("wheel", hold, { passive: false });
    document.addEventListener("touchmove", hold, { passive: false });
    document.addEventListener("click", pick, true);
    return () => {
      document.removeEventListener("keydown", press);
      document.removeEventListener("wheel", hold);
      document.removeEventListener("touchmove", hold);
      document.removeEventListener("click", pick, true);
    };
  }, [open, leave]);

  // One loop moves the page, the light, the card and Buddy, so they arrive together.
  const ready = here !== null;
  useEffect(() => {
    if (!ready) return;
    const { g } = walk.current;
    let last = performance.now();
    let frame = 0;

    const paint = (now: number) => {
      const seconds = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const stop = place.current;
      const el = thing.current;
      const words = card.current;
      if (!stop || !el || !words || !light.current || !buddy.current || !wall.current) return;
      const over = !open;
      // The walk was cut short: everything stays where it is and fades.
      if (over && !finished.current) return;

      const screen = { w: document.documentElement.clientWidth, h: window.innerHeight };
      const head = document.querySelector(".sh-head")?.getBoundingClientRect().bottom ?? 0;
      const tabs = document.querySelector(".sh-tabs")?.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const scroll = window.scrollY;
      const to = layout({
        thing: { x: r.left, y: r.top, w: r.width, h: r.height },
        room: stop.room,
        up: stop.up,
        still: stop.still,
        self: stop.self,
        screen,
        head,
        floor: tabs?.height ? tabs.top : screen.h,
        scroll,
        longest: document.documentElement.scrollHeight - screen.h,
        card: { w: words.offsetWidth, h: words.offsetHeight },
        buddy: size,
      });
      if (over) to.top = 0;
      const round = Math.min(stop.round, to.light.h / 2, to.light.w / 2);

      if (!walk.current.started) {
        walk.current.started = true;
        // The dark closes in from the edges of the screen, and Buddy comes from where he stood.
        const from = document.querySelector(".b2-root")?.getBoundingClientRect();
        g.top.put(scroll);
        g.x.put(-80);
        g.y.put(-80);
        g.w.put(screen.w + 160);
        g.h.put(screen.h + 160);
        g.r.put(80);
        g.cx.put(to.card.x);
        g.cy.put(to.card.y + 26);
        g.bx.put(from?.width ? from.left + (from.width - size) / 2 : screen.w + 12);
        g.by.put(from?.width ? from.bottom - size : screen.h * 0.6);
      }
      const move = (glide: Glide, target: number, pull?: number) =>
        calm ? glide.put(target) : glide.to(target, seconds, pull);

      // How far on the page is, under a light that stays where it is.
      const waited = now - walk.current.arrivedAt - PAN_AFTER_MS;
      const on = moving.current || over || calm ? 0 : Math.max(0, Math.min(1, (waited * PAN_PX_PER_S) / 1000 / Math.max(1, to.more)));
      const pan = to.more * on * on * (3 - 2 * on);
      const top = move(g.top, to.top + pan, over ? 11 : undefined);
      if (Math.abs(top - scroll) > 0.4) window.scrollTo(0, top);
      const x = move(g.x, to.light.x);
      const y = move(g.y, to.light.y);
      const w = move(g.w, to.light.w);
      const h = move(g.h, to.light.h);
      const corner = move(g.r, round);
      const spot = light.current.style;
      spot.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      spot.width = `${w.toFixed(1)}px`;
      spot.height = `${h.toFixed(1)}px`;
      spot.borderRadius = `${corner.toFixed(1)}px`;

      const cx = move(g.cx, to.card.x, 9);
      const cy = move(g.cy, to.card.y, 9);
      words.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;

      const [px, py] = [g.bx.x, g.by.x];
      const bx = move(g.bx, to.buddy.x, 6.5);
      const by = move(g.by, to.buddy.y, 6.5);
      const speed = Math.hypot(g.bx.v, g.by.v);
      walk.current.steps += Math.hypot(bx - px, by - py) / 92;
      const hop = calm ? 0 : Math.abs(Math.sin(walk.current.steps * Math.PI)) * Math.min(1, speed / 420) * 20;
      const lean = calm ? 0 : Math.max(-9, Math.min(9, g.bx.v / 110));
      buddy.current.style.transform = `translate3d(${bx.toFixed(1)}px, ${(by - hop).toFixed(1)}px, 0) rotate(${lean.toFixed(1)}deg)`;

      if (!over) {
        setSide(to.side);
        setTail(to.tail);
      }
      const far = Math.max(
        Math.abs(x - to.light.x),
        Math.abs(y - to.light.y),
        Math.abs(w - to.light.w),
        Math.abs(h - to.light.h),
        Math.abs(top - to.top - pan),
      );
      if (moving.current && far < 5) {
        moving.current = false;
        walk.current.arrivedAt = now;
        setArrived(true);
      }
      if (!moving.current) {
        const [a, b, c, d] = [to.light.x, to.light.y, to.light.x + to.light.w, to.light.y + to.light.h].map((v) => `${v.toFixed(0)}px`);
        // A hole in the glass over the page: what is lit can be pressed.
        wall.current.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${a} ${b}, ${c} ${b}, ${c} ${d}, ${a} ${d}, ${a} ${b})`;
        ring.current?.setAttribute("rx", String(Math.max(0, round - 1.5)));
      } else wall.current.style.clipPath = "none";
    };
    const tick = (now: number) => {
      paint(now);
      frame = requestAnimationFrame(tick);
    };
    paint(last);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      // The last few pixels of the way back to the top.
      if (!open && finished.current && window.scrollY < 60) window.scrollTo(0, 0);
    };
  }, [ready, open, calm, size]);

  // A thing can go away under the light, for example a bar when the window gets narrower.
  useEffect(() => {
    if (!open || !stops.length) return;
    const again = () => {
      const found = placeOf(stops[i]);
      if (found && found.thing !== thing.current) show(stops[i]);
    };
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  }, [open, stops, i, show]);

  if (!here) return null;
  const last = i === stops.length - 1;
  const callBuddy = () => {
    leave("away");
    document.querySelector<HTMLButtonElement>(".b2-character-btn")?.click();
  };

  return (
    <div className="tour" data-state={state} data-ending={finished.current || undefined} inert={!open}>
      <div ref={light} className="tour-light" data-arrived={arrived || undefined} aria-hidden="true">
        <svg key={i} width="100%" height="100%">
          <rect ref={ring} x="1.5" y="1.5" pathLength={1} />
        </svg>
      </div>
      <div ref={wall} className="tour-wall" onClick={() => go(i + 1)} aria-hidden="true" />
      <button
        ref={buddy}
        type="button"
        className="tour-buddy"
        data-self={here.self || undefined}
        tabIndex={here.self ? 0 : -1}
        aria-hidden={!here.self}
        aria-label={`Trò chuyện với ${buddyName}`}
        style={{ width: size, height: size }}
        onClick={callBuddy}
      >
        <AnimatedBuddySvg
          kind={kind}
          color={color}
          accessory={accessory}
          size={size}
          state={here.self ? "waving" : arrived ? "pointing" : "happy"}
          expression="happy"
          pointDirection={side}
          reducedMotion={calm}
        />
      </button>
      <section
        ref={card}
        className="tour-card"
        role="dialog"
        aria-modal={open || undefined}
        aria-labelledby="tour-title"
        data-tail={tail}
        data-quiet={last ? undefined : ""}
      >
        <div aria-live="polite">
          <div key={i} className="tour-words">
            <h2 id="tour-title">{here.title}</h2>
            <p>{here.text}</p>
          </div>
        </div>
        <div className="tour-way" aria-hidden="true" style={{ "--at": stops.length > 1 ? i / (stops.length - 1) : 1 } as CSSProperties}>
          {stops.map((stop, k) => (
            <i key={stop[0].at} data-past={k <= i || undefined} />
          ))}
        </div>
        <div className="tour-keys">
          {!last && (
            <button type="button" className="tour-skip" onClick={() => leave("skip")}>
              Bỏ qua
            </button>
          )}
          {i > 0 && (
            <button type="button" className="ui-btn" data-kind="soft" onClick={() => go(i - 1)}>
              Quay lại
            </button>
          )}
          <button ref={onward} type="button" className="ui-btn" data-kind="gold" onClick={() => go(i + 1)}>
            {last ? "Xong" : "Tiếp"}
            {!last && <ArrowRight size={18} className="ui-go" aria-hidden="true" />}
          </button>
        </div>
      </section>
    </div>
  );
}
