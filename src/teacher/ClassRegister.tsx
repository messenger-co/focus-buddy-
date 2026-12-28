import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Images, LampDesk, Mail, PencilLine, Presentation, ScanLine, Users } from "lucide-react";
import { TextField } from "../account/Fields";
import { useSend } from "../account/useSend";
import { readClass } from "../research/classSummary";
import { CLASS_SCAN_PATH } from "../research/paths";
import { letterDay } from "../streak/letterDay";
import SmallArt from "../ui/scene/SmallArt";
import { dropClass, renameClass } from "./account";
import ClassLive, { useTogether } from "../together/ClassLive";
import ClassLetters from "./ClassLetters";
import ClassStudents from "./ClassStudents";
import ClassWorks from "./ClassWorks";
import CodeBoard from "./CodeBoard";
import CopyButton from "./CopyButton";
import { spaced } from "./names";
import { CLASS_PARAM } from "./openClass";
import { LIMITS, REGISTER_ID, type Page, type SchoolClass, type Teacher } from "./teacher";
import type { Classes } from "./useClasses";
import "./register.css";

const NAMES: Record<Page, { label: string; icon: ReactNode }> = {
  "hoc-sinh": { label: "Học sinh", icon: <Users size={19} aria-hidden="true" /> },
  "cung-ngoi": { label: "Cùng ngồi", icon: <LampDesk size={19} aria-hidden="true" /> },
  "bai-lam": { label: "Bài làm", icon: <Images size={19} aria-hidden="true" /> },
  thu: { label: "Thư", icon: <Mail size={19} aria-hidden="true" /> },
  "ket-qua": { label: "Kết quả", icon: <ScanLine size={19} aria-hidden="true" /> },
};
const ORDER = Object.keys(NAMES) as Page[];

/** The register of one class, open: its code on the cover, and behind the tabs everything a teacher does with the class. */
export default function ClassRegister({
  one,
  cover,
  teacher,
  classes,
  page,
  onPage,
  onClass,
}: {
  /** The class as the account knows it. */
  one: SchoolClass;
  cover: number;
  teacher: Teacher;
  classes: Classes;
  page: Page;
  onPage: (page: Page) => void;
  /** Opens the register of another class at the same page. */
  onClass: (id: string) => void;
}) {
  const [who, setWho] = useState("");
  const [to, setTo] = useState("");
  const [start, setStart] = useState("");
  const [wall, setWall] = useState(false);
  const [editing, setEditing] = useState(false);
  const { sent, problem, load } = classes;
  /** The same class as the server knows it, with its code and its students. */
  const coded = classes.all?.find((c) => c.key === one.id) ?? null;
  const write = (student: string, about = "") => {
    setTo(student);
    setStart(about ? `Về bài “${about}”:\n` : "");
    onPage("thu");
  };
  // A server without the photo part says nothing about photos, and then there is no such page.
  const plain = coded !== null && coded.works === undefined;
  const together = useTogether(coded?.id);
  const shown = (plain && page === "bai-lam") || (!together && page === "cung-ngoi") ? "hoc-sinh" : page;
  const count: Partial<Record<Page, number>> = { "hoc-sinh": coded?.students.length, "bai-lam": coded?.works };
  const fresh = coded?.fresh ?? 0;
  return (
    <section className="cr" id={REGISTER_ID} tabIndex={-1} data-cover={cover} aria-labelledby="cr-title" data-still="">
      <header className="cr-cover" data-ground="deep">
        <div className="cr-top">
          <h2 id="cr-title" className="ui-h2">
            Lớp {one.name}
          </h2>
          {coded && <Code code={coded.code} onWall={() => setWall(true)} />}
        </div>
        {editing && <Edit key={one.id} one={one} students={coded?.students.length ?? 0} works={coded?.works ?? 0} onDone={() => setEditing(false)} />}
        <div className="cr-tabs" role="tablist" aria-label={`Sổ lớp ${one.name}`}>
          {ORDER.filter((id) => (!plain || id !== "bai-lam") && (together || id !== "cung-ngoi")).map((id) => (
            <button key={id} type="button" role="tab" id={`cr-${id}`} aria-controls="cr-sheet" aria-selected={shown === id} onClick={() => onPage(id)}>
              {NAMES[id].icon}
              {Boolean(count[id]) && <small>{count[id]}</small>}
              <span>{NAMES[id].label}</span>
              {id === "bai-lam" && fresh > 0 && (
                <b>
                  {fresh}
                  <span className="ui-sr"> chưa xem</span>
                </b>
              )}
            </button>
          ))}
        </div>
        <div className="cr-more-do">
          {teacher.classes.length > 1 && (
            <label>
              <span className="ui-sr">Đổi sang lớp khác</span>
              <select className="ui-select" value={one.id} onChange={(e) => onClass(e.target.value)}>
                {teacher.classes.map((c) => {
                  const news = c.id !== one.id && classes.all?.find((there) => there.key === c.id)?.fresh;
                  return (
                    <option key={c.id} value={c.id}>
                      Lớp {c.name}
                      {news ? ` (${news} mới)` : ""}
                    </option>
                  );
                })}
              </select>
            </label>
          )}
          <button type="button" className="ui-btn" data-kind="line" data-size="sm" aria-expanded={editing} onClick={() => setEditing(!editing)}>
            <PencilLine size={17} aria-hidden="true" />
            Sửa lớp
          </button>
        </div>
      </header>
      <div className="cr-sheet" id="cr-sheet" role="tabpanel" aria-labelledby={`cr-${shown}`} key={shown}>
        {shown === "ket-qua" ? (
          <Results one={one} />
        ) : problem && !coded ? (
          <p className="ui-alert" role="alert">
            {problem}{" "}
            <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => void load()}>
              Thử lại
            </button>
          </p>
        ) : !coded ? (
          <p className="ui-p" role="status">
            Đang mở sổ lớp {one.name}…
          </p>
        ) : shown === "cung-ngoi" ? (
          <ClassLive key={coded.id} one={coded} />
        ) : shown === "bai-lam" ? (
          <ClassWorks key={who} one={coded} who={who} onWho={setWho} onWrite={write} onChanged={load} />
        ) : shown === "thu" ? (
          <ClassLetters one={coded} teacher={teacher} sent={sent} to={to} start={start} onTo={setTo} onChanged={load} />
        ) : (
          <ClassStudents
            one={coded}
            onCode={() => setWall(true)}
            onWorks={(student) => {
              setWho(student);
              onPage("bai-lam");
            }}
            onWrite={write}
            onChanged={load}
          />
        )}
      </div>
      {wall && coded && <CodeBoard one={coded} onChanged={load} close={() => setWall(false)} />}
    </section>
  );
}

function Code({ code, onWall }: { code: string; onWall: () => void }) {
  return (
    <div className="cr-code">
      <span>Mã lớp</span>
      <strong aria-label={[...code].join(" ")}>{spaced(code)}</strong>
      <CopyButton text={code} label="Chép mã" size="sm" />
      <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={onWall}>
        <Presentation size={17} aria-hidden="true" />
        Chiếu lên bảng
      </button>
    </div>
  );
}

/** Another name for the class, or the end of it. */
function Edit({ one, students, works, onDone }: { one: SchoolClass; students: number; works: number; onDone: () => void }) {
  const [name, setName] = useState(one.name);
  const [sure, setSure] = useState(false);
  const { busy, problem, send, at, hold } = useSend();
  return (
    <form
      noValidate
      className="cr-form"
      onSubmit={(e) => {
        e.preventDefault();
        void send(() => renameClass(one.id, name)).then((good) => good && onDone());
      }}
    >
      <TextField
        label="Tên lớp"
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
      <button type="button" className="ui-btn" data-kind="line" data-size="sm" disabled={busy} onClick={() => (sure ? void send(() => dropClass(one.id)) : setSure(true))}>
        {sure ? "Bấm lần nữa để bỏ lớp" : `Bỏ lớp ${one.name}`}
      </button>
      {sure && (
        <p role="status">
          Mã lớp đóng lại{students > 0 && `, ${students} em không nhận thư nữa`}
          {works > 0 && `, ${works} ảnh các em đã gửi không mở được nữa`}. Kết quả đã quét không mất: các em chuyển sang “chưa xếp lớp” trên máy này.
        </p>
      )}
    </form>
  );
}

/** What this computer has read from the students' codes. It lies here and not on the server, so it does not wait for one. */
function Results({ one }: { one: SchoolClass }) {
  const list = readClass(localStorage, one.id);
  const last = list.map((s) => s.scannedAt).sort().at(-1);
  return (
    <div className="cr-results">
      <SmallArt id={list.length ? "survey" : "stack"} />
      <div>
        <h3 className="ui-h3">{list.length ? `Đã nhận kết quả của ${list.length} em` : "Chưa nhận kết quả của em nào"}</h3>
        <p className="ui-p">
          {last
            ? `Lần quét gần nhất: ${letterDay(last)}. Kết quả nằm trên máy này, không gửi lên máy chủ.`
            : "Mỗi em mở mã QR trong Hồ sơ, thầy cô quét bằng camera. Trang viết kết quả thành lời và cộng vào số liệu cả lớp."}
        </p>
        <Link className="ui-btn" data-kind="gold" to={`${CLASS_SCAN_PATH}?${CLASS_PARAM}=${one.id}`}>
          <ScanLine size={19} aria-hidden="true" />
          {list.length ? "Xem kết quả và quét tiếp" : "Quét mã của các em"}
        </Link>
      </div>
    </div>
  );
}
