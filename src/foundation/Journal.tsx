import { useId, useRef, useState } from "react";
import { Check, Download, Trash2 } from "lucide-react";
import { vietnamDay } from "../state";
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
const short = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;

/** A notebook with one page a day, kept in this browser only. */
export default function Journal() {
  const [entries, setEntries] = useState(read);
  const [today] = useState(() => vietnamDay());
  const [date, setDate] = useState(today);
  const [note, setNote] = useState(() => read()[today] || "");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const page = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  const open = (day: string) => {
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
  const pages = saved.filter((d) => !wanted || short(d).includes(wanted) || entries[d].toLowerCase().includes(wanted));
  const left = LONGEST - note.length;
  return (
    <section className="nb" aria-labelledby={`${id}-title`}>
      <div className="nb-head">
        <h2 id={`${id}-title`} className="ui-h2">
          Vở ghi của em
        </h2>
        <p className="ui-p">Mỗi ngày một trang, chỉ lưu trên máy này.</p>
      </div>
      <div className="nb-desk" data-many={saved.length > 0 || undefined}>
        <form
          className="nb-page"
          data-ground="paper"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <label className="nb-date">
            <span>Trang ngày</span>
            <input
              className="ui-input"
              type="date"
              value={date}
              onChange={(e) => {
                if (e.target.value) open(e.target.value);
              }}
            />
          </label>
          <label className="nb-text">
            <span>{date === today ? "Hôm nay em muốn nhớ điều gì?" : "Điều em muốn nhớ"}</span>
            <textarea
              key={date}
              ref={page}
              className="ui-lines"
              rows={5}
              maxLength={LONGEST}
              placeholder="Một điều em vừa hiểu ra, hay một ý cho ngày mai"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setMessage("");
              }}
            />
          </label>
          {left < 200 && <p className="ui-small">Còn {left} ký tự.</p>}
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
          <p className="nb-message" role="status">
            {message}
          </p>
        </form>
        {saved.length > 0 && (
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
                    <strong>{d === today ? "Hôm nay" : short(d)}</strong>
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
        )}
      </div>
    </section>
  );
}
