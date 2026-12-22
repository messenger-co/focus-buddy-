import { useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Star, Trash2 } from "lucide-react";
import { decimal, locale } from "../foundation/language";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { readingStats } from "../research/analysis";
import JoinPrompt from "../research/JoinPrompt";
import { addReading, durationMinutes, removeReading, type ReadingEntry, type ResearchData } from "../research/store";
import { useResearch } from "../research/useResearch";
import { vietnamDay } from "../state";
import { Pick } from "../ui/Pick";
import { clock } from "./detoxTime";
import { ClosedBook, ShelfThings } from "./ReadingArt";
import "./reading.css";

const errorText = (reason: unknown) => (reason instanceof Error ? reason.message : String(reason));
const LENGTHS = [20, 25, 30] as const;

/** An HH:MM time so many minutes after another; it may pass midnight. */
function addMinutes(time: string, minutes: number) {
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time;
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** A blank pair of pages for a reading that has just ended, to be changed as needed. */
const emptyReading = () => {
  const end = clock(Math.floor(Date.now() / 300_000) * 300_000);
  return { date: vietnamDay(), book: "", start: addMinutes(end, -25), end, content: "", ideas: "", lesson: "", shared: false };
};

/** A stored "YYYY-MM-DD" day, written the reader's way (3/12/2026 in Vietnamese). */
function dayLabel(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  if (!y || !m || !d) return day;
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" }).format(
    Date.UTC(y, m - 1, d),
  );
}

const PARTS = [
  { key: "content", title: "Nội dung chính" },
  { key: "ideas", title: "Ý tưởng em thấy hay" },
  { key: "lesson", title: "Bài học em tâm đắc" },
] as const;

/** Spines differ in height, as on any shelf; the same book always looks the same. */
const heightOf = (entry: ReadingEntry) => 230 + (([...entry.book].reduce((n, c) => n + c.charCodeAt(0), 0) * 7) % 5) * 12;
/** The longer the reading, the thicker the book. */
const thickness = (minutes: number) => Math.min(60, Math.max(10, minutes || 0));

function Shelf({ data, fresh }: { data: ResearchData; fresh: string | null }) {
  const [, update] = useResearch();
  const [open, setOpen] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const stats = readingStats(data);
  const entry = data.reading.find((r) => r.id === open) ?? null;
  return (
    <section className="rs" aria-labelledby="rs-title">
      <h2 id="rs-title" className="ui-h3">
        Kệ sách của em
      </h2>
      <div className="rs-case" data-empty={!data.reading.length || undefined}>
        <div className="rs-wall">
          {data.reading.length ? (
            <ul className="rs-shelf">
              {data.reading.map((r, i) => (
                <li key={r.id}>
                  <button
                    type="button"
                    className="rs-spine"
                    aria-expanded={open === r.id}
                    aria-label={`Phiên đọc “${r.book}”, ${r.minutes} phút`}
                    data-shade={i % 4}
                    data-fresh={fresh === r.id || undefined}
                    style={{ "--w": thickness(r.minutes), "--h": `${heightOf(r)}px` } as CSSProperties}
                    onClick={() => {
                      setSure(false);
                      setOpen(open === r.id ? null : r.id);
                    }}
                  >
                    <span>{r.book}</span>
                    {r.shared && <Star size={15} fill="currentColor" strokeWidth={0} aria-hidden="true" />}
                  </button>
                </li>
              ))}
              <li className="rs-next" aria-hidden="true">
                <span>Cuốn tới</span>
              </li>
            </ul>
          ) : (
            <div className="rs-shelf">
              <span className="rs-next" aria-hidden="true" />
              <p>Cuốn đầu tiên của em sẽ đứng ở đây.</p>
            </div>
          )}
          <ShelfThings />
        </div>
      </div>
      {entry && (
        <article className="rs-card" key={entry.id}>
          <div className="rs-card-head">
            <div>
              <h3 className="ui-h3">{entry.book}</h3>
              <p className="ui-small">
                {`${dayLabel(entry.date)}, từ ${entry.start} đến ${entry.end}, ${entry.minutes} phút.`}
                {entry.shared ? " Em đã kể cho bạn bè." : ""}
              </p>
            </div>
            {sure ? (
              <div className="ui-actions" role="group" aria-label="Xóa hẳn phiên đọc này?">
                <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => setSure(false)}>
                  Giữ lại
                </button>
                <button
                  type="button"
                  className="ui-btn"
                  data-size="sm"
                  onClick={() => {
                    setOpen(null);
                    setSure(false);
                    update((old) => removeReading(old, entry.id));
                  }}
                >
                  Xóa hẳn
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="ui-btn"
                data-kind="soft"
                data-size="sm"
                aria-label={`Xóa phiên đọc “${entry.book}”`}
                onClick={() => setSure(true)}
              >
                <Trash2 size={17} aria-hidden="true" />
                Xóa
              </button>
            )}
          </div>
          <dl>
            {PARTS.filter((p) => entry[p.key]).map((p) => (
              <div key={p.key}>
                <dt>{p.title}</dt>
                <dd>{entry[p.key]}</dd>
              </div>
            ))}
          </dl>
          {!PARTS.some((p) => entry[p.key]) && <p className="ui-p">Lần này em không ghi thêm gì.</p>}
        </article>
      )}
      {stats && (
        <div className="rs-stats">
          <p>
            <strong>{`${stats.sessions} phiên đọc`}</strong>, trung bình{" "}
            <strong>{decimal(stats.avgMinutes, Number.isInteger(stats.avgMinutes) ? 0 : 1)} phút</strong> mỗi phiên.{" "}
            {`${stats.inTarget} phiên đạt 20–30 phút, ${stats.shared} phiên em đã kể cho bạn bè.`}
          </p>
          <p className="ui-small">{`Trung bình là tổng số phút (${stats.totalMinutes}) chia cho số phiên (${stats.sessions}). Gáy sách càng dày, em đọc càng lâu.${stats.shared ? " Gáy có ngôi sao là cuốn em đã kể cho bạn bè." : ""}`}</p>
        </div>
      )}
    </section>
  );
}

/**
 * "Deep Reading Journal": one weekly 20–30 minute reading session per entry,
 * written across the two pages of an open book and then put on a shelf. On a
 * phone the pages are turned one at a time.
 */
export default function ReadingBook({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const [form, setForm] = useState(emptyReading);
  const [custom, setCustom] = useState(false);
  const [page, setPage] = useState<1 | 2>(1);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  /** How many pages have been filled since the page was opened; each one turns over. */
  const [filled, setFilled] = useState(0);
  const book = useRef<HTMLInputElement>(null);
  const shelf = useRef<HTMLDivElement>(null);
  const minutes = durationMinutes(form.start, form.end);
  const joined = data.consent.granted;
  const text = (key: "date" | "book" | "end" | "content" | "ideas" | "lesson") => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => {
      // Read now: React may settle the field again before the update runs.
      const { value } = e.target;
      setForm((old) => ({ ...old, [key]: value }));
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.book.trim()) {
      setPage(1);
      setMessage({ ok: false, text: "Hãy ghi tên cuốn sách em đọc." });
      book.current?.focus();
      return;
    }
    try {
      let added: string | null = null;
      update((old) => {
        const next = addReading(old, form);
        added = next.reading.find((r) => !old.reading.some((o) => o.id === r.id))?.id ?? null;
        return next;
      });
      setFresh(added);
      setMessage({ ok: true, text: `Đã cất “${form.book.trim()}” vào kệ sách.` });
      setForm((old) => ({ ...emptyReading(), date: old.date }));
      setCustom(false);
      setPage(1);
      setFilled((n) => n + 1);
      window.requestAnimationFrame(() =>
        shelf.current?.scrollIntoView?.({ block: "nearest", behavior: prefersLessMotion() ? "auto" : "smooth" }),
      );
    } catch (reason) {
      setMessage({ ok: false, text: errorText(reason) });
    }
  }

  return (
    <>
      <section className="rb-sec" aria-labelledby="reading-title">
        <div className="ui-head">
          <h2 id="reading-title" className="ui-h2">
            Nhật ký đọc sâu
          </h2>
          <p className="ui-lead">
            Deep Reading Journal: mỗi tuần một cuốn, đọc 20–30 phút ở thư viện trường, ghi lại rồi kể cho bạn bè.
          </p>
        </div>
        {!joined ? (
          <div className="rb-closed" data-ground="wood">
            <ClosedBook />
            <JoinPrompt what="nhật ký đọc sâu" />
          </div>
        ) : (
          <div className="rb-desk" data-ground="wood">
            <form className="rb" data-page={page} data-ground="paper" onSubmit={submit} noValidate>
              <span className="rb-ribbon" aria-hidden="true" />
              {filled > 0 && <span className="rb-leaf" key={filled} aria-hidden="true" />}
              <div className="rb-page rb-left">
                <label className="ui-field rb-title">
                  Tên sách
                  <input ref={book} className="ui-input" required maxLength={120} autoComplete="off" {...text("book")} />
                </label>
                <div className="rb-when">
                  <label className="ui-field">
                    Ngày đọc
                    <input className="ui-input" type="date" required max={vietnamDay()} {...text("date")} />
                  </label>
                  <label className="ui-field">
                    Bắt đầu lúc
                    <input
                      className="ui-input"
                      type="time"
                      required
                      value={form.start}
                      onChange={(e) => {
                        const start = e.target.value;
                        setForm((old) => ({
                          ...old,
                          start,
                          end: custom ? old.end : addMinutes(start, durationMinutes(old.start, old.end)),
                        }));
                      }}
                    />
                  </label>
                </div>
                <div className="rb-length">
                  <p id="rb-length">Em đọc bao lâu?</p>
                  <div className="ui-pills" role="group" aria-labelledby="rb-length">
                    {LENGTHS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={!custom && minutes === n}
                        onClick={() => {
                          setCustom(false);
                          setForm((old) => ({ ...old, end: addMinutes(old.start, n) }));
                        }}
                      >
                        {n} phút
                      </button>
                    ))}
                    <button type="button" aria-pressed={custom} onClick={() => setCustom(true)}>
                      Khác
                    </button>
                  </div>
                  {custom && (
                    <label className="ui-field dx-in">
                      Đọc xong lúc
                      <input className="ui-input" type="time" required {...text("end")} />
                    </label>
                  )}
                  {minutes > 0 && (minutes < 20 || minutes > 30) && (
                    <p className="ui-small">
                      {`Phiên này dài ${minutes} phút. Hoạt động gợi ý 20–30 phút, em vẫn lưu được.`}
                    </p>
                  )}
                </div>
                <div
                  key={data.reading.length}
                  className="rb-lying rs-spine"
                  data-shade={data.reading.length % 4}
                  data-blank={!form.book.trim() || undefined}
                  style={{ "--w": thickness(minutes) } as CSSProperties}
                  aria-hidden="true"
                >
                  <span>{form.book.trim() || "Cuốn sách của em"}</span>
                </div>
                <button type="button" className="ui-btn rb-turn" onClick={() => setPage(2)}>
                  Sang trang ghi chép
                  <ArrowRight size={19} className="ui-go" aria-hidden="true" />
                </button>
              </div>

              <div className="rb-page rb-right">
                {PARTS.map((p) => (
                  <label key={p.key} className="ui-field">
                    {p.title}
                    <textarea className="ui-lines" rows={2} maxLength={500} {...text(p.key)} />
                  </label>
                ))}
                <Pick
                  title="Em đã kể cuốn này cho bạn bè"
                  on={form.shared}
                  onChange={(shared) => setForm((old) => ({ ...old, shared }))}
                />
                <div className="ui-actions">
                  <button className="ui-btn" data-size="lg" type="submit">
                    Cất vào kệ sách
                  </button>
                  <button type="button" className="ui-btn rb-turn" data-kind="line" onClick={() => setPage(1)}>
                    <ArrowLeft size={18} aria-hidden="true" />
                    Trang trước
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
        {message && (
          <p className={message.ok ? "ui-note" : "ui-alert"} role={message.ok ? "status" : "alert"}>
            {message.text}
          </p>
        )}
      </section>
      {joined && (
        <div ref={shelf} className="rs-hold">
          <Shelf data={data} fresh={fresh} />
        </div>
      )}
    </>
  );
}
