import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motionAllowed } from "../foundation/motion";
import { decimal } from "../foundation/language";
import { REPORTED_SHARES } from "../research/findings";
import { Segmented } from "../ui/Segmented";
import { REPORTED } from "./report";

type Round = "before" | "after";
type Metric = (typeof REPORTED_SHARES)[number]["id"];

/** Each reported share said as students out of a class of 100. */
const SAY: Record<Metric, { tab: string; text: string }> = {
  focus: { tab: "Tập trung tốt", text: "tự thấy mình tập trung tốt hoặc rất tốt" },
  under1h: { tab: "Giải trí dưới 1 giờ", text: "giải trí trên thiết bị số dưới 1 giờ mỗi ngày" },
  measures: { tab: "Chủ động phòng tránh", text: "thường xuyên thực hiện biện pháp phòng tránh" },
  over2h: { tab: "Giải trí trên 2 giờ", text: "giải trí trên thiết bị số từ 2 giờ mỗi ngày trở lên" },
};
const ROUNDS = [
  { id: "before", label: "Trước" },
  { id: "after", label: "Sau 7 tuần" },
] as const;
const SCALES = [
  { name: "Điểm kiểm tra nhận thức", of: 10, before: 4.62, after: 8.72 },
  { name: "Bộ chỉ số Popcorn Brain", of: 5, before: REPORTED.before, after: REPORTED.after },
] as const;
/** The change plays by itself this long after the class first comes into view. */
const PLAY_MS = 900;
const share = (n: number) => `${n.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`;

/**
 * The report's before/after shares as one class of 100 students, and its two
 * scores as marks on a scale. One switch moves everything between the two
 * survey rounds. Figures are copied from the report; people are rounded to
 * whole students and the exact shares are written underneath and in the table.
 */
export default function ClassOf100() {
  const host = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const [metric, setMetric] = useState<Metric>("focus");
  const [round, setRound] = useState<Round>("after");

  // Seen for the first time, the class starts "before" and then changes.
  useEffect(() => {
    const box = host.current;
    if (!box || !motionAllowed()) return;
    let timer = 0;
    setRound("before");
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        seen.disconnect();
        timer = window.setTimeout(() => {
          if (!touched.current) setRound("after");
        }, PLAY_MS);
      },
      { threshold: 0.55 },
    );
    seen.observe(box);
    return () => {
      seen.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  const row = REPORTED_SHARES.find((s) => s.id === metric)!;
  const people = Math.round(row[round]);
  const low = Math.min(Math.round(row.before), Math.round(row.after));

  return (
    <div className="c100" ref={host}>
      <div className="c100-pick">
        <div className="c100-tabs" role="group" aria-label="Chọn điều muốn xem">
          {REPORTED_SHARES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={metric === s.id}
              onClick={() => {
                touched.current = true;
                setMetric(s.id);
              }}
            >
              {SAY[s.id].tab}
            </button>
          ))}
        </div>
        <Segmented
          label="Thời điểm"
          value={round}
          options={ROUNDS}
          className="c100-round"
          onChange={(id) => {
            touched.current = true;
            setRound(id);
          }}
        />
      </div>

      <p className="c100-say">
        Cứ 100 em thì có <strong key={`${metric}-${round}`}>{people} em</strong> {SAY[metric].text}.
      </p>

      <svg className="c100-class" viewBox="0 0 400 134" aria-hidden="true">
        <defs>
          <g id="c100-person">
            <circle cx="8" cy="5.4" r="4.6" />
            <path d="M.6 22.600C.6 15.800 3.500 11.700 8 11.700s7.400 4.100 7.400 10.900Z" />
          </g>
        </defs>
        {/* Drawn column by column, so that a wave can run through the class. */}
        {Array.from({ length: 20 }, (_, column) => (
          <g key={column} className="c100-column" style={{ "--c": column } as CSSProperties}>
            {[0, 1, 2, 3, 4].map((row) => {
              const i = row * 20 + column;
              return (
                <use
                  key={i}
                  href="#c100-person"
                  x={column * 20 + 2}
                  y={row * 27}
                  className={i < people ? "is-on" : undefined}
                  style={{ "--d": Math.max(0, i - low) } as CSSProperties}
                />
              );
            })}
          </g>
        ))}
      </svg>
      <p className="c100-exact">
        Mỗi hình người là 1 trong 100 em. Số trong báo cáo: {share(row.before)} trước, {share(row.after)} sau 7 tuần.
      </p>

      <div className="c100-scales">
        {SCALES.map((s) => (
          <div key={s.name} className="c100-scale">
            <p>
              {s.name}
              <strong className="ui-num">
                {decimal(s[round], 2)}
                <small>/{s.of}</small>
              </strong>
            </p>
            <span
              className="c100-track"
              aria-hidden="true"
              style={{ "--from": s.before / s.of, "--now": s[round] / s.of } as CSSProperties}
            >
              <i />
              <b />
            </span>
          </div>
        ))}
      </div>

      <table className="ui-sr" aria-label="Tỷ lệ học sinh trước và sau tác động">
        <thead>
          <tr>
            <th scope="col">Chỉ số</th>
            <th scope="col">Trước tác động</th>
            <th scope="col">Sau tác động</th>
          </tr>
        </thead>
        <tbody>
          {REPORTED_SHARES.map((s) => (
            <tr key={s.id}>
              <th scope="row">{s.label}</th>
              <td>{share(s.before)}</td>
              <td>{share(s.after)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
