import type { CSSProperties } from "react";
import { DoneMark } from "../ui/DoneMark";
import { Pencil } from "../ui/scene/parts";
import "./name-label.css";

/** The label on the cover of the student's notebook, with the name as it is being typed. */
export default function NameLabel({ name, saved }: { name: string; saved: boolean }) {
  const shown = name.trim();
  return (
    <div className="nlb" data-ground="wood" data-still="" aria-hidden="true">
      <div className="nlb-book">
        <div className="nlb-tag">
          <span>Vở của</span>
          <strong data-empty={!shown || undefined} style={{ "--len": Math.max(shown.length, 1) } as CSSProperties}>
            {shown || "Tên của em"}
          </strong>
          <i />
          {saved && (
            <b>
              <DoneMark />
            </b>
          )}
        </div>
      </div>
      {/* The pencil moves with every letter: two equal movements take turns, so each one starts anew. */}
      <svg className="nlb-pencil" data-beat={shown ? 1 + (shown.length % 2) : undefined} viewBox="0 0 120 120">
        <Pencil x={16} y={104} r={42} len={104} />
      </svg>
    </div>
  );
}
