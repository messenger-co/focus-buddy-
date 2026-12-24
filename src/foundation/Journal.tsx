import { useId, useRef, useState } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Download, Trash2 } from "lucide-react";
import { dmy, weekday } from "../research/labels";
import { vietnamDay } from "../state";
import { Pencil } from "../ui/scene/parts";
import { useSay } from "./reader";
import "./notes.css";

const KEY = "focus-buddy-journal-v3";
const LONGEST = 2000;
function read(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return Object.fromEntries(
      Object.entries(v ?? {}).filter(([d, s]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && typeof s === "string"),
    ) as Record<string, string>;
  } catch {
    return {};
  }
}
const beside = (day: string, by: 1 | -1) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);
/** A first line for anyone who does not know where to begin. */
const STARTERS = ["Hôm nay mình hiểu thêm rằng", "Điều mình còn thắc mắc là", "Ngày mai mình muốn thử"];

/** A notebook with one page a day, kept in this browser only. */
export default function Journal() {
  const say = useSay();
  const [entries, setEntries] = useState(read);
  const [today] = useState(() => vietnamDay());
  const [date, setDate] = useState(today);
  const [note, setNote] = useState(() => read()[today] || "");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  /** Which way the last page was turned: 1 forward, -1 back. */
  const [way, setWay] = useState(0);
  const page = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  const open = (day: string) => {
    setWay(day === date ? 0 : day > date ? 1 : -1);
    setDate(day);
    setNote(entries[day] || "");
    setMessage("");
  };
  const save = (remove = false) => {
    const next = read();
    if (remove) delete next[date];
    else next[date] = note.trim();
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      setEntries(next);
      setNote(next[date] || "");
      setMessage(remove ? "Đã xóa trang này." : "Đã lưu trang này.");
    } catch {
      setMessage("Trình duyệt chưa lưu được trang này.");
    }
  };
  const download = () => {
    const text = Object.keys(entries)
      .sort()
      .reverse()
      .map((d) => `=== ${d} ===\n${entries[d]}\n`)
      .join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `nhat-ky-hoc-tap-${vietnamDay()}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Đã tải vở ghi về máy.");
  };

  const saved = Object.keys(entries).sort().reverse();
  const wanted = query.trim().toLowerCase();
  const pages = saved.filter((d) => !wanted || dmy(d).includes(wanted) || entries[d].toLowerCase().includes(wanted));
  const left = LONGEST - note.length;
  return (
    <section className="nb" data-ground="wood" aria-labelledby={`${id}-title`}>
      <div className="nb-head">
        <h2 id={`${id}-title`} className="ui-h2">
          {say("Vở ghi của em")}
        </h2>
        <p className="ui-lead">Mỗi ngày một trang, chỉ lưu trên máy này.</p>
      </div>
      <svg className="nb-pencil" viewBox="0 0 230 60" aria-hidden="true">
        <Pencil x={14} y={44} r={82} len={176} color="#3f6de6" />
      </svg>
      <div className="nb-book" data-ground="paper">
        <form
          className="nb-page"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <div className="nb-turn">
            <button type="button" aria-label="Lật về trang hôm trước" onClick={() => open(beside(date, -1))}>
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <label className="nb-date">
              <span className="ui-sr">Trang ngày</span>
              <strong aria-hidden="true">{date === today ? "Hôm nay" : weekday(date)}</strong>
              <span aria-hidden="true">
                {dmy(date)}
                <CalendarDays size={17} />
              </span>
              {/* The calendar of the browser, under words every student reads the same way. */}
              <input
                className="ui-input"
                type="date"
                value={date}
                onClick={(e) => {
                  try {
                    e.currentTarget.showPicker?.();
                  } catch {
                    // The date can still be typed.
                  }
                }}
                onChange={(e) => {
                  if (e.target.value) open(e.target.value);
                }}
              />
            </label>
            <button
              type="button"
              aria-label="Lật sang trang hôm sau"
              disabled={date >= today}
              onClick={() => open(beside(date, 1))}
            >
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </div>
          <label className="nb-text">
            <span>{date === today ? say("Hôm nay em muốn nhớ điều gì?") : say("Điều em muốn nhớ")}</span>
            <textarea
              key={date}
              ref={page}
              className="ui-lines"
              rows={6}
              maxLength={LONGEST}
              placeholder={say("Một điều em vừa hiểu ra, hay một ý cho ngày mai")}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setMessage("");
              }}
            />
          </label>
          {left < 200 && <p className="ui-small">Còn {left} ký tự.</p>}
          {note.trim() || entries[date] ? (
            <div className="ui-actions">
              <button type="submit" className="ui-btn" disabled={!note.trim() || note.trim() === entries[date]}>
                <Check size={18} aria-hidden="true" />
                Lưu trang này
              </button>
              {entries[date] && (
                <button type="button" className="ui-btn" data-kind="line" onClick={() => save(true)}>
                  <Trash2 size={18} aria-hidden="true" />
                  Xóa trang
                </button>
              )}
            </div>
          ) : (
            <div className="nb-starters" role="group" aria-label="Bắt đầu bằng một câu">
              {STARTERS.map((words) => (
                <button
                  key={words}
                  type="button"
                  onClick={() => {
                    setNote(`${words} `);
                    setMessage("");
                    page.current?.focus();
                  }}
                >
                  {words}…
                </button>
              ))}
            </div>
          )}
          <p className="nb-message" role="status">
            {message}
          </p>
        </form>
        {saved.length > 0 ? (
          <div className="nb-saved">
            <h3 className="ui-h4">{saved.length} trang đã viết</h3>
            {saved.length > 4 && (
              <input
                className="ui-input"
                type="search"
                aria-label="Tìm trong vở ghi"
                placeholder="Tìm một chữ hoặc một ngày"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
            <ul>
              {pages.map((d) => (
                <li key={d}>
                  <button
                    type="button"
                    aria-pressed={d === date}
                    onClick={() => {
                      open(d);
                      page.current?.scrollIntoView?.({ block: "nearest" });
                    }}
                  >
                    <strong>{d === today ? "Hôm nay" : dmy(d)}</strong>
                    <span>{entries[d]}</span>
                  </button>
                </li>
              ))}
            </ul>
            {!pages.length && <p className="ui-small">Không có trang nào khớp.</p>}
            <button type="button" className="ui-btn" data-kind="soft" data-size="sm" onClick={download}>
              <Download size={17} aria-hidden="true" />
              Tải cả vở (.txt)
            </button>
          </div>
        ) : (
          <div className="nb-saved">
            <h3 className="ui-h4">Các trang đã viết</h3>
            <p className="nb-none">{say("Trang nào em lưu sẽ nằm ở đây, mỗi ngày một dòng.")}</p>
          </div>
        )}
        {way !== 0 && <span className="nb-leaf" key={date} data-way={way} aria-hidden="true" />}
      </div>
    </section>
  );
}
