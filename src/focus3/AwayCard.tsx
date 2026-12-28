import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AppWindow, MoonStar } from "lucide-react";
import { useHoldsAttention } from "../ui/attention";
import "./away.css";

const spell = (ms: number) => (ms < 60_000 ? `${Math.round(ms / 1000)} giây` : `${Math.round(ms / 60_000)} phút`);

/**
 * Asks whoever comes back to a running session where they have been. It is taken at their word.
 * A dialog of the browser's own, for the clock may fill the whole screen: only what the browser
 * itself puts on top can be seen over that, and the session waits for this answer.
 */
export default function AwayCard({ ms, over, stayed, went }: { ms: number; over: boolean; stayed: () => void; went: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  useHoldsAttention();
  useEffect(() => {
    const dialog = box.current;
    if (!dialog) return;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }, []);
  return createPortal(
    <dialog
      ref={box}
      className="away"
      aria-labelledby="away-title"
      onCancel={(e) => {
        e.preventDefault();
        stayed();
      }}
    >
      <h2 id="away-title" className="ui-h2">
        Em vừa rời trang {spell(ms)}
      </h2>
      <p className="ui-p">
        {over ? "Trong lúc đó đã hết 20 phút." : "Đồng hồ vẫn chạy trong lúc đó."} Trang không biết em đi đâu, nên hỏi em một câu và
        tin câu trả lời của em.
      </p>
      <div className="ui-actions">
        <button type="button" className="ui-btn" data-kind="gold" onClick={stayed}>
          <MoonStar size={19} aria-hidden="true" />
          Màn hình tắt, em vẫn làm bài
        </button>
        <button type="button" className="ui-btn" data-kind="line" onClick={went}>
          <AppWindow size={19} aria-hidden="true" />
          Em mở thứ khác
        </button>
      </div>
    </dialog>,
    document.querySelector(".app") ?? document.body,
  );
}
