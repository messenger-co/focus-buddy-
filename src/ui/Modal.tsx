import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useHoldsAttention } from "./attention";
import { useModalFocus } from "./useModalFocus";
import "./sheet.css";

/** A dialog of the site: a sheet from the bottom on phones, a card in the middle on wide screens. */
export default function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useModalFocus(ref, close);
  useHoldsAttention();
  return (
    <div
      className="sheet-veil"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        className="sheet"
        data-talk={wide || undefined}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <header className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="sheet-x" aria-label="Đóng" onClick={close}>
            <X size={22} />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}
