import { useState, type CSSProperties, type RefObject } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  PenLine,
  Shuffle,
  Sparkles,
} from "lucide-react";
import { tr } from "../foundation/language";
import {
  TASK_BANK,
  TASK_TYPE_ORDER,
  TASK_TYPES,
  textOf,
  type FocusTask,
} from "../golden/taskBank";
import { TASK_IDENTITIES, TaskCategoryIllustration } from "../golden/TaskVisual";
import {
  filterMissions,
  lockCuratedMission,
  lockCustomMission,
  MIN_CUSTOM_MISSION_LENGTH,
  normalizeCustomMission,
  pickNextMission,
  type LockedMission,
  type MissionCategory,
} from "./missionGate";

const CUSTOM_SUBJECTS: readonly { label: string; starter: string }[] = [
  { label: "Ngữ văn", starter: "Đọc kỹ bài đang học và ghi 3 ý chính ra vở" },
  { label: "Toán", starter: "Tự giải 3 bài tập trong SGK không xem lời giải mẫu" },
  { label: "Tiếng Anh", starter: "Viết 10 từ mới vào vở và tự đặt 5 câu ví dụ" },
  { label: "Khoa học tự nhiên", starter: "Vẽ sơ đồ tóm tắt bài học hôm nay ra giấy A4" },
  { label: "Lịch sử & Địa lí", starter: "Lập trục thời gian hoặc bảng so sánh 2 sự kiện trên giấy" },
];

function DifficultyBars({ level }: { level: 1 | 2 | 3 }) {
  const label =
    level === 1
      ? tr("Nhẹ nhàng", "Gentle")
      : level === 2
        ? tr("Vừa sức", "Balanced")
        : tr("Thử thách", "Challenge");
  return (
    <span className="f3-diff" aria-label={`${tr("Độ khó", "Difficulty")} ${level}/3 · ${label}`}>
      <span className="f3-diff-bars" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <i key={n} className={n <= level ? "filled" : ""} />
        ))}
      </span>
      <span>{label}</span>
    </span>
  );
}

export default function MissionSelector({
  selected,
  onSelect,
  onLaunch,
  busy = false,
  highlight,
  deckRef,
}: {
  selected: LockedMission | null;
  onSelect: (mission: LockedMission) => void;
  onLaunch?: () => void;
  busy?: boolean;
  highlight?: boolean;
  deckRef?: RefObject<HTMLElement | null>;
}) {
  const [category, setCategory] = useState<MissionCategory>("recommended");
  const [customSubject, setCustomSubject] = useState("");
  const [customInput, setCustomInput] = useState(
    selected?.kind === "custom" ? selected.title : "",
  );
  const [customError, setCustomError] = useState("");

  const visibleTasks: FocusTask[] = filterMissions(category, TASK_BANK);
  const selectedId = selected?.kind === "curated" ? selected.task.id : null;

  const rollRandom = () => {
    const pool = category === "custom" || visibleTasks.length < 2 ? TASK_BANK : visibleTasks;
    const picked = pickNextMission(pool, selectedId);
    if (!picked) return;
    if (category === "custom") setCategory("recommended");
    onSelect(lockCuratedMission(picked));
  };

  const submitCustom = (rawText = customInput, subject = customSubject) => {
    const locked = lockCustomMission(rawText, subject);
    if (!locked) {
      setCustomError(
        tr(
          `Nhập ít nhất ${MIN_CUSTOM_MISSION_LENGTH} ký tự để khóa nhiệm vụ 20 phút.`,
          `Enter at least ${MIN_CUSTOM_MISSION_LENGTH} characters to lock your 20-minute mission.`,
        ),
      );
      return;
    }
    setCustomError("");
    onSelect(locked);
  };

  return (
    <section
      ref={deckRef}
      className={`card f3-mission-deck${highlight ? " is-prompted" : ""}${selected ? " is-locked" : ""}`}
      aria-labelledby="f3-mission-heading"
    >
      <div className="f3-mission-top">
        <div className="f3-mission-title-group">
          <span className="f3-step-eyebrow">
            {selected ? (
              <>
                <Check size={14} aria-hidden="true" />
                {tr("Bước 1 xong · Đã khóa nhiệm vụ", "Step 1 complete · Mission locked")}
              </>
            ) : (
              <>
                <Compass size={14} aria-hidden="true" />
                {tr("Bước 1 bắt buộc · Chọn nhiệm vụ trước khi bấm giờ", "Required Step 1 · Choose a mission before starting")}
              </>
            )}
          </span>
          <h2 id="f3-mission-heading">
            {tr("Hôm nay em sẽ hoàn thành nhiệm vụ nào trong 20 phút?", "Which mission will you finish in these 20 minutes?")}
          </h2>
        </div>

        <button
          type="button"
          className="f3-shuffle-btn"
          onClick={rollRandom}
        >
          <Shuffle size={15} aria-hidden="true" />
          <span>{tr("Chọn ngẫu nhiên", "Surprise me")}</span>
        </button>
      </div>

      {selected && onLaunch && (
        <div className="f3-mission-launch-bar" role="status">
          <div className="f3-mission-launch-info">
            <span className="f3-mission-launch-kicker">
              <Check size={14} aria-hidden="true" />
              {tr("Nhiệm vụ sẵn sàng", "Mission ready")}
            </span>
            <strong>{selected.title}</strong>
          </div>
          <button
            type="button"
            className="button primary f3-mission-launch-cta"
            disabled={busy}
            onClick={onLaunch}
          >
            <span>{tr("Bắt đầu 20 phút ngay", "Start 20 minutes now")}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      <div
        className="f3-mission-tabs"
        role="tablist"
        aria-label={tr("Chọn nhóm nhiệm vụ", "Choose mission category")}
      >
        <button
          type="button"
          role="tab"
          aria-selected={category === "recommended"}
          className={category === "recommended" ? "active" : ""}
          onClick={() => setCategory("recommended")}
        >
          <Sparkles size={14} aria-hidden="true" />
          <span>{tr("Đề xuất nhanh", "Quick picks")}</span>
        </button>
        {TASK_TYPE_ORDER.map((type) => (
          <button
            key={type}
            type="button"
            role="tab"
            aria-selected={category === type}
            className={category === type ? "active" : ""}
            onClick={() => setCategory(type)}
          >
            <span>{textOf(TASK_TYPES[type])}</span>
          </button>
        ))}
        <button
          type="button"
          role="tab"
          aria-selected={category === "custom"}
          className={category === "custom" ? "active" : ""}
          onClick={() => setCategory("custom")}
        >
          <PenLine size={14} aria-hidden="true" />
          <span>{tr("Tự đặt nhiệm vụ", "Write my own")}</span>
        </button>
      </div>

      {category === "custom" ? (
        <div className="f3-custom-mission">
          <p className="f3-custom-hint">
            {tr(
              "Chọn nhanh môn đang học hoặc tự ghi rõ 1 việc làm trên giấy/sách giáo khoa trong 20 phút:",
              "Pick a subject starter or write one clear paper/textbook task for 20 minutes:",
            )}
          </p>
          <div className="f3-subject-starters" role="group" aria-label={tr("Mẫu nhiệm vụ theo môn", "Subject mission starters")}>
            {CUSTOM_SUBJECTS.map((item) => {
              const activeChip = customSubject === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  className={activeChip ? "active" : ""}
                  aria-pressed={activeChip}
                  onClick={() => {
                    setCustomSubject(item.label);
                    const nextText = `${item.label}: ${item.starter}`;
                    setCustomInput(nextText);
                    setCustomError("");
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <form
            className="f3-custom-form"
            onSubmit={(e) => {
              e.preventDefault();
              submitCustom();
            }}
          >
            <label className="sr-only" htmlFor="f3-custom-mission-input">
              {tr("Nhiệm vụ 20 phút của em", "Your 20-minute mission")}
            </label>
            <input
              id="f3-custom-mission-input"
              type="text"
              maxLength={140}
              value={customInput}
              placeholder={tr(
                "VD: Đọc 2 trang Ngữ văn và gạch chân 5 từ khóa quan trọng ra vở",
                "e.g. Read 2 pages and write 3 main ideas in my notebook",
              )}
              onChange={(e) => {
                setCustomInput(e.target.value);
                if (customError) setCustomError("");
              }}
            />
            <button
              type="submit"
              className="button primary"
              disabled={normalizeCustomMission(customInput).length < MIN_CUSTOM_MISSION_LENGTH}
            >
              <Check size={15} aria-hidden="true" />
              <span>{tr("Khóa nhiệm vụ này", "Lock this mission")}</span>
            </button>
          </form>
          {customError && (
            <p className="form-error" role="status">
              {customError}
            </p>
          )}
        </div>
      ) : (
        <ul className="f3-mission-grid">
          {visibleTasks.map((task) => {
            const identity = TASK_IDENTITIES[task.type];
            const isSelected = selectedId === task.id;
            return (
              <li key={task.id}>
                <button
                  type="button"
                  className={`f3-mission-card${isSelected ? " selected" : ""}`}
                  aria-pressed={isSelected}
                  style={
                    {
                      "--task-accent": identity.accent,
                      "--task-tint": identity.tint,
                    } as CSSProperties
                  }
                  onClick={() => onSelect(lockCuratedMission(task))}
                >
                  <div className="f3-mission-card-head">
                    <TaskCategoryIllustration type={task.type} compact />
                    <div className="f3-mission-card-meta">
                      <span className="f3-mission-cat">
                        {tr(identity.tagVi, identity.tagEn)}
                      </span>
                      <DifficultyBars level={task.difficulty} />
                    </div>
                  </div>
                  <strong className="f3-mission-card-title">{textOf(task.title)}</strong>
                  <p className="f3-mission-card-mat">
                    <BookOpen size={13} aria-hidden="true" />
                    <span>{textOf(task.materials)}</span>
                  </p>
                  <span className="f3-mission-card-cta">
                    {isSelected ? (
                      <>
                        <Check size={14} aria-hidden="true" />
                        {tr("Đã khóa nhiệm vụ", "Mission locked")}
                      </>
                    ) : (
                      <>
                        {tr("Nhận nhiệm vụ này", "Choose mission")}
                        <ArrowRight size={14} aria-hidden="true" />
                      </>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
