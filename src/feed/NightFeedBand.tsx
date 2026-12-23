import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motionAllowed } from "../foundation/motion";
import { useTurns } from "../ui/turns";
import { timeNow, TURNS, type Night } from "./nam";
import NamView from "./NamView";
import { NIGHT_FEED_PATH } from "./paths";
import { useStoryClock } from "./storyClock";
import "./night-feed.css";

/** The clips of an evening that runs by itself, one of each trick. */
const EVENING_OF = [0, 1, 1, 0, 1, 2].map((pick, i) => TURNS[i].clips[pick]);

/** The way to "Một đêm làm bảng tin": Nam's evening goes by, one clip after the other, until Nam nods off. */
export default function NightFeedBand() {
  const band = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(() => (motionAllowed() ? 1 : 3));
  useTurns(band, 3200, () => setShown((n) => (n % EVENING_OF.length) + 1));
  const night: Night = { picks: EVENING_OF.slice(0, shown), stopped: false };
  useStoryClock(band, timeNow(night));
  return (
    <section ref={band} className="nf-band" data-still="" data-ground="night" data-panel="" data-lamp="off" aria-labelledby="nf-band">
      <NamView night={night} begun />
      <div className="nf-invite" data-buddy-avoid="">
        <h2 id="nf-band" className="ui-h2">
          Vì sao mình cứ lướt mãi?
        </h2>
        <p>Thử làm bảng tin trên máy của Nam một buổi tối: em chọn từng đoạn phim để Nam lướt tiếp, rồi xem mình vừa dùng những chiêu nào.</p>
        <div className="ui-actions">
          <Link className="ui-btn" data-kind="gold" data-size="lg" to={NIGHT_FEED_PATH}>
            Thử làm bảng tin
            <ArrowRight size={20} className="ui-go" aria-hidden="true" />
          </Link>
        </div>
        <p className="nf-aside">Khoảng 2 phút, app không lưu gì.</p>
      </div>
    </section>
  );
}
