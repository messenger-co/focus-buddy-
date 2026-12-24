import { lazy, Suspense, useCallback, useEffect, useId, useState } from "react";
import { Check, Copy, Eye, Send, Undo2, X } from "lucide-react";
import { TextField } from "../account/Fields";
import { AccountError } from "../account/server";
import { useSend } from "../account/useSend";
import { letterDay } from "../streak/letterDay";
import { LETTER_MAX, readClasses, readSent, removeStudent, sendLetter, takeBack, type CodedClass, type Letter, type SentLetter } from "../streak/server";
import { DoneMark } from "../ui/DoneMark";
import { Fold } from "../ui/Fold";
import SmallArt from "../ui/scene/SmallArt";
import { saveProfile } from "./account";
import { LIMITS, POST_ID, type Teacher } from "./teacher";
import "./class-post.css";

const LetterPop = lazy(() => import("../streak/LetterPop"));

const spaced = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

/** Letters to a class: the code that lets students in, a sheet to write on, and what became of every letter. */
export default function ClassPost({ teacher }: { teacher: Teacher }) {
  const [classes, setClasses] = useState<CodedClass[] | null>(null);
  const [sent, setSent] = useState<SentLetter[]>([]);
  const [problem, setProblem] = useState("");
  const [picked, setPicked] = useState("");
  const listed = teacher.classes.map((one) => `${one.id}${one.name}`).join();

  const load = useCallback(async () => {
    try {
      const [all, letters] = await Promise.all([readClasses(), readSent()]);
      setClasses(all);
      setSent(letters);
      setProblem("");
    } catch (reason) {
      setProblem(reason instanceof Error ? reason.message : "Chưa mở được phần này.");
    }
  }, []);
  // The account is the list of classes; the codes follow it.
  useEffect(() => void load(), [load, listed]);
  // Students come in while the code stands on the blackboard.
  useEffect(() => {
    const timer = window.setInterval(() => document.visibilityState === "visible" && void load(), 30_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const one = classes?.find((c) => c.id === picked) ?? classes?.[0] ?? null;
  return (
    <section className="cp" id={POST_ID} tabIndex={-1} aria-labelledby="cp-title">
      <header className="ui-head">
        <h2 id="cp-title" className="ui-h2">
          Gửi thư cho học sinh
        </h2>
        <p className="ui-p">Thư tự mở trên màn hình của các em, có tên thầy cô ở cuối.</p>
      </header>
      {teacher.classes.length === 0 ? (
        <p className="cp-empty">Thầy cô thêm một lớp ở trên trước. Mỗi lớp có một mã riêng để các em vào nhận thư.</p>
      ) : problem && !classes ? (
        <p className="cp-empty" role="alert">
          {problem}{" "}
          <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => void load()}>
            Thử lại
          </button>
        </p>
      ) : !one || !classes ? (
        <p className="cp-empty" role="status">
          Đang lấy mã lớp…
        </p>
      ) : (
        <>
          {classes.length > 1 && (
            <div className="ui-pills" role="group" aria-label="Chọn lớp">
              {classes.map((c) => (
                <button key={c.id} type="button" aria-pressed={c.id === one.id} onClick={() => setPicked(c.id)}>
                  Lớp {c.name}
                </button>
              ))}
            </div>
          )}
          <div className="cp-cols">
            <Writing key={one.id} one={one} teacher={teacher} onSent={load} />
            <CodeCard key={`c${one.id}`} one={one} onChanged={load} />
          </div>
          {sent.length > 0 && (
            <div className="cp-sent">
              <h3 className="ui-h4">Thư đã gửi</h3>
              <div className="ui-folds">
                {sent.map((letter) => (
                  <Fold
                    key={letter.id}
                    icon={<SmallArt id="envelope" />}
                    title={letter.to ? `Gửi ${letter.to}, lớp ${letter.class}` : `Gửi lớp ${letter.class}`}
                    note={`${letterDay(letter.at)}. ${letter.to ? (letter.opened ? "Đã mở" : "Chưa mở") : `${letter.opened}/${letter.readers} em đã mở`}`}
                  >
                    <Sent letter={letter} onChanged={load} />
                  </Fold>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** The sheet the letter is written on, with the name of its writer already under it. */
function Writing({ one, teacher, onSent }: { one: CodedClass; teacher: Teacher; onSent: () => Promise<void> }) {
  const id = useId();
  const [to, setTo] = useState("");
  const [body, setBody] = useState("");
  const [name, setName] = useState(teacher.name);
  const [seen, setSeen] = useState<Letter | null>(null);
  const { busy, problem, done, send, clear, at, hold } = useSend();
  const count = one.students.length;
  const reader = one.students.find((s) => s.id === to) ?? null;
  const words = body.trim();
  return (
    <form
      noValidate
      className="cp-sheet"
      data-ground="paper"
      onSubmit={(e) => {
        e.preventDefault();
        void send(
          async () => {
            if (!words) throw new AccountError("Thầy cô viết vài dòng trước khi gửi nhé.");
            if (!teacher.name) await saveProfile({ name, school: teacher.school });
            await sendLetter(one.id, reader?.id ?? null, body);
            await onSent();
          },
          reader ? `Đã gửi ${reader.name}.` : `Đã gửi ${count} em lớp ${one.name}.`,
        ).then((good) => good && setBody(""));
      }}
    >
      <div className="cp-to">
        <label htmlFor={`${id}-to`}>Gửi</label>
        <select id={`${id}-to`} className="ui-select" value={reader?.id ?? ""} onChange={(e) => setTo(e.target.value)}>
          <option value="">
            Cả lớp {one.name} ({count} em)
          </option>
          {one.students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.username})
            </option>
          ))}
        </select>
      </div>
      <label className="ui-sr" htmlFor={`${id}-body`}>
        Lời thư
      </label>
      <textarea
        id={`${id}-body`}
        className="ui-input cp-words"
        rows={6}
        maxLength={LETTER_MAX}
        placeholder={"Chào các em,\nTuần này cả lớp làm 20 phút mỗi tối nhé."}
        value={body}
        onChange={(e) => {
          setBody(e.target.value);
          if (problem || done) clear();
        }}
      />
      {teacher.name ? (
        <p className="cp-name">{teacher.name}</p>
      ) : (
        <TextField
          label="Tên ký dưới thư"
          autoComplete="name"
          maxLength={LIMITS.name}
          placeholder="Ví dụ: Cô Nguyễn Thị Hoa"
          value={name}
          problem={at("name")}
          ref={hold("name")}
          onText={setName}
        />
      )}
      {problem && !problem.field && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
      <div className="cp-do">
        <button type="submit" className="ui-btn" data-kind="gold" disabled={busy || count === 0}>
          <Send size={18} aria-hidden="true" />
          {busy ? "Đang gửi…" : "Gửi thư"}
        </button>
        <button
          type="button"
          className="ui-btn"
          data-kind="line"
          disabled={!words}
          onClick={() =>
            setSeen({ id: "xem-truoc", from: teacher.name || name.trim() || "Tên thầy cô", class: one.name, body: words, at: new Date().toISOString(), mine: reader !== null })
          }
        >
          <Eye size={18} aria-hidden="true" />
          Xem trước
        </button>
        <span className="cp-left">{body.length > LETTER_MAX - 200 && `Còn ${LETTER_MAX - body.length} ký tự`}</span>
      </div>
      {count === 0 && <p className="ui-small">Chưa có em nào trong lớp này. Thầy cô đưa mã lớp cho các em trước.</p>}
      <p className="cp-done" role="status">
        {done && (
          <>
            <DoneMark />
            {done}
          </>
        )}
      </p>
      {seen && (
        <Suspense fallback={null}>
          <LetterPop letter={seen} preview onDone={() => setSeen(null)} />
        </Suspense>
      )}
    </form>
  );
}

function CodeCard({ one, onChanged }: { one: CodedClass; onChanged: () => Promise<void> }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2400);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <aside className="cp-code" data-ground="deep" data-tone="trace" aria-label={`Mã lớp ${one.name}`}>
      <p>Mã lớp {one.name}</p>
      <strong aria-label={[...one.code].join(" ")}>{spaced(one.code)}</strong>
      <button
        type="button"
        className="ui-btn"
        data-kind="line"
        data-size="sm"
        onClick={() => void navigator.clipboard?.writeText(one.code).then(() => setCopied(true), () => {})}
      >
        {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
        {copied ? "Đã chép" : "Chép mã"}
      </button>
      <p className="cp-how">Thầy cô đọc hoặc viết mã lên bảng. Mỗi em mở Trang chủ, gõ mã vào ô “Nhập mã lớp” ở đầu trang, một lần là đủ.</p>
      <Fold title={`${one.students.length} em trong lớp`} note={one.students.length ? "Tên và tên đăng nhập" : "Chưa có em nào nhập mã"}>
        {one.students.length ? (
          <ul className="cp-list">
            {one.students.map((s) => (
              <li key={s.id}>
                <Member one={one} id={s.id} name={s.name} username={s.username} onChanged={onChanged} />
              </li>
            ))}
          </ul>
        ) : (
          <p>Danh sách tự cập nhật khi các em vào lớp.</p>
        )}
      </Fold>
    </aside>
  );
}

function Member({ one, id, name, username, onChanged }: { one: CodedClass; id: string; name: string; username: string; onChanged: () => Promise<void> }) {
  const { busy, problem, send } = useSend();
  return (
    <>
      <span>
        {name}
        <small>{problem ? problem.message : username}</small>
      </span>
      <button
        type="button"
        aria-label={`Đưa ${name} ra khỏi lớp ${one.name}`}
        title="Đưa ra khỏi lớp"
        disabled={busy}
        onClick={() =>
          void send(async () => {
            await removeStudent(one.id, id);
            await onChanged();
          })
        }
      >
        <X size={18} aria-hidden="true" />
      </button>
    </>
  );
}

function Sent({ letter, onChanged }: { letter: SentLetter; onChanged: () => Promise<void> }) {
  const { busy, problem, send } = useSend();
  return (
    <div className="cp-letter">
      <p>{letter.body}</p>
      <button
        type="button"
        className="ui-btn"
        data-kind="line"
        data-size="sm"
        disabled={busy}
        onClick={() =>
          void send(async () => {
            await takeBack(letter.id);
            await onChanged();
          })
        }
      >
        <Undo2 size={17} aria-hidden="true" />
        Thu hồi thư
      </button>
      {problem && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
    </div>
  );
}
