import { motionAllowed } from "../foundation/motion";

const FLIGHT_MS = 640;

/**
 * Lays the picked card's picture beside the clock: a copy crosses the page from
 * the card to its place, then the picture itself takes over. When either end is
 * off screen, or the student asked for less motion, the picture is simply there.
 */
export function flyPicture(from: HTMLElement, to: HTMLElement, host: HTMLElement) {
  if (!motionAllowed() || !from.isConnected || typeof to.animate !== "function") return;
  const target = to.querySelector<HTMLElement>(".cc") ?? to;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const seen = (r: DOMRect) => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
  if (!seen(a) || !seen(b)) return;

  const copy = from.cloneNode(true) as HTMLElement;
  copy.classList.add("fc-ghost");
  Object.assign(copy.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  host.append(copy);
  const [dx, dy, size] = [b.left - a.left, b.top - a.top, b.width / a.width];
  const flight = copy.animate(
    [
      { transform: "none", borderRadius: "18px" },
      { transform: `translate(${dx * 0.42}px, ${dy * 0.42 - 54}px) rotate(5deg) scale(${(1 + size) / 2 + 0.08})`, offset: 0.46 },
      { transform: `translate(${dx}px, ${dy}px) rotate(-4deg) scale(${size})`, borderRadius: "20px" },
    ],
    { duration: FLIGHT_MS, easing: "cubic-bezier(0.35, 0.05, 0.2, 1)" },
  );
  to.animate(
    [
      { opacity: 0, scale: 0.9 },
      { opacity: 0, scale: 0.9, offset: 0.7 },
      { opacity: 1, scale: 1.07, offset: 0.71 },
      { opacity: 1, scale: 1 },
    ],
    { duration: FLIGHT_MS + 260, easing: "linear" },
  );
  const done = () => copy.remove();
  flight.finished.then(done, done);
}
