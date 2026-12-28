import { useEffect, useRef, useState } from "react";
import { Bike, Cat, Flame, Footprints, Headphones, MessageCircle, Music, Pizza, Shirt, Trophy, Video, Zap } from "lucide-react";
import { seconds, type Play } from "./play";

const FEED = [
  { icon: <Shirt />, say: "Áo mới về, còn 3 cái", tone: "#e0563b" },
  { icon: <Cat />, say: "Mèo nhảy hụt cái ghế", tone: "#2f7de0" },
  { icon: <Trophy />, say: "Phút 89, chưa hết trận", tone: "#12835f" },
  { icon: <MessageCircle />, say: "Có 12 tin nhắn mới", tone: "#7a4fd0" },
  { icon: <Pizza />, say: "Món này làm trong 5 phút", tone: "#d08a14" },
  { icon: <Music />, say: "Bài này ai cũng đang nghe", tone: "#c23a7a" },
  { icon: <Bike />, say: "Leo dốc không chạm chân", tone: "#1f8ea3" },
  { icon: <Video />, say: "Xem tới cuối nhé", tone: "#4455c9" },
  { icon: <Flame />, say: "Đang được bàn nhiều nhất", tone: "#c8421f" },
  { icon: <Headphones />, say: "Tai nghe giảm nửa giá", tone: "#36617f" },
  { icon: <Footprints />, say: "Đôi giày này hết hàng rồi", tone: "#8a6a1f" },
  { icon: <Zap />, say: "Mẹo sạc pin ít người biết", tone: "#5b7a12" },
];
const FLIP_MS = 1150;

/** Fifteen seconds by the clock in one's head: once in peace, once beside something that keeps changing. */
export default function Fifteen({ done }: Play) {
  const [phase, setPhase] = useState<"start" | "quiet" | "between" | "feed" | "end">("start");
  const [times, setTimes] = useState<number[]>([]);
  const [card, setCard] = useState(0);
  const began = useRef(0);
  useEffect(() => {
    if (phase !== "feed") return;
    const timer = window.setInterval(() => setCard((n) => n + 1), FLIP_MS);
    return () => window.clearInterval(timer);
  }, [phase]);
  const go = (next: "quiet" | "feed") => {
    began.current = performance.now();
    setPhase(next);
  };
  const stop = () => {
    const time = (performance.now() - began.current) / 1000;
    const all = [...times, time];
    setTimes(all);
    if (phase === "quiet") return setPhase("between");
    setPhase("end");
    done(`Lúc yên tĩnh: ${seconds(all[0])} giây. Có bảng tin: ${seconds(all[1])} giây.`);
  };
  const shown = FEED[card % FEED.length];
  return (
    <div className="rm-play">
      <div className="rm-box rm-hush" data-feed={phase === "feed" || undefined}>
        {phase === "feed" ? (
          <div key={card} className="rm-flip" style={{ background: shown.tone }}>
            {shown.icon}
            <span>{shown.say}</span>
          </div>
        ) : phase === "quiet" ? (
          <span className="rm-breath" aria-hidden="true" />
        ) : times.length ? (
          <dl className="rm-pair">
            {times.map((time, i) => (
              <div key={i}>
                <dt>{i ? "Có bảng tin" : "Lúc yên tĩnh"}</dt>
                <dd>{seconds(time)} giây</dd>
              </div>
            ))}
          </dl>
        ) : (
          <strong className="rm-big">15</strong>
        )}
      </div>
      <div className="rm-say" aria-live="polite">
        {phase === "start" && (
          <>
            <p>Bấm bắt đầu, rồi bấm dừng khi em thấy đã tròn 15 giây. Không nhìn đồng hồ, không đếm nhẩm.</p>
            <button type="button" className="ui-btn" data-kind="gold" onClick={() => go("quiet")}>
              Bắt đầu
            </button>
          </>
        )}
        {(phase === "quiet" || phase === "feed") && (
          <>
            <p>{phase === "feed" ? "Vẫn 15 giây. Cứ để mắt vào bảng tin." : "Đồng hồ trong đầu em đang chạy."}</p>
            <button type="button" className="ui-btn" data-kind="gold" onClick={stop}>
              Dừng, đủ 15 giây
            </button>
          </>
        )}
        {phase === "between" && (
          <>
            <p>
              Em dừng ở giây thứ <strong>{seconds(times[0])}</strong>. Làm lại lần nữa, nhưng lần này có một bảng tin chạy trước mặt em.
            </p>
            <button type="button" className="ui-btn" data-kind="gold" onClick={() => go("feed")}>
              Lần hai
            </button>
          </>
        )}
        {phase === "end" && (
          <p>
            {Math.abs(times[1] - times[0]) < 1
              ? "Hai lần gần như nhau. Đồng hồ trong đầu em khá vững."
              : `Có bảng tin, em dừng ${times[1] > times[0] ? "muộn" : "sớm"} hơn ${seconds(Math.abs(times[1] - times[0]))} giây.`}
          </p>
        )}
      </div>
    </div>
  );
}
