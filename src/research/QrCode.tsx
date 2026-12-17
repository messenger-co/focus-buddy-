import { useMemo } from "react";
import { encode } from "uqr";

/** Modules of white margin around the code, as the QR standard asks. */
const QUIET = 4;

/** SVG path of the dark modules, one rectangle per horizontal run. */
export function qrPath(text: string): { size: number; d: string } {
  const { data } = encode(text, { ecc: "M", border: 0 });
  let d = "";
  data.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (!row[x]) {
        x += 1;
        continue;
      }
      const start = x;
      while (x < row.length && row[x]) x += 1;
      d += `M${start + QUIET} ${y + QUIET}h${x - start}v1h-${x - start}z`;
    }
  });
  return { size: data.length + QUIET * 2, d };
}

/** Always dark on white, whatever the theme: scanners expect that contrast. */
export default function QrCode({ text, label }: { text: string; label: string }) {
  const { size, d } = useMemo(() => qrPath(text), [text]);
  return (
    <svg
      className="qr-code"
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
