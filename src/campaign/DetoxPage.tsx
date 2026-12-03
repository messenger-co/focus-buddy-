import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  BookOpen,
  CalendarClock,
  Hourglass,
  Leaf,
  Megaphone,
  NotebookPen,
  Plus,
  Trash2,
} from "lucide-react";
import { locale, tr } from "../foundation/language";
import { campaignImgProps } from "../foundation/campaignMedia";
import { CampaignFigureCard } from "../foundation/CampaignShowcase";
import { useHashTarget } from "../foundation/useHashTarget";
import { vietnamDay } from "../state";
import { readingStats } from "../research/analysis";
import { StatTile } from "../research/charts";
import JoinPrompt from "../research/JoinPrompt";
import {
  addDetoxNote,
  addReading,
  cancelDetox,
  DETOX_HOURS,
  DETOX_REASONS,
  detoxEnd,
  detoxStatus,
  durationMinutes,
  finishDetox,
  openDetox,
  registerDetox,
  removeReading,
  type DetoxChallenge,
  type DetoxReason,
  type ResearchData,
} from "../research/store";
import { useResearch } from "../research/useResearch";
import "../research/research.css";
import "./campaign.css";

/** The first two are the reasons the report gives for not completing the challenge. */
export const DETOX_REASON_LABELS: Record<DetoxReason, [string, string]> = {
  homework: ["Buổi tối quen mở điện thoại tra cứu bài tập", "Opened my phone in the evening to look up homework"],
  notifications: ["Quên tắt thông báo ứng dụng", "Forgot to turn off app notifications"],
  other: ["Lý do khác", "Another reason"],
};
const pair = (p: readonly [string, string]) => tr(p[0], p[1]);
const errorText = (reason: unknown) => (reason instanceof Error ? reason.message : String(reason));
const when = (ms: number | string) =>
  new Date(ms).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });

const pad = (n: number) => String(n).padStart(2, "0");
/** Value for an <input type="datetime-local"> in the device's time zone. */
export function localInput(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function nextHour(now: number) {
  const d = new Date(now);
  d.setMinutes(60, 0, 0);
  return d.getTime();
}
/** A stored "YYYY-MM-DD" day, written the reader's way (3/12/2026 in Vietnamese). */
function dayLabel(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  if (!y || !m || !d) return day;
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" }).format(
    Date.UTC(y, m - 1, d),
  );
}
function timeLeft(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 60_000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return tr(`${h} giờ ${m} phút`, `${h} h ${m} min`);
}

/**
 * Current time, refreshed on an interval and whenever the tab becomes visible
 * again. `refresh` reads the clock at once, e.g. right after a sign-up, so a
 * challenge that starts now is not shown as upcoming until the next tick.
 */
function useNow(interval: number) {
  const [now, setNow] = useState(() => Date.now());
  const refresh = useCallback(() => setNow(Date.now()), []);
  useEffect(() => {
    const id = window.setInterval(refresh, interval);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [interval, refresh]);
  return [now, refresh] as const;
}

function Register({ now, onRegistered }: { now: number; onRegistered: () => void }) {
  const [, update] = useResearch();
  const [later, setLater] = useState(false);
  const [start, setStart] = useState(() => localInput(nextHour(now)));
  const [error, setError] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const at = later ? new Date(start).getTime() : Date.now();
      update((old) => registerDetox(old, at));
      setError("");
      onRegistered();
    } catch (reason) {
      setError(errorText(reason));
    }
  }
  return (
    <form className="dcs-form detox-register" onSubmit={submit}>
      <h3>{tr("Đăng ký thử thách", "Sign up for the challenge")}</h3>
      <fieldset className="campaign-choice">
        <legend>{tr("Em bắt đầu 24 giờ khi nào?", "When do your 24 hours start?")}</legend>
        <label>
          <input type="radio" name="detox-start" checked={!later} onChange={() => setLater(false)} />
          {tr("Ngay bây giờ", "Right now")}
        </label>
        <label>
          <input type="radio" name="detox-start" checked={later} onChange={() => setLater(true)} />
          {tr("Chọn giờ bắt đầu", "Pick a start time")}
        </label>
      </fieldset>
      {later && (
        <label className="detox-start">
          {tr("Giờ bắt đầu", "Start time")}
          <input
            type="datetime-local"
            required
            value={start}
            min={localInput(now)}
            max={localInput(now + 14 * 24 * 3_600_000)}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
      )}
      <div className="campaign-tips">
        <strong>{tr("Chuẩn bị trước khi bắt đầu", "Before you start")}</strong>
        <p className="muted">
          {tr(
            "Theo báo cáo, các bạn chưa hoàn thành thường vì buổi tối quen mở điện thoại tra cứu bài tập hoặc quên tắt thông báo ứng dụng. Vì vậy:",
            "The report found that students who did not finish usually opened their phone in the evening to look up homework, or forgot to turn off app notifications. So:",
          )}
        </p>
        <ul>
          <li>{tr("Tắt thông báo của các ứng dụng giải trí và mạng xã hội.", "Turn off notifications from entertainment and social apps.")}</li>
          <li>
            {tr(
              "Chuẩn bị sẵn sách, vở và tài liệu giấy cho bài tập buổi tối, hoặc hỏi thầy cô, bạn bè từ trước.",
              "Have books, notebooks and printed material ready for evening homework, or ask your teacher or friends beforehand.",
            )}
          </li>
        </ul>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button primary" type="submit">
        <Hourglass size={15} aria-hidden="true" /> {tr("Đăng ký 24 giờ", "Start my 24 hours")}
      </button>
    </form>
  );
}

function Notes({ challenge }: { challenge: DetoxChallenge }) {
  const [, update] = useResearch();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      update((old) => addDetoxNote(old, challenge.id, note));
      setNote("");
      setError("");
    } catch (reason) {
      setError(errorText(reason));
    }
  }
  return (
    <div className="detox-notes">
      <form className="detox-note-form" onSubmit={submit}>
        <label htmlFor="detox-note">
          {tr(
            "Nhật ký trải nghiệm: lúc này em đang làm gì thay cho lướt điện thoại, em cảm thấy thế nào?",
            "Experience journal: what are you doing instead of scrolling, and how do you feel?",
          )}
        </label>
        <div className="dcs-tool-row">
          <input
            id="detox-note"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={tr("Ví dụ: 20:00 đọc truyện cùng em gái, thấy dễ chịu", "e.g. 8 pm read a story with my sister, felt calm")}
          />
          <button className="button secondary" type="submit">
            <NotebookPen size={15} aria-hidden="true" /> {tr("Ghi", "Add")}
          </button>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
      {challenge.notes.length > 0 && (
        <ol className="detox-note-list">
          {challenge.notes.map((n) => (
            <li key={n.id}>
              <time dateTime={n.at}>{new Date(n.at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}</time>
              <span>{n.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Outcome({
  challenge,
  early,
  onBack,
}: {
  challenge: DetoxChallenge;
  early: boolean;
  onBack?: () => void;
}) {
  const [, update] = useResearch();
  const [result, setResult] = useState<"done" | "not">(early ? "not" : "done");
  const [reasons, setReasons] = useState<DetoxReason[]>([]);
  const [reflection, setReflection] = useState("");
  const [error, setError] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      update((old) => finishDetox(old, challenge.id, { result, reasons, reflection }));
      setError("");
    } catch (reason) {
      setError(errorText(reason));
    }
  }
  const toggle = (r: DetoxReason) =>
    setReasons((old) => (old.includes(r) ? old.filter((x) => x !== r) : [...old, r]));
  return (
    <form className="dcs-form detox-outcome" onSubmit={submit}>
      <h3>{early ? tr("Dừng thử thách sớm", "Stop the challenge early") : tr("Ghi kết quả 24 giờ", "Record your 24 hours")}</h3>
      {!early && (
        <fieldset className="campaign-choice">
          <legend>{tr("Kết quả", "Result")}</legend>
          <label>
            <input type="radio" name="detox-result" checked={result === "done"} onChange={() => setResult("done")} />
            {tr("Em đã hoàn thành trọn vẹn 24 giờ", "I completed the full 24 hours")}
          </label>
          <label>
            <input type="radio" name="detox-result" checked={result === "not"} onChange={() => setResult("not")} />
            {tr("Em chưa hoàn thành", "I did not complete it")}
          </label>
        </fieldset>
      )}
      {result === "not" && (
        <fieldset className="campaign-choice stacked">
          <legend>{tr("Điều gì khiến em chưa hoàn thành? (chọn nếu có)", "What got in the way? (optional)")}</legend>
          {DETOX_REASONS.map((r) => (
            <label key={r}>
              <input type="checkbox" checked={reasons.includes(r)} onChange={() => toggle(r)} />
              {pair(DETOX_REASON_LABELS[r])}
            </label>
          ))}
        </fieldset>
      )}
      <label className="campaign-field">
        {tr("Cảm nhận để chia sẻ với lớp", "What you'd share with your class")}
        <textarea rows={3} maxLength={500} value={reflection} onChange={(e) => setReflection(e.target.value)} />
      </label>
      <p className="muted campaign-hint">
        {tr("Đừng ghi họ tên, số điện thoại hay thông tin riêng của ai.", "Don't write anyone's name, phone number or private details.")}
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="campaign-actions">
        <button className="button primary" type="submit">{tr("Lưu kết quả", "Save the result")}</button>
        {onBack && (
          <button className="button secondary" type="button" onClick={onBack}>
            {tr("Quay lại thử thách", "Back to the challenge")}
          </button>
        )}
      </div>
    </form>
  );
}

/** "Thử thách 24 giờ không Bỏng ngô": sign-up, countdown, experience journal and result. */
function Detox24({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const [now, refreshNow] = useNow(30_000);
  const [stopping, setStopping] = useState(false);
  const current = openDetox(data);
  const status = current ? detoxStatus(current, now) : null;
  const history = data.detox.filter((c) => c.outcome).reverse();
  const done = history.filter((c) => c.outcome?.result === "done").length;

  return (
    <div className="detox">
      {!current && <Register now={now} onRegistered={refreshNow} />}

      {current && status === "upcoming" && (
        <div className="detox-status">
          <CalendarClock size={20} aria-hidden="true" />
          <div>
            <p>
              {tr("Em đã đăng ký. 24 giờ bắt đầu lúc", "You're signed up. Your 24 hours start at")}{" "}
              <strong>{when(current.startAt)}</strong> {tr("và kết thúc lúc", "and end at")}{" "}
              <strong>{when(detoxEnd(current))}</strong>.
            </p>
            <button
              type="button"
              className="button secondary"
              onClick={() => update((old) => cancelDetox(old, current.id))}
            >
              {tr("Hủy đăng ký", "Cancel sign-up")}
            </button>
          </div>
        </div>
      )}

      {current && status === "active" && !stopping && (
        <div className="detox-status active">
          <Hourglass size={20} aria-hidden="true" />
          <div>
            <p className="detox-clock">
              {tr("Còn", "Time left:")} <strong>{timeLeft(detoxEnd(current) - now)}</strong>
            </p>
            <div
              className="detox-bar"
              role="progressbar"
              aria-label={tr("Tiến độ 24 giờ", "Progress through the 24 hours")}
              aria-valuemin={0}
              aria-valuemax={DETOX_HOURS * 60}
              aria-valuenow={Math.min(DETOX_HOURS * 60, Math.round((now - Date.parse(current.startAt)) / 60_000))}
            >
              <span style={{ width: `${Math.min(100, ((now - Date.parse(current.startAt)) / (DETOX_HOURS * 3_600_000)) * 100)}%` }} />
            </div>
            <p className="muted">
              {tr("Bắt đầu", "Started")} {when(current.startAt)} · {tr("kết thúc", "ends")} {when(detoxEnd(current))}
            </p>
            <Notes challenge={current} />
            <button type="button" className="button secondary" onClick={() => setStopping(true)}>
              {tr("Em dừng thử thách sớm", "I'm stopping early")}
            </button>
          </div>
        </div>
      )}

      {current && status === "active" && stopping && (
        <Outcome challenge={current} early onBack={() => setStopping(false)} />
      )}

      {current && status === "ended" && (
        <>
          <p className="detox-status ended">
            <Hourglass size={20} aria-hidden="true" />
            <span>
              {tr("Đã đủ 24 giờ (kết thúc lúc", "Your 24 hours are over (ended")} {when(detoxEnd(current))}).{" "}
              {tr("Hãy ghi lại kết quả và cảm nhận của em.", "Record how it went and how you felt.")}
            </span>
          </p>
          {current.notes.length > 0 && <Notes challenge={current} />}
          <Outcome challenge={current} early={false} />
        </>
      )}

      {history.length > 0 && (
        <div className="dcs-table-wrap" tabIndex={0}>
          <table className="dcs-table">
            <caption>
              {tr(
                `Các lần em đã tham gia: ${history.length} · hoàn thành trọn vẹn: ${done}`,
                `Your challenges: ${history.length} · fully completed: ${done}`,
              )}
            </caption>
            <thead>
              <tr>
                <th scope="col">{tr("Bắt đầu", "Started")}</th>
                <th scope="col">{tr("Kết quả", "Result")}</th>
                <th scope="col">{tr("Lý do", "Reasons")}</th>
                <th scope="col">{tr("Nhật ký", "Journal")}</th>
                <th scope="col">{tr("Cảm nhận", "Reflection")}</th>
              </tr>
            </thead>
            <tbody>
              {history.map((c) => (
                <tr key={c.id}>
                  <td>{when(c.startAt)}</td>
                  <td>{c.outcome?.result === "done" ? tr("Hoàn thành trọn vẹn", "Fully completed") : tr("Chưa hoàn thành", "Not completed")}</td>
                  <td>{c.outcome?.reasons.map((r) => pair(DETOX_REASON_LABELS[r])).join("; ") || "—"}</td>
                  <td>{tr(`${c.notes.length} dòng`, `${c.notes.length} lines`)}</td>
                  <td>{c.outcome?.reflection || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const emptyReading = () => ({
  date: vietnamDay(),
  book: "",
  start: "15:00",
  end: "15:25",
  content: "",
  ideas: "",
  lesson: "",
  shared: false,
});

/** "Deep Reading Journal": one weekly 20–30 minute reading session per entry. */
function ReadingJournal({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const [form, setForm] = useState(emptyReading);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const minutes = durationMinutes(form.start, form.end);
  const stats = readingStats(data);
  const text = (key: "date" | "book" | "start" | "end" | "content" | "ideas" | "lesson") => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((old) => ({ ...old, [key]: e.target.value })),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      update((old) => addReading(old, form));
      setForm((old) => ({ ...emptyReading(), date: old.date }));
      setMessage({ ok: true, text: tr("Đã lưu phiên đọc.", "Reading session saved.") });
    } catch (reason) {
      setMessage({ ok: false, text: errorText(reason) });
    }
  }
  const entries = [...data.reading].reverse();
  return (
    <div className="reading">
      {stats && (
        <div className="pb-tiles">
          <StatTile
            label={tr("Số phiên đọc", "Reading sessions")}
            value={stats.sessions}
            formula={tr(`Tổng ${stats.totalMinutes} phút`, `${stats.totalMinutes} min in total`)}
          />
          <StatTile
            label={tr("Thời gian trung bình", "Average length")}
            value={tr(`${stats.avgMinutes} phút`, `${stats.avgMinutes} min`)}
            formula={tr("Tổng số phút ÷ số phiên", "Total minutes ÷ sessions")}
          />
          <StatTile
            label={tr("Đạt 20–30 phút", "Within 20–30 min")}
            value={`${stats.inTarget}/${stats.sessions}`}
            formula={tr("Số phiên dài từ 20 đến 30 phút", "Sessions lasting 20 to 30 minutes")}
          />
          <StatTile
            label={tr("Đã kể lại cho bạn bè", "Retold to friends")}
            value={`${stats.shared}/${stats.sessions}`}
            formula={tr("Số phiên em đã chia sẻ cảm nhận", "Sessions you talked about with friends")}
          />
        </div>
      )}

      <form className="dcs-form" onSubmit={submit}>
        <h3>{tr("Ghi một phiên đọc", "Log a reading session")}</h3>
        <div className="dcs-grid">
          <label>
            {tr("Ngày", "Date")}
            <input type="date" required max={vietnamDay()} {...text("date")} />
          </label>
          <label className="wide">
            {tr("Tên sách", "Book title")}
            <input required maxLength={120} {...text("book")} />
          </label>
          <label>
            {tr("Bắt đầu", "Start")}
            <input type="time" required {...text("start")} />
          </label>
          <label>
            {tr("Kết thúc", "End")}
            <input type="time" required {...text("end")} />
          </label>
          <label>
            {tr("Thời lượng", "Duration")}
            <output>{minutes} {tr("phút", "min")}</output>
          </label>
          <label className="wide">
            {tr("Nội dung chính", "What it was about")}
            <textarea rows={2} maxLength={500} {...text("content")} />
          </label>
          <label className="wide">
            {tr("Ý tưởng em thấy hay", "Ideas you liked")}
            <textarea rows={2} maxLength={500} {...text("ideas")} />
          </label>
          <label className="wide">
            {tr("Bài học em tâm đắc", "The lesson you took away")}
            <textarea rows={2} maxLength={500} {...text("lesson")} />
          </label>
          <label className="wide campaign-check">
            <input
              type="checkbox"
              checked={form.shared}
              onChange={(e) => setForm((old) => ({ ...old, shared: e.target.checked }))}
            />
            {tr("Em đã kể lại cảm nhận về cuốn sách cho bạn bè", "I told my friends about the book")}
          </label>
        </div>
        {(minutes < 20 || minutes > 30) && minutes > 0 && (
          <p className="muted campaign-hint">
            {tr(
              `Hoạt động gợi ý đọc tập trung 20–30 phút; phiên này dài ${minutes} phút. Em vẫn có thể lưu.`,
              `The activity suggests 20–30 minutes of focused reading; this session is ${minutes} min. You can still save it.`,
            )}
          </p>
        )}
        {message && (
          <p className={message.ok ? "form-success" : "form-error"} role={message.ok ? "status" : "alert"}>
            {message.text}
          </p>
        )}
        <button className="button primary" type="submit">
          <Plus size={15} aria-hidden="true" /> {tr("Lưu vào Deep Reading Journal", "Save to the Deep Reading Journal")}
        </button>
      </form>

      {entries.length > 0 && (
        <ul className="reading-entries">
          {entries.map((r) => (
            <li key={r.id} className="reading-entry">
              <div className="reading-entry-head">
                <BookOpen size={16} aria-hidden="true" />
                <strong>{r.book}</strong>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={tr(`Xóa phiên đọc “${r.book}”`, `Delete the “${r.book}” session`)}
                  onClick={() => update((old) => removeReading(old, r.id))}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <p className="muted">
                <time dateTime={r.date}>{dayLabel(r.date)}</time> · {r.start}–{r.end} · {r.minutes} {tr("phút", "min")}
                {r.shared ? ` · ${tr("đã kể cho bạn bè", "told friends")}` : ""}
              </p>
              {r.content && <p><b>{tr("Nội dung:", "About:")}</b> {r.content}</p>}
              {r.ideas && <p><b>{tr("Ý tưởng:", "Ideas:")}</b> {r.ideas}</p>}
              {r.lesson && <p><b>{tr("Bài học:", "Lesson:")}</b> {r.lesson}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Solution 1 of the report: the POPCORN BRAIN DETOX campaign. */
export default function DetoxPage() {
  const [data] = useResearch();
  useHashTarget();
  const joined = data.consent.granted;
  return (
    <div className="research-page campaign-page">
      <header className="research-hero">
        <div>
          <span className="section-kicker">
            <Leaf size={14} aria-hidden="true" /> {tr("GIẢI PHÁP 1 · CHIẾN DỊCH", "SOLUTION 1 · CAMPAIGN")}
          </span>
          <h1>{tr("Chiến dịch POPCORN BRAIN DETOX", "The POPCORN BRAIN DETOX campaign")}</h1>
          <p>
            {tr(
              "Thanh lọc thói quen số, đánh thức não bộ và kết nối trải nghiệm thực.",
              "Clean up digital habits, wake the brain up and reconnect with real experiences.",
            )}
          </p>
          <p className="campaign-slogan">
            {tr(
              "Giảm lướt vô thức – Tăng trải nghiệm – Rèn luyện tập trung",
              "Less mindless scrolling – More real experiences – Better focus",
            )}
          </p>
        </div>
        <img
          {...campaignImgProps("poster-popcorn-detox.jpg", "(max-width: 640px) 92vw, 430px")}
          alt={tr("Áp phích chiến dịch Popcorn Brain Detox", "Popcorn Brain Detox campaign poster")}
          fetchPriority="high"
        />
      </header>

      <section className="card research-section" id="thu-thach-24h" aria-labelledby="detox-title">
        <span className="section-kicker">
          <Hourglass size={14} aria-hidden="true" /> {tr("HOẠT ĐỘNG 1 · THỬ THÁCH", "ACTIVITY 1 · CHALLENGE")}
        </span>
        <h2 id="detox-title">{tr("Thử thách “24 giờ không Bỏng ngô”", "The “24 hours without popcorn” challenge")}</h2>
        <p className="muted">
          {tr(
            "Giáo viên chủ nhiệm phát động thử thách vào 15 phút đầu giờ. Em làm theo hướng dẫn và phiếu đăng ký của lớp; ứng dụng giúp em đếm 24 giờ, ghi nhật ký trải nghiệm và lưu kết quả để chia sẻ cảm nhận sau thử thách.",
            "Your homeroom teacher launches the challenge in the first 15 minutes of the school day. Follow your class's instructions and sign-up form; the app counts down your 24 hours, keeps your experience journal and saves the result so you can share how it went.",
          )}
        </p>
        {joined ? <Detox24 data={data} /> : <JoinPrompt what={tr("thử thách 24 giờ", "your 24-hour challenge")} />}
      </section>

      <section className="card research-section" id="doc-sau" aria-labelledby="reading-title">
        <span className="section-kicker">
          <BookOpen size={14} aria-hidden="true" /> {tr("HOẠT ĐỘNG 2 · POPCORN BRAIN RESET", "ACTIVITY 2 · POPCORN BRAIN RESET")}
        </span>
        <h2 id="reading-title">{tr("Deep Reading Journal · Tắt nhịp sao nhãng, bật chế độ đọc sâu", "Deep Reading Journal · Switch off distraction, switch on deep reading")}</h2>
        <p className="muted">
          {tr(
            "Mỗi tuần, em tự chọn một cuốn sách phù hợp, đọc tập trung 20–30 phút tại thư viện trường, ghi lại nội dung, ý tưởng và bài học em tâm đắc, rồi kể lại cảm nhận cho bạn bè.",
            "Each week, pick a book that suits you, read with full focus for 20–30 minutes in the school library, note what it was about, the ideas and the lesson you liked, then tell your friends about it.",
          )}
        </p>
        {joined ? <ReadingJournal data={data} /> : <JoinPrompt what={tr("nhật ký đọc sâu", "your reading journal")} />}
      </section>

      <section className="card research-section" aria-labelledby="campaign-more-title">
        <span className="section-kicker">
          <Megaphone size={14} aria-hidden="true" /> {tr("HOẠT ĐỘNG CÙNG NHÀ TRƯỜNG", "WITH YOUR SCHOOL")}
        </span>
        <h2 id="campaign-more-title">{tr("Các hoạt động khác của chiến dịch", "More campaign activities")}</h2>
        <div className="campaign-activities">
          <article>
            <h3>{tr("Fanpage “POPCORN BRAIN RESET”", "The “POPCORN BRAIN RESET” fanpage")}</h3>
            <p>
              {tr(
                "Nhóm nghiên cứu lập và quản trị fanpage, đăng kiến thức về Popcorn Brain, cảnh báo tác hại khi lạm dụng thiết bị số, mẹo rèn sự tập trung và sản phẩm sáng tạo của học sinh. Hỏi thầy cô để có đường dẫn fanpage của trường.",
                "The research team runs this fanpage with facts about Popcorn Brain, warnings about overusing devices, focus tips and students' creative work. Ask your teacher for the school's link.",
              )}
            </p>
          </article>
          <article>
            <h3>{tr("Bản tin “Popcorn Brain”: thi sáng tác truyện tranh", "“Popcorn Brain” newsletter: comic contest")}</h3>
            <p>
              {tr(
                "Chủ đề “POPCORN BRAIN – Tắt nhịp sao nhãng, bật tư duy sâu”. Bài tiêu biểu được trưng bày ở thư viện và đăng lên fanpage.",
                "Theme: “POPCORN BRAIN – Switch off distraction, switch on deep thinking”. The best entries are shown in the library and on the fanpage.",
              )}
            </p>
          </article>
          <article>
            <h3>{tr("Vận động tập thể theo nhịp điệu", "Moving together to music")}</h3>
            <p>
              {tr(
                "Nhóm đề xuất dân vũ “Wavin' Flag” để cơ thể giải phóng dopamine và endorphin một cách tự nhiên, thay cho kích thích từ video ngắn.",
                "The team suggests the “Wavin' Flag” group dance so the body releases dopamine and endorphins naturally, instead of chasing short videos.",
              )}
            </p>
          </article>
          <article>
            <h3>{tr("Dùng thiết bị số chủ động", "Using devices on purpose")}</h3>
            <p>
              {tr(
                "Chuyển từ lướt vô thức sang dùng có mục tiêu học tập rõ ràng và giới hạn thời gian hợp lý, ví dụ tham gia sân chơi học thuật IOE, Violympic.",
                "Move from mindless scrolling to use with a clear learning goal and a sensible time limit, for example the IOE and Violympic academic contests.",
              )}
            </p>
          </article>
        </div>
        <CampaignFigureCard assetId="poster-fanpage-launch" compact />
      </section>
    </div>
  );
}
