import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { motion } from "motion/react";
import { Check, Shuffle } from "lucide-react";
import { motionAllowed } from "../foundation/motion";
import { SPRING_LAYOUT } from "../foundation/motionTokens";
import {
  forEveryGrade,
  kindOf,
  SUBJECT_ORDER,
  SUBJECTS,
  TASK_BANK,
  TASK_TYPE_ORDER,
  TASK_TYPES,
  textOf,
  type FocusTask,
  type Subject,
} from "../golden/taskBank";
import TaskArt from "../golden/TaskArt";
import {
  curatedStarterMissions,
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
/** Cards of a kind that are laid out before the student asks for the rest. */
const FIRST = 8;
const NONE: ReadonlySet<string> = new Set();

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
  day = 0,
  done = NONE,
}: {
  selected: LockedMission | null;
  onSelect: (mission: LockedMission) => void;
  /** Today, counted in days: the six suggestions change with it. */
  day?: number;
  /** The missions this student has finished before. */
  done?: ReadonlySet<string>;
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
  const [subject, setSubject] = useState<Subject | "all">("all");
  const [whole, setWhole] = useState(false);
  const picked = selected?.kind === "curated" ? selected.task : null;
  /** A mission from elsewhere in the bank that stands before today's six: drawn at random, or brought along. */
  const [guest, setGuest] = useState<FocusTask | null>(picked);
  const timer = useRef(0);
  const strip = useRef<HTMLUListElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const starters = useMemo(() => curatedStarterMissions(TASK_BANK, day), [day]);
  const list = useMemo(() => {
    if (category !== "recommended") return filterMissions(category).filter((t) => subject === "all" || t.subject === subject);
    return guest && !starters.includes(guest) ? [guest, ...starters].slice(0, starters.length) : starters;
  }, [category, subject, guest, starters]);
  const selectedId = picked?.id ?? null;
  // A button for one or two more cards would take the room of the cards themselves.
  const cut = !whole && list.length > FIRST + 2 && list.findIndex((t) => t.id === selectedId) < FIRST;
  const visibleTasks: FocusTask[] = cut ? list.slice(0, FIRST) : list;
  const shownId = passing ?? selectedId;

  const show = (next: MissionCategory, of: Subject | "all" = "all") => {
    window.clearTimeout(timer.current);
    setPassing(null);
    setCategory(next);
    setSubject(of);
    setWhole(false);
    setGuest(picked);
    if (strip.current) strip.current.scrollLeft = 0;
  };

  const cardOf = (id: string) => strip.current?.querySelector<HTMLElement>(`[data-task="${id}"]`);
  const showCard = (id: string) => {
    const card = cardOf(id);
    const box = strip.current;
    // Only the strip moves, never the page.
    if (card && box && box.scrollWidth > box.clientWidth)
      box.scrollTo({ left: card.offsetLeft - (box.clientWidth - card.offsetWidth) / 2, behavior: motionAllowed() ? "smooth" : "auto" });
  };

  const showRest = () => {
    const next = list[FIRST].id;
    setWhole(true);
    requestAnimationFrame(() => {
      showCard(next);
      cardOf(next)?.querySelector("button")?.focus({ preventScroll: true });
    });
  };

  const rollRandom = () => {
    window.clearTimeout(timer.current);
    // From the first tab the whole bank is drawn from; the picker does not know the grade, so nothing for older ones.
    const open = category === "recommended" || category === "custom";
    const pool = (open ? TASK_BANK : list).filter(forEveryGrade);
    const next = pickNextMission(pool.length ? pool : list, selectedId, Math.random(), done);
    if (!next) return;
    if (category === "custom") show("recommended");
    const settle = () => {
      setPassing(null);
      if (open) setGuest(next);
      else if (!visibleTasks.includes(next)) setWhole(true);
      // Once its card lies there, it can be picked like any other.
      requestAnimationFrame(() => {
        onSelect(lockCuratedMission(next));
        showCard(next.id);
      });
    };
    const over = category === "custom" ? starters : visibleTasks;
    if (!motionAllowed() || over.length < 3) return settle();
    const from = Math.max(0, over.findIndex((t) => t.id === selectedId));
    const hop = (n: number) => {
      if (n >= HOPS) return settle();
      const id = over[(from + n + 1) % over.length].id;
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
            onClick={() => show(chip.id)}
          >
            {chip.label}
          </button>
        ))}
      </div>
      {category === "hoc-thuat" && (
        <div className="ui-pills ms-subs" role="group" aria-label="Môn học">
          {(["all", ...SUBJECT_ORDER] as const).map((id) => (
            <button key={id} type="button" aria-pressed={subject === id} onClick={() => show("hoc-thuat", id)}>
              {id === "all" ? "Mọi môn" : SUBJECTS[id]}
            </button>
          ))}
        </div>
      )}
      {category !== "custom" && (
        <p className="ms-note">
          {category === "recommended"
            ? `${TASK_BANK.length} việc để chọn, mỗi ngày gợi ý ${starters.length} việc khác.`
            : `${list.length} việc ${subject === "all" ? textOf(TASK_TYPES[category]).toLowerCase() : `môn ${SUBJECTS[subject]}`}, việc nhẹ xếp trước.`}
        </p>
      )}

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
        <motion.ul className="ms-cards" ref={strip} layoutScroll key={category + subject}>
          {visibleTasks.map((task, i) => (
            <li key={task.id} data-task={task.id} style={{ "--n": i % FIRST } as CSSProperties}>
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
                    {kindOf(task)}, {LEVELS[task.difficulty]}
                    {!forEveryGrade(task) && `, từ lớp ${task.grades[0]}`}
                    {done.has(task.id) && <b>, đã làm</b>}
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
      {category !== "custom" && cut && (
        <button type="button" className="ui-btn ms-rest" data-kind="line" onClick={showRest}>
          Xem thêm {list.length - FIRST} việc
        </button>
      )}
    </section>
  );
}
