import { SUPPORTS, type SupportId, type SupportOverrides, type Supports } from "./supports";

/**
 * The full support schedule: what the app still does for the student this week,
 * when each support steps back, and a switch to turn any of them back on (or off
 * early). A switch set back to what the schedule says drops the override.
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
  const onCount = SUPPORTS.filter((s) => supports[s.id]).length;
  const changed = Object.keys(overrides).length > 0;
  const set = (id: SupportId, on: boolean, scheduled: boolean) => {
    const next = { ...overrides };
    if (on === scheduled) delete next[id];
    else next[id] = on;
    onChange(next);
  };
  return (
    <details className="gf-supports">
      <summary>
        <span className="gf-supports-week">Tuần {week}</span>
        <span>
          {onCount === SUPPORTS.length
            ? "App đang hỗ trợ đủ 3 phần"
            : onCount === 0
              ? "Em tự làm, app chỉ ghi lại"
              : `App còn hỗ trợ ${onCount} trong 3 phần`}
        </span>
      </summary>
      <p className="gf-supports-lead">
        Cứ hai tuần app bớt một hỗ trợ (tuần 3, 5 và 7), để đến tuần 7 em tự làm 20 phút và app chỉ còn là sổ ghi.
        {started ? "" : " Tuần 1 bắt đầu từ ngày em làm phiên đầu tiên."} Em bật lại hoặc tắt sớm phần nào cũng được.
      </p>
      <ul className="gf-supports-list">
        {SUPPORTS.map((s) => {
          const scheduled = week < s.offFrom;
          const on = supports[s.id];
          return (
            <li key={s.id} className={on ? "on" : "off"}>
              <label className="gf-support-switch">
                <input
                  type="checkbox"
                  role="switch"
                  checked={on}
                  onChange={(e) => set(s.id, e.target.checked, scheduled)}
                />
                <span className="gf-support-name">{s.vi}</span>
              </label>
              <small className="gf-support-when">
                {scheduled ? `Theo lịch: tắt từ tuần ${s.offFrom}` : `Theo lịch: đã tắt từ tuần ${s.offFrom}`}
                {s.id in overrides ? ", em đã đổi" : ""}
              </small>
              <p>{on ? s.on : s.off}</p>
            </li>
          );
        })}
      </ul>
      {changed && (
        <button type="button" className="text-link" onClick={() => onChange({})}>
          Về lại lịch tuần {week}
        </button>
      )}
    </details>
  );
}
