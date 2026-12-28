import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Download, Trash2, UserX } from "lucide-react";
import { decimal, locale } from "../foundation/language";
import { downloadText } from "../foundation/download";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { CLASS_PARAM, NO_CLASS, openClassFor, readOpenClass, writeOpenClass } from "../teacher/openClass";
import { claimClass, gatherDropped } from "../teacher/owners";
import { TEACHER_PATH, type SchoolClass, type Teacher } from "../teacher/teacher";
import { Fold } from "../ui/Fold";
import SmallArt, { type SmallArtId } from "../ui/scene/SmallArt";
import QrScanner from "./QrScanner";
import {
  addScan,
  classCSV,
  classTotals,
  moveClass,
  readClass,
  removeScan,
  saveClass,
  SUMMARY_PARAM,
  UNFILED,
  type ClassTotals,
  type ScannedStudent,
  type StudentSummary,
} from "./classSummary";
import { dm, spellMinutes } from "./labels";
import { dayInVietnam } from "./nextStep";
import { PaperTray, ScanStep } from "./ScanArt";
import { SURVEY_ANSWERS, SURVEY_ITEMS } from "./store";
import { ResultSheet } from "./SummaryQR";
import "./record.css";
import "./classScan.css";

type Status = { tone: "ok" | "warn"; text: string };

const num = (n: number | null, digits = 1) =>
  n === null ? "chưa có" : decimal(n, Number.isInteger(n) ? 0 : digits);
/** Same number of decimals down a table column. */
const fixed = (n: number | null, digits: number) => (n === null ? "chưa có" : decimal(n, digits));
const NOT_SAVED = " Trình duyệt không cho lưu: số liệu sẽ mất khi đóng trang, hãy tải tệp của lớp trước.";

/** "09:41, 22/12", in the teacher's own time. */
const scannedWhen = (iso: string) => {
  const at = new Date(iso);
  return `${at.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}, ${dm(dayInVietnam(at.getTime()))}`;
};

/** "8A" in the name of a file. */
const forFile = (name: string) =>
  name
    .toLocaleLowerCase("vi")
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * Teacher's device: scan each student's summary QR code and add it to the class totals. A teacher
 * who is signed in keeps every class apart; without an account there is one class.
 */
export default function ClassScanPage({ teacher = null, known = true }: { teacher?: Teacher | null; known?: boolean }) {
  const [params] = useSearchParams();
  const [kept, setKept] = useState(readOpenClass);
  const [moved, setMoved] = useState(0);
  const group = openClassFor(teacher, known, params.get(CLASS_PARAM), kept);
  const { id = null, name = "" } = group ?? {};
  useEffect(() => {
    if (!known || !teacher) return;
    if (gatherDropped(teacher)) setMoved((n) => n + 1);
    if (id) claimClass(id, teacher.id);
    const next = id ? { id, name, teacher: teacher.id } : null;
    writeOpenClass(next);
    setKept(next);
  }, [known, teacher, id, name]);
  return <ClassDesk key={`${id ?? UNFILED}:${moved}`} group={group} teacher={teacher} known={known} />;
}

function ClassDesk({ group, teacher, known }: { group: SchoolClass | null; teacher: Teacher | null; known: boolean }) {
  const classId = group?.id ?? UNFILED;
  const [list, setList] = useState<ScannedStudent[]>(() => readClass(localStorage, classId));
  const listRef = useRef(list);
  const [status, setStatus] = useState<Status | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  // The student whose code was read last, shown in plain sentences beside the scanner.
  const [latest, setLatest] = useState<StudentSummary | null>(null);
  const [read, setRead] = useState(0);
  // The student opened from the list further down.
  const [open, setOpen] = useState<string | null>(null);
  const totals = useMemo(() => classTotals(list), [list]);

  const commit = useCallback(
    (next: ScannedStudent[]) => {
      listRef.current = next;
      setList(next);
      return saveClass(next, localStorage, classId);
    },
    [classId],
  );

  const accept = useCallback(
    (text: string) => {
      const result = addScan(listRef.current, text);
      if (result.outcome === "invalid") {
        setStatus({ tone: "warn", text: "Mã này không phải bản tóm tắt Focus Buddy, nên không được cộng." });
        return;
      }
      if (result.outcome === "sample") {
        setStatus({ tone: "warn", text: "Đây là mã của bản xem thử, số liệu do nhóm đặt ra, nên không được cộng vào lớp." });
        return;
      }
      const { participant } = result;
      setLatest(result.list.find((s) => s.summary.participant === participant)?.summary ?? null);
      setRead((n) => n + 1);
      if (result.outcome === "same") {
        setStatus({ tone: "ok", text: `${participant} đã có trong lớp, số liệu không đổi.` });
        return;
      }
      const saved = commit(result.list);
      const done =
        result.outcome === "added"
          ? `Đã thêm ${participant}. Lớp có ${result.list.length} em.`
          : `Đã thay số liệu của ${participant} bằng bản mới hơn.`;
      setStatus({ tone: saved ? "ok" : "warn", text: done + (saved ? "" : NOT_SAVED) });
    },
    [commit],
  );

  // A teacher who scanned a student's code with the phone camera lands here with the summary
  // in the link: add it once, then drop it from the address so a reload does not repeat it.
  const [params, setParams] = useSearchParams();
  const linked = params.get(SUMMARY_PARAM);
  const [byLink] = useState(Boolean(linked));
  const handled = useRef<string | null>(null);
  // Which class it goes to is clear once the account has loaded; without a network that can take too long.
  const [waited, setWaited] = useState(false);
  const ready = known || Boolean(group) || waited;
  useEffect(() => {
    if (!linked || ready) return;
    const timer = window.setTimeout(() => setWaited(true), 4000);
    return () => window.clearTimeout(timer);
  }, [linked, ready]);
  useEffect(() => {
    if (!linked || !ready || handled.current === linked) return;
    handled.current = linked;
    accept(linked);
    setParams(
      (now) => {
        now.delete(SUMMARY_PARAM);
        return now;
      },
      { replace: true },
    );
  }, [linked, ready, accept, setParams]);

  const remove = (participant: string) => {
    const saved = commit(removeScan(listRef.current, participant));
    setOpen(null);
    setLatest((now) => (now?.participant === participant ? null : now));
    setStatus({ tone: saved ? "ok" : "warn", text: `Đã bỏ ${participant} khỏi lớp.` + (saved ? "" : NOT_SAVED) });
  };

  const clear = () => {
    commit([]);
    setConfirmClear(false);
    setOpen(null);
    setLatest(null);
    setStatus({ tone: "ok", text: "Đã xóa số liệu đã quét trên máy này." });
  };

  const download = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    setStatus(
      downloadText(`focus-buddy-lop-${group ? `${forFile(group.name) || group.id}-` : ""}${stamp}.csv`, classCSV(list), "text/csv;charset=utf-8")
        ? { tone: "ok", text: "Đã tạo tệp CSV của lớp." }
        : { tone: "warn", text: "Trình duyệt chưa hỗ trợ tải tệp." },
    );
  };

  // On a phone the sheet opens above the list, so bring it into view.
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) sheet.current?.scrollIntoView?.({ block: "nearest", behavior: prefersLessMotion() ? "auto" : "smooth" });
  }, [open]);

  const chosen = list.find((s) => s.summary.participant === open)?.summary;
  const said = (
    <p className="cs-status" data-tone={status?.tone} role="status">
      {status?.text}
    </p>
  );
  return (
    <div className="ui-page cs" data-tone="trace" data-no-reveal="">
      <header className="ui-head cs-head">
        <h1 className="ui-h1">{group ? `Kết quả lớp ${group.name}` : "Nhận kết quả của lớp"}</h1>
        <p className="ui-lead">
          Dành cho thầy cô. Quét mã trên máy của từng em, trang này viết kết quả thành lời và cộng vào số liệu cả lớp.
        </p>
        {teacher && teacher.classes.length > 0 ? (
          <div className="cs-pick">
            <label htmlFor="cs-pick">Đang nhận cho</label>
            <select
              id="cs-pick"
              className="ui-select"
              value={group?.id ?? NO_CLASS}
              onChange={(e) => setParams({ [CLASS_PARAM]: e.target.value }, { replace: true })}
            >
              {teacher.classes.map((one) => (
                <option key={one.id} value={one.id}>
                  Lớp {one.name}
                </option>
              ))}
              <option value={NO_CLASS}>Chưa xếp lớp</option>
            </select>
            <Link className="ui-link" to={TEACHER_PATH}>
              Về sổ lớp
            </Link>
          </div>
        ) : (
          known && (
            <p className="cs-many">
              Dạy nhiều lớp?{" "}
              <Link className="ui-link" to={TEACHER_PATH}>
                {teacher ? "Thêm tên các lớp" : "Thầy cô đăng nhập để giữ riêng từng lớp"}
                <ArrowRight size={17} className="ui-go" aria-hidden="true" />
              </Link>
            </p>
          )
        )}
      </header>

      <section className="cs-desk" data-ground="deep" data-link={(byLink && latest !== null) || undefined} aria-label="Quét mã">
        <QrScanner onText={accept} read={read} />
        <div className="cs-side">
          {latest ? (
            <div className="cs-got" key={`${latest.participant}-${read}`}>
              <ResultSheet summary={latest} level="h2" />
            </div>
          ) : (
            <>
              <h2 className="ui-h2">Ba bước cho mỗi em</h2>
              <ol className="cs-steps">
                <li>
                  <ScanStep step={1} />
                  <span>
                    Mỗi em mở “Nộp cho thầy cô” trên máy của mình để hiện mã QR.
                  </span>
                </li>
                <li>
                  <ScanStep step={2} />
                  <span>Thầy cô bật camera ở đây, hoặc quét bằng camera điện thoại hay Zalo.</span>
                </li>
                <li>
                  <ScanStep step={3} />
                  <span>Kết quả của em hiện ra bằng lời và được cộng vào lớp.</span>
                </li>
              </ol>
            </>
          )}
          {said}
        </div>
      </section>

      {list.length === 0 ? (
        <section className="cs-class" aria-labelledby="cs-none">
          <header className="ui-head">
            <h2 id="cs-none" className="ui-h2">
              Quét xong, thầy cô thấy gì?
            </h2>
            <p className="ui-lead">Chưa quét em nào. Số liệu của lớp hiện ở đây sau mã đầu tiên.</p>
          </header>
          <ul className="cs-words">
            {COMING.map(([art, line]) => (
              <li key={art}>
                <SmallArt id={art} />
                <p>{line}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          <section className="cs-class" aria-labelledby="cs-class">
            <div className="cs-top">
              <PaperTray count={list.length} fresh={read} />
              <h2 id="cs-class" className="ui-h2">
                {group ? `Lớp ${group.name}` : "Lớp"} đã có {list.length} em
              </h2>
            </div>
            {!group && teacher && teacher.classes.length > 0 && (
              <FileAway
                classes={teacher.classes}
                count={list.length}
                onPick={(to) => {
                  if (moveClass(UNFILED, to)) setParams({ [CLASS_PARAM]: to }, { replace: true });
                  else setStatus({ tone: "warn", text: "Chưa chuyển được: trình duyệt không cho lưu." });
                }}
              />
            )}
            <ClassWords totals={totals} />
            {totals.versions.length > 1 && (
              <p className="ui-note">
                Số liệu đến từ {totals.versions.length} phiên bản ứng dụng ({totals.versions.join(", ")}). Hãy tách theo phiên
                bản khi phân tích, cột intervention_version trong tệp CSV.
              </p>
            )}
            <div className="ui-folds">
              <IndexFold totals={totals} />
              <SurveyFold totals={totals} />
              <GoldenFold totals={totals} />
              <OtherFold totals={totals} />
            </div>
          </section>

          <section className="cs-each" aria-labelledby="cs-each">
            <div>
              <h2 id="cs-each" className="ui-h2">
                Kết quả từng em
              </h2>
              <p className="ui-p">Chạm vào mã của một em để đọc kết quả.</p>
              <ul className="cs-students">
                {[...list].reverse().map(({ summary, scannedAt }) => (
                  <li key={summary.participant}>
                    <button
                      type="button"
                      aria-pressed={open === summary.participant}
                      onClick={() => setOpen(open === summary.participant ? null : summary.participant)}
                    >
                      <strong>{summary.participant}</strong>
                      <small>Quét {scannedWhen(scannedAt)}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {chosen && (
              <div className="cs-open" key={chosen.participant} ref={sheet}>
                <ResultSheet summary={chosen} />
                <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => remove(chosen.participant)}>
                  <UserX size={18} aria-hidden="true" />
                  Bỏ {chosen.participant} khỏi lớp
                </button>
              </div>
            )}
          </section>

          <section className="cs-keep" aria-labelledby="cs-keep">
            <h2 id="cs-keep" className="ui-h2">
              Lưu số liệu của lớp
            </h2>
            <div>
              <p className="ui-p">
                Tệp CSV mở được bằng Excel hoặc Google Trang tính, mỗi em một dòng, chỉ có mã tham gia và con số.
              </p>
              <button type="button" className="ui-btn" onClick={download}>
                <Download size={19} aria-hidden="true" />
                Tải CSV của lớp
              </button>
              {confirmClear ? (
                <div className="cs-clear" role="group" aria-label="Xác nhận xóa">
                  <p className="ui-p">
                    Xóa {list.length} bản tóm tắt khỏi máy này? Dữ liệu trên máy của các em không bị ảnh hưởng.
                  </p>
                  <div className="ui-actions">
                    <button type="button" className="ui-btn" data-kind="line" onClick={() => setConfirmClear(false)}>
                      Giữ lại
                    </button>
                    <button type="button" className="ui-btn ui-erase" onClick={clear}>
                      Xóa trên máy này
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" className="ui-link" onClick={() => setConfirmClear(true)}>
                  <Trash2 size={18} aria-hidden="true" />
                  {group ? `Xóa số liệu lớp ${group.name} trên máy này` : "Xóa số liệu đã quét trên máy này"}
                </button>
              )}
            </div>
          </section>
        </>
      )}

      <Fold icon={<SmallArt id="teacher" />} title="Thầy cô cần biết" note="Phiếu đồng ý, quét lại và nơi lưu số liệu" className="cs-know">
        <ul className="ui-list">
          <li>Mã chỉ mở khi em đã xác nhận Phiếu đồng ý của cha mẹ (Phiếu IVd).</li>
          <li>Quét lại cùng một em sẽ thay số liệu cũ, không cộng hai lần.</li>
          <li>Số liệu chỉ nằm trên máy này, kể cả khi thầy cô đăng nhập. Không cần gửi tệp.</li>
          <li>Camera chỉ dùng để đọc mã, hình ảnh không được lưu.</li>
        </ul>
      </Fold>
      <p className="ui-small cs-foot">
        Số liệu do học sinh tự báo cáo và chỉ mô tả các em đã quét; đây chưa phải kết luận về hiệu quả của giải pháp.
      </p>
    </div>
  );
}

/** Results that were read before the classes had names: into which class do they belong? */
function FileAway({ classes, count, onPick }: { classes: readonly SchoolClass[]; count: number; onPick: (id: string) => void }) {
  const [to, setTo] = useState(classes[0].id);
  const chosen = classes.find((one) => one.id === to) ?? classes[0];
  return (
    <div className="ui-note cs-away">
      <p>{count} em này chưa thuộc lớp nào.</p>
      <select className="ui-select" aria-label="Chuyển vào lớp" value={chosen.id} onChange={(e) => setTo(e.target.value)}>
        {classes.map((one) => (
          <option key={one.id} value={one.id}>
            Lớp {one.name}
          </option>
        ))}
      </select>
      <button type="button" className="ui-btn" onClick={() => onPick(chosen.id)}>
        Chuyển vào lớp {chosen.name}
      </button>
    </div>
  );
}

/** Before the first code: what each of the four sentences below will tell. */
const COMING: [SmallArtId, string][] = [
  ["dial", "Lớp đã làm bao nhiêu phiên 20 phút, mỗi phiên xao nhãng mấy lần."],
  ["stars", "Số sao các em tự chấm lần đầu và lần gần nhất."],
  ["survey", "Bao nhiêu em đã làm khảo sát lần 1 và lần 2."],
  ["steps", "Các em dùng máy để học hay để giải trí nhiều hơn."],
];

/** The class in four sentences: what a teacher would say when asked how it went. */
function ClassWords({ totals }: { totals: ClassTotals }) {
  const g = totals.golden;
  const t = totals.index;
  const { pre, post } = totals.survey;
  const lines: [SmallArtId, ReactNode][] = [
    [
      "dial",
      g.sessions === 0 ? (
        <>Chưa em nào có phiên 20 phút.</>
      ) : (
        <>
          <strong>{g.students} em</strong> đã làm <strong>{g.sessions} phiên</strong> 20 phút. Mỗi phiên, các em ngồi trung bình{" "}
          <strong>{num(g.avgFocusedMinutes)} phút</strong> và ghi <strong>{num(g.avgDistractions)} lần</strong> xao nhãng.
        </>
      ),
    ],
    [
      "stars",
      t.pairedStudents > 0 ? (
        <>
          Điểm tự chấm trung bình từ <strong>{fixed(t.pairedBaselineMean, 2)} sao</strong> lần đầu đến{" "}
          <strong>{fixed(t.pairedLatestMean, 2)} sao</strong> lần gần nhất, tính trên {t.pairedStudents} em đã chấm từ hai lần.
        </>
      ) : t.baselineStudents > 0 ? (
        <>
          Điểm tự chấm lần đầu trung bình là <strong>{num(t.baselineMean, 2)} sao</strong>, của {t.baselineStudents} em. Chưa em
          nào chấm lần hai.
        </>
      ) : (
        <>Chưa em nào tự chấm 5 tiêu chí.</>
      ),
    ],
    [
      "survey",
      <>
        <strong>{pre.students} em</strong> đã làm khảo sát lần 1, <strong>{post.students} em</strong> đã làm lần 2.
      </>,
    ],
    [
      "steps",
      totals.journal.students === 0 ? (
        <>Chưa em nào ghi nhật ký 7 ngày.</>
      ) : (
        <>
          <strong>{totals.journal.students} em</strong> đã ghi nhật ký. Trong thời gian dùng máy, giải trí chiếm{" "}
          <strong>{totals.journal.share.entertainment}%</strong>, học tập <strong>{totals.journal.share.study}%</strong>.
        </>
      ),
    ],
  ];
  return (
    <ul className="cs-words">
      {lines.map(([art, line], i) => (
        <li key={i}>
          <SmallArt id={art} />
          <p>{line}</p>
        </li>
      ))}
    </ul>
  );
}

function Facts({ rows }: { rows: [string, ReactNode, string?][] }) {
  return (
    <dl className="ui-facts">
      {rows.map(([label, value, note]) => (
        <div key={label}>
          <dt>
            {label}
            {note && <small>{note}</small>}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function IndexFold({ totals }: { totals: ClassTotals }) {
  const t = totals.index;
  return (
    <Fold
      icon={<SmallArt id="stars" />}
      title="Bộ chỉ số Popcorn Brain"
      note={
        t.pairedStudents > 0
          ? `Lần đầu so với lần gần nhất, ${t.pairedStudents} em`
          : t.baselineStudents > 0
            ? `${t.baselineStudents} em mới chấm một lần`
            : "Chưa em nào tự chấm"
      }
    >
      {t.pairedStudents === 0 ? (
        <p className="ui-p">
          Chưa em nào có 2 lần đánh giá.
          {t.baselineStudents > 0 &&
            ` Chỉ số lần đầu trung bình của ${t.baselineStudents} em: ${num(t.baselineMean, 2)}.`}
        </p>
      ) : (
        <>
          <p className="ui-p">
            Trung bình điểm 1 đến 5 của {t.pairedStudents} em có ít nhất 2 lần đánh giá. Chỉ số là trung bình 5 tiêu chí.
          </p>
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th scope="col">Tiêu chí</th>
                  <th scope="col">Lần đầu</th>
                  <th scope="col">Gần nhất</th>
                </tr>
              </thead>
              <tbody>
                {t.criteria.map((c) => (
                  <tr key={c.id}>
                    <th scope="row">{c.name}</th>
                    <td>{fixed(c.baseline, 2)}</td>
                    <td>{fixed(c.latest, 2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Chỉ số Popcorn Brain</th>
                  <td>{fixed(t.pairedBaselineMean, 2)}</td>
                  <td>{fixed(t.pairedLatestMean, 2)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </Fold>
  );
}

function SurveyFold({ totals }: { totals: ClassTotals }) {
  const { pre, post, helpful } = totals.survey;
  if (pre.students + post.students === 0)
    return (
      <Fold icon={<SmallArt id="survey" />} title="Phiếu khảo sát" note="Chưa em nào làm">
        <p className="ui-p">Chưa em nào làm phiếu khảo sát.</p>
      </Fold>
    );
  const bar = (count: number, of: number) => (
    <td>
      {count}
      <i style={{ width: `${of ? (count / of) * 100 : 0}%` }} aria-hidden="true" />
    </td>
  );
  return (
    <Fold icon={<SmallArt id="survey" />} title="Phiếu khảo sát" note={`Lần 1: ${pre.students} em. Lần 2: ${post.students} em`}>
      <p className="ui-p">Số em chọn mỗi đáp án. Lần 1 trước tác động, lần 2 sau tác động.</p>
      {SURVEY_ITEMS.map((q) => (
        <table className="ui-table cs-bars" key={q.id}>
          <caption>{q.vi}</caption>
          <thead>
            <tr>
              <th scope="col">Đáp án</th>
              <th scope="col">
                Lần 1<small>{pre.students} em</small>
              </th>
              <th scope="col">
                Lần 2<small>{post.students} em</small>
              </th>
            </tr>
          </thead>
          <tbody>
            {SURVEY_ANSWERS.map((letter, i) => (
              <tr key={letter}>
                <th scope="row">{q.options[i]}</th>
                {bar(pre.counts[q.id][letter], pre.students)}
                {bar(post.counts[q.id][letter], post.students)}
              </tr>
            ))}
          </tbody>
        </table>
      ))}
      <Facts
        rows={[
          ["Điểm bài kiểm tra nhận thức, lần 1", num(pre.quizMean, 2), `Trung bình của ${pre.quizStudents} em`],
          ["Điểm bài kiểm tra nhận thức, lần 2", num(post.quizMean, 2), `Trung bình của ${post.quizStudents} em`],
          [
            "Chatbot giúp chia nhỏ nhiệm vụ",
            `Có ${helpful.yes}, không ${helpful.no}, chưa dùng ${helpful.unused}`,
          ],
        ]}
      />
    </Fold>
  );
}

function GoldenFold({ totals }: { totals: ClassTotals }) {
  const g = totals.golden;
  return (
    <Fold
      icon={<SmallArt id="dial" />}
      title="Phiên 20 phút tập trung vàng"
      note={g.sessions === 0 ? "Chưa có phiên nào" : `${g.sessions} phiên, trọn vẹn ${g.full} phiên`}
    >
      {g.sessions === 0 ? (
        <p className="ui-p">Chưa có phiên nào trong các bản đã quét.</p>
      ) : (
        <>
          <Facts
            rows={[
              ["Phiên trọn vẹn", `${g.full} trên ${g.sessions}`],
              ["Tự báo hoàn thành", `${num(g.completionRate)}%`],
              ["Phút tập trung mỗi phiên", num(g.avgFocusedMinutes)],
              ["Lần xao nhãng mỗi phiên", num(g.avgDistractions)],
              ["Tự đánh giá mức tập trung, từ 1 đến 5", num(g.avgRating)],
              ["Lần muốn cầm điện thoại mỗi phiên", num(g.avgUrges), `Trong ${g.urgeSessions} phiên có đếm`],
              ["Phiên gia đình được tính", g.familyBothDone],
            ]}
          />
          <div className="ui-table-wrap">
            <table className="ui-table">
              <caption>Theo tuần</caption>
              <thead>
                <tr>
                  <th scope="col">Tuần</th>
                  <th scope="col">Số em</th>
                  <th scope="col">Số phiên</th>
                  <th scope="col">Trọn vẹn</th>
                  <th scope="col">Phiên bị xao nhãng</th>
                  <th scope="col">
                    Muốn cầm máy<small>mỗi phiên</small>
                  </th>
                </tr>
              </thead>
              <tbody>
                {totals.weeks.map((w) => (
                  <tr key={w.week}>
                    <th scope="row">{w.week}</th>
                    <td>{w.students}</td>
                    <td>{w.sessions}</td>
                    <td>{w.full}</td>
                    <td>{w.distractionRate === null ? "chưa có" : `${fixed(w.distractionRate, 1)}%`}</td>
                    <td>{fixed(w.avgUrges, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <details className="ui-why">
            <summary>Cách tính</summary>
            <p>
              Phiên trọn vẹn: chạy đủ thời gian, không dừng sớm và không báo lần xao nhãng nào. Các số “mỗi phiên” lấy tổng của cả
              lớp chia cho số phiên, nên em làm nhiều phiên được tính nhiều hơn. Tuần 1 của mỗi em bắt đầu từ ngày em làm phiên đầu
              tiên.
            </p>
          </details>
        </>
      )}
    </Fold>
  );
}

function OtherFold({ totals }: { totals: ClassTotals }) {
  const j = totals.journal;
  const { detox, reading, family } = totals;
  return (
    <Fold icon={<SmallArt id="sessions" />} title="Nhật ký, Detox, đọc sâu và Ba nhà đồng hành" note={`${reading.entries} buổi đọc, ${family.pledge} bản cam kết đã ký`}>
      <Facts
        rows={[
          [
            "Nhật ký Dấu chân số 7 ngày",
            j.students === 0 ? "chưa có" : spellMinutes(j.total),
            j.students === 0
              ? undefined
              : `Của ${j.students} em: học tập ${j.share.study}%, liên lạc ${j.share.contact}%, giải trí ${j.share.entertainment}%`,
          ],
          ["Thử thách 24 giờ hoàn thành", `${detox.done} trên ${detox.recorded}`, `Của ${detox.students} em`],
          ["Phiếu đọc sâu", `${reading.entries} phiếu`, `${spellMinutes(reading.minutes)}, của ${reading.students} em`],
          ["Đã ký bản cam kết", `${family.pledge} em`],
          ["Đã ký nội quy gia đình", `${family.rules} em`],
          ["Dùng công cụ quản lý thời gian", `${family.tools} em`],
        ]}
      />
    </Fold>
  );
}
