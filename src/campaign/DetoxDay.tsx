import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, NotebookPen, Waves } from "lucide-react";
import { URGE_SOS_PATH } from "../feed/paths";
import JoinPrompt from "../research/JoinPrompt";
import {
  addDetoxNote,
  cancelDetox,
  DETOX_HOURS,
  DETOX_REASONS,
  detoxEnd,
  detoxStatus,
  finishDetox,
  openDetox,
  registerDetox,
  type DetoxChallenge,
  type DetoxReason,
  type ResearchData,
} from "../research/store";
import { useResearch } from "../research/useResearch";
import { Fold } from "../ui/Fold";
import { Pick } from "../ui/Pick";
import DayDial, { DayMark } from "./DayDial";
import ReadyArt, { type ReadyId } from "./ReadyArt";
import {
  clock,
  clockDay,
  DETOX_REASON_LABELS,
  HOUR,
  hoursKept,
  localInput,
  nextHour,
  quickStarts,
  spanText,
} from "./detoxTime";

const errorText = (reason: unknown) => (reason instanceof Error ? reason.message : String(reason));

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

/** When the 24 hours will start: at once, at one of the quick times, or at a time the student types. */
type Plan = { id: string; at: number | null };
const AT_ONCE: Plan = { id: "now", at: null };

function Register({
  now,
  plan,
  setPlan,
  onRegistered,
}: {
  now: number;
  plan: Plan;
  setPlan: (plan: Plan) => void;
  onRegistered: () => void;
}) {
  const [, update] = useResearch();
  const [error, setError] = useState("");
  const custom = plan.id === "custom";
  const start = plan.at ?? now;
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      update((old) => registerDetox(old, plan.at ?? Date.now()));
      setError("");
      onRegistered();
    } catch (reason) {
      setError(errorText(reason));
    }
  }
  return (
    <form className="dx-form" onSubmit={submit}>
      <div className="dx-when">
        <h3 id="dx-when" className="ui-h4">
          Em bắt đầu khi nào?
        </h3>
        <div className="ui-pills" role="group" aria-labelledby="dx-when">
          <button type="button" aria-pressed={plan.id === "now"} onClick={() => setPlan(AT_ONCE)}>
            Ngay bây giờ
          </button>
          {quickStarts(now).map((q) => (
            <button key={q.id} type="button" aria-pressed={plan.id === q.id} onClick={() => setPlan({ id: q.id, at: q.at })}>
              {q.label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={custom}
            onClick={() => setPlan({ id: "custom", at: plan.at ?? nextHour(now) })}
          >
            Giờ khác
          </button>
        </div>
        {custom && (
          <label className="ui-field">
            Giờ bắt đầu
            <input
              className="ui-input"
              type="datetime-local"
              required
              value={plan.at === null || Number.isNaN(plan.at) ? "" : localInput(plan.at)}
              min={localInput(now)}
              max={localInput(now + 14 * 24 * HOUR)}
              onChange={(e) => setPlan({ id: "custom", at: new Date(e.target.value).getTime() })}
            />
          </label>
        )}
        {!Number.isNaN(start) && (
          <p className="ui-p" role="status">
            Kết thúc lúc <strong>{clockDay(start + DETOX_HOURS * HOUR)}</strong>.
          </p>
        )}
      </div>
      {error && (
        <p className="ui-alert" role="alert">
          {error}
        </p>
      )}
      <button className="ui-btn" data-kind="gold" data-size="lg" type="submit">
        Đăng ký 24 giờ
        <ArrowRight size={20} className="ui-go" aria-hidden="true" />
      </button>
    </form>
  );
}

const INSTEAD = ["Đọc sách", "Làm bài trên giấy", "Phụ bố mẹ", "Chơi thể thao", "Nói chuyện với bạn"];

/** One line at a time: what the student is doing in place of scrolling. Once the day is over, only the field. */
function NoteForm({ challenge, over = false }: { challenge: DetoxChallenge; over?: boolean }) {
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
    <form className="dx-note" onSubmit={submit}>
      <label className="ui-h4" htmlFor="detox-note">
        {over ? "Thêm một dòng vào nhật ký" : "Lúc này em đang làm gì thay cho lướt điện thoại?"}
      </label>
      <div className="dx-note-row">
        <input
          id="detox-note"
          className="ui-input"
          maxLength={300}
          autoComplete="off"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Đọc truyện cùng em gái, thấy dễ chịu"
        />
        <button className="ui-btn" data-kind="gold" type="submit">
          <NotebookPen size={18} aria-hidden="true" />
          Ghi
        </button>
      </div>
      {!over && (
        <div className="ui-pills" role="group" aria-label="Việc hay làm, bấm để điền nhanh">
          {INSTEAD.map((text) => (
            <button
              key={text}
              type="button"
              onClick={() => setNote((old) => (old.trim() ? `${old.trim()}, ${text.toLowerCase()}` : text))}
            >
              {text}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p className="ui-alert" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function NoteList({
  challenge,
  lit,
  onPoint,
}: {
  challenge: DetoxChallenge;
  /** The line whose hour is being pointed at on the ring. */
  lit?: string | null;
  onPoint?: (id: string | null) => void;
}) {
  return (
    <ol className="dx-notes" aria-label="Nhật ký của em" onPointerLeave={() => onPoint?.(null)}>
      {[...challenge.notes].reverse().map((n) => (
        <li key={n.id} data-lit={n.id === lit || undefined} onPointerEnter={() => onPoint?.(n.id)}>
          <time dateTime={n.at}>{clock(n.at)}</time>
          <span>{n.text}</span>
        </li>
      ))}
    </ol>
  );
}

/** How the 24 hours went, in the student's own words. */
function Outcome({
  challenge,
  early,
  onSaved,
  onBack,
}: {
  challenge: DetoxChallenge;
  early: boolean;
  onSaved: (result: "done" | "not", reasons: DetoxReason[]) => void;
  onBack?: () => void;
}) {
  const [, update] = useResearch();
  const [result, setResult] = useState<"done" | "not" | null>(early ? "not" : null);
  const [reasons, setReasons] = useState<DetoxReason[]>([]);
  const [reflection, setReflection] = useState("");
  const [error, setError] = useState("");
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!result) {
      setError("Em chọn một kết quả trước nhé.");
      return;
    }
    try {
      update((old) => finishDetox(old, challenge.id, { result, reasons, reflection }));
      onSaved(result, reasons);
    } catch (reason) {
      setError(errorText(reason));
    }
  }
  return (
    <form className="dx-form" onSubmit={submit}>
      {!early && (
        <fieldset className="ui-picks">
          <legend>Em có làm trọn 24 giờ không?</legend>
          <Pick
            type="radio"
            name="detox-result"
            title="Em đã làm trọn 24 giờ"
            on={result === "done"}
            onChange={() => setResult("done")}
          />
          <Pick
            type="radio"
            name="detox-result"
            title="Em chưa làm trọn"
            on={result === "not"}
            onChange={() => setResult("not")}
          />
        </fieldset>
      )}
      {result === "not" && (
        <fieldset className="ui-picks dx-in">
          <legend>Điều gì làm em lỡ? (chọn nếu có)</legend>
          {DETOX_REASONS.map((r) => (
            <Pick
              key={r}
              title={DETOX_REASON_LABELS[r]}
              on={reasons.includes(r)}
              onChange={(on) => setReasons((old) => (on ? [...old, r] : old.filter((x) => x !== r)))}
            />
          ))}
        </fieldset>
      )}
      <label className="ui-field">
        Cảm nhận để chia sẻ với lớp
        <textarea
          className="ui-textarea"
          rows={3}
          maxLength={500}
          value={reflection}
          onChange={(e) => setReflection(e.target.value)}
        />
        <small>Đừng ghi họ tên, số điện thoại hay thông tin riêng của ai.</small>
      </label>
      {error && (
        <p className="ui-alert" role="alert">
          {error}
        </p>
      )}
      <div className="ui-actions">
        <button className="ui-btn" data-kind="gold" data-size="lg" type="submit">
          Lưu kết quả
        </button>
        {onBack && (
          <button className="ui-btn" data-kind="line" type="button" onClick={onBack}>
            Quay lại thử thách
          </button>
        )}
      </div>
    </form>
  );
}

/** The report's two most common reasons for missing the 24 hours, turned into two things to do first. */
function BeforeStart() {
  const [ready, setReady] = useState<ReadyId[]>([]);
  const lines: { id: ReadyId; title: string; note: string }[] = [
    { id: "quiet", title: "Tắt thông báo ứng dụng giải trí và mạng xã hội", note: "Nhiều bạn lỡ vì quên việc này." },
    {
      id: "paper",
      title: "Để sẵn sách, vở, tài liệu giấy cho bài buổi tối",
      note: "Hoặc hỏi thầy cô, bạn bè từ trước, để tối không phải mở điện thoại tra cứu.",
    },
  ];
  return (
    <section className="dx-before" aria-labelledby="dx-before">
      <div>
        <h2 id="dx-before" className="ui-h2">
          Hai việc nên làm trước
        </h2>
        <p className="ui-p">Theo báo cáo, các bạn chưa làm trọn 24 giờ thường vì hai chuyện này.</p>
      </div>
      <div className="ui-picks">
        {lines.map(({ id, title, note }) => (
          <Pick
            key={id}
            title={title}
            note={note}
            picture={<ReadyArt id={id} />}
            on={ready.includes(id)}
            onChange={(on) => setReady((old) => (on ? [...old, id] : old.filter((x) => x !== id)))}
          />
        ))}
      </div>
    </section>
  );
}

function PastDays({ data }: { data: ResearchData }) {
  const past = data.detox.filter((c) => c.outcome).reverse();
  if (!past.length) return null;
  const done = past.filter((c) => c.outcome?.result === "done").length;
  return (
    <section className="dx-past" aria-labelledby="dx-past">
      <div>
        <h2 id="dx-past" className="ui-h3">
          Những lần em đã thử
        </h2>
        <p className="ui-p">{`Em đã tham gia ${past.length} lần, ${done} lần làm trọn 24 giờ.`}</p>
      </div>
      <div className="ui-folds">
        {past.map((c) => {
          const { result, reasons, reflection, recordedAt } = c.outcome!;
          const kept = hoursKept(c.startAt, recordedAt);
          return (
            <Fold
              key={c.id}
              icon={<DayMark hours={result === "done" ? DETOX_HOURS : (kept ?? 0)} />}
              title={clockDay(c.startAt)}
              note={result === "done" ? "Làm trọn 24 giờ" : kept === null ? "Chưa làm trọn" : `Dừng sau ${kept} giờ`}
            >
              <div className="dx-past-body">
                {reasons.length > 0 && <p>Lý do: {reasons.map((r) => DETOX_REASON_LABELS[r].toLowerCase()).join("; ")}.</p>}
                {reflection && <p>“{reflection}”</p>}
                {c.notes.length > 0 && <NoteList challenge={c} />}
                {!reasons.length && !reflection && !c.notes.length && <p>Lần này em không ghi thêm gì.</p>}
              </div>
            </Fold>
          );
        })}
      </div>
    </section>
  );
}

const NEXT_TIME: Partial<Record<DetoxReason, string>> = {
  homework: "Lần sau, để sẵn sách vở và tài liệu giấy cho bài buổi tối.",
  notifications: "Lần sau, tắt thông báo trước khi bắt đầu.",
};

/** "Thử thách 24 giờ không Bỏng ngô": sign up, watch the day go round, write lines, record the result. */
export default function DetoxDay({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const [now, refreshNow] = useNow(30_000);
  const [plan, setPlan] = useState<Plan>(AT_ONCE);
  const [stopping, setStopping] = useState(false);
  const [saved, setSaved] = useState("");
  const [lit, setLit] = useState<string | null>(null);
  const joined = data.consent.granted;
  const current = joined ? openDetox(data) : null;
  const status = current ? (detoxStatus(current, now) as "upcoming" | "active" | "ended") : "idle";
  const start = current ? Date.parse(current.startAt) : plan.at === null || Number.isNaN(plan.at) ? now : plan.at;
  const passed = current ? Math.min(DETOX_HOURS, Math.max(0, (now - start) / HOUR)) : 0;
  const end = current ? detoxEnd(current) : 0;
  const view = !joined ? "join" : status === "active" && stopping ? "stop" : status;

  const recorded = (result: "done" | "not", reasons: DetoxReason[]) => {
    setStopping(false);
    setPlan(AT_ONCE);
    refreshNow();
    const tips = reasons.map((r) => NEXT_TIME[r]).filter(Boolean);
    setSaved(result === "done" ? "Đã lưu: em làm trọn 24 giờ." : ["Đã lưu kết quả.", ...tips].join(" "));
  };

  return (
    <>
      <section className="dx-day" data-ground="deep" aria-labelledby="dx-title">
        <div className="dx-copy" key={view}>
          {view === "join" && (
            <>
              <h2 id="dx-title" className="ui-h2">
                24 giờ không Bỏng ngô
              </h2>
              <p className="ui-lead">Một ngày không lướt vô thức. Em ghi lại mình đã làm gì thay vào đó.</p>
              <JoinPrompt what="thử thách 24 giờ" />
            </>
          )}
          {view === "idle" && (
            <>
              {saved && (
                <p className="ui-note" role="status">
                  {saved}
                </p>
              )}
              <h2 id="dx-title" className="ui-h2">
                24 giờ không Bỏng ngô
              </h2>
              <p className="ui-lead">Một ngày không lướt vô thức. Em ghi lại mình đã làm gì thay vào đó.</p>
              <Register
                now={now}
                plan={plan}
                setPlan={setPlan}
                onRegistered={() => {
                  setSaved("");
                  refreshNow();
                }}
              />
            </>
          )}
          {view === "upcoming" && current && (
            <>
              <h2 id="dx-title" className="ui-h2">
                Em đã đăng ký
              </h2>
              <p className="ui-lead">
                24 giờ bắt đầu lúc <strong>{clockDay(start)}</strong> và kết thúc lúc <strong>{clockDay(end)}</strong>.
              </p>
              <div className="ui-actions">
                <button
                  type="button"
                  className="ui-btn"
                  data-kind="line"
                  onClick={() => update((old) => cancelDetox(old, current.id))}
                >
                  Hủy đăng ký
                </button>
              </div>
            </>
          )}
          {view === "active" && current && (
            <>
              <h2 id="dx-title" className="ui-h2">
                Em đang trong 24 giờ
              </h2>
              <p className="ui-lead">
                Kết thúc lúc <strong>{clockDay(end)}</strong>.
              </p>
              <NoteForm challenge={current} />
              {current.notes.length > 0 && <NoteList challenge={current} lit={lit} onPoint={setLit} />}
              <div className="ui-actions dx-ways">
                <Link className="ui-link" to={URGE_SOS_PATH}>
                  <Waves size={19} aria-hidden="true" />
                  Thèm lướt? Thử ở lại với nó 90 giây
                </Link>
                <button type="button" className="ui-link" onClick={() => setStopping(true)}>
                  Em dừng thử thách sớm
                </button>
              </div>
            </>
          )}
          {view === "stop" && current && (
            <>
              <h2 id="dx-title" className="ui-h2">
                Dừng thử thách sớm
              </h2>
              <p className="ui-lead">Không sao cả. Ghi lại lý do để lần sau dễ hơn.</p>
              <Outcome challenge={current} early onSaved={recorded} onBack={() => setStopping(false)} />
            </>
          )}
          {view === "ended" && current && (
            <>
              <h2 id="dx-title" className="ui-h2">
                Đã đủ 24 giờ
              </h2>
              <p className="ui-lead">
                Kết thúc lúc <strong>{clockDay(end)}</strong>. Em ghi lại kết quả và cảm nhận nhé.
              </p>
              {current.notes.length > 0 && (
                <details className="ui-why">
                  <summary>Xem lại nhật ký, {current.notes.length} dòng</summary>
                  <NoteList challenge={current} lit={lit} onPoint={setLit} />
                  <NoteForm challenge={current} over />
                </details>
              )}
              <Outcome challenge={current} early={false} onSaved={recorded} />
            </>
          )}
          {(view === "join" || view === "idle") && (
            <details className="ui-why">
              <summary>Thử thách này làm thế nào?</summary>
              <p>
                Giáo viên chủ nhiệm phát động vào 15 phút đầu giờ. Em làm theo hướng dẫn và phiếu đăng ký của lớp. Hết 24
                giờ, em ghi kết quả rồi chia sẻ cảm nhận với lớp.
              </p>
              <p>
                Mỗi vạch quanh ô cửa sổ là một giờ. Đưa chuột hoặc ngón tay vòng quanh để xem trời đổi từ sáng đến khuya.
                Cung có mặt trăng là giờ ngủ, nên 24 giờ ngắn hơn em nghĩ.
              </p>
            </details>
          )}
        </div>

        <div className="dx-dial" data-view={view === "idle" || view === "join" ? "sign-up" : undefined}>
          <DayDial startAt={start} passed={passed} state={status} notes={current?.notes} lit={lit} onPoint={setLit}>
            {status === "active" ? (
              <div
                role="progressbar"
                aria-label="Tiến độ 24 giờ"
                aria-valuemin={0}
                aria-valuemax={DETOX_HOURS * 60}
                aria-valuenow={Math.round(passed * 60)}
                aria-valuetext={`Còn ${spanText(end - now)}`}
              >
                <strong>{spanText(end - now)}</strong>
                <small>còn lại</small>
              </div>
            ) : status === "upcoming" ? (
              <div>
                <strong>{spanText(start - now)}</strong>
                <small>nữa là bắt đầu</small>
              </div>
            ) : (
              <div>
                <strong className="dx-24">24 giờ</strong>
                {status === "ended" && <small>đã đủ</small>}
              </div>
            )}
          </DayDial>
        </div>
      </section>
      {(view === "join" || view === "idle" || view === "upcoming") && <BeforeStart />}
      <PastDays data={data} />
    </>
  );
}
