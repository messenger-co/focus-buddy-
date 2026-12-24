import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { BOARD_PATH } from "./paths";
import type { Day } from "./server";
import WeekLamps from "./WeekLamps";

/** On the student's own page: how many days in a row, and the way to the board. */
export default function StreakStrip({ day, now }: { day: Day; now: number }) {
  return (
    <Link className="stk-strip" to={BOARD_PATH} data-ground="night" data-panel="">
      <span className="stk-count">
        <strong>{day.days}</strong>
        <span>ngày liền em vào trang</span>
      </span>
      <WeekLamps days={day.days} now={now} />
      <span className="stk-go">
        {day.board ? "Xem bảng xếp hạng" : "Lên bảng xếp hạng"}
        <ArrowRight size={19} className="ui-go" aria-hidden="true" />
      </span>
    </Link>
  );
}
