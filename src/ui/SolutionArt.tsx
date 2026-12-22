import type { CSSProperties } from "react";

export type Tone = "detox" | "trace" | "golden" | "family";

const ticks = (count: number, r0: number, r1: number) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    const p = (r: number) => `${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`;
    return `M${p(r0)}L${p(r1)}`;
  });
/** Seven steps for the seven days of the journal, left and right by turns. */
const STEPS = [
  [38, 172, 38],
  [72, 156, 22],
  [66, 122, 30],
  [104, 112, 18],
  [104, 76, 28],
  [142, 70, 16],
  [152, 32, 30],
] as const;

/**
 * One line drawing per solution: the 24 hours of the detox, the seven steps of
 * the footprint journal, the ring of 20 minutes, the three houses. Drawn in the
 * current colour; under [data-draw] the lines draw themselves in.
 */
export function SolutionArt({ tone, className = "" }: { tone: Tone; className?: string }) {
  return (
    <svg className={`art ${className}`.trim()} viewBox="0 0 200 200" aria-hidden="true" data-art={tone}>
      {tone === "detox" && (
        <>
          {ticks(24, 78, 92).map((d, i) => (
            <path key={d} d={d} pathLength={1} style={{ "--n": i } as CSSProperties} />
          ))}
          <path d="M66 128C60 84 92 62 138 62c2 48-22 76-62 70" pathLength={1} style={{ "--n": 14 } as CSSProperties} />
          <path d="M58 142 108 92" pathLength={1} style={{ "--n": 20 } as CSSProperties} />
        </>
      )}
      {tone === "trace" &&
        STEPS.map(([x, y, turn], i) => (
          <g key={y} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <path
              d="M-7 9C-12-4-9-19 0-19S12-4 7 9M-6 17a6.500 6.500 0 0 0 12 0"
              pathLength={1}
              style={{ "--n": i * 3 } as CSSProperties}
            />
          </g>
        ))}
      {tone === "golden" && (
        <>
          {ticks(20, 84, 94).map((d, i) => (
            <path key={d} d={d} pathLength={1} style={{ "--n": i } as CSSProperties} />
          ))}
          <circle cx="100" cy="100" r="64" pathLength={1} style={{ "--n": 4 } as CSSProperties} />
          <path d="M100 66v34l24 14" pathLength={1} style={{ "--n": 18 } as CSSProperties} />
        </>
      )}
      {tone === "family" && (
        <>
          <path d="M66 164V96l34-32 34 32v68M88 164v-32h24v32" pathLength={1} style={{ "--n": 2 } as CSSProperties} />
          <path d="M66 164H20v-46l23-22 23 20" pathLength={1} style={{ "--n": 9 } as CSSProperties} />
          <path d="M134 164h46v-46l-23-22-23 20" pathLength={1} style={{ "--n": 13 } as CSSProperties} />
          <path d="M8 164h184" pathLength={1} style={{ "--n": 0 } as CSSProperties} />
        </>
      )}
    </svg>
  );
}
