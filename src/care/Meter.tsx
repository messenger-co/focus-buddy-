import type { CSSProperties } from "react";
import type { Need } from "./care";
import "./care.css";

/** One bar. It fills up from `was` when it appears, and moves when its value changes. Without a label the words beside it say the same. */
export default function Meter({ value, was = 0, need, label }: { value: number; was?: number; need?: Need; label?: string }) {
  const told = label ? { role: "meter", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": value } : { "aria-hidden": true };
  return (
    <span className="ca-meter" data-need={need} {...told}>
      <i style={{ "--to": value / 100, "--was": was / 100 } as CSSProperties} />
    </span>
  );
}
