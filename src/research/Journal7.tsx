import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { vietnamDay } from "../state";
import {
  addUsage,
  durationMinutes,
  journalDays,
  removeUsage,
  setDayRating,
  setScreenTime,
  startJournal,
  type Completion,
  type Purpose,
} from "./store";
import { useResearch } from "./useResearch";

export const PURPOSES: Record<Purpose, string> = {
  study: "Học tập",
  contact: "Liên lạc",
  entertainment: "Giải trí",
};
export const COMPLETIONS: Record<Completion, string> = {
  done: "Hoàn thành",
  partial: "Một phần",
  not: "Chưa hoàn thành",
};

/** A journal day ("2026-12-21") as students write it: 21/12/2026. */
const shownDay = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

/**
 * Minutes a screen-time tool (Digital Wellbeing, Screen Time, Family Link,
 * Qustodio) showed for the day, so the journal can be checked against it.
 */
function ToolMinutes({ day, saved }: { day: string; saved: number | null }) {
  const [, update] = useResearch();
  const [value, setValue] = useState(saved === null ? "" : String(saved));
  const [error, setError] = useState("");
  const id = `tool-minutes-${day}`;
  function save(e: FormEvent) {
    e.preventDefault();
    try {
      const minutes = value.trim() === "" ? null : Number(value);
      if (minutes !== null && !Number.isInteger(minutes))
        throw new Error("Hãy nhập số phút nguyên.");
      update((old) => setScreenTime(old, day, minutes));
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }
  return (
    <form className="dcs-tool" onSubmit={save}>
      <label htmlFor={id}>
        Thời gian màn hình theo công cụ quản lý (Digital Wellbeing, Screen Time…) trong ngày
      </label>
      <div className="dcs-tool-row">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={1440}
          step={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <span>phút</span>
        <button className="button secondary" type="submit">
          Lưu
        </button>
        {saved !== null && <span className="muted">{`Đã lưu: ${saved} phút`}</span>}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}

/** "Nhật ký Dấu chân số": 7-day record of digital device use. */
export default function Journal7() {
  const [data, update] = useResearch();
  const today = vietnamDay();
  const start = data.journalStart ?? today;
  const days = journalDays(start);
  const [day, setDay] = useState(days.includes(today) ? today : days[0]);
  const [form, setForm] = useState({
    device: "",
    start: "19:00",
    end: "19:30",
    purpose: "study" as Purpose,
    tasks: "",
    distractions: "",
    coping: "",
    completion: "done" as Completion,
  });
  const [error, setError] = useState("");
  const entries = data.usage.filter((u) => u.date === day);
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) =>
      setForm((old) => ({ ...old, [key]: e.target.value })),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      update((old) => addUsage(old, { ...form, date: day }));
      setForm((old) => ({ ...old, device: "", tasks: "", distractions: "", coping: "" }));
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  if (!data.consent.granted) return null;
  return (
    <div className="dcs-journal">
      <div className="dcs-period">
        <label>
          Ngày bắt đầu 7 ngày
          <input
            type="date"
            value={start}
            onChange={(e) => {
              if (!e.target.value) return;
              update((old) => startJournal(old, e.target.value));
              setDay(e.target.value);
            }}
          />
        </label>
        <p className="muted">
          Ghi lại mỗi lần dùng thiết bị số trong 7 ngày liên tiếp, kể cả để giải trí. Ghi trung thực, không cần hoàn hảo.
        </p>
      </div>
      <div className="dcs-days" role="tablist" aria-label="Bảy ngày ghi nhật ký">
        {days.map((d, i) => {
          const count = data.usage.filter((u) => u.date === d).length;
          const rating = data.dayRatings[d];
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={d === day}
              className={`dcs-day${d === day ? " active" : ""}${count || rating ? " has-data" : ""}`}
              onClick={() => setDay(d)}
            >
              <strong>{`Ngày ${i + 1}`}</strong>
              <small>{d.slice(8, 10)}/{d.slice(5, 7)}</small>
              <small>
                {count} lượt
                {rating ? ` · ${rating}/5` : ""}
              </small>
            </button>
          );
        })}
      </div>

      <form className="dcs-form" onSubmit={submit}>
        <h4>Ghi một lần dùng thiết bị, ngày {shownDay(day)}</h4>
        <div className="dcs-grid">
          <label>
            Thiết bị / ứng dụng
            <input required maxLength={60} placeholder="Ví dụ: Điện thoại · YouTube" {...field("device")} />
          </label>
          <label>
            Bắt đầu
            <input type="time" required {...field("start")} />
          </label>
          <label>
            Kết thúc
            <input type="time" required {...field("end")} />
          </label>
          <label>
            Thời lượng
            <output>{durationMinutes(form.start, form.end)} phút</output>
          </label>
          <label>
            Mục đích
            <select {...field("purpose")}>
              {(Object.keys(PURPOSES) as Purpose[]).map((p) => (
                <option key={p} value={p}>{PURPOSES[p]}</option>
              ))}
            </select>
          </label>
          <label>
            Mức hoàn thành
            <select {...field("completion")}>
              {(Object.keys(COMPLETIONS) as Completion[]).map((c) => (
                <option key={c} value={c}>{COMPLETIONS[c]}</option>
              ))}
            </select>
          </label>
          <label className="wide">
            Nhiệm vụ học tập
            <input maxLength={300} {...field("tasks")} />
          </label>
          <label className="wide">
            Điều làm em xao nhãng
            <input maxLength={300} {...field("distractions")} />
          </label>
          <label className="wide">
            Cách em đã xử lý
            <input maxLength={300} {...field("coping")} />
          </label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary" type="submit">
          <Plus size={15} /> Lưu vào nhật ký
        </button>
      </form>

      <div className="dcs-day-rating">
        <span>Tự đánh giá cả ngày {shownDay(day)} (1 thấp nhất, 5 cao nhất)</span>
        <div className="footprint-stars" role="group" aria-label="Tự đánh giá ngày từ 1 đến 5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={`footprint-star${n <= (data.dayRatings[day] ?? 0) ? " active" : ""}`}
              aria-pressed={data.dayRatings[day] === n}
              aria-label={`${n}/5`}
              onClick={() => update((old) => setDayRating(old, day, n))}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <ToolMinutes key={day} day={day} saved={data.screenTime[day] ?? null} />

      {entries.length > 0 && (
        <div className="dcs-table-wrap" tabIndex={0}>
          <table className="dcs-table">
            <caption className="sr-only">Các lần sử dụng trong ngày</caption>
            <thead>
              <tr>
                <th scope="col">Thiết bị / ứng dụng</th>
                <th scope="col">Thời gian</th>
                <th scope="col">Mục đích</th>
                <th scope="col">Nhiệm vụ</th>
                <th scope="col">Xao nhãng</th>
                <th scope="col">Cách xử lý</th>
                <th scope="col">Hoàn thành</th>
                <th scope="col"><span className="sr-only">Xóa</span></th>
              </tr>
            </thead>
            <tbody>
              {entries.map((u) => (
                <tr key={u.id}>
                  <td>{u.device}</td>
                  <td>{u.start}–{u.end} · {u.minutes} phút</td>
                  <td>{PURPOSES[u.purpose]}</td>
                  <td>{u.tasks}</td>
                  <td>{u.distractions}</td>
                  <td>{u.coping}</td>
                  <td>{COMPLETIONS[u.completion]}</td>
                  <td>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Xóa dòng này"
                      onClick={() => update((old) => removeUsage(old, u.id))}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
