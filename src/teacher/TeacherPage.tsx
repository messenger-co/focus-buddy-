import { useEffect, useRef, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, LogIn } from "lucide-react";
import { AccountsClosed } from "../account/AccountForm";
import type { Student } from "../account/student";
import { CLASS_SCAN_PATH } from "../research/paths";
import PageLoading from "../ui/PageLoading";
import SmallArt, { type SmallArtId } from "../ui/scene/SmallArt";
import type { Teacher } from "./teacher";
import TeacherHome from "./TeacherHome";
import TeacherRoom from "./TeacherRoom";
import "./teacher.css";

/** What an account is for, in the order a teacher would ask. */
const WHY: readonly [SmallArtId, string, string][] = [
  ["stack", "Mỗi lớp một quyển sổ", "Chiếu mã lớp lên bảng, các em tự vào. Học sinh, bài làm, thư và kết quả của lớp nằm chung một chỗ."],
  ["paper", "Xem bài các em làm", "Sau 20 phút, em chụp trang giấy và gửi cho thầy cô. Chỉ thầy cô của lớp mở được ảnh."],
  ["envelope", "Gửi thư cho cả lớp", "Thư tự mở trên màn hình của các em, có tên thầy cô ở cuối."],
];

/** Registers still without a class on their label: what the account is for. */
const Pile = () => (
  <div className="tc-pile" aria-hidden="true">
    {[2, 1, 0].map((cover, i) => (
      <span key={cover} className="tc-book" data-cover={cover} style={{ "--i": i } as CSSProperties}>
        <span className="tc-label">
          <small>Lớp</small>
          <i />
        </span>
      </span>
    ))}
    <svg className="tc-pen" viewBox="0 0 190 22">
      <path d="M2 11 26 4v14Z" fill="#f1d2a4" />
      <path d="M2 11 10 8.7v4.6Z" fill="#c8301a" />
      <path d="M26 4h126v14H26Z" fill="#e2482d" />
      <path d="M26 4h126v5H26Z" fill="#ff8a6b" />
      <path d="M152 4h9v14h-9Z" fill="#ffd262" />
      <path d="M161 4h21a6 6 0 0 1 6 7 6 6 0 0 1-6 7h-21Z" fill="#a82713" />
    </svg>
  </div>
);

/** The teachers' corner: a desk with a name plate, and on it the registers of the classes, or how a teacher gets some. */
export default function TeacherPage({
  teacher,
  student,
  known,
  onSignIn,
  onSignOut,
}: {
  teacher: Teacher | null;
  /** A student who came here by an old link. */
  student: Student | null;
  known: boolean;
  /** To the start screen; null where the site has no server for accounts. */
  onSignIn: (() => void) | null;
  onSignOut: () => Promise<void>;
}) {
  const page = useRef<HTMLDivElement>(null);
  const signedIn = Boolean(teacher);

  // Signing in or out changes the whole page: start reading it at its name again.
  const before = useRef(signedIn);
  useEffect(() => {
    if (!known || before.current === signedIn) return;
    before.current = signedIn;
    page.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    page.current?.scrollIntoView?.({ block: "start" });
  }, [known, signedIn]);

  if (!known) return <PageLoading>Đang mở góc thầy cô…</PageLoading>;
  return (
    <div ref={page} className="ui-page tc" data-tone="trace">
      {teacher ? (
        <TeacherHome teacher={teacher} onSignOut={onSignOut} />
      ) : (
        <>
          <TeacherRoom
            name=""
            school=""
            board={
              <div className="tc-hello">
                <h1 className="ui-h1" tabIndex={-1}>
                  Góc thầy cô
                </h1>
                <p className="ui-lead">Mỗi lớp một quyển sổ: học sinh, bài làm, thư và kết quả.</p>
              </div>
            }
            form={
              student ? (
                <div className="tc-door">
                  <h2 className="ui-h3">Trang này dành cho thầy cô</h2>
                  <p>Em đang dùng tài khoản học sinh. Kết quả của em nằm ở trang Tiến trình.</p>
                  <Link className="ui-btn" data-kind="gold" to="/hanh-trinh">
                    Xem tiến trình của em
                    <ArrowRight size={18} className="ui-go" aria-hidden="true" />
                  </Link>
                </div>
              ) : onSignIn ? (
                <div className="tc-door">
                  <h2 className="ui-h3">Thầy cô đăng nhập để mở các lớp</h2>
                  <p>Tạo tài khoản chỉ cần email và mật khẩu.</p>
                  <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={onSignIn}>
                    <LogIn size={19} aria-hidden="true" />
                    Đăng nhập
                  </button>
                  <Link className="ui-link" to={CLASS_SCAN_PATH}>
                    Nhận kết quả của một lớp, không cần tài khoản
                    <ArrowRight size={17} className="ui-go" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <AccountsClosed />
              )
            }
          >
            <Pile />
          </TeacherRoom>
          <section className="tc-why" aria-labelledby="tc-why">
            <h2 id="tc-why" className="ui-h2">
              Có tài khoản thì được gì?
            </h2>
            <ul>
              {WHY.map(([art, title, text]) => (
                <li key={art}>
                  <SmallArt id={art} />
                  <div>
                    <h3 className="ui-h4">{title}</h3>
                    <p>{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
