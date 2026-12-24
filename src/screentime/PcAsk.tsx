import { useState } from "react";
import { Monitor } from "lucide-react";
import { vietnamDay } from "../state";
import { spellMinutes } from "../research/labels";
import { allowPcTime, canCount, postponePcTime, usePcTime } from "./pcTime";
import "./screentime.css";

/** On the student's own page, on a computer: the question itself, and once it is answered, today's count. */
export default function PcAsk() {
  const { choice, days, counting, blocked } = usePcTime();
  const [busy, setBusy] = useState(false);
  if (!canCount() || choice === "later" || choice === "off") return null;
  const minutes = Math.floor((days[vietnamDay()] ?? 0) / 60_000);
  return (
    <section className="mm-ask" aria-labelledby="mm-ask" data-buddy-avoid="">
      <span className="mm-icon" aria-hidden="true">
        <Monitor size={26} />
      </span>
      {choice === "ask" || blocked ? (
        <>
          <div>
            <h2 id="mm-ask" className="ui-h4">
              Đếm thời gian dùng máy tính này?
            </h2>
            <p>
              {blocked
                ? "Trình duyệt đang chặn. Bấm biểu tượng bên trái địa chỉ trang, cho phép phát hiện lúc máy không dùng, rồi thử lại."
                : "Trình duyệt sẽ hỏi em một lần. Trang chỉ biết máy có đang được dùng hay không, không biết em mở gì."}
            </p>
          </div>
          <div className="mm-do">
            <button
              type="button"
              className="ui-btn"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                void allowPcTime().finally(() => setBusy(false));
              }}
            >
              {blocked ? "Thử lại" : "Cho phép"}
            </button>
            <button type="button" className="ui-btn" data-kind="line" onClick={postponePcTime}>
              Để sau
            </button>
          </div>
        </>
      ) : (
        <>
          <div>
            <h2 id="mm-ask" className="ui-h4">
              Hôm nay máy tính này đã dùng {spellMinutes(minutes)}
            </h2>
            <p>{counting ? "Đang đếm khi trang còn mở, kể cả khi em ở cửa sổ khác." : "Đang đếm ở một thẻ khác của trang."}</p>
          </div>
        </>
      )}
    </section>
  );
}
