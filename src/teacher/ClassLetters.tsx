import { lazy, Suspense, useId, useState } from "react";
import { Eye, Send, Undo2 } from "lucide-react";
import { TextField } from "../account/Fields";
import { AccountError } from "../account/server";
import { useSend } from "../account/useSend";
import { letterDay } from "../streak/letterDay";
import { LETTER_MAX, sendLetter, takeBack, type CodedClass, type Letter, type SentLetter } from "../streak/server";
import { DoneMark } from "../ui/DoneMark";
import { Fold } from "../ui/Fold";
import SmallArt from "../ui/scene/SmallArt";
import { saveProfile } from "./account";
import { byName } from "./names";
import { LIMITS, type Teacher } from "./teacher";
import "./class-post.css";

const LetterPop = lazy(() => import("../streak/LetterPop"));

/** Letters to one class: a sheet to write on, and what became of every letter. */
export default function ClassLetters({
  one,
  teacher,
  sent,
  to,
  start,
  onTo,
  onChanged,
}: {
  one: CodedClass;
  teacher: Teacher;
  sent: readonly SentLetter[];
  /** The student the letter is for; empty for the whole class. */
  to: string;
  /** The first words, when the letter is about a piece of work. */
  start: string;
  onTo: (student: string) => void;
  onChanged: () => Promise<void>;
}) {
  // Two classes of one teacher never share a name.
  const own = sent.filter((letter) => letter.class === one.name);
  return (
    <div className="cp">
      <Writing key={start} one={one} teacher={teacher} to={to} start={start} onTo={onTo} onSent={onChanged} />
      {own.length > 0 && (
        <div className="cp-sent">
          <h3 className="ui-h4">Thư đã gửi</h3>
          <div className="ui-folds">
            {own.map((letter) => (
              <Fold
                key={letter.id}
                icon={<SmallArt id="envelope" />}
                title={letter.to ? `Gửi ${letter.to}` : "Gửi cả lớp"}
                note={`${letterDay(letter.at)}. ${letter.to ? (letter.opened ? "Đã mở" : "Chưa mở") : `${letter.opened}/${letter.readers} em đã mở`}`}
              >
                <Sent letter={letter} onChanged={onChanged} />
              </Fold>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** The sheet the letter is written on, with the name of its writer already under it. */
function Writing({
  one,
  teacher,
  to,
  start,
  onTo,
  onSent,
}: {
  one: CodedClass;
  teacher: Teacher;
  to: string;
  start: string;
  onTo: (student: string) => void;
  onSent: () => Promise<void>;
}) {
  const id = useId();
  const [body, setBody] = useState(start);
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
            if (!words || words === start.trim()) throw new AccountError("Thầy cô viết vài dòng trước khi gửi nhé.");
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
        <select id={`${id}-to`} className="ui-select" value={reader?.id ?? ""} onChange={(e) => onTo(e.target.value)}>
          <option value="">
            Cả lớp {one.name} ({count} em)
          </option>
          {[...one.students].sort(byName).map((s) => (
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
        placeholder={reader ? "Chào em,\nBài hôm nay em viết gọn và rõ ý." : "Chào các em,\nTuần này cả lớp làm 20 phút mỗi tối nhé."}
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
      <p className="ui-small">
        {count === 0 ? "Chưa có em nào trong lớp này. Thầy cô đưa mã lớp cho các em trước." : "Thư tự mở trên màn hình của em, có tên thầy cô ở cuối."}
      </p>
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
