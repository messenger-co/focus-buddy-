import { useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BatteryFull, BatteryLow, BatteryMedium, Shuffle, Wand2 } from "lucide-react";
import { prefersLessMotion } from "../../foundation/useHashTarget";
import type { FocusSession } from "../../state";
import { Fold } from "../../ui/Fold";
import { Segmented } from "../../ui/Segmented";
import GatherCanvas from "../../ui/gather/GatherCanvas";
import NightScene from "../../ui/scene/NightScene";
import SmallArt from "../../ui/scene/SmallArt";
import { GOLDEN_CURRENT_STEP_ID, type Flow } from "../flow";
import PaperScreen from "../PaperScreen";
import type { Energy, JournalSummary, Ranked, Reason } from "../select";
import SupportPanel from "../SupportPanel";
import type { Supports } from "../supports";
import { kindOf, SUBJECT_ORDER, SUBJECTS, TASK_TYPE_ORDER, TASK_TYPES, textOf, type Subject, type TaskType } from "../taskBank";
import TaskArt from "../TaskArt";
import TaskSheet from "./TaskSheet";

type SetFlow = (change: (old: Flow) => Flow) => void;

const GRADES = [
  { id: "all", label: "Tất cả" },
  ...[6, 7, 8, 9].map((g) => ({
    id: String(g),
    label: (
      <>
        <span className="ui-sr">{`Lớp ${g}`}</span>
        <span aria-hidden="true">{g}</span>
      </>
    ),
  })),
];

const ENERGIES: { id: Energy; label: ReactNode }[] = [
  { id: "low", label: <><BatteryLow size={19} aria-hidden="true" />Thấp</> },
  { id: "medium", label: <><BatteryMedium size={19} aria-hidden="true" />Vừa</> },
  { id: "high", label: <><BatteryFull size={19} aria-hidden="true" />Cao</> },
];

/** The school subjects, by the names the AI is given; the situations from life are no subject. */
const SCHOOL_SUBJECTS = SUBJECT_ORDER.filter((id) => id !== "tinh-huong").map((id) => SUBJECTS[id]);

export type Coach = {
  online: boolean;
  busy: boolean;
  note: string;
  /** Resolves true when the AI picked a task. */
  ask: () => Promise<boolean>;
};

/** The points behind a suggestion, in words: nothing about the choice is hidden. */
function Why({
  entry,
  level,
  title,
  count,
  best,
  basis,
}: {
  entry: Ranked;
  level: readonly Reason[];
  title: string;
  count: number;
  best: boolean;
  basis: ReactNode;
}) {
  const score = entry.score.toLocaleString("vi-VN");
  return (
    <details className="ui-why">
      <summary>{title}</summary>
      <p>App chấm điểm theo quy tắc có sẵn, không dùng AI. Bài hợp với em hôm nay được cộng điểm, bài kém hợp bị trừ.</p>
      <ul>
        {level.map((r) => (
          <li key={r.code}>{r.vi}</li>
        ))}
        {entry.reasons.map((r) => (
          <li key={r.code}>
            <b data-minus={r.points < 0 || undefined}>
              {r.points > 0 && "+"}
              {r.points.toLocaleString("vi-VN")}
            </b>
            {r.vi}
          </li>
        ))}
      </ul>
      <p>
        Tổng: <strong>{score} điểm</strong>
        {best ? `, cao nhất trong ${count} bài.` : "."}
      </p>
      <p className="gs-basis">{basis}</p>
    </details>
  );
}

/** The student names a subject and the AI picks among the six best-ranked tasks. */
function AskAi({ flow, setFlow, coach, onPicked }: { flow: Flow; setFlow: SetFlow; coach: Coach; onPicked: () => void }) {
  const chosen = flow.subject.trim().toLowerCase();
  return (
    <Fold
      icon={
        <SmallArt id="ai" />
      }
      title="Nhờ AI chọn bài theo môn em học"
      note={coach.online ? "AI chọn trong 6 bài hợp với em nhất." : "Cần có mạng. Không có mạng, app vẫn tự gợi ý được."}
    >
      <div className="gs-ai">
        <label className="ui-field">
          Hôm nay em học môn gì?
          <small>Không bắt buộc. Ghi rõ bài cũng được, ví dụ: Ngữ văn, bài Sang thu.</small>
          <input
            className="ui-input"
            maxLength={80}
            value={flow.subject}
            placeholder="Môn hoặc bài học"
            onChange={(e) => {
              const subject = e.target.value;
              setFlow((f) => ({ ...f, subject }));
            }}
          />
        </label>
        <div className="ui-pills" role="group" aria-label="Chọn nhanh môn học">
          {SCHOOL_SUBJECTS.map((name) => {
            const on = chosen === name.toLowerCase();
            return (
              <button key={name} type="button" aria-pressed={on} onClick={() => setFlow((f) => ({ ...f, subject: on ? "" : name }))}>
                {name}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="ui-btn"
          disabled={coach.busy || !coach.online}
          onClick={() => void coach.ask().then((picked) => picked && onPicked())}
        >
          <Wand2 size={19} aria-hidden="true" />
          {coach.busy ? "AI đang chọn…" : "Nhờ AI chọn bài"}
        </button>
        {coach.note && (
          <p className="ui-alert" role="status">
            {coach.note}
          </p>
        )}
        <details className="ui-why">
          <summary>AI nhận những gì?</summary>
          <p>
            Chỉ lớp, mức năng lượng, tên hai tiêu chí Popcorn Brain thấp nhất, thống kê ẩn danh từ Nhật ký 7 ngày (nếu đã
            đồng ý tham gia), dạng nhiệm vụ gần đây, môn học em ghi (đã ẩn số điện thoại, email) và 6 nhiệm vụ ứng viên.
            Không gửi mã tham gia, biệt danh hay ghi chú cá nhân.
          </p>
        </details>
      </div>
    </Fold>
  );
}

const SOURCES = [
  { id: "all", label: "Tất cả" },
  { id: "approved", label: "Bài của đề tài" },
  { id: "practice", label: "Bài luyện thêm" },
] as const;
type Source = (typeof SOURCES)[number]["id"];
/** Rows of a group before the student asks for the rest: each one has a picture to draw. */
const FIRST_ROWS = 12;

/** Every task that fits, kept apart by whether the research team has approved it. */
function AllTasks({
  tasks,
  picked,
  open,
  onPick,
}: {
  tasks: readonly Ranked[];
  picked: string | undefined;
  open: boolean;
  onPick: (id: string) => void;
}) {
  const [source, setSource] = useState<Source>("all");
  const [type, setType] = useState<TaskType | "all">("all");
  const [subject, setSubject] = useState<Subject | "all">("all");
  const [whole, setWhole] = useState(false);
  const show = (next: TaskType | "all", of: Subject | "all" = "all") => {
    setType(next);
    setSubject(of);
    setWhole(false);
  };
  const shown = tasks.filter(
    (r) =>
      (source === "all" || r.task.reviewed === (source === "approved")) &&
      (type === "all" || r.task.type === type) &&
      (subject === "all" || r.task.subject === subject),
  );
  const groups = [
    { id: "approved", name: "Bài của đề tài, nhóm nghiên cứu đã duyệt", rows: shown.filter((r) => r.task.reviewed) },
    {
      id: "practice",
      name: "Bài luyện thêm của ứng dụng, nhóm nghiên cứu chưa duyệt",
      rows: shown.filter((r) => !r.task.reviewed),
    },
  ].filter((g) => g.rows.length > 0);
  const waiting = whole ? 0 : groups.reduce((sum, g) => sum + Math.max(0, g.rows.length - FIRST_ROWS), 0);
  return (
    <Fold
      icon={
        <SmallArt id="stack" />
      }
      title={`Xem tất cả ${tasks.length} bài`}
      note="Tự chọn theo dạng bài em thích."
      open={open}
    >
      <div className="gs-list">
        <Segmented label="Nguồn bài" value={source} options={SOURCES} onChange={setSource} />
        <div className="ui-pills" role="group" aria-label="Dạng bài">
          <button type="button" aria-pressed={type === "all"} onClick={() => show("all")}>
            Mọi dạng
          </button>
          {TASK_TYPE_ORDER.map((t) => (
            <button key={t} type="button" aria-pressed={type === t} onClick={() => show(t)}>
              {textOf(TASK_TYPES[t])}
            </button>
          ))}
        </div>
        {type === "hoc-thuat" && (
          <div className="ui-pills" role="group" aria-label="Môn học">
            {(["all", ...SUBJECT_ORDER] as const).map((id) => (
              <button key={id} type="button" aria-pressed={subject === id} onClick={() => show("hoc-thuat", id)}>
                {id === "all" ? "Mọi môn" : SUBJECTS[id]}
              </button>
            ))}
          </div>
        )}
        {groups.map((g) => (
          <section key={g.id} aria-label={g.name}>
            <h3 className="ui-h4">{g.name}</h3>
            <ul>
              {(whole ? g.rows : g.rows.slice(0, FIRST_ROWS)).map(({ task }) => (
                <li key={task.id}>
                  <button
                    type="button"
                    className="gf-option-btn"
                    aria-pressed={task.id === picked}
                    onClick={() => onPick(task.id)}
                  >
                    <TaskArt id={task.id} />
                    <span>
                      <strong>{textOf(task.title)}</strong>
                      <small>
                        {kindOf(task)}, độ khó {task.difficulty} trên 3
                      </small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {waiting > 0 && (
          <button type="button" className="ui-btn" data-kind="line" onClick={() => setWhole(true)}>
            Xem thêm {waiting} bài
          </button>
        )}
        {groups.length === 0 && <p className="ui-p">Không có bài nào khớp bộ lọc này.</p>}
      </div>
    </Fold>
  );
}

/** Step 1: two quick answers, one sheet of paper with a task on it, one button. */
export default function ChooseStep({
  flow,
  setFlow,
  ranked,
  entry,
  level,
  recommendedId,
  suggestionOpen,
  scoreDate,
  drafted,
  journal,
  coach,
  week,
  started,
  supports,
  sessions,
  now,
  onChoose,
}: {
  flow: Flow;
  setFlow: SetFlow;
  ranked: readonly Ranked[];
  /** The task on the sheet; none while the student is to pick without a suggestion. */
  entry: Ranked | undefined;
  level: readonly Reason[];
  recommendedId: string | undefined;
  suggestionOpen: boolean;
  /** Day of the last saved self-assessment. */
  scoreDate: string | undefined;
  /** An unfinished self-assessment is being used instead. */
  drafted: boolean;
  journal: JournalSummary | null;
  coach: Coach;
  week: number;
  started: boolean;
  supports: Supports;
  sessions: readonly FocusSession[];
  now: number;
  onChoose: (id: string) => void;
}) {
  const desk = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const ai = flow.ai && entry?.task.id === flow.ai.taskId ? flow.ai : null;
  const suggested = Boolean(suggestionOpen && entry && entry.task.id === recommendedId);

  // Without a suggestion the tasks stand in a neutral order, not by rule score.
  const tasks = useMemo(
    () =>
      suggestionOpen
        ? ranked
        : [...ranked].sort(
            (a, b) =>
              TASK_TYPE_ORDER.indexOf(a.task.type) - TASK_TYPE_ORDER.indexOf(b.task.type) ||
              textOf(a.task.title).localeCompare(textOf(b.task.title), "vi"),
          ),
    [ranked, suggestionOpen],
  );

  const go = (target: HTMLElement | null) =>
    target?.scrollIntoView?.({ behavior: prefersLessMotion() ? "auto" : "smooth", block: "start" });
  const showSheet = () => {
    go(desk.current);
    window.requestAnimationFrame(() => document.getElementById("gf-pick-title")?.focus({ preventScroll: true }));
  };
  const another = () => {
    if (!entry) return;
    const at = tasks.findIndex((r) => r.task.id === entry.task.id);
    onChoose(tasks[(at + 1) % tasks.length].task.id);
  };

  const basis = (
    <>
      {scoreDate
        ? `Có dùng điểm em tự chấm Popcorn Brain ngày ${scoreDate}.`
        : drafted
          ? "Có dùng bản nháp tự chấm Popcorn Brain của em."
          : "Em chưa tự chấm Popcorn Brain, nên app chỉ dựa vào lớp và năng lượng em chọn."}{" "}
      {journal && journal.entries > 0 && (
        <span>{`Nhật ký 7 ngày: ${journal.entries} lượt, ${journal.entertainmentShare}% giải trí.`} </span>
      )}
      <Link className="ui-link" to="/nghien-cuu">
        Cập nhật hồ sơ
      </Link>
    </>
  );

  return (
    <>
      <section className="gs-step" id={GOLDEN_CURRENT_STEP_ID} aria-labelledby="gf-choose">
        <div className="gs-intro">
          <h2 id="gf-choose" className="ui-h2" tabIndex={-1}>
            Bước 1: Nhận nhiệm vụ
          </h2>
          <p className="ui-lead">
            {suggestionOpen
              ? "App đã tìm sẵn một bài vừa sức để em làm trên giấy. Đổi lớp hoặc năng lượng thì app tìm lại."
              : "Chọn một bài để em làm trên giấy trong 20 phút."}
          </p>
        </div>

        <div className="gs-desk" data-ground="night" data-panel="" ref={desk}>
          <NightScene alive />
          <GatherCanvas gathered={near} count={30} seed={51} alive />
          {entry ? (
            <TaskSheet
              task={entry.task}
              from={suggested ? (ai ? "AI gợi ý" : "App gợi ý") : "Em tự chọn"}
              onPull={another}
            >
              {ai && (
                <div className="gs-ai-says">
                  <p>{ai.reason}</p>
                  {ai.tip && <p>Mẹo: {ai.tip}</p>}
                  <small>Do AI viết, có thể chưa đúng.</small>
                </div>
              )}
              <div className="ui-actions gs-take" data-buddy-avoid="">
                <button
                  type="button"
                  className="ui-btn"
                  data-kind="gold"
                  data-size="lg"
                  onPointerEnter={() => setNear(true)}
                  onPointerLeave={() => setNear(false)}
                  onClick={() => setFlow((f) => ({ ...f, taskId: entry.task.id, stage: "prepare" }))}
                >
                  Chọn bài này
                  <ArrowRight size={20} className="ui-go" aria-hidden="true" />
                </button>
                <button type="button" className="ui-btn" data-kind="line" onClick={another}>
                  <Shuffle size={18} aria-hidden="true" />
                  Đổi bài khác
                </button>
              </div>
              <p className="gs-source">{entry.task.reviewed ? "Bài của đề tài." : "Bài luyện thêm, nhóm nghiên cứu chưa duyệt."}</p>
              {suggestionOpen && (
                <Why
                  entry={entry}
                  level={level}
                  title={suggested && !ai ? "Vì sao là bài này?" : "Bài này hợp với em đến đâu?"}
                  count={ranked.length}
                  best={suggested && !ai}
                  basis={basis}
                />
              )}
            </TaskSheet>
          ) : (
            <div className="gs-own" data-gather-clear="">
              <h3 className="ui-h3">Tuần này em tự chọn bài.</h3>
              <p className="ui-p">Em đã quen rồi, nên app không gợi ý trước nữa. Bài trong danh sách xếp theo dạng, không theo điểm.</p>
              <div className="ui-actions">
                <button type="button" className="ui-btn" data-kind="gold" onClick={() => go(list.current)}>
                  Xem danh sách bài
                </button>
                <button
                  type="button"
                  className="ui-btn"
                  data-kind="line"
                  onClick={() => setFlow((f) => ({ ...f, suggestionShown: true }))}
                >
                  Xem gợi ý của app
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="gs-ask">
          <div className="gs-q">
            <span className="ui-h4">Em học lớp mấy?</span>
            <Segmented
              label="Khối lớp"
              value={flow.grade === null ? "all" : String(flow.grade)}
              options={GRADES}
              onChange={(id) => setFlow((f) => ({ ...f, grade: id === "all" ? null : Number(id), taskId: null, ai: null }))}
            />
          </div>
          <div className="gs-q">
            <span className="ui-h4">Năng lượng của em lúc này?</span>
            <Segmented
              label="Năng lượng lúc này"
              value={flow.energy}
              options={ENERGIES}
              onChange={(energy) => setFlow((f) => ({ ...f, energy, taskId: null, ai: null }))}
            />
          </div>
        </div>
      </section>

      <div className="ui-folds gs-more" data-tone="golden" ref={list}>
        <AllTasks
          tasks={tasks}
          picked={entry?.task.id}
          open={!suggestionOpen}
          onPick={(id) => {
            onChoose(id);
            showSheet();
          }}
        />
        {suggestionOpen && <AskAi flow={flow} setFlow={setFlow} coach={coach} onPicked={showSheet} />}
        <SupportPanel
          week={week}
          started={started}
          supports={supports}
          overrides={flow.supportOverrides}
          onChange={(supportOverrides) => setFlow((f) => ({ ...f, supportOverrides }))}
        />
        <PaperScreen sessions={sessions} now={now} />
      </div>
    </>
  );
}
