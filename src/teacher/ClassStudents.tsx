import { useMemo, useState, type CSSProperties } from "react";
import { Images, Mail, Presentation, X } from "lucide-react";
import { useSend } from "../account/useSend";
import { removeStudent, type ClassMember, type CodedClass } from "../streak/server";
import CopyButton from "./CopyButton";
import { byName, invitation, matches, spaced } from "./names";

/** Short lists are read at a glance; longer ones can be searched. */
const LONG = 10;

/** Who is in the class, by given name, with the two things a teacher wants of a student: their work, and a word to them. */
export default function ClassStudents({
  one,
  onCode,
  onWorks,
  onWrite,
  onChanged,
}: {
  one: CodedClass;
  /** Puts the code on the wall. */
  onCode: () => void;
  onWorks: (student: string) => void;
  onWrite: (student: string) => void;
  onChanged: () => Promise<void>;
}) {
  const [typed, setTyped] = useState("");
  const sorted = useMemo(() => [...one.students].sort(byName), [one.students]);
  const shown = typed.trim() ? sorted.filter((s) => matches(s, typed)) : sorted;
  if (!sorted.length)
    return (
      <div className="cr-none">
        <h3 className="ui-h3">Đưa các em vào lớp</h3>
        <ol>
          <li>
            Chiếu mã <strong>{spaced(one.code)}</strong> lên bảng, hoặc đọc cho các em chép.
          </li>
          <li>Mỗi em đăng nhập rồi gõ mã vào ô “Nhập mã lớp” ở Trang chủ, một lần là đủ.</li>
          <li>Tên các em tự hiện ở đây. Thầy cô không cần tải lại trang.</li>
        </ol>
        <div className="ui-actions">
          <button type="button" className="ui-btn" data-kind="gold" onClick={onCode}>
            <Presentation size={19} aria-hidden="true" />
            Chiếu mã lên bảng
          </button>
          <CopyButton text={invitation(one)} label="Chép lời mời gửi nhóm lớp" />
        </div>
        <p className="ui-small">Từ em đầu tiên vào lớp, thầy cô xem trước được đáp án và mở được mọi cánh cửa bí mật.</p>
      </div>
    );
  return (
    <>
      {sorted.length > LONG && (
        <label className="ui-field cr-find">
          Tìm học sinh
          <input className="ui-input" type="search" autoComplete="off" placeholder="Tên hoặc tên đăng nhập" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </label>
      )}
      <ol className="cr-students">
        {shown.map((s, i) => (
          <li key={s.id} style={{ "--n": Math.min(i, 12) } as CSSProperties}>
            <Row one={one} student={s} place={sorted.indexOf(s) + 1} onWorks={onWorks} onWrite={onWrite} onChanged={onChanged} />
          </li>
        ))}
      </ol>
      {shown.length === 0 && <p className="ui-p">Không có em nào tên như vậy trong lớp {one.name}.</p>}
    </>
  );
}

function Row({
  one,
  student,
  place,
  onWorks,
  onWrite,
  onChanged,
}: {
  one: CodedClass;
  student: ClassMember;
  place: number;
  onWorks: (student: string) => void;
  onWrite: (student: string) => void;
  onChanged: () => Promise<void>;
}) {
  const [leaving, setLeaving] = useState(false);
  const { busy, problem, send } = useSend();
  const { id, name, username, works = 0 } = student;
  if (leaving)
    return (
      <div className="cr-sure" role="group" aria-label={`Đưa ${name} ra khỏi lớp?`}>
        <p>
          Đưa <strong>{name}</strong> ra khỏi lớp {one.name}? Em không nhận thư nữa{works > 0 && `, và ${works} ảnh em đã gửi bị xóa`}.
        </p>
        <button
          type="button"
          className="ui-btn"
          data-size="sm"
          disabled={busy}
          onClick={() =>
            void send(async () => {
              await removeStudent(one.id, id);
              await onChanged();
            })
          }
        >
          {busy ? "Đang bỏ…" : "Đưa ra khỏi lớp"}
        </button>
        <button type="button" className="ui-btn" data-kind="line" data-size="sm" disabled={busy} onClick={() => setLeaving(false)}>
          Thôi
        </button>
        {problem && (
          <p className="ui-alert" role="alert">
            {problem.message}
          </p>
        )}
      </div>
    );
  return (
    <>
      <span className="cr-place" aria-hidden="true">
        {place}
      </span>
      <span className="cr-who">
        <strong>{name}</strong>
        <small>{username}</small>
      </span>
      <span className="cr-do">
        {works > 0 && (
          <button type="button" className="ui-btn" data-kind="soft" data-size="sm" aria-label={`Xem ${works} bài làm của ${name}`} onClick={() => onWorks(id)}>
            <Images size={17} aria-hidden="true" />
            {works} bài
          </button>
        )}
        <button type="button" className="ui-btn" data-kind="line" data-size="sm" aria-label={`Viết thư cho ${name}`} onClick={() => onWrite(id)}>
          <Mail size={17} aria-hidden="true" />
          <span>Viết thư</span>
        </button>
        <button type="button" className="cr-out" aria-label={`Đưa ${name} ra khỏi lớp ${one.name}`} title="Đưa ra khỏi lớp" onClick={() => setLeaving(true)}>
          <X size={18} aria-hidden="true" />
        </button>
      </span>
    </>
  );
}
