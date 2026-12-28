import { useState } from "react";
import type { Play } from "./play";

/** Every eye has a place that sees nothing. The picture is drawn for the right eye. */
export default function BlindSpot({ done }: Play) {
  const [phase, setPhase] = useState<"start" | "stuck" | "line" | "end">("start");
  const [whole, setWhole] = useState(true);
  const lined = phase === "line" || phase === "end";
  const tell = (seen: boolean) => {
    setWhole(seen);
    setPhase("end");
    done(`Mặt trăng biến mất, và đường kẻ ${seen ? "liền mạch" : "bị đứt"} ở chỗ ấy.`);
  };
  return (
    <div className="rm-play">
      <div className="rm-box rm-spot">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3v18M3 12h18" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        {lined && <i aria-hidden="true" />}
        <b role="img" aria-label="Mặt trăng" />
      </div>
      <div className="rm-say" aria-live="polite">
        {(phase === "start" || phase === "stuck") && (
          <>
            <p>
              Che mắt trái lại. Mắt phải nhìn thẳng vào <strong>dấu cộng</strong>, đừng liếc sang mặt trăng. Rồi từ từ đưa mặt lại gần màn
              hình.
            </p>
            {phase === "stuck" && (
              <p>
                Với điện thoại, mặt cách màn hình chừng một gang tay. Với máy tính, chừng hai tới ba gang. Đưa ra đưa vào thật chậm, và giữ mắt
                phải ở dấu cộng.
              </p>
            )}
            <span className="rm-choice">
              <button type="button" className="ui-btn" data-kind="gold" onClick={() => setPhase("line")}>
                Mặt trăng biến mất rồi
              </button>
              {phase === "start" && (
                <button type="button" className="ui-btn" data-kind="line" onClick={() => setPhase("stuck")}>
                  Em chưa thấy gì
                </button>
              )}
            </span>
          </>
        )}
        {phase === "line" && (
          <>
            <p>Làm lại y như vậy với đường kẻ chạy qua mặt trăng. Lúc mặt trăng biến mất, đường kẻ ở chỗ đó trông thế nào?</p>
            <span className="rm-choice">
              <button type="button" className="ui-btn" onClick={() => tell(true)}>
                Vẫn liền
              </button>
              <button type="button" className="ui-btn" onClick={() => tell(false)}>
                Bị đứt
              </button>
            </span>
          </>
        )}
        {phase === "end" && (
          <p>
            {whole
              ? "Mắt em không hề thấy đoạn kẻ ấy. Đầu óc tự vẽ nốt cho liền."
              : "Nhiều người lại thấy đường kẻ liền mạch, vì đầu óc tự vẽ nốt đoạn bị khuất."}
          </p>
        )}
      </div>
    </div>
  );
}
