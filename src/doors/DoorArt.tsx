import type { CSSProperties, ReactNode } from "react";
import { Eye, Grid3x3, MoonStar, Orbit, Palette, Shuffle, Timer, Users } from "lucide-react";
import type { DoorId } from "./doors";

const INSIDE: Record<DoorId | "cua-cuoi", ReactNode> = {
  thuyen: <Eye />,
  "dong-ho": <Timer />,
  "hai-viec": <Shuffle />,
  "mau-chu": <Palette />,
  "cua-so": <Grid3x3 />,
  "diem-mu": <MoonStar />,
  "nhin-lau": <Orbit />,
  "cua-cuoi": <Users />,
};

/** A keyhole on its plate; `lit` lets the light of the room behind it through. */
export const KeyholeArt = ({ lit = false }: { lit?: boolean }) => (
  <>
    <rect x="1.5" y="1.5" width="21" height="33" rx="10.5" fill="#f0b43a" stroke="#8a5a0a" strokeWidth="1.5" />
    <path d="M12 8.5a5 5 0 0 1 2.6 9.3l1.9 8.7h-9l1.9-8.7A5 5 0 0 1 12 8.5Z" fill={lit ? "#fff6d8" : "#2a1a05"} />
  </>
);

/**
 * One door: a dark shape until its keyhole is found, in the colour of its page from then on, and
 * standing open with the light on once it is unlocked.
 */
export function DoorArt({ id, leaf, state, turning = false }: { id: DoorId | "cua-cuoi"; leaf: string; state: "dark" | "found" | "open"; turning?: boolean }) {
  return (
    <span className="dr-art" data-state={state} data-turning={turning || undefined} style={{ "--leaf": leaf } as CSSProperties} aria-hidden="true">
      <span className="dr-inside">{INSIDE[id]}</span>
      <svg className="dr-frame" viewBox="0 0 88 136">
        <path d="M7 133V46a37 37 0 0 1 74 0v87" fill="none" stroke="#3a5a8f" strokeWidth="8" />
        <path d="M1 133h86" stroke="#4d70ab" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <svg className="dr-leaf" viewBox="0 0 66 122">
        <path d="M0 122V33a33 33 0 0 1 66 0v89Z" fill="var(--leaf)" />
        <path d="M9 56V34a24 24 0 0 1 20-23.6V56Zm28 0V10.4a24 24 0 0 1 20 23.6v22ZM9 113V66h20v47Zm28 0V66h20v47Z" fill="#000" fillOpacity="0.16" />
        <path d="M0 33a33 33 0 0 1 33-33v122H0Z" fill="#fff" fillOpacity="0.07" />
        <g className="dr-lock" transform="translate(42 60) scale(0.62)">
          <KeyholeArt />
        </g>
      </svg>
    </span>
  );
}

/** The key that a whole session earns. */
export const KeyArt = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 64 28" aria-hidden="true">
    <path d="M27 11h32a3 3 0 0 1 3 3v9h-6v-6h-4v5h-6v-5H27Z" fill="#d99a1c" />
    <path d="M14 1a13 13 0 1 1 0 26 13 13 0 0 1 0-26Zm0 6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z" fill="#ffbf3c" />
    <path d="M27 11h32a3 3 0 0 1 3 3H27Z" fill="#ffcf66" />
  </svg>
);
