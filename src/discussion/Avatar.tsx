import type { ReactNode } from "react";

/**
 * The eight pictures a student can go by. They keep the keys already saved on
 * devices and in the room's history; the drawings share the build of the app's
 * own fox, so a list of people reads as one set.
 */
const DRAWN: Record<string, { name: string; ground: string; face: ReactNode }> = {
  fox: {
    name: "Cáo",
    ground: "#2c4785",
    face: (
      <>
        <path
          fill="#f5872f"
          d="M7.4 7.6 15.6 12.4a12.6 12.6 0 0 1 8.8 0l8.2-4.8c.7-.4 1.5.2 1.4 1l-1 11.6c-.6 7-6.9 12-13 12s-12.4-5-13-12L6 8.600c-.1-.8.7-1.4 1.4-1Z"
        />
        <path fill="#fff6e9" d="M7.3 21.200c4.6-.9 9.6 2.2 12.7 9.2 3.1-7 8.1-10.1 12.7-9.2-1 6.6-6.9 11-12.7 11s-11.7-4.4-12.7-11Z" />
        <circle cx="14.3" cy="20.4" r="1.8" />
        <circle cx="25.7" cy="20.4" r="1.8" />
        <ellipse cx="20" cy="29.4" rx="2.2" ry="1.6" />
      </>
    ),
  },
  owl: {
    name: "Cú mèo",
    ground: "#2554d8",
    face: (
      <>
        <path
          fill="#e6edfb"
          d="M8.2 7.400c2.9.1 5.7 1.3 7.6 3.200a15 15 0 0 1 8.4 0c1.9-1.9 4.7-3.1 7.6-3.2.6 2.9.6 6-.1 8.3 1 1.7 1.5 3.7 1.5 5.9 0 6.9-5.9 11.4-13.2 11.400S6.8 28.5 6.8 21.600c0-2.2.5-4.2 1.5-5.9-.7-2.3-.7-5.4-.1-8.300Z"
        />
        <circle cx="14" cy="19.6" r="5.7" fill="#fff" />
        <circle cx="26" cy="19.6" r="5.7" fill="#fff" />
        <circle cx="14" cy="19.6" r="3.9" fill="#ffbf3c" />
        <circle cx="26" cy="19.6" r="3.9" fill="#ffbf3c" />
        <circle cx="14" cy="19.6" r="2" />
        <circle cx="26" cy="19.6" r="2" />
        <path fill="#f08a1d" d="m20 22.4 2.6 3.900a3 3 0 0 1-5.2 0Z" />
      </>
    ),
  },
  cat: {
    name: "Mèo",
    ground: "#ffbf3c",
    face: (
      <>
        <path
          fill="#2b3a5f"
          d="M9.3 6.9 15.2 11.600a14 14 0 0 1 9.6 0l5.9-4.700c.7-.5 1.6 0 1.6.9v13.400c0 6.5-5.5 10.9-12.3 10.900S7.7 27.7 7.7 21.200V7.800c0-.9.9-1.4 1.6-.9Z"
        />
        <path fill="#e88f7c" d="m10.5 11.2 3.2 2.5-3.2 2.700ZM29.5 11.200l-3.2 2.5 3.2 2.700Z" />
        <ellipse cx="14.4" cy="20.6" rx="2.7" ry="3" fill="#ffe08a" />
        <ellipse cx="25.6" cy="20.6" rx="2.7" ry="3" fill="#ffe08a" />
        <ellipse cx="14.4" cy="20.6" rx="1" ry="2.4" />
        <ellipse cx="25.6" cy="20.6" rx="1" ry="2.4" />
        <path fill="#e88f7c" d="M18.3 25h3.400L20 27Z" />
      </>
    ),
  },
  rabbit: {
    name: "Thỏ",
    ground: "#d9533a",
    face: (
      <>
        <rect x="11.4" y="3.2" width="6.2" height="17" rx="3.1" fill="#fff" transform="rotate(-9 14.5 12)" />
        <rect x="22.4" y="3.2" width="6.2" height="17" rx="3.1" fill="#fff" transform="rotate(9 25.5 12)" />
        <rect x="13.1" y="6" width="2.8" height="11" rx="1.4" fill="#ffb9a8" transform="rotate(-9 14.5 12)" />
        <rect x="24.1" y="6" width="2.8" height="11" rx="1.4" fill="#ffb9a8" transform="rotate(9 25.5 12)" />
        <ellipse cx="20" cy="24" rx="11" ry="9.4" fill="#fff" />
        <circle cx="15.4" cy="23" r="1.8" />
        <circle cx="24.6" cy="23" r="1.8" />
        <ellipse cx="20" cy="26.6" rx="1.8" ry="1.3" fill="#e2705a" />
      </>
    ),
  },
  panda: {
    name: "Gấu trúc",
    ground: "#0a7a5b",
    face: (
      <>
        <circle cx="10.2" cy="10.8" r="4.7" fill="#14233f" />
        <circle cx="29.8" cy="10.8" r="4.7" fill="#14233f" />
        <ellipse cx="20" cy="21" rx="12.8" ry="11.4" fill="#fff" />
        <ellipse cx="14.2" cy="20.6" rx="3.4" ry="4.3" fill="#14233f" transform="rotate(28 14.2 20.6)" />
        <ellipse cx="25.8" cy="20.6" rx="3.4" ry="4.3" fill="#14233f" transform="rotate(-28 25.8 20.6)" />
        <circle cx="14.7" cy="20" r="1.3" fill="#fff" />
        <circle cx="25.3" cy="20" r="1.3" fill="#fff" />
        <ellipse cx="20" cy="26" rx="2.2" ry="1.5" fill="#14233f" />
      </>
    ),
  },
  dragon: {
    name: "Rồng",
    ground: "#aee6d2",
    face: (
      <>
        <path fill="#eb9a1a" d="M13.6 12.600c-3-2-4.2-5.2-3.8-8.8 3.3 1 5.9 3.4 7 7ZM26.4 12.600c3-2 4.2-5.2 3.8-8.8-3.3 1-5.9 3.4-7 7ZM20 4.800l2.7 5.400h-5.400Z" />
        <path
          fill="#0f7d60"
          d="M20 9c7.2 0 12 4.8 12 11.3 0 3-1.1 5.2-3 6.9-.9 3.3-4.4 5.6-9 5.600s-8.1-2.3-9-5.600c-1.9-1.7-3-3.9-3-6.900C8 13.8 12.8 9 20 9Z"
        />
        <path fill="#69cdaa" d="M20 22.200c5.2 0 8.6 2.3 8.6 5.200S24.8 32.8 20 32.800s-8.6-2.5-8.6-5.4 3.4-5.2 8.6-5.200Z" />
        <circle cx="14.4" cy="18" r="2.3" fill="#fff" />
        <circle cx="25.6" cy="18" r="2.3" fill="#fff" />
        <circle cx="14.7" cy="18.2" r="1.3" />
        <circle cx="25.3" cy="18.2" r="1.3" />
        <circle cx="17.5" cy="26.2" r="1" fill="#0a5a45" />
        <circle cx="22.5" cy="26.2" r="1" fill="#0a5a45" />
      </>
    ),
  },
  axolotl: {
    name: "Kỳ giông",
    ground: "#0f6f86",
    face: (
      <>
        <path
          fill="none"
          stroke="#f27a5f"
          strokeWidth="3.2"
          strokeLinecap="round"
          d="M9.6 16 5 11.800M8.4 20.600H2.900M9.6 25.2 5 28.600M30.4 16l4.6-4.200M31.6 20.600h5.500M30.4 25.200l4.6 3.4"
        />
        <ellipse cx="20" cy="20.8" rx="12.2" ry="10" fill="#ffc7b8" />
        <circle cx="13.4" cy="20" r="1.8" />
        <circle cx="26.6" cy="20" r="1.8" />
        <path fill="none" stroke="#0d1b3e" strokeWidth="1.6" strokeLinecap="round" d="M16.6 24.200c1.9 1.7 4.9 1.7 6.8 0" />
      </>
    ),
  },
  penguin: {
    name: "Cánh cụt",
    ground: "#a9c6fb",
    face: (
      <>
        <ellipse cx="20" cy="20" rx="12.8" ry="12.8" fill="#14264f" />
        <path
          fill="#fff"
          d="M20 16.600c2-2.9 4.5-3.9 6.6-3.5 2.9.6 4.2 3.3 4.2 6.5 0 6.1-5 11-10.8 11S9.2 25.7 9.2 19.600c0-3.2 1.3-5.9 4.2-6.5 2.1-.4 4.6.6 6.6 3.500Z"
        />
        <circle cx="15" cy="19.6" r="1.8" />
        <circle cx="25" cy="19.6" r="1.8" />
        <path fill="#f08a1d" d="M16.9 22.400h6.200c.6 0 .9.7.5 1.100l-2.9 3.200a1 1 0 0 1-1.4 0l-2.9-3.200c-.4-.4-.1-1.1.5-1.100Z" />
      </>
    ),
  },
};

export const AVATARS = Object.entries(DRAWN).map(([id, { name }]) => ({ id, name }));

export default function Avatar({ id, size = 40 }: { id: string; size?: number }) {
  const { ground, face } = DRAWN[id] ?? DRAWN.fox;
  return (
    <svg className="tl-face" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" fill="#0d1b3e">
      <circle cx="20" cy="20" r="20" fill={ground} />
      <g transform="translate(20 20.6) scale(.8) translate(-20 -20)">{face}</g>
    </svg>
  );
}
