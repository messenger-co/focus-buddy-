import { useEffect, useState, type CSSProperties } from "react";
import type { Play } from "./play";

const DISCS = 12;
const STEP_MS = 110;
const LOOK_MS = 22_000;
const SEEN = [
  { id: "gone", say: "Các chấm tím nhạt dần rồi mất" },
  { id: "green", say: "Có một chấm xanh chạy vòng" },
];

/** Twelve lilac discs, one of them always out: whoever keeps their eye still sees something else. */
export default function LongLook({ done }: Play) {
  const [phase, setPhase] = useState<"start" | "look" | "ask" | "end">("start");
  const [out, setOut] = useState(-1);
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => {
    if (phase !== "look") return;
    const turn = window.setInterval(() => setOut((n) => (n + 1) % DISCS), STEP_MS);
    const over = window.setTimeout(() => setPhase("ask"), LOOK_MS);
    return () => {
      window.clearInterval(turn);
      window.clearTimeout(over);
      setOut(-1);
    };
  }, [phase]);
  return (
    <div className="rm-play">
      <div className="rm-box rm-ring">
        {Array.from({ length: DISCS }, (_, i) => (
          <i key={i} data-out={i === out || undefined} style={{ "--turn": `${(i * 360) / DISCS}deg` } as CSSProperties} />
        ))}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 6v12M6 12h12" stroke="#1b1b1b" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>
      <div className="rm-say" aria-live="polite">
        {phase === "start" && (
          <>
            <p>Bấm bắt đầu rồi nhìn đúng vào dấu cộng ở giữa trong 20 giây. Đừng đảo mắt theo các chấm.</p>
            <button type="button" className="ui-btn" data-kind="gold" onClick={() => setPhase("look")}>
              Bắt đầu
            </button>
          </>
        )}
        {phase === "look" && <p>Giữ mắt ở dấu cộng. Cứ nhìn, đừng vội.</p>}
        {phase === "ask" && (
          <>
            <p>Em đã thấy gì? Chọn hết những điều đúng với em.</p>
            <span className="rm-choice">
              {SEEN.map((one) => (
                <button
                  key={one.id}
                  type="button"
                  className="ui-btn"
                  data-kind={seen.includes(one.id) ? "gold" : "line"}
                  aria-pressed={seen.includes(one.id)}
                  onClick={() => setSeen(seen.includes(one.id) ? seen.filter((id) => id !== one.id) : [...seen, one.id])}
                >
                  {one.say}
                </button>
              ))}
            </span>
            <button
              type="button"
              className="ui-btn"
              onClick={() => {
                setPhase("end");
                done(seen.length ? `Em thấy: ${SEEN.filter((one) => seen.includes(one.id)).map((one) => one.say.toLowerCase()).join("; ")}.` : "Lần này em chưa thấy gì lạ.");
              }}
            >
              {seen.length ? "Xong" : "Em chưa thấy gì lạ"}
            </button>
          </>
        )}
        {phase === "end" && (
          <p>{seen.length ? "Trong hình không có chấm xanh nào, và không chấm tím nào bị xóa đi cả." : "Mắt đảo một chút là mất hết. Thử lại, và chỉ nhìn dấu cộng."}</p>
        )}
      </div>
    </div>
  );
}
