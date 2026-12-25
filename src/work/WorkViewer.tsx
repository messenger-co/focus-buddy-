import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useHoldsAttention } from "../ui/attention";
import { useModalFocus } from "../ui/useModalFocus";
import "./viewer.css";

/** One photo of work over the whole screen. A press on it brings the writing closer. */
export default function WorkViewer({
  src,
  title,
  note,
  problem,
  close,
  previous,
  next,
  children,
}: {
  /** Null while it is still on its way. */
  src: string | null;
  title: string;
  /** Whose it is, and from when. */
  note?: ReactNode;
  problem?: string;
  close: () => void;
  previous?: () => void;
  next?: () => void;
  /** What can be done with it. */
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useModalFocus(box, close);
  useHoldsAttention();
  useEffect(() => setNear(false), [src]);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input, textarea, select")) return;
      if (e.key === "ArrowLeft") previous?.();
      else if (e.key === "ArrowRight") next?.();
    };
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [previous, next]);
  return createPortal(
    <div className="wv" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box} data-ground="night">
      <header className="wv-head">
        <div>
          <h2>{title}</h2>
          {note && <p>{note}</p>}
        </div>
        <button type="button" className="wv-round" aria-label="Đóng ảnh" onClick={close}>
          <X size={22} aria-hidden="true" />
        </button>
      </header>
      <div className="wv-stage" data-near={near || undefined}>
        {src ? (
          <button type="button" key={src} className="wv-photo" aria-pressed={near} aria-label={near ? "Thu nhỏ ảnh" : "Phóng to ảnh"} onClick={() => setNear(!near)}>
            <img src={src} alt={`Ảnh bài làm: ${title}`} />
          </button>
        ) : (
          <p className="wv-wait" role={problem ? "alert" : "status"}>
            {problem || "Đang mở ảnh…"}
          </p>
        )}
      </div>
      {previous && (
        <button type="button" className="wv-round wv-side" data-side="left" aria-label="Ảnh trước" onClick={previous}>
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
      )}
      {next && (
        <button type="button" className="wv-round wv-side" data-side="right" aria-label="Ảnh tiếp theo" onClick={next}>
          <ChevronRight size={24} aria-hidden="true" />
        </button>
      )}
      {children && <footer className="wv-foot">{children}</footer>}
    </div>,
    document.querySelector(".app") ?? document.body,
  );
}
