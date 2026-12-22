import { Sprout } from "lucide-react";
import { Fold } from "../ui/Fold";
import { Switch } from "../ui/Switch";
import { SUPPORTS, type SupportId, type SupportOverrides, type Supports } from "./supports";

/** The schedule runs until the last support has stepped back. */
const WEEKS = Math.max(...SUPPORTS.map((s) => s.offFrom));

/**
 * "Buddy rút lui": what the app still does for the student this week, when each
 * support steps back, and a switch to turn any of them back on (or off early).
 * A switch set back to what the schedule says drops the override.
 */
export default function SupportPanel({
  week,
  started,
  supports,
  overrides,
  onChange,
}: {
  week: number;
  started: boolean;
  supports: Supports;
  overrides: SupportOverrides;
  onChange: (next: SupportOverrides) => void;
}) {
  const onNames = SUPPORTS.filter((s) => supports[s.id]).map((s) => s.vi);
  const set = (id: SupportId, on: boolean, scheduled: boolean) => {
    const next = { ...overrides };
    if (on === scheduled) delete next[id];
    else next[id] = on;
    onChange(next);
  };
  const weekName = week === 1 ? "Tuần đầu" : `Tuần thứ ${week}`;
  return (
    <Fold
      icon={
        <span className="ui-row-icon" aria-hidden="true">
          <Sprout size={23} />
        </span>
      }
      title="Buddy rút lui dần"
      note={`${weekName}: ${
        onNames.length === SUPPORTS.length
          ? "app đang giúp em đủ 3 việc."
          : onNames.length === 0
            ? "em tự làm, app chỉ ghi lại."
            : `app còn giúp: ${onNames.join(", ")}.`
      }`}
    >
      <div className="gsp">
        <p className="ui-p">
          Cứ hai tuần app bớt một việc giúp em. Đến tuần thứ {WEEKS}, em tự làm trọn 20 phút và app chỉ còn là sổ ghi.
          {started ? "" : " Tuần đầu tính từ ngày em làm phiên đầu tiên."} Em bật lại hoặc tắt sớm việc nào cũng được.
        </p>
        <ul>
          {SUPPORTS.map((s) => {
            const scheduled = week < s.offFrom;
            const on = supports[s.id];
            return (
              <li key={s.id}>
                <Switch label={s.vi} note={on ? s.on : s.off} on={on} onChange={(next) => set(s.id, next, scheduled)} />
                <p className="sp-weeks">
                  <span aria-hidden="true">
                    {Array.from({ length: WEEKS }, (_, i) => (
                      <i key={i} data-on={i + 1 < s.offFrom || undefined} data-now={i + 1 === Math.min(week, WEEKS) || undefined} />
                    ))}
                  </span>
                  Theo lịch: {scheduled ? "tắt" : "đã tắt"} từ tuần thứ {s.offFrom}
                  {s.id in overrides ? ", em đã đổi" : ""}
                </p>
              </li>
            );
          })}
        </ul>
        {Object.keys(overrides).length > 0 && (
          <button type="button" className="ui-link" onClick={() => onChange({})}>
            Về lại lịch của tuần này
          </button>
        )}
      </div>
    </Fold>
  );
}
