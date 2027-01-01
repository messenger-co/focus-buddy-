import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Images, LogOut, Mail, Plus } from "lucide-react";
import { readClass } from "../research/classSummary";
import { CLASS_SCAN_PATH } from "../research/paths";
import { dm, weekday } from "../research/labels";
import { dayInVietnam } from "../research/nextStep";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { Fold } from "../ui/Fold";
import SmallArt from "../ui/scene/SmallArt";
import { TextField } from "../account/Fields";
import NewPassword from "../account/NewPassword";
import { freshenAccount } from "../account/server";
import { useSend } from "../account/useSend";
import { addClass, saveProfile } from "./account";
import ClassRegister from "./ClassRegister";
import { CLASS_PARAM, NO_CLASS, openClassFor, readOpenClass, writeOpenClass } from "./openClass";
import { claimClass, gatherDropped } from "./owners";
import TeacherRoom from "./TeacherRoom";
import { LIMITS, PAGE_PARAM, PAGES, REGISTER_ID, type Page, type SchoolClass, type Teacher } from "./teacher";
import { useClasses } from "./useClasses";

/** The date as it stands in the corner of a Vietnamese blackboard. */
function boardDate(now: number) {
  const day = dayInVietnam(now);
  return `${weekday(day)}, ${dm(day)}`;
}

/** The desk of a teacher who is signed in: a register for every class, and under it the one that lies open. */
export default function TeacherHome({ teacher, onSignOut }: { teacher: Teacher; onSignOut: () => Promise<void> }) {
  const [moved, setMoved] = useState(0);
  const { classes } = teacher;
  const server = useClasses(teacher);
  const { hash } = useLocation();
  const [params, setParams] = useSearchParams();
  useEffect(() => void freshenAccount(), []);
  useEffect(() => {
    if (gatherDropped(teacher)) setMoved((n) => n + 1);
  }, [teacher]);
  // Results read on this computer that belong to no class.
  const loose = useMemo(() => readClass().length, [classes, moved]);

  // Which register is open is kept in the address, and remembered for the next visit and for the results page.
  const [kept] = useState(readOpenClass);
  const open = openClassFor(teacher, true, params.get(CLASS_PARAM), kept) ?? classes[0] ?? null;
  const asked = params.get(PAGE_PARAM);
  const page: Page = PAGES.find((one) => one === asked) ?? (hash === "#gui-thu" ? "thu" : "hoc-sinh");
  const { id = "", name = "" } = open ?? {};
  useEffect(() => {
    if (!id) return;
    claimClass(id, teacher.id);
    writeOpenClass({ id, name, teacher: teacher.id });
  }, [id, name, teacher.id]);

  const show = () => {
    const register = document.getElementById(REGISTER_ID);
    register?.focus({ preventScroll: true });
    register?.scrollIntoView?.({ block: "start", behavior: prefersLessMotion() ? "auto" : "smooth" });
  };
  const turn = (to: string, next: Page) => setParams({ [CLASS_PARAM]: to, [PAGE_PARAM]: next }, { replace: true, preventScrollReset: true });
  // A register that was picked, or has just been made, comes into view once it lies open.
  const coming = useRef("");
  const pick = (to: string, next: Page = "hoc-sinh") => {
    turn(to, next);
    if (to === id) show();
    else coming.current = to;
  };
  useEffect(() => {
    if (!id || coming.current !== id) return;
    coming.current = "";
    show();
  }, [id]);

  const known = (one: SchoolClass) => server.all?.find((c) => c.key === one.id);
  const students = server.all?.reduce((sum, c) => sum + c.students.length, 0);
  const fresh = server.all?.reduce((sum, c) => sum + (c.fresh ?? 0), 0) ?? 0;
  const newest = server.all?.find((c) => c.fresh);
  const photos = server.all?.some((c) => c.works !== undefined);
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
                  ? `Mở sổ một lớp để xem học sinh, ${photos ? "bài làm các em gửi, " : ""}viết thư và đọc kết quả.`
                  : "Thêm lớp đầu tiên ở dưới. Mỗi lớp có một mã để các em tự vào."}
              </p>
              {newest ? (
                <button type="button" className="ui-btn" data-kind="gold" onClick={() => pick(newest.key, "bai-lam")}>
                  <Images size={19} aria-hidden="true" />
                  Xem {fresh} bài làm mới
                </button>
              ) : (
                open && (
                  <button type="button" className="ui-btn" data-kind="gold" onClick={() => pick(id, "thu")}>
                    <Mail size={19} aria-hidden="true" />
                    Gửi thư cho lớp {name}
                  </button>
                )
              )}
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
              {students !== undefined && (
                <div>
                  <dt>Học sinh</dt>
                  <dd>{students} em</dd>
                </div>
              )}
            </dl>
          </>
        }
      >
        <div className="tc-shelf">
          <h2 className="ui-sr">Các lớp của thầy cô</h2>
          <ul>
            {classes.map((one, i) => {
              const there = known(one);
              return (
                <li key={one.id} style={{ "--i": i } as CSSProperties}>
                  <button type="button" className="tc-book" data-cover={i % 4} aria-pressed={one.id === id} onClick={() => pick(one.id)}>
                    <span className="tc-label">
                      <small>Lớp</small>
                      <strong style={{ "--len": Math.max(one.name.length, 2) } as CSSProperties}>{one.name}</strong>
                    </span>
                    <span className="tc-held">{!there ? "Mở sổ" : there.students.length ? `${there.students.length} em` : "Chưa có em nào"}</span>
                    {Boolean(there?.fresh) && <b className="tc-news">{there!.fresh} bài mới</b>}
                  </button>
                </li>
              );
            })}
            {loose > 0 && (
              <li style={{ "--i": classes.length } as CSSProperties}>
                <Link className="tc-loose" to={`${CLASS_SCAN_PATH}?${CLASS_PARAM}=${NO_CLASS}`}>
                  <strong>{loose} em</strong>
                  <span>chưa xếp lớp</span>
                </Link>
              </li>
            )}
            {classes.length < LIMITS.classes && (
              <li>
                <NewClass first={classes.length === 0} onAdded={pick} />
              </li>
            )}
          </ul>
        </div>
      </TeacherRoom>

      {open && <ClassRegister key={id} one={open} cover={classes.indexOf(open) % 4} teacher={teacher} classes={server} page={page} onPage={(next) => turn(id, next)} onClass={(to) => turn(to, page)} />}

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
          <Fold icon={<SmallArt id="locked" />} title="Đổi mật khẩu" note="Cần mật khẩu đang dùng">
            <NewPassword email={teacher.email} shown={teacher.email} role="teacher" />
          </Fold>
          <Fold icon={<SmallArt id="shield" />} title="Trang này lưu gì, ở đâu?" note="Trên máy chủ và trên máy này">
            <ul className="ui-list">
              <li>Trên máy chủ: tên, trường, email, tên các lớp, danh sách em đã nhập mã lớp, thư đã gửi và ảnh bài làm các em gửi. Thư tự xóa sau 90 ngày, ảnh sau 60 ngày.</li>
              <li>Chỉ thầy cô của lớp mở được ảnh. Thầy cô đừng đăng lại ảnh có tên hay chữ của các em khi chưa hỏi các em và phụ huynh.</li>
              <li>Khi thầy cô hoặc các em mở trang, người quản lý thấy ai đang xem trang nào. Máy chủ quên điều này sau 10 phút.</li>
              <li>Người quản lý thấy tên các lớp, tên học sinh có tài khoản, và xếp được học sinh vào lớp. Em nào được xếp thì nhận thông báo.</li>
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

function NewClass({ first, onAdded }: { first: boolean; onAdded: (id: string) => void }) {
  const [name, setName] = useState("");
  const { busy, problem, send, clear, at, hold } = useSend();
  return (
    <form
      noValidate
      className="tc-new"
      onSubmit={(e) => {
        e.preventDefault();
        void send(async () => onAdded((await addClass(name)).id)).then((added) => added && setName(""));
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

function Profile({ teacher }: { teacher: Teacher }) {
  const [name, setName] = useState(teacher.name);
  const [school, setSchool] = useState(teacher.school);
  const { busy, problem, done, send, at, hold } = useSend();
  return (
    <form
      noValidate
      className="ac-form"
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
      <p className="ac-done" role="status">
        {done}
      </p>
    </form>
  );
}
