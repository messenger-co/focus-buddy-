import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import { dress, studyTools, useWardrobe, type Wardrobe } from "../buddy3/wardrobe";
import { locale } from "../foundation/language";
import type { FocusSession } from "../state";
import { Fold } from "../ui/Fold";
import SmallArt from "../ui/scene/SmallArt";
import { Segmented } from "../ui/Segmented";
import { Switch } from "../ui/Switch";
import { enableNotifications, notificationsSupported } from "./alerts";
import {
  focusModes,
  isPresetActive,
  planFor,
  presetPatchForMinutes,
  QUICK_DURATIONS,
  sessionMinutes,
  type studyWeek,
} from "./model";
import { CLOCK_LOOKS, type ClockLook, type FocusSettings } from "./settings";
import { playChime } from "./useAmbience";
import { useSay } from "../foundation/reader";

type Write = (patch: Partial<FocusSettings>) => void;

const formatDay = (d: string) =>
  new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
const WEEKDAY_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const WEEKDAY_NAME = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
const weekday = (d: string) => new Date(d + "T12:00:00Z").getUTCDay();

function NumberField({
  name,
  value,
  onSave,
  min,
  max,
}: {
  name: string;
  value: number;
  onSave: (n: number) => void;
  min: number;
  max: number;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const save = (v: string) => {
    const n = Number(v);
    if (v && Number.isInteger(n) && n >= min && n <= max) onSave(n);
  };
  return (
    <label className="ui-field">
      {name}
      <input
        className="ui-input"
        type="number"
        min={min}
        max={max}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          save(e.target.value);
        }}
        onBlur={() => setDraft(String(value))}
      />
    </label>
  );
}

function NoteEditor({ note, onEdit }: { note: string; onEdit: (s: string) => void }) {
  const say = useSay();
  const [draft, setDraft] = useState(note);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (document.activeElement !== input.current) setDraft(note);
  }, [note]);
  return (
    <textarea
      ref={input}
      className="ui-textarea"
      value={draft}
      maxLength={1600}
      placeholder={say("Em đã hiểu thêm điều gì? Lần sau nên bắt đầu từ đâu?")}
      onChange={(e) => {
        setDraft(e.target.value);
        onEdit(e.target.value);
      }}
    />
  );
}

/** The last seven days: minutes a day against the student's own target. */
export function WeekFold({
  stats,
  settings,
  write,
}: {
  stats: ReturnType<typeof studyWeek>;
  settings: FocusSettings;
  write: Write;
}) {
  const today = stats.days[6].minutes;
  const top = Math.max(settings.dayGoal, ...stats.days.map((d) => d.minutes));
  const share = (n: number, of: number) => `${Math.min(100, (100 * n) / Math.max(1, of))}%`;
  return (
    <Fold
      icon={<SmallArt id="week" />}
      title="Bảy ngày học tập"
      note={`Hôm nay ${today}/${settings.dayGoal} phút${stats.streak > 1 ? `, ${stats.streak} ngày liên tiếp` : ""}`}
    >
      <div className="fw">
        <div className="fw-days" role="group" aria-label="Số phút học mỗi ngày">
          {stats.days.map((d, i) => {
            const isToday = i === stats.days.length - 1;
            return (
              <div
                key={d.day}
                data-today={isToday || undefined}
                aria-label={`${isToday ? "Hôm nay" : WEEKDAY_NAME[weekday(d.day)]} ${formatDay(d.day)}: ${d.minutes} phút`}
              >
                <b aria-hidden="true">{d.minutes}</b>
                <i aria-hidden="true" style={{ "--bar": share(d.minutes, top), "--n": i } as CSSProperties} />
                <small aria-hidden="true">{isToday ? "Nay" : WEEKDAY_SHORT[weekday(d.day)]}</small>
              </div>
            );
          })}
        </div>
        <div className="fw-goals">
          <p>
            <strong>{stats.total} phút</strong> trong 7 ngày qua.{" "}
            {stats.trend === "up"
              ? `Hơn tuần trước ${stats.delta} phút.`
              : stats.trend === "down"
                ? `Ít hơn tuần trước ${Math.abs(stats.delta)} phút.`
                : "Bằng tuần trước."}
          </p>
          <label>
            Hôm nay: {today}/{settings.dayGoal} phút
            <progress value={Math.min(today, settings.dayGoal)} max={settings.dayGoal} />
          </label>
          <label>
            Bảy ngày: {stats.total}/{settings.weekGoal} phút
            <progress value={Math.min(stats.total, settings.weekGoal)} max={settings.weekGoal} />
          </label>
          <div className="fw-targets">
            <NumberField
              name="Mục tiêu mỗi ngày (phút)"
              value={settings.dayGoal}
              min={1}
              max={480}
              onSave={(dayGoal) => write({ dayGoal })}
            />
            <NumberField
              name="Mục tiêu mỗi tuần (phút)"
              value={settings.weekGoal}
              min={1}
              max={3360}
              onSave={(weekGoal) => write({ weekGoal })}
            />
          </div>
        </div>
      </div>
    </Fold>
  );
}

/** A short list of what to study next. */
export function TasksFold({ settings, write, idle }: { settings: FocusSettings; write: Write; idle: boolean }) {
  const [name, setName] = useState("");
  const done = settings.tasks.filter((t) => t.done).length;
  const full = settings.tasks.length >= 80;
  return (
    <Fold
      icon={<SmallArt id="finish" />}
      title="Việc cần học"
      note={settings.tasks.length ? `Xong ${done}/${settings.tasks.length} việc` : "Ghi lại việc cho các phiên sau"}
    >
      <form
        className="fk-add"
        onSubmit={(e) => {
          e.preventDefault();
          const title = name.trim();
          if (!title || full) return;
          const id = crypto.randomUUID();
          write({ tasks: [...settings.tasks, { id, title, done: false }], ...(idle ? { task: id } : {}) });
          setName("");
        }}
      >
        <input
          className="ui-input"
          aria-label="Việc học mới"
          maxLength={100}
          placeholder="Ví dụ: soạn bài Ngữ văn"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="ui-btn" disabled={!name.trim() || full}>
          <Plus size={18} aria-hidden="true" />
          Thêm
        </button>
      </form>
      <ul className="fk-list">
        {settings.tasks.map((t) => (
          <li key={t.id}>
            <label>
              <input
                type="checkbox"
                checked={t.done}
                onChange={() =>
                  write({
                    tasks: settings.tasks.map((item) => (item.id === t.id ? { ...item, done: !item.done } : item)),
                    ...(settings.task === t.id && !t.done ? { task: "" } : {}),
                  })
                }
              />
              <span>{t.title}</span>
            </label>
            <button
              type="button"
              className="fc-round"
              aria-label={`Xóa việc ${t.title}`}
              onClick={() =>
                write({
                  tasks: settings.tasks.filter((x) => x.id !== t.id),
                  ...(settings.task === t.id ? { task: "" } : {}),
                })
              }
            >
              <X size={17} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {done > 0 && (
        <button type="button" className="ui-link" onClick={() => write({ tasks: settings.tasks.filter((t) => !t.done) })}>
          <Trash2 size={16} aria-hidden="true" />
          Xóa việc đã xong
        </button>
      )}
    </Fold>
  );
}

/** What the student writes after a session, and the sessions before it. */
export function NotesFold({
  row,
  live,
  recent,
  open,
  onEdit,
}: {
  row: FocusSession;
  live: boolean;
  recent: readonly FocusSession[];
  open: boolean;
  onEdit: (text: string) => void;
}) {
  const say = useSay();
  return (
    <Fold icon={<SmallArt id="sessions" />} title="Nhật ký phiên học" note={live ? "Ghi chú cho phiên đang học" : "Ghi chú cho phiên vừa xong"} open={open}>
      <label className="ui-field">
        {live ? "Ghi chú cho phiên đang học" : say("Em vừa học được gì?")}
        <NoteEditor key={row.id} note={row.note ?? ""} onEdit={onEdit} />
      </label>
      {recent.length > 0 && (
        <>
          <h3 className="ui-h4 fn-title">Các phiên gần đây</h3>
          <ul className="fn-list">
            {recent.map((s) => (
              <li key={s.id}>
                <Check size={17} strokeWidth={2.6} aria-hidden="true" />
                <div>
                  <strong>{s.goal || focusModes.find((m) => m.id === (s.mode ?? "classic"))?.name}</strong>
                  <small>
                    {new Date(s.completed_at ?? s.ends_at).toLocaleDateString(locale)}, {sessionMinutes(s)} phút
                  </small>
                  {s.note && <p>{s.note}</p>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Fold>
  );
}

/** Length of the session as five choices; other lengths live in the settings fold. */
export function DurationPicker({ settings, write }: { settings: FocusSettings; write: Write }) {
  const current = QUICK_DURATIONS.find((m) => isPresetActive(settings.mode, settings.custom, m));
  return (
    <Segmented
      label="Chọn nhanh thời lượng"
      value={current ? String(current) : ""}
      options={QUICK_DURATIONS.map((m) => ({ id: String(m), label: `${m} phút` }))}
      onChange={(id) => write(presetPatchForMinutes(Number(id)))}
    />
  );
}

/** Everything about the clock that has a good default: length, break, alerts, ring colour. */
export function SettingsFold({
  settings,
  write,
  running,
  needsMission,
  onNotice,
}: {
  settings: FocusSettings;
  write: Write;
  /** A session or break is on: its length can no longer change. */
  running: boolean;
  /** The session's goal is the chosen mission, so there is no separate goal field. */
  needsMission: boolean;
  onNotice: (text: string) => void;
}) {
  const say = useSay();
  const { look } = useWardrobe();
  return (
    <Fold icon={<SmallArt id="adjust" />} title="Tùy chỉnh đồng hồ" note="Thời lượng, giờ nghỉ, chuông báo, màu vòng">
      <fieldset className="fs-plan" disabled={running}>
        <legend className="ui-sr">Thời lượng</legend>
        <DurationPicker settings={settings} write={write} />
        <div className="fs-grid">
          <label className="ui-field">
            Chế độ học
            <select className="ui-select" value={settings.mode} onChange={(e) => write({ mode: planFor(e.target.value).mode })}>
              {focusModes.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                  {m.minutes > 0 && m.id !== "custom" ? `, ${m.minutes} phút` : ""}
                </option>
              ))}
            </select>
          </label>
          {settings.mode === "custom" && (
            <NumberField name="Thời lượng (phút)" value={settings.custom} min={1} max={180} onSave={(custom) => write({ custom })} />
          )}
          <NumberField
            name="Thời gian nghỉ (phút)"
            value={settings.breakMinutes}
            min={0}
            max={60}
            onSave={(breakMinutes) => write({ breakMinutes })}
          />
          <label className="ui-field">
            Gắn với việc cần học
            <select className="ui-select" value={settings.task} onChange={(e) => write({ task: e.target.value })}>
              <option value="">Không gắn</option>
              {settings.tasks
                .filter((t) => !t.done || t.id === settings.task)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
            </select>
          </label>
          {!needsMission && (
            <label className="ui-field fs-wide">
              Mục tiêu của phiên
              <input
                className="ui-input"
                maxLength={180}
                value={settings.goal}
                placeholder="Ví dụ: đọc chương 2 và ghi ba ý chính"
                onChange={(e) => write({ goal: e.target.value })}
              />
            </label>
          )}
        </div>
      </fieldset>
      <div className="fs-switches">
        <Switch
          label="Chuông báo"
          note="Kêu khi hết giờ học và hết giờ nghỉ"
          on={settings.chime}
          onChange={(chime) => {
            write({ chime });
            if (chime) playChime(settings.volume);
          }}
        />
        {notificationsSupported() && (
          <Switch
            label="Thông báo trên màn hình"
            note={say("Báo cả khi em đang ở trang khác")}
            on={settings.notify}
            onChange={async (on) => {
              if (!on) {
                write({ notify: false });
                return;
              }
              const allowed = await enableNotifications();
              write({ notify: allowed });
              onNotice(
                allowed
                  ? "Sẽ báo trên màn hình khi hết giờ học hoặc giờ nghỉ."
                  : say("Trình duyệt chưa cho phép thông báo. Em có thể bật trong cài đặt trang web."),
              );
            }}
          />
        )}
      </div>
      <div className="fs-grid">
        <div className="fs-looks" role="group" aria-label="Màu vòng đồng hồ">
          <span>Màu vòng đồng hồ</span>
          {(Object.entries(CLOCK_LOOKS) as [ClockLook, (typeof CLOCK_LOOKS)[ClockLook]][]).map(([id, { name, color }]) => (
            <button
              key={id}
              type="button"
              aria-label={name}
              aria-pressed={settings.look === id}
              style={{ "--swatch": color } as CSSProperties}
              onClick={() => write({ look: id })}
            >
              {settings.look === id && <Check size={18} strokeWidth={3} aria-hidden="true" />}
            </button>
          ))}
        </div>
        <label className="ui-field">
          {say("Buddy cầm gì khi học cùng em")}
          <select
            className="ui-select"
            value={look.studyTool}
            onChange={(e) => dress({ studyTool: e.target.value as Wardrobe["studyTool"] })}
          >
            {Object.entries(studyTools).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="ui-small fs-keys">Trên máy tính: phím cách để bắt đầu hoặc tạm dừng, phím F để mở toàn màn hình.</p>
    </Fold>
  );
}
