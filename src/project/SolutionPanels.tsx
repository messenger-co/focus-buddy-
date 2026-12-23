import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Plus } from "lucide-react";
import { SolutionScene } from "../ui/scene/SolutionScene";
import { useTurns } from "../ui/turns";
import { solutions } from "./report";

/** How long a mouse rests on a closed panel before it opens by itself. */
const REST_MS = 150;
/** Until somebody reaches for them, the panels open in turn, so that all four are seen. */
const TURN_MS = 6000;
/** Side by side one widens as another closes; stacked, on a phone, the page would jump. */
const SIDE_BY_SIDE = "(min-width: 861px)";

/**
 * The four solutions as four fields of colour. One is open at a time; pressing
 * (or resting the mouse on) another widens it while the rest make room. On a
 * phone they stack and open downwards. Each colour returns on that solution's
 * own page, in the menu and on the home page.
 */
export default function SolutionPanels() {
  const items = solutions();
  const [open, setOpen] = useState(2);
  const uid = useId();
  const rest = useRef(0);
  const row = useRef<HTMLOListElement>(null);
  useTurns(row, TURN_MS, () => setOpen((now) => (now + 1) % items.length), SIDE_BY_SIDE);
  useEffect(() => () => window.clearTimeout(rest.current), []);

  return (
    <ol className="sp" ref={row} data-open={open}>
      {items.map((s, i) => {
        const Icon = s.icon;
        const on = open === i;
        return (
          <li key={s.no} className="sp-panel" data-tone={s.tone} data-on={on} data-live={on ? "" : undefined}>
            <SolutionScene tone={s.tone} className="sp-art" />
            <button
              type="button"
              className="sp-tab"
              aria-expanded={on}
              aria-controls={`${uid}-${s.no}`}
              onClick={() => setOpen(i)}
              onPointerEnter={(event) => {
                window.clearTimeout(rest.current);
                if (event.pointerType === "mouse" && !on) rest.current = window.setTimeout(() => setOpen(i), REST_MS);
              }}
              onPointerLeave={() => window.clearTimeout(rest.current)}
            >
              <span className="sp-icon" aria-hidden="true">
                <Icon size={24} />
              </span>
              <span className="sp-name">
                <small>Giải pháp {s.no}</small>
                <strong>{s.short}</strong>
              </span>
              <span className="sp-plus" aria-hidden="true">
                <Plus size={20} />
              </span>
            </button>
            <div className="sp-body" id={`${uid}-${s.no}`} inert={!on}>
              <div className="sp-in">
                <p className="sp-line">{s.line}</p>
                <p className="sp-big">
                  <strong>{s.big}</strong>
                  <span>{s.bigText}</span>
                </p>
                <Link className="ui-btn" data-kind="on-tone" to={s.to}>
                  {s.action}
                  <ArrowRight size={18} className="ui-go" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
