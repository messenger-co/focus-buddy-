import { useState } from "react";
import { MoonStar } from "lucide-react";
import { dismissNight, isBedtime, nightOf, readDismissedNight, vnClock } from "./bedtime";
import "./bedtime.css";

/** A once-a-night reminder of the Family Digital Rule about screens before sleep. */
export default function BedtimeNudge({ now, hidden }: { now: number; hidden: boolean }) {
  const [dismissed, setDismissed] = useState(readDismissedNight);
  const night = nightOf(now);
  if (hidden || !isBedtime(now) || dismissed === night) return null;
  return (
    <aside className="bedtime" aria-label="Nhắc giờ đi ngủ">
      <MoonStar size={20} aria-hidden="true" className="bedtime-icon" />
      <p>
        Đã {vnClock(now)}. Quy tắc gia đình số của đề tài: “Không sử dụng thiết bị điện tử trước giờ đi ngủ.” Nếu em đang học, hãy làm nốt rồi nghỉ; Focus Buddy vẫn ở đây ngày mai.
      </p>
      <button
        type="button"
        className="bedtime-ok"
        onClick={() => {
          dismissNight(night);
          setDismissed(night);
        }}
      >
        Đã hiểu
      </button>
    </aside>
  );
}
