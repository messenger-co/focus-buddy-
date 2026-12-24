import { useEffect, useRef, useState, type RefObject } from "react";
import { motion } from "motion/react";
import { Check, Shuffle } from "lucide-react";
import { motionAllowed } from "../foundation/motion";
import { SPRING_LAYOUT } from "../foundation/motionTokens";
import { TASK_BANK, TASK_TYPE_ORDER, TASK_TYPES, textOf, type FocusTask } from "../golden/taskBank";
import TaskArt from "../golden/TaskArt";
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
import { useSay } from "../foundation/reader";

const CUSTOM_SUBJECTS: readonly { label: string; starter: string }[] = [
  { label: "Ngữ văn", starter: "Đọc kỹ bài đang học và ghi 3 ý chính ra vở" },
  { label: "Toán", starter: "Tự giải 3 bài tập trong SGK không xem lời giải mẫu" },
  { label: "Tiếng Anh", starter: "Viết 10 từ mới vào vở và tự đặt 5 câu ví dụ" },
  { label: "Khoa học tự nhiên", starter: "Vẽ sơ đồ tóm tắt bài học hôm nay ra giấy A4" },
  { label: "Lịch sử & Địa lí", starter: "Lập trục thời gian hoặc bảng so sánh 2 sự kiện trên giấy" },
];

const LEVELS = { 1: "nhẹ nhàng", 2: "vừa sức", 3: "thử thách" } as const;

/** A random pick passes over this many cards, then stops on the one it chose. */
const HOPS = 6;
const HOP_MS = 95;

const CHIPS: readonly { id: MissionCategory; label: string }[] = [
  { id: "recommended", label: "Gợi ý" },
  ...TASK_TYPE_ORDER.map((id) => ({ id, label: textOf(TASK_TYPES[id]) })),
  { id: "custom", label: "Tự đặt" },
];

/** Step one of the 20 minutes: one task on paper, picked, drawn at random or written by the student. */
export default function MissionSelector({
  selected,
  onSelect,
  highlight,
  deckRef,
}: {
  selected: LockedMission | null;
  onSelect: (mission: LockedMission) => void;
  /** The student pressed start without a task: point here. */
  highlight?: boolean;
  deckRef?: RefObject<HTMLElement | null>;
}) {
  const say = useSay();
  const [category, setCategory] = useState<MissionCategory>("recommended");
  const [customSubject, setCustomSubject] = useState("");
  const [customInput, setCustomInput] = useState(selected?.kind === "custom" ? selected.title : "");
  const [customError, setCustomError] = useState("");
  /** The card the random pick is passing over right now. */
  const [passing, setPassing] = useState<string | null>(null);
  const timer = useRef(0);
  const strip = useRef<HTMLUListElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const visibleTasks: FocusTask[] = filterMissions(category, TASK_BANK);
  const selectedId = selected?.kind === "curated" ? selected.task.id : null;
  const shownId = passing ?? selectedId;

  const showCard = (id: string) => {
    const card = strip.current?.querySelector<HTMLElement>(`[data-task="${id}"]`);
    const box = strip.current;
    // Only the strip moves, never the page.
    if (card && box && box.scrollWidth > box.clientWidth)
      box.scrollTo({ left: card.offsetLeft - (box.clientWidth - card.offsetWidth) / 2, behavior: motionAllowed() ? "smooth" : "auto" });
  };

  const rollRandom = () => {
    window.clearTimeout(timer.current);
    const pool = category === "custom" || visibleTasks.length < 2 ? filterMissions("recommended", TASK_BANK) : visibleTasks;
    const picked = pickNextMission(pool, selectedId);
    if (!picked) return;
    if (pool !== visibleTasks) setCategory("recommended");
    const settle = () => {
      setPassing(null);
      onSelect(lockCuratedMission(picked));
      requestAnimationFrame(() => showCard(picked.id));
    };
    if (!motionAllowed() || pool.length < 3) return settle();
    const from = Math.max(0, pool.findIndex((t) => t.id === selectedId));
    const hop = (n: number) => {
      if (n >= HOPS) return settle();
      const id = pool[(from + n + 1) % pool.length].id;
      setPassing(id);
      showCard(id);
      timer.current = window.setTimeout(() => hop(n + 1), HOP_MS + n * 16);
    };
    hop(0);
  };

  const submitCustom = () => {
    const locked = lockCustomMission(customInput, customSubject);
    if (!locked) {
      setCustomError(say(`Viết ít nhất ${MIN_CUSTOM_MISSION_LENGTH} ký tự để biết em sẽ làm gì.`));
      return;
    }
    setCustomError("");
    onSelect(locked);
  };

  return (
    <section ref={deckRef} className="ms" data-prompted={highlight || undefined} aria-labelledby="ms-title">
      <div className="ms-head">
        <h2 id="ms-title" className="ui-h3">
          Chọn một việc
        </h2>
        <button type="button" className="ui-btn" data-kind="soft" data-size="sm" onClick={rollRandom}>
          <Shuffle size={17} aria-hidden="true" />
          {say("Chọn giúp em")}
        </button>
      </div>

      <div className="ui-pills ms-kinds" role="tablist" aria-label="Loại nhiệm vụ">
        {CHIPS.map((chip) => (
          <button
            key={chip.id}
            type="button"
            role="tab"
            aria-selected={category === chip.id}
            onClick={() => {
              setCategory(chip.id);
              if (strip.current) strip.current.scrollLeft = 0;
            }}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {category === "custom" ? (
        <form
          className="ms-custom"
          onSubmit={(e) => {
            e.preventDefault();
            submitCustom();
          }}
        >
          <label className="ui-field">
            {say("Việc em sẽ làm trong 20 phút")}
            <input
              className="ui-input"
              type="text"
              maxLength={140}
              value={customInput}
              placeholder="Ví dụ: đọc 2 trang Ngữ văn, ghi 5 từ khóa ra vở"
              onChange={(e) => {
                setCustomInput(e.target.value);
                if (customError) setCustomError("");
              }}
            />
          </label>
          <div className="ui-pills ms-subjects" role="group" aria-label="Mẫu theo môn">
            <span>Lấy mẫu theo môn</span>
            {CUSTOM_SUBJECTS.map((item) => (
              <button
                key={item.label}
                type="button"
                aria-pressed={customSubject === item.label}
                onClick={() => {
                  setCustomSubject(item.label);
                  setCustomInput(`${item.label}: ${item.starter}`);
                  setCustomError("");
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="submit"
            className="ui-btn"
            disabled={normalizeCustomMission(customInput).length < MIN_CUSTOM_MISSION_LENGTH}
          >
            <Check size={18} aria-hidden="true" />
            Chọn việc này
          </button>
          {customError && (
            <p className="ui-small" role="status">
              {customError}
            </p>
          )}
        </form>
      ) : (
        <motion.ul className="ms-cards" ref={strip} layoutScroll key={category}>
          {visibleTasks.map((task) => (
            <li key={task.id} data-task={task.id}>
              <button
                type="button"
                className="ms-card"
                aria-pressed={selectedId === task.id}
                data-on={shownId === task.id || undefined}
                onClick={() => {
                  window.clearTimeout(timer.current);
                  setPassing(null);
                  onSelect(lockCuratedMission(task));
                }}
              >
                {shownId === task.id && (
                  <motion.span layoutId="ms-pick" className="ms-pick" transition={SPRING_LAYOUT} aria-hidden="true" />
                )}
                <TaskArt id={task.id} />
                <span className="ms-words">
                  <strong>{say(textOf(task.title))}</strong>
                  <small>
                    {textOf(TASK_TYPES[task.type])}, {LEVELS[task.difficulty]}
                  </small>
                </span>
                <span className="ms-mark" aria-hidden="true">
                  <Check size={15} strokeWidth={3} />
                </span>
              </button>
            </li>
          ))}
        </motion.ul>
      )}
    </section>
  );
}
