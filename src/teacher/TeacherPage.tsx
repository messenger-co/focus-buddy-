import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CLASS_SCAN_PATH } from "../research/paths";
import PageLoading from "../ui/PageLoading";
import SmallArt, { type SmallArtId } from "../ui/scene/SmallArt";
import AccountForm, { AccountsClosed, type Draft } from "./AccountForm";
import { readGate } from "./account";
import type { Teacher } from "./teacher";
import TeacherHome from "./TeacherHome";
import TeacherRoom from "./TeacherRoom";
import "./teacher.css";

/** What an account is for, in the order a teacher would ask. */
const WHY: readonly [SmallArtId, string, string][] = [
  ["stack", "Mỗi lớp một quyển sổ", "Dạy bao nhiêu lớp, kết quả của từng lớp nằm riêng, không lẫn vào nhau."],
  ["device", "Danh sách lớp đi theo thầy cô", "Đăng nhập ở máy khác là thấy lại tên các lớp của mình."],
  ["shield", "Kết quả của các em không lên mạng", "Số liệu chỉ nằm trên máy đã quét, tài khoản không gửi đi đâu cả."],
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

/** The teachers' corner: a desk with a name plate, and on it either the sign-up sheet or the registers of the classes. */
export default function TeacherPage({ teacher, known, onSignOut }: { teacher: Teacher | null; known: boolean; onSignOut: () => Promise<void> }) {
  const [draft, setDraft] = useState<Draft>({ name: "", school: "" });
  const [closed, setClosed] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const signedIn = Boolean(teacher);

  // Before a teacher fills in a form for nothing: does the server take accounts just now?
  useEffect(() => {
    if (!known || signedIn) return;
    const asking = new AbortController();
    void readGate(asking.signal).then((gate) => {
      if (!asking.signal.aborted) setClosed(gate !== null && !gate.signIn);
    });
    return () => asking.abort();
  }, [known, signedIn]);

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
            name={draft.name}
            school={draft.school}
            board={
              <div className="tc-hello">
                <h1 className="ui-h1" tabIndex={-1}>
                  Góc thầy cô
                </h1>
                <p className="ui-lead">Tạo tài khoản để giữ riêng kết quả của từng lớp mình dạy.</p>
              </div>
            }
            form={closed ? <AccountsClosed /> : <AccountForm draft={draft} onDraft={setDraft} onClosed={() => setClosed(true)} />}
          >
            {!closed && <Pile />}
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
            {!closed && (
              <p className="tc-without">
                Chỉ dạy một lớp?{" "}
                <Link className="ui-link" to={CLASS_SCAN_PATH}>
                  Nhận kết quả không cần tài khoản
                  <ArrowRight size={17} className="ui-go" aria-hidden="true" />
                </Link>
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
