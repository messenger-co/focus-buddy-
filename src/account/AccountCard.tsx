import { Link } from "react-router-dom";
import { LogIn, LogOut } from "lucide-react";
import { initialOf, TEACHER_PATH, type Teacher } from "../teacher/teacher";
import type { Student } from "./student";
import { useSend } from "./useSend";
import "./account.css";

/** Who is signed in, and the way out: on a school computer the next student is waiting. Nobody signed in: a guest. */
export default function AccountCard({
  student,
  teacher,
  onSignIn,
  onSignOut,
}: {
  student: Student | null;
  teacher: Teacher | null;
  onSignIn: () => void;
  onSignOut: () => Promise<void>;
}) {
  const { busy, problem, send } = useSend();
  const who = student ?? teacher;
  if (!who)
    return (
      <section className="ac-card" aria-label="Tài khoản">
        <b aria-hidden="true">
          <LogIn size={21} />
        </b>
        <div>
          <strong>Em đang là khách</strong>
          <span>Khách khác dùng máy này cũng thấy kết quả của em. Đăng nhập để giữ riêng và vào lớp của thầy cô.</span>
        </div>
        <button type="button" className="ui-btn" onClick={onSignIn}>
          Đăng nhập
        </button>
      </section>
    );
  return (
    <section className="ac-card" aria-label="Tài khoản">
      <b aria-hidden="true">{initialOf(who.name, student ? student.username : teacher!.email)}</b>
      <div>
        <strong>{who.name || "Thầy cô"}</strong>
        <span>
          {student ? (
            `Tên đăng nhập: ${student.username}`
          ) : (
            <>
              {teacher!.email} <Link className="ui-link is-inline" to={TEACHER_PATH}>Góc thầy cô</Link>
            </>
          )}
        </span>
      </div>
      <button type="button" className="ui-btn" data-kind="line" disabled={busy} onClick={() => void send(onSignOut)}>
        <LogOut size={18} aria-hidden="true" />
        {busy ? "Đang đăng xuất…" : "Đăng xuất"}
      </button>
      {problem && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
    </section>
  );
}
