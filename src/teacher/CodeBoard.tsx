import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import type { CodedClass } from "../streak/server";
import { useModalFocus } from "../ui/useModalFocus";
import { spaced } from "./names";

/** While the code stands on the wall, students come in one after the other. */
const EVERY_MS = 6000;
const LATEST = 5;

/** The code of a class as large as the screen allows, to be read from the last row, and who has come in so far. */
export default function CodeBoard({ one, onChanged, close }: { one: CodedClass; onChanged: () => Promise<void>; close: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useModalFocus(box, close);
  useEffect(() => {
    const timer = window.setInterval(() => void onChanged(), EVERY_MS);
    return () => window.clearInterval(timer);
  }, [onChanged]);
  // The server lists them in the order they came.
  const latest = one.students.slice(-LATEST).reverse();
  return createPortal(
    <div className="cr-wall" role="dialog" aria-modal="true" aria-label={`Mã lớp ${one.name}`} tabIndex={-1} ref={box}>
      <div className="cr-board" data-ground="deep" data-tone="detox">
        <button type="button" className="cr-close" aria-label="Đóng bảng mã" onClick={close}>
          <X size={26} aria-hidden="true" />
        </button>
        <p className="cr-title">Vào lớp {one.name}</p>
        <strong className="cr-huge" aria-label={[...one.code].join(" ")}>
          {spaced(one.code)}
        </strong>
        <ol>
          <li>Mở Focus Buddy và đăng nhập.</li>
          <li>Ở Trang chủ, gõ mã vào ô “Nhập mã lớp”.</li>
          <li>Bấm “Vào lớp”.</li>
        </ol>
        <p className="cr-came" role="status">
          <b>{one.students.length} em đã vào.</b>{" "}
          {latest.map((s) => (
            <span key={s.id}>{s.name}</span>
          ))}
        </p>
      </div>
    </div>,
    document.querySelector(".app") ?? document.body,
  );
}
