import type { CSSProperties } from "react";
import "./ring.css";

const TURN = 2 * Math.PI * 44;

/** One 20-minute session: the part of the ring that is gold is the part that was sat through. */
export function Ring({ minutes, planned }: { minutes: number; planned: number }) {
  const part = Math.min(1, minutes / (planned || 20));
  return (
    <svg className="s-ring" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="44" />
      <circle
        cx="50"
        cy="50"
        r="44"
        strokeDasharray={`${(part * TURN).toFixed(1)} ${TURN.toFixed(1)}`}
        style={{ "--turn": TURN.toFixed(1) } as CSSProperties}
      />
    </svg>
  );
}
