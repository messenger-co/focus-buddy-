import type { CSSProperties } from "react";
import { seeded } from "./gather/kernels";

/**
 * A headline whose words arrive from all over and settle into one line. The
 * text is real text in reading order; only its first second is staged.
 */
export function GatherText({ text, seed = 5 }: { text: string; seed?: number }) {
  const random = seeded(seed);
  return (
    <span className="gather-text">
      {text.split(" ").map((word, i) => (
        <span key={`${word}-${i}`}>
          {i > 0 && " "}
          <span
            className="gather-word"
            style={
              {
                "--dx": `${Math.round((random() - 0.5) * 190)}px`,
                "--dy": `${Math.round((random() - 0.5) * 130)}px`,
                "--dr": `${Math.round((random() - 0.5) * 44)}deg`,
                "--i": i,
              } as CSSProperties
            }
          >
            {word}
          </span>
        </span>
      ))}
    </span>
  );
}
