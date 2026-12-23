import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { LogOut, Plus } from "lucide-react";
import { readClass } from "../research/classSummary";
import { CLASS_SCAN_PATH } from "../research/paths";
import { dm, weekday } from "../research/labels";
import { dayInVietnam } from "../research/nextStep";
import { Fold } from "../ui/Fold";
import SmallArt from "../ui/scene/SmallArt";
import { addClass, changePassword, dropClass, freshenAccount, renameClass, saveProfile } from "./account";
import { PasswordField, TextField } from "./Fields";
import { CLASS_PARAM, NO_CLASS } from "./openClass";
import { gatherDropped } from "./owners";
import TeacherRoom from "./TeacherRoom";
import { LIMITS, type SchoolClass, type Teacher } from "./teacher";
import { useSend } from "./useSend";

/** The date as it stands in the corner of a Vietnamese blackboard. */
function boardDate(now: number) {
  const day = dayInVietnam(now);
  return `${weekday(day)}, ${dm(day)}`;
}
const resultsOf = (id: string) => `${CLASS_SCAN_PATH}?${CLASS_PARAM}=${id}`;

/** The desk of a teacher who is signed in: one register for every class. */
export default function TeacherHome({ teacher, onSignOut }: { teacher: Teacher; onSignOut: () => Promise<void> }) {
  const [moved, setMoved] = useState(0);
  const { classes } = teacher;
  useEffect(() => void freshenAccount(), []);
  useEffect(() => {
    if (gatherDropped(teacher)) setMoved((n) => n + 1);
  }, [teacher]);
  // What this computer has read so far, class by class.
  const held = useMemo(
    () => ({ of: classes.map((one) => readClass(localStorage, one.id).length), loose: readClass().length, moved }),
    [classes, moved],
  );
  const total = held.of.reduce((sum, n) => sum + n, 0) + held.loose;
  const leaving = useSend();
  return (
    <>
      <TeacherRoom
        name={teacher.name}
        school={teacher.school}
        board={
          <>
            <div className="tc-hello">
              <h1 className="ui-h1" tabIndex={-1}>
                Xin chào, <span>{teacher.name || "thầy cô"}</span>
              </h1>
              <p className="ui-lead">
                {classes.length
                  ? "Chọn một lớp để quét mã của các em và đọc kết quả."
                  : "Thêm lớp đầu tiên: mỗi lớp có một quyển sổ riêng để nhận kết quả."}
              </p>
            </div>
            <dl className="tc-corner">
              <div>
                <dt className="ui-sr">Hôm nay</dt>
                <dd>{boardDate(Date.now())}</dd>
              </div>
              <div>
                <dt>Số lớp</dt>
                <dd>{classes.length}</dd>
              </div>
              <div>
                <dt>Đã nhận</dt>
                <dd>{total} em</dd>
              </div>
            </dl>
          </>
        }
      >
        <div className="tc-shelf">
          <h2 className="ui-sr">Các lớp của thầy cô</h2>
          <ul>
            {classes.map((one, i) => (
              <li key={one.id} style={{ "--i": i } as CSSProperties}>
                <Register one={one} count={held.of[i]} cover={i % 4} />
              </li>
            ))}
            {held.loose > 0 && (
              <li style={{ "--i": classes.length } as CSSProperties}>
                <Link className="tc-loose" to={resultsOf(NO_CLASS)}>
                  <strong>{held.loose} em</strong>
                  <span>chưa xếp lớp</span>
                </Link>
              </li>
            )}
            {classes.length < LIMITS.classes && (
              <li>
                <NewClass first={classes.length === 0} />
              </li>
            )}
          </ul>
        </div>
      </TeacherRoom>

      <section className="tc-mine" aria-labelledby="tc-mine">
        <h2 id="tc-mine" className="ui-h2">
          Tài khoản
        </h2>
        <div className="ui-folds">
          <Fold
            icon={<SmallArt id="badge" />}
            title="Tên và trường"
            note={teacher.name ? [teacher.name, teacher.school].filter(Boolean).join(", ") : "Chưa điền tên"}
            open={!teacher.name}
          >
            <Profile teacher={teacher} />
          </Fold>
          {classes.length > 0 && (
            <Fold icon={<SmallArt id="stack" />} title="Sửa danh sách lớp" note="Đổi tên lớp, bỏ lớp không dạy nữa">
              <ul className="tc-edit">
                {classes.map((one) => (
                  <li key={one.id}>
                    <EditClass one={one} />
                  </li>
                ))}
              </ul>
              <p className="ui-small">Bỏ một lớp không xóa kết quả: các em trong lớp chuyển sang “chưa xếp lớp” trên máy này.</p>
            </Fold>
          )}
          <Fold icon={<SmallArt id="locked" />} title="Đổi mật khẩu" note="Cần mật khẩu đang dùng">
            <NewPassword email={teacher.email} />
          </Fold>
          <Fold icon={<SmallArt id="shield" />} title="Tài khoản này lưu gì?" note="Không có tên hay kết quả của học sinh">
            <ul className="ui-list">
              <li>Trên máy chủ: tên, trường, email và tên các lớp của thầy cô.</li>
              <li>Trên máy này: kết quả các em đã quét. Sang máy khác, danh sách lớp đi theo, còn kết quả thì không.</li>
              <li>Muốn xóa tài khoản, thầy cô báo người phụ trách trang.</li>
            </ul>
          </Fold>
        </div>
        <div className="tc-out">
          <p>
            Đang đăng nhập bằng <strong>{teacher.email}</strong>
          </p>
          <button type="button" className="ui-btn" data-kind="line" disabled={leaving.busy} onClick={() => void leaving.send(onSignOut)}>
            <LogOut size={18} aria-hidden="true" />
            Đăng xuất
          </button>
          {leaving.problem && (
            <p className="ui-alert" role="alert">
              {leaving.problem.message}
            </p>
          )}
        </div>
      </section>
    </>
  );
}

/** The register of one class, closed on the desk; it opens the results of that class. */
function Register({ one, count, cover }: { one: SchoolClass; count: number; cover: number }) {
  return (
    <Link className="tc-book" data-cover={cover} to={resultsOf(one.id)}>
      <span className="tc-label">
        <small>Lớp</small>
        <strong style={{ "--len": Math.max(one.name.length, 2) } as CSSProperties}>{one.name}</strong>
      </span>
      <span className="tc-held">{count ? `Đã nhận ${count} em` : "Chưa nhận em nào"}</span>
    </Link>
  );
}

function NewClass({ first }: { first: boolean }) {
  const [name, setName] = useState("");
  const { busy, problem, send, clear, at, hold } = useSend();
  return (
    <form
      noValidate
      className="tc-new"
      onSubmit={(e) => {
        e.preventDefault();
        void send(() => addClass(name)).then((added) => added && setName(""));
      }}
    >
      <TextField
        label={first ? "Tên lớp" : "Thêm lớp"}
        name="class"
        autoComplete="off"
        maxLength={LIMITS.className}
        placeholder="Ví dụ: 8A"
        value={name}
        problem={problem && !problem.field ? problem.message : at("class")}
        ref={hold("class")}
        onText={(text) => {
          setName(text);
          if (problem) clear();
        }}
      />
      <button type="submit" className="ui-btn" data-kind="gold" disabled={busy}>
        <Plus size={19} aria-hidden="true" />
        {busy ? "Đang thêm…" : first ? "Thêm lớp đầu tiên" : "Thêm"}
      </button>
    </form>
  );
}

function EditClass({ one }: { one: SchoolClass }) {
  const [name, setName] = useState(one.name);
  useEffect(() => setName(one.name), [one.name]);
  const { busy, problem, done, send, at, hold } = useSend();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void send(() => renameClass(one.id, name), "Đã đổi tên lớp.");
      }}
    >
      <TextField
        label={`Tên lớp ${one.name}`}
        autoComplete="off"
        maxLength={LIMITS.className}
        value={name}
        problem={problem && !problem.field ? problem.message : at("class")}
        ref={hold("class")}
        onText={setName}
      />
      <button type="submit" className="ui-btn" data-size="sm" disabled={busy || name.trim() === one.name}>
        Lưu tên
      </button>
      <button type="button" className="ui-btn" data-kind="line" data-size="sm" disabled={busy} onClick={() => void send(() => dropClass(one.id))}>
        Bỏ lớp {one.name}
      </button>
      <p className="tc-done" role="status">
        {done}
      </p>
    </form>
  );
}

function Profile({ teacher }: { teacher: Teacher }) {
  const [name, setName] = useState(teacher.name);
  const [school, setSchool] = useState(teacher.school);
  const { busy, problem, done, send, at, hold } = useSend();
  return (
    <form
      noValidate
      className="tc-form"
      onSubmit={(e) => {
        e.preventDefault();
        void send(() => saveProfile({ name, school }), "Đã lưu tên và trường.");
      }}
    >
      <TextField label="Họ và tên" autoComplete="name" maxLength={LIMITS.name} value={name} problem={at("name")} ref={hold("name")} onText={setName} />
      <TextField label="Trường" aside="không bắt buộc" autoComplete="organization" maxLength={LIMITS.school} value={school} onText={setSchool} />
      {problem && !problem.field && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
      <button type="submit" className="ui-btn" disabled={busy}>
        {busy ? "Đang lưu…" : "Lưu"}
      </button>
      <p className="tc-done" role="status">
        {done}
      </p>
    </form>
  );
}

function NewPassword({ email }: { email: string }) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const { busy, problem, done, send, at, hold } = useSend();
  return (
    <form
      noValidate
      className="tc-form"
      onSubmit={(e) => {
        e.preventDefault();
        void send(() => changePassword({ email, current, password }), "Đã đổi mật khẩu.").then((changed) => {
          if (!changed) return;
          setCurrent("");
          setPassword("");
        });
      }}
    >
      {/* Lets a password manager know whose password this is. */}
      <input type="text" hidden name="username" autoComplete="username" value={email} readOnly />
      <PasswordField label="Mật khẩu đang dùng" autoComplete="current-password" value={current} problem={at("current")} ref={hold("current")} onText={setCurrent} />
      <PasswordField
        label="Mật khẩu mới"
        autoComplete="new-password"
        hint="Ít nhất 8 ký tự."
        value={password}
        problem={at("password")}
        ref={hold("password")}
        onText={setPassword}
      />
      {problem && !problem.field && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
      <button type="submit" className="ui-btn" disabled={busy}>
        {busy ? "Đang đổi…" : "Đổi mật khẩu"}
      </button>
      <p className="tc-done" role="status">
        {done}
      </p>
    </form>
  );
}
