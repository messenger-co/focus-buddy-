import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { motionAllowed } from "../foundation/motion";
import { dismissNight, isBedtime, nightOf, readDismissedNight, vnClock } from "./bedtime";
import "./bedtime.css";

const RuleArt = lazy(() => import("../family/RuleArt"));
const RULE = "Không sử dụng thiết bị điện tử trước giờ đi ngủ.";
/** The light goes out, then the band folds away. */
const LEAVE_MS = 1250;

/** A once-a-night reminder of the Family Digital Rule about screens before sleep. */
export default function BedtimeNudge({ now, hidden }: { now: number; hidden: boolean }) {
  const [dismissed, setDismissed] = useState(readDismissedNight);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const night = nightOf(now);
  if (hidden || !isBedtime(now) || dismissed === night) return null;
  const done = () => {
    dismissNight(night);
    if (!motionAllowed()) return setDismissed(night);
    setLeaving(true);
    timer.current = window.setTimeout(() => {
      setLeaving(false);
      setDismissed(night);
    }, LEAVE_MS);
  };
  return (
    <aside className="bedtime" aria-label="Nhắc giờ đi ngủ" data-leaving={leaving || undefined}>
      <div className="bedtime-band" data-ground="night" data-lit="">
        <div className="bedtime-room" aria-hidden="true">
          <Suspense fallback={null}>
            <RuleArt rule={RULE} />
          </Suspense>
        </div>
        <p>
          Đã {vnClock(now)}. Quy tắc gia đình số của đề tài: “{RULE}” Nếu em đang học, hãy làm nốt rồi nghỉ; Focus Buddy vẫn ở đây ngày mai.
        </p>
        <button type="button" className="ui-btn" disabled={leaving} onClick={done}>
          Đã hiểu
        </button>
      </div>
    </aside>
  );
}
