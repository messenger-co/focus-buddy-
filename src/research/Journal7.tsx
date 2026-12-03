import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { tr } from "../foundation/language";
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

export const PURPOSES: Record<Purpose, [string, string]> = {
  study: ["Học tập", "Study"],
  contact: ["Liên lạc", "Contact"],
  entertainment: ["Giải trí", "Entertainment"],
};
export const COMPLETIONS: Record<Completion, [string, string]> = {
  done: ["Hoàn thành", "Completed"],
  partial: ["Một phần", "Partly"],
  not: ["Chưa hoàn thành", "Not completed"],
};
const label = (pair: [string, string]) => tr(pair[0], pair[1]);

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
        throw new Error(tr("Hãy nhập số phút nguyên.", "Enter whole minutes."));
      update((old) => setScreenTime(old, day, minutes));
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }
  return (
    <form className="dcs-tool" onSubmit={save}>
      <label htmlFor={id}>
        {tr(
          "Thời gian màn hình theo công cụ quản lý (Digital Wellbeing, Screen Time…) trong ngày",
          "Screen time shown by your screen-time tool (Digital Wellbeing, Screen Time…) for the day",
        )}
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
        <span>{tr("phút", "min")}</span>
        <button className="button secondary" type="submit">
          {tr("Lưu", "Save")}
        </button>
        {saved !== null && <span className="muted">{tr(`Đã lưu: ${saved} phút`, `Saved: ${saved} min`)}</span>}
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
          {tr("Ngày bắt đầu 7 ngày", "7-day start date")}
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
          {tr(
            "Ghi lại mỗi lần dùng thiết bị số trong 7 ngày liên tiếp, kể cả để giải trí. Ghi trung thực, không cần hoàn hảo.",
            "Log each time you use a digital device for 7 days in a row, including for fun. Be honest; it doesn't need to be perfect.",
          )}
        </p>
      </div>
      <div className="dcs-days" role="tablist" aria-label={tr("Bảy ngày ghi nhật ký", "Seven journal days")}>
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
              <strong>{tr(`Ngày ${i + 1}`, `Day ${i + 1}`)}</strong>
              <small>{d.slice(8, 10)}/{d.slice(5, 7)}</small>
              <small>
                {count} {tr("lượt", "logs")}
                {rating ? ` · ${rating}/5` : ""}
              </small>
            </button>
          );
        })}
      </div>

      <form className="dcs-form" onSubmit={submit}>
        <h4>{tr("Thêm một lần sử dụng", "Add a usage entry")} · {day}</h4>
        <div className="dcs-grid">
          <label>
            {tr("Thiết bị / ứng dụng", "Device / app")}
            <input required maxLength={60} placeholder={tr("Ví dụ: Điện thoại · YouTube", "e.g. Phone · YouTube")} {...field("device")} />
          </label>
          <label>
            {tr("Bắt đầu", "Start")}
            <input type="time" required {...field("start")} />
          </label>
          <label>
            {tr("Kết thúc", "End")}
            <input type="time" required {...field("end")} />
          </label>
          <label>
            {tr("Thời lượng", "Duration")}
            <output>{durationMinutes(form.start, form.end)} {tr("phút", "min")}</output>
          </label>
          <label>
            {tr("Mục đích", "Purpose")}
            <select {...field("purpose")}>
              {(Object.keys(PURPOSES) as Purpose[]).map((p) => (
                <option key={p} value={p}>{label(PURPOSES[p])}</option>
              ))}
            </select>
          </label>
          <label>
            {tr("Mức hoàn thành", "Completion")}
            <select {...field("completion")}>
              {(Object.keys(COMPLETIONS) as Completion[]).map((c) => (
                <option key={c} value={c}>{label(COMPLETIONS[c])}</option>
              ))}
            </select>
          </label>
          <label className="wide">
            {tr("Nhiệm vụ học tập", "Learning tasks")}
            <input maxLength={300} {...field("tasks")} />
          </label>
          <label className="wide">
            {tr("Điều làm em xao nhãng", "Distractions")}
            <input maxLength={300} {...field("distractions")} />
          </label>
          <label className="wide">
            {tr("Cách em đã xử lý", "Coping actions")}
            <input maxLength={300} {...field("coping")} />
          </label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary" type="submit">
          <Plus size={15} /> {tr("Lưu vào nhật ký", "Save to journal")}
        </button>
      </form>

      <div className="dcs-day-rating">
        <span>{tr("Tự đánh giá cả ngày", "Self-assessment for the day")} ({day})</span>
        <div className="footprint-stars" role="group" aria-label={tr("Tự đánh giá ngày từ 1 đến 5", "Rate the day from 1 to 5")}>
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
            <caption className="sr-only">{tr("Các lần sử dụng trong ngày", "Usage entries for the day")}</caption>
            <thead>
              <tr>
                <th scope="col">{tr("Thiết bị / ứng dụng", "Device / app")}</th>
                <th scope="col">{tr("Thời gian", "Time")}</th>
                <th scope="col">{tr("Mục đích", "Purpose")}</th>
                <th scope="col">{tr("Nhiệm vụ", "Tasks")}</th>
                <th scope="col">{tr("Xao nhãng", "Distractions")}</th>
                <th scope="col">{tr("Cách xử lý", "Coping")}</th>
                <th scope="col">{tr("Hoàn thành", "Completion")}</th>
                <th scope="col"><span className="sr-only">{tr("Xóa", "Delete")}</span></th>
              </tr>
            </thead>
            <tbody>
              {entries.map((u) => (
                <tr key={u.id}>
                  <td>{u.device}</td>
                  <td>{u.start}–{u.end} · {u.minutes} {tr("phút", "min")}</td>
                  <td>{label(PURPOSES[u.purpose])}</td>
                  <td>{u.tasks}</td>
                  <td>{u.distractions}</td>
                  <td>{u.coping}</td>
                  <td>{label(COMPLETIONS[u.completion])}</td>
                  <td>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={tr("Xóa dòng này", "Delete this entry")}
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
