import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarClock,
  Hourglass,
  NotebookPen,
  Plus,
  Trash2,
} from "lucide-react";
import { URGE_SOS_PATH } from "../feed/paths";
import { locale } from "../foundation/language";
import { CampaignFigureCard, CampaignHeroPhoto } from "../foundation/CampaignShowcase";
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
export const DETOX_REASON_LABELS: Record<DetoxReason, string> = {
  homework: "Buổi tối quen mở điện thoại tra cứu bài tập",
  notifications: "Quên tắt thông báo ứng dụng",
  other: "Lý do khác",
};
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
  return `${h} giờ ${m} phút`;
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
      <h3>Đăng ký thử thách</h3>
      <fieldset className="campaign-choice">
        <legend>Em bắt đầu 24 giờ khi nào?</legend>
        <label>
          <input type="radio" name="detox-start" checked={!later} onChange={() => setLater(false)} />
          Ngay bây giờ
        </label>
        <label>
          <input type="radio" name="detox-start" checked={later} onChange={() => setLater(true)} />
          Chọn giờ bắt đầu
        </label>
      </fieldset>
      {later && (
        <label className="detox-start">
          Giờ bắt đầu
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
        <strong>Chuẩn bị trước khi bắt đầu</strong>
        <p className="muted">
          Theo báo cáo, các bạn chưa hoàn thành thường vì buổi tối quen mở điện thoại tra cứu bài tập hoặc quên tắt thông báo ứng dụng. Vì vậy:
        </p>
        <ul>
          <li>Tắt thông báo của các ứng dụng giải trí và mạng xã hội.</li>
          <li>
            Chuẩn bị sẵn sách, vở và tài liệu giấy cho bài tập buổi tối, hoặc hỏi thầy cô, bạn bè từ trước.
          </li>
        </ul>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button primary" type="submit">
        <Hourglass size={15} aria-hidden="true" /> Đăng ký 24 giờ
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
          Nhật ký trải nghiệm: lúc này em đang làm gì thay cho lướt điện thoại, em cảm thấy thế nào?
        </label>
        <div className="dcs-tool-row">
          <input
            id="detox-note"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ví dụ: 20:00 đọc truyện cùng em gái, thấy dễ chịu"
          />
          <button className="button secondary" type="submit">
            <NotebookPen size={15} aria-hidden="true" /> Ghi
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
      <h3>{early ? "Dừng thử thách sớm" : "Ghi kết quả 24 giờ"}</h3>
      {!early && (
        <fieldset className="campaign-choice">
          <legend>Kết quả</legend>
          <label>
            <input type="radio" name="detox-result" checked={result === "done"} onChange={() => setResult("done")} />
            Em đã hoàn thành trọn vẹn 24 giờ
          </label>
          <label>
            <input type="radio" name="detox-result" checked={result === "not"} onChange={() => setResult("not")} />
            Em chưa hoàn thành
          </label>
        </fieldset>
      )}
      {result === "not" && (
        <fieldset className="campaign-choice stacked">
          <legend>Điều gì khiến em chưa hoàn thành? (chọn nếu có)</legend>
          {DETOX_REASONS.map((r) => (
            <label key={r}>
              <input type="checkbox" checked={reasons.includes(r)} onChange={() => toggle(r)} />
              {DETOX_REASON_LABELS[r]}
            </label>
          ))}
        </fieldset>
      )}
      <label className="campaign-field">
        Cảm nhận để chia sẻ với lớp
        <textarea rows={3} maxLength={500} value={reflection} onChange={(e) => setReflection(e.target.value)} />
      </label>
      <p className="muted campaign-hint">
        Đừng ghi họ tên, số điện thoại hay thông tin riêng của ai.
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="campaign-actions">
        <button className="button primary" type="submit">Lưu kết quả</button>
        {onBack && (
          <button className="button secondary" type="button" onClick={onBack}>
            Quay lại thử thách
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
              Em đã đăng ký. 24 giờ bắt đầu lúc{" "}
              <strong>{when(current.startAt)}</strong> và kết thúc lúc{" "}
              <strong>{when(detoxEnd(current))}</strong>.
            </p>
            <button
              type="button"
              className="button secondary"
              onClick={() => update((old) => cancelDetox(old, current.id))}
            >
              Hủy đăng ký
            </button>
          </div>
        </div>
      )}

      {current && status === "active" && !stopping && (
        <div className="detox-status active">
          <Hourglass size={20} aria-hidden="true" />
          <div>
            <p className="detox-clock">
              Còn <strong>{timeLeft(detoxEnd(current) - now)}</strong>
            </p>
            <div
              className="detox-bar"
              role="progressbar"
              aria-label="Tiến độ 24 giờ"
              aria-valuemin={0}
              aria-valuemax={DETOX_HOURS * 60}
              aria-valuenow={Math.min(DETOX_HOURS * 60, Math.round((now - Date.parse(current.startAt)) / 60_000))}
            >
              <span style={{ width: `${Math.min(100, ((now - Date.parse(current.startAt)) / (DETOX_HOURS * 3_600_000)) * 100)}%` }} />
            </div>
            <p className="muted">
              Bắt đầu {when(current.startAt)} · kết thúc {when(detoxEnd(current))}
            </p>
            <Notes challenge={current} />
            <button type="button" className="button secondary" onClick={() => setStopping(true)}>
              Em dừng thử thách sớm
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
              Đã đủ 24 giờ (kết thúc lúc {when(detoxEnd(current))}).{" "}
              Hãy ghi lại kết quả và cảm nhận của em.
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
              {`Các lần em đã tham gia: ${history.length} · hoàn thành trọn vẹn: ${done}`}
            </caption>
            <thead>
              <tr>
                <th scope="col">Bắt đầu</th>
                <th scope="col">Kết quả</th>
                <th scope="col">Lý do</th>
                <th scope="col">Nhật ký</th>
                <th scope="col">Cảm nhận</th>
              </tr>
            </thead>
            <tbody>
              {history.map((c) => (
                <tr key={c.id}>
                  <td>{when(c.startAt)}</td>
                  <td>{c.outcome?.result === "done" ? "Hoàn thành trọn vẹn" : "Chưa hoàn thành"}</td>
                  <td>{c.outcome?.reasons.map((r) => DETOX_REASON_LABELS[r]).join("; ") || "—"}</td>
                  <td>{`${c.notes.length} dòng`}</td>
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
      setMessage({ ok: true, text: "Đã lưu phiên đọc." });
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
            label="Số phiên đọc"
            value={stats.sessions}
            formula={`Tổng ${stats.totalMinutes} phút`}
          />
          <StatTile
            label="Thời gian trung bình"
            value={`${stats.avgMinutes} phút`}
            formula="Tổng số phút ÷ số phiên"
          />
          <StatTile
            label="Đạt 20–30 phút"
            value={`${stats.inTarget}/${stats.sessions}`}
            formula="Số phiên dài từ 20 đến 30 phút"
          />
          <StatTile
            label="Đã kể lại cho bạn bè"
            value={`${stats.shared}/${stats.sessions}`}
            formula="Số phiên em đã chia sẻ cảm nhận"
          />
        </div>
      )}

      <form className="dcs-form" onSubmit={submit}>
        <h3>Ghi một phiên đọc</h3>
        <div className="dcs-grid">
          <label>
            Ngày
            <input type="date" required max={vietnamDay()} {...text("date")} />
          </label>
          <label className="wide">
            Tên sách
            <input required maxLength={120} {...text("book")} />
          </label>
          <label>
            Bắt đầu
            <input type="time" required {...text("start")} />
          </label>
          <label>
            Kết thúc
            <input type="time" required {...text("end")} />
          </label>
          <label>
            Thời lượng
            <output>{minutes} phút</output>
          </label>
          <label className="wide">
            Nội dung chính
            <textarea rows={2} maxLength={500} {...text("content")} />
          </label>
          <label className="wide">
            Ý tưởng em thấy hay
            <textarea rows={2} maxLength={500} {...text("ideas")} />
          </label>
          <label className="wide">
            Bài học em tâm đắc
            <textarea rows={2} maxLength={500} {...text("lesson")} />
          </label>
          <label className="wide campaign-check">
            <input
              type="checkbox"
              checked={form.shared}
              onChange={(e) => setForm((old) => ({ ...old, shared: e.target.checked }))}
            />
            Em đã kể lại cảm nhận về cuốn sách cho bạn bè
          </label>
        </div>
        {(minutes < 20 || minutes > 30) && minutes > 0 && (
          <p className="muted campaign-hint">
            {`Hoạt động gợi ý đọc tập trung 20–30 phút; phiên này dài ${minutes} phút. Em vẫn có thể lưu.`}
          </p>
        )}
        {message && (
          <p className={message.ok ? "form-success" : "form-error"} role={message.ok ? "status" : "alert"}>
            {message.text}
          </p>
        )}
        <button className="button primary" type="submit">
          <Plus size={15} aria-hidden="true" /> Lưu vào Deep Reading Journal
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
                  aria-label={`Xóa phiên đọc “${r.book}”`}
                  onClick={() => update((old) => removeReading(old, r.id))}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <p className="muted">
                <time dateTime={r.date}>{dayLabel(r.date)}</time> · {r.start}–{r.end} · {r.minutes} phút
                {r.shared ? ` · đã kể cho bạn bè` : ""}
              </p>
              {r.content && <p><b>Nội dung:</b> {r.content}</p>}
              {r.ideas && <p><b>Ý tưởng:</b> {r.ideas}</p>}
              {r.lesson && <p><b>Bài học:</b> {r.lesson}</p>}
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
          <h1>Chiến dịch Popcorn Brain Detox</h1>
          <p>
            Giải pháp 1 của đề tài: thanh lọc thói quen số, đánh thức não bộ và kết nối trải nghiệm thực.
          </p>
          <p className="campaign-slogan">
            Giảm lướt vô thức – Tăng trải nghiệm – Rèn luyện tập trung
          </p>
        </div>
        <CampaignHeroPhoto assetId="card-what-to-know" posterId="poster-detox" />
      </header>

      <section className="card research-section" id="thu-thach-24h" aria-labelledby="detox-title">
        <h2 id="detox-title">Thử thách “24 giờ không Bỏng ngô”</h2>
        <p className="muted">
          Giáo viên chủ nhiệm phát động thử thách vào 15 phút đầu giờ. Em làm theo hướng dẫn và phiếu đăng ký của lớp; ứng dụng giúp em đếm 24 giờ, ghi nhật ký trải nghiệm và lưu kết quả để chia sẻ cảm nhận sau thử thách.
        </p>
        {joined ? <Detox24 data={data} /> : <JoinPrompt what="thử thách 24 giờ" />}
        <p className="muted detox-sos">
          Trong 24 giờ, khi cơn muốn lướt kéo đến: <Link to={URGE_SOS_PATH}>thử ở lại với nó 90 giây</Link> rồi mới quyết định.
        </p>
      </section>

      <section className="card research-section" id="doc-sau" aria-labelledby="reading-title">
        <h2 id="reading-title">Deep Reading Journal: tắt nhịp sao nhãng, bật chế độ đọc sâu</h2>
        <p className="muted">
          Mỗi tuần, em tự chọn một cuốn sách phù hợp, đọc tập trung 20–30 phút tại thư viện trường, ghi lại nội dung, ý tưởng và bài học em tâm đắc, rồi kể lại cảm nhận cho bạn bè.
        </p>
        {joined ? <ReadingJournal data={data} /> : <JoinPrompt what="nhật ký đọc sâu" />}
      </section>

      <section className="card research-section" aria-labelledby="campaign-more-title">
        <h2 id="campaign-more-title">Các hoạt động khác của chiến dịch</h2>
        <div className="campaign-activities">
          <article>
            <h3>Fanpage “Popcorn Brain Reset”</h3>
            <p>
              Nhóm nghiên cứu lập và quản trị fanpage, đăng kiến thức về Popcorn Brain, cảnh báo tác hại khi lạm dụng thiết bị số, mẹo rèn sự tập trung và sản phẩm sáng tạo của học sinh. Hỏi thầy cô để có đường dẫn fanpage của trường.
            </p>
          </article>
          <article>
            <h3>Bản tin “Popcorn Brain”: thi sáng tác truyện tranh</h3>
            <p>
              Chủ đề “Popcorn Brain – Tắt nhịp sao nhãng, bật tư duy sâu”. Bài tiêu biểu được trưng bày ở thư viện và đăng lên fanpage.
            </p>
          </article>
          <article>
            <h3>Vận động tập thể theo nhịp điệu</h3>
            <p>
              Nhóm đề xuất dân vũ “Wavin' Flag” để cơ thể giải phóng dopamine và endorphin một cách tự nhiên, thay cho kích thích từ video ngắn.
            </p>
          </article>
          <article>
            <h3>Dùng thiết bị số chủ động</h3>
            <p>
              Chuyển từ lướt vô thức sang dùng có mục tiêu học tập rõ ràng và giới hạn thời gian hợp lý, ví dụ tham gia sân chơi học thuật IOE, Violympic.
            </p>
          </article>
        </div>
        <CampaignFigureCard assetId="poster-fanpage-launch" compact />
      </section>
    </div>
  );
}
