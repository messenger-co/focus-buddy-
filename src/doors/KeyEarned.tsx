import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { DOORS_PATH } from "./doors";
import { KeyArt } from "./DoorArt";
import { useDoors } from "./useDoors";
import "./doors.css";

/** At the end of a whole session: a key, and a word about where the next keyhole is. Nothing once every door is open. */
export default function KeyEarned() {
  const doors = useDoors();
  if (doors.teaching || doors.all || doors.keys < 1) return null;
  return (
    <section className="dr-earned" data-ground="night" aria-labelledby="dr-earned">
      <KeyArt className="dr-key" />
      <div>
        <h3 id="dr-earned" className="ui-h4">
          Em vừa có một chiếc chìa
        </h3>
        <p>{doors.next ? doors.next.clue : "Em đã thấy đủ các lỗ khóa. Chọn cửa để mở thôi."}</p>
      </div>
      <Link className="ui-btn" data-kind="line" data-size="sm" to={DOORS_PATH}>
        Bảy cánh cửa
        <ArrowRight size={17} className="ui-go" aria-hidden="true" />
      </Link>
    </section>
  );
}
