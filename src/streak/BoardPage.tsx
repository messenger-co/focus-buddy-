import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, LogIn, RefreshCw } from "lucide-react";
import { TextField } from "../account/Fields";
import type { Student } from "../account/student";
import { useSend } from "../account/useSend";
import { POST_ID, TEACHER_PATH, type Teacher } from "../teacher/teacher";
import { Fold } from "../ui/Fold";
import ClassAsk from "./ClassAsk";
import ClassBox from "./ClassBox";
import { classLabel, joinBoard, leaveBoard, readBoard, type Board, type Day, type Listing, type Place } from "./server";
import WeekLamps from "./WeekLamps";
import "./board.css";

/** A name of three words has the family name in it, so it need not be typed again. */
const likely = (name: string) => (name.trim().split(/\s+/).length > 2 ? name : "");

/** Lines under the three lamps before the list is opened. */
const SHORT = 7;

export default function BoardPage({
  student,
  teacher,
  day,
  now,
  onChanged,
  onSignIn,
}: {
  student: Student | null;
  teacher: Teacher | null;
  /** Null for a teacher, and until the server has answered. */
  day: Day | null;
  now: number;
  /** Something about the student has changed on the server. */
  onChanged: () => Promise<void>;
  /** To the start screen, for a visitor without an account; null where the site has no server. */
  onSignIn: (() => void) | null;
}) {
  const [filter, setFilter] = useState<string | null>(null);
  const [board, setBoard] = useState<Board | null>(null);
  const [problem, setProblem] = useState("");
  const [whole, setWhole] = useState(false);
  const inside = Boolean(student || teacher);
  const ownClass = day?.board?.class ?? null;

  const load = useCallback(async () => {
    try {
      setBoard(await readBoard(filter));
      setProblem("");
    } catch (reason) {
      setProblem(reason instanceof Error ? reason.message : "Chưa mở được bảng.");
    }
  }, [filter]);
  // A student's day is counted first: the board is read once it is, or they would miss themselves on it.
  const ready = inside && (!student || day !== null);
  useEffect(() => {
    if (ready) void load();
  }, [ready, load, day?.days, day?.board?.name, ownClass]);
  // The day may never come, for example without a network: say so instead of waiting on.
  useEffect(() => {
    if (!inside || ready) return;
    const late = window.setTimeout(() => void load(), 6000);
    return () => window.clearTimeout(late);
  }, [inside, ready, load]);

  const classes = student ? (ownClass ? [ownClass] : []) : [...new Set((teacher?.classes ?? []).map((one) => classLabel(one.name)))];
  const lamps = [0, 1, 2].map((i) => board?.rows[i] ?? null);
  const below = board?.rows.slice(3) ?? [];
  // The first ten and the student's own line; the rest when somebody asks for it.
  const rest = whole ? below : below.filter((row, i) => i < SHORT || row.me);
  const far = board?.mine && !board.rows.some((row) => row.me) ? board.mine : null;

  return (
    <div className="ui-page bx" data-tone="golden">
      <header className="ui-top">
        <div>
          <h1 className="ui-h1">Bảng xếp hạng</h1>
          <p className="ui-lead">Ai vào trang nhiều ngày liền nhất? Mỗi ngày mở một lần là đủ, bỏ một ngày thì đếm lại.</p>
        </div>
        {inside && classes.length > 0 && (
          <div className="ui-pills" role="group" aria-label="Xem theo lớp">
            {[null, ...classes].map((one) => (
              <button key={one ?? ""} type="button" aria-pressed={filter === one} onClick={() => setFilter(one)}>
                {one ? `Lớp ${one}` : "Cả trang"}
              </button>
            ))}
          </div>
        )}
      </header>

      {student && <ClassAsk day={day} onChanged={onChanged} />}

      {!inside ? (
        <section className="bx-shut" data-ground="night" data-panel="">
          <h2 className="ui-h3">Đăng nhập để xem bảng</h2>
          <p className="ui-p">Bảng có họ tên và lớp của học sinh, nên chỉ người có tài khoản mới xem được.</p>
          {onSignIn && (
            <button type="button" className="ui-btn" data-kind="gold" onClick={onSignIn}>
              <LogIn size={19} aria-hidden="true" />
              Đăng nhập
            </button>
          )}
        </section>
      ) : (
        <div className="bx-cols">
          <section className="bx-main" aria-label="Thứ hạng">
            <div className="bx-hall" data-ground="night" data-panel="" data-still="">
              <ol className="bx-lamps">
                {lamps.map((row, i) => (
                  <Lamp key={row ? `${row.name}${row.class}` : i} row={row} at={i} />
                ))}
              </ol>
              {problem ? (
                <p className="bx-note" role="alert">
                  {problem}
                  <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => void load()}>
                    <RefreshCw size={16} aria-hidden="true" />
                    Thử lại
                  </button>
                </p>
              ) : (
                <p className="bx-note" role="status">
                  {!board
                    ? "Đang mở bảng…"
                    : board.total === 0
                      ? filter
                        ? `Lớp ${filter} chưa có ai trên bảng.`
                        : "Chưa có ai trên bảng. Người đầu tiên sẽ thắp ngọn đèn ở giữa."
                      : `${board.total} học sinh đang giữ chuỗi ngày.`}
                </p>
              )}
            </div>
            {rest.length > 0 && (
              <ol className="bx-list" start={4}>
                {rest.map((row, i) => (
                  <li key={i} data-me={row.me || undefined}>
                    <b>{row.place}</b>
                    <span>
                      <strong>{row.name}</strong>
                      <small>
                        Lớp {row.class}
                        {row.me && " (em)"}
                      </small>
                    </span>
                    <em>{row.days} ngày</em>
                  </li>
                ))}
              </ol>
            )}
            {below.length > rest.length && (
              <button type="button" className="ui-btn bx-more" data-kind="line" onClick={() => setWhole(true)}>
                Xem thêm {below.length - rest.length} bạn
              </button>
            )}
            {far && (
              <p className="bx-far">
                Em đang đứng hạng <strong>{far.place}</strong> với <strong>{far.days} ngày</strong>.
              </p>
            )}
          </section>

          <aside className="bx-side">
            {student ? (
              <Mine student={student} day={day} now={now} place={board?.mine?.place ?? null} filter={filter} onChanged={onChanged} />
            ) : (
              <section className="bx-card" aria-labelledby="bx-teacher">
                <h2 id="bx-teacher" className="ui-h3">
                  Thầy cô chỉ xem bảng
                </h2>
                <p className="ui-p">Học sinh tự ghi họ tên, lớp và tự rời bảng khi muốn. Bấm tên lớp để xem riêng lớp mình dạy.</p>
                <Link className="ui-btn" to={`${TEACHER_PATH}#${POST_ID}`}>
                  Gửi thư cho lớp
                  <ArrowRight size={18} className="ui-go" aria-hidden="true" />
                </Link>
              </section>
            )}
          </aside>
        </div>
      )}

      {student && <ClassBox day={day} onChanged={onChanged} />}
    </div>
  );
}

/** One of the three lamps over the desk. It hangs lower and shines brighter the higher the place. */
function Lamp({ row, at }: { row: Place | null; at: number }) {
  return (
    <li className="bx-lamp" data-at={at + 1} data-lit={row ? "" : undefined} data-me={row?.me || undefined}>
      <span className="bx-hang" aria-hidden="true">
        <svg viewBox="0 0 120 84">
          <path d="M53 0h14v12H53Z" fill="#c98a4c" />
          <path d="M60 8c30 0 50 22 54 50H6C10 30 30 8 60 8Z" className="bx-shade" />
          <path d="M60 8c30 0 50 22 54 50H90C86 32 74 14 60 8Z" fill="#000" fillOpacity="0.16" />
          <ellipse cx="60" cy="58" rx="54" ry="8" className="bx-rim" />
          <circle cx="60" cy="62" r="12" className="bx-bulb" />
        </svg>
        <i />
      </span>
      <div>
        {row ? (
          <>
            <b>Hạng {row.place}</b>
            <strong>{row.name}</strong>
            <span>
              Lớp {row.class}
              {row.me && " (em)"}
            </span>
            <em>{row.days} ngày</em>
          </>
        ) : (
          <span>Còn trống</span>
        )}
      </div>
    </li>
  );
}

/** The student's own streak, and the two lines that put them on the board. */
function Mine({
  student,
  day,
  now,
  place,
  filter,
  onChanged,
}: {
  student: Student;
  day: Day | null;
  now: number;
  place: number | null;
  filter: string | null;
  onChanged: () => Promise<void>;
}) {
  const leaving = useSend();
  if (!day)
    return (
      <section className="bx-card" aria-label="Chuỗi ngày của em">
        <p className="ui-p">Đang đếm chuỗi ngày của em…</p>
      </section>
    );
  return (
    <section className="bx-card" aria-labelledby="bx-mine">
      <h2 id="bx-mine" className="bx-days">
        <strong>{day.days}</strong>
        <span>ngày liền</span>
      </h2>
      <WeekLamps days={day.days} now={now} />
      <p className="ui-p">
        Hôm nay đã tính. Mai em mở trang là thành {day.days + 1} ngày.
        {day.best > day.days && ` Chuỗi dài nhất của em: ${day.best} ngày.`}
      </p>
      {day.board ? (
        <>
          <p className="bx-place">
            {place ? (
              <>
                Hạng <strong>{place}</strong> {filter ? `lớp ${filter}` : "cả trang"}
              </>
            ) : (
              "Em đang ở trên bảng"
            )}
          </p>
          <div className="ui-folds" data-buddy-avoid="">
            <Fold title="Tên trên bảng" note={`${day.board.name}, lớp ${day.board.class}`}>
              <ListingForm start={day.board} onChanged={onChanged} />
              <button type="button" className="ui-btn bx-leave" data-kind="line" data-size="sm" disabled={leaving.busy} onClick={() => void leaving.send(async () => { await leaveBoard(); await onChanged(); })}>
                Rời bảng xếp hạng
              </button>
              {leaving.problem && (
                <p className="ui-alert" role="alert">
                  {leaving.problem.message}
                </p>
              )}
            </Fold>
          </div>
        </>
      ) : (
        <div className="bx-join" data-buddy-avoid="">
          <h3 className="ui-h4">Lên bảng bằng tên thật</h3>
          <ListingForm start={{ name: likely(student.name), class: "" }} first onChanged={onChanged} />
        </div>
      )}
    </section>
  );
}

function ListingForm({ start, first = false, onChanged }: { start: Listing; first?: boolean; onChanged: () => Promise<void> }) {
  const [name, setName] = useState(start.name);
  const [klass, setKlass] = useState(start.class);
  const { busy, problem, done, send, at, hold } = useSend();
  return (
    <form
      noValidate
      className="ac-form"
      onSubmit={(e) => {
        e.preventDefault();
        void send(async () => {
          await joinBoard({ name, class: klass });
          await onChanged();
        }, "Đã lưu.");
      }}
    >
      <TextField label="Họ và tên thật" autoComplete="name" maxLength={50} placeholder="Nguyễn Minh Anh" value={name} problem={at("name")} ref={hold("name")} onText={setName} />
      <TextField label="Lớp" autoComplete="off" maxLength={12} placeholder="8A" value={klass} problem={at("class")} ref={hold("class")} onText={setKlass} />
      {problem && !problem.field && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
      {first && <p className="ui-small">Ai có tài khoản trên trang cũng thấy họ tên, lớp và số ngày của em. Em rời bảng lúc nào cũng được.</p>}
      <button type="submit" className="ui-btn" data-kind={first ? "gold" : undefined} disabled={busy}>
        {busy ? "Đang ghi tên…" : first ? "Đồng ý và lên bảng" : "Lưu tên và lớp"}
      </button>
      <p className="ac-done" role="status">
        {done}
      </p>
    </form>
  );
}
