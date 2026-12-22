import { useRef, useState, type CSSProperties, type FormEvent, type PointerEvent } from "react";
import { BookOpen, Gamepad2, MessageCircle, Trash2, type LucideIcon } from "lucide-react";
import { vietnamDay } from "../state";
import { Fold } from "../ui/Fold";
import { Segmented } from "../ui/Segmented";
import { Stars } from "../ui/Stars";
import { COMPLETIONS, dm, errorText, PURPOSES, spellMinutes, weekday, weekdayShort } from "./labels";
import {
  addUsage,
  durationMinutes,
  journalDays,
  removeUsage,
  setDayRating,
  setScreenTime,
  startJournal,
  type Completion,
  type Purpose,
  type ResearchData,
  type UsageEntry,
} from "./store";
import { Print } from "./Trail";
import { useResearch } from "./useResearch";

const DAY_LENGTH = 1440;
const LENGTHS = [15, 30, 60, 120] as const;
const APPS = ["YouTube", "TikTok", "Facebook", "Zalo", "Trò chơi", "Học trực tuyến"];
export const PURPOSE_ICONS: Record<Purpose, LucideIcon> = {
  study: BookOpen,
  contact: MessageCircle,
  entertainment: Gamepad2,
};
const PURPOSE_LIST = Object.keys(PURPOSES) as Purpose[];

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const toTime = (minutes: number) => {
  const m = ((minutes % DAY_LENGTH) + DAY_LENGTH) % DAY_LENGTH;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const share = (minutes: number) => `${((minutes / DAY_LENGTH) * 100).toFixed(3)}%`;
const totalOf = (entries: readonly UsageEntry[]) => entries.reduce((sum, u) => sum + u.minutes, 0);

/** Half an hour that has just ended, or an evening half hour on an earlier day. */
function usualTimes(day: string) {
  if (day !== vietnamDay()) return { start: "19:00", end: "19:30" };
  const now = new Date();
  const end = Math.floor((now.getHours() * 60 + now.getMinutes()) / 5) * 5;
  return end >= 30 ? { start: toTime(end - 30), end: toTime(end) } : { start: "00:00", end: "00:30" };
}

/** Which row of the strip an entry takes, so two that overlap can both be seen. */
function inLanes(entries: readonly UsageEntry[]) {
  const free: number[] = [];
  return entries.map((entry) => {
    const from = toMinutes(entry.start);
    const to = Math.min(DAY_LENGTH, from + entry.minutes);
    const open = free.findIndex((end) => end <= from);
    const lane = open < 0 ? free.length : open;
    free[lane] = to;
    return { entry, from, to, lane };
  });
}

/**
 * The day from midnight to midnight. What was recorded lies on it as blocks,
 * and the time being filled in as a golden outline that can be dragged about.
 */
function DayStrip({
  entries,
  start,
  length,
  hot,
  onMove,
}: {
  entries: readonly UsageEntry[];
  start: string;
  length: number;
  hot: string | null;
  onMove: (start: number) => void;
}) {
  const held = useRef<number | null>(null);
  const placed = inLanes(entries);
  const from = toMinutes(start);
  const minuteAt = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return ((e.clientX - box.left) / box.width) * DAY_LENGTH;
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (held.current === null) return;
    const at = Math.round((minuteAt(e) - held.current) / 15) * 15;
    onMove(Math.max(0, Math.min(DAY_LENGTH - Math.min(length, DAY_LENGTH), at)));
  };
  return (
    <div className="jn-strip" aria-hidden="true" style={{ "--lanes": Math.max(1, ...placed.map((p) => p.lane + 1)) } as CSSProperties}>
      <div
        className="jn-track"
        onPointerDown={(e) => {
          const at = minuteAt(e);
          held.current = at >= from && at <= from + length ? at - from : length / 2;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={() => (held.current = null)}
        onPointerCancel={() => (held.current = null)}
      >
        {placed.map(({ entry, from: a, to, lane }) => (
          <i
            key={entry.id}
            className="jn-block"
            data-purpose={entry.purpose}
            data-hot={hot === entry.id || undefined}
            style={{ left: share(a), width: share(to - a), "--lane": lane } as CSSProperties}
          />
        ))}
        {Number.isFinite(from) && length > 0 && (
          <i className="jn-ghost" style={{ left: share(from), width: share(Math.min(length, DAY_LENGTH - from)) }} />
        )}
      </div>
      <p>
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h} style={{ left: `${(h / 24) * 100}%` }}>
            {h} giờ
          </span>
        ))}
      </p>
    </div>
  );
}

/** One saved line of the day, with whatever else the student wrote about it. */
function Entry({ entry, onHot }: { entry: UsageEntry; onHot: (id: string | null) => void }) {
  const [, update] = useResearch();
  const [sure, setSure] = useState(false);
  const Icon = PURPOSE_ICONS[entry.purpose];
  const extra: [string, string][] = [
    ["Nhiệm vụ học tập", entry.tasks],
    ["Điều làm em xao nhãng", entry.distractions],
    ["Cách em đã xử lý", entry.coping],
  ];
  return (
    <li
      data-purpose={entry.purpose}
      onPointerEnter={() => onHot(entry.id)}
      onPointerLeave={() => onHot(null)}
      onFocus={() => onHot(entry.id)}
      onBlur={() => onHot(null)}
    >
      <span className="jn-mark" aria-hidden="true">
        <Icon size={20} />
      </span>
      <div>
        <strong>{entry.device}</strong>
        <p>
          {`${entry.start} đến ${entry.end}, ${spellMinutes(entry.minutes)}. ${PURPOSES[entry.purpose]}, ${COMPLETIONS[entry.completion].toLowerCase()}.`}
        </p>
        {extra
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <p key={label}>{`${label}: ${value}`}</p>
          ))}
        {sure && (
          <div className="ui-actions" role="group" aria-label="Xóa hẳn dòng này?">
            <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => setSure(false)}>
              Giữ lại
            </button>
            <button type="button" className="ui-btn" data-size="sm" onClick={() => update((old) => removeUsage(old, entry.id))}>
              Xóa hẳn
            </button>
          </div>
        )}
      </div>
      {!sure && (
        <button type="button" className="jn-remove" aria-label={`Xóa dòng ${entry.device}, ${entry.start}`} onClick={() => setSure(true)}>
          <Trash2 size={19} aria-hidden="true" />
        </button>
      )}
    </li>
  );
}

/**
 * Minutes a screen-time tool (Digital Wellbeing, Screen Time, Family Link,
 * Qustodio) showed for the day, so the journal can be checked against it.
 */
function ToolMinutes({ day, saved, written }: { day: string; saved: number | null; written: number }) {
  const [, update] = useResearch();
  const [value, setValue] = useState(saved === null ? "" : String(saved));
  const [error, setError] = useState("");
  const most = Math.max(written, saved ?? 0, 1);
  function save(e: FormEvent) {
    e.preventDefault();
    try {
      const minutes = value.trim() === "" ? null : Number(value);
      if (minutes !== null && !Number.isInteger(minutes)) throw new Error("Hãy nhập số phút nguyên.");
      update((old) => setScreenTime(old, day, minutes));
      setError("");
    } catch (reason) {
      setError(errorText(reason));
    }
  }
  return (
    <form className="jn-tool" onSubmit={save}>
      <label className="ui-field">
        Máy của em đếm được bao nhiêu phút?
        <small>Mở Digital Wellbeing, Screen Time… rồi chép lại tổng số phút của ngày này.</small>
        <span className="jn-tool-row">
          <input
            type="number"
            className="ui-input"
            inputMode="numeric"
            min={0}
            max={DAY_LENGTH}
            step={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          phút
          <button type="submit" className="ui-btn" data-size="sm" data-kind="soft">
            Lưu
          </button>
        </span>
      </label>
      {error && (
        <p className="ui-alert" role="alert">
          {error}
        </p>
      )}
      {saved !== null && (
        <dl className="jn-compare" role="status">
          {(
            [
              ["Em ghi", written],
              ["Máy đếm", saved],
            ] as const
          ).map(([who, minutes]) => (
            <div key={who}>
              <dt>{who}</dt>
              <dd>
                <i style={{ width: `${(minutes / most) * 100}%` }} />
                {spellMinutes(minutes)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </form>
  );
}

const blank = (day: string) => ({
  device: "",
  ...usualTimes(day),
  purpose: null as Purpose | null,
  tasks: "",
  distractions: "",
  coping: "",
  completion: "done" as Completion,
});

/** "Nhật ký Dấu chân số": 7-day record of digital device use, one day at a time. */
export default function Journal7({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const today = vietnamDay();
  const days = journalDays(data.journalStart ?? today);
  const [day, setDay] = useState(days.includes(today) ? today : days[0]);
  const [form, setForm] = useState(() => blank(day));
  const [moving, setMoving] = useState(false);
  const [hot, setHot] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  const entries = data.usage.filter((u) => u.date === day);
  const length = durationMinutes(form.start, form.end);
  const overnight = length > 0 && toMinutes(form.end) < toMinutes(form.start);
  const recent = [...new Set([...data.usage].reverse().map((u) => u.device))].slice(0, 3);
  const chips = [...recent, ...APPS.filter((a) => !recent.includes(a))].slice(0, 6);
  const name = (d: string) => (d === today ? "Hôm nay" : weekday(d));
  const set = (change: Partial<typeof form>) => {
    setForm((old) => ({ ...old, ...change }));
    setError("");
    setSaved("");
  };

  function open(d: string) {
    setDay(d);
    setForm(blank(d));
    setError("");
    setSaved("");
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const { purpose } = form;
    try {
      if (!form.device.trim()) throw new Error("Hãy ghi thiết bị hoặc ứng dụng.");
      if (!length) throw new Error("Giờ kết thúc cần sau giờ bắt đầu.");
      if (!purpose) throw new Error("Hãy chọn em dùng máy để làm gì.");
      const next = update((old) => addUsage(old, { ...form, purpose, date: day }));
      setForm({ ...blank(day), start: form.end, end: toTime(toMinutes(form.end) + 30) });
      setError("");
      setSaved(`Đã lưu. ${name(day)} em đã ghi ${spellMinutes(totalOf(next.usage.filter((u) => u.date === day)))}.`);
    } catch (reason) {
      setError(errorText(reason));
    }
  }

  return (
    <div className="jn">
      <section aria-label="Bảy ngày ghi nhật ký">
        <div className="jn-days">
          {days.map((d, i) => {
            const minutes = totalOf(data.usage.filter((u) => u.date === d));
            const done = minutes > 0 || Boolean(data.dayRatings[d]);
            const later = d > today;
            return (
              <button
                key={d}
                type="button"
                aria-pressed={d === day}
                aria-label={`Ngày ${i + 1}, ${weekday(d)} ${dm(d)}, ${later ? "chưa tới" : done ? (minutes ? `đã ghi ${spellMinutes(minutes)}` : "đã chấm") : "chưa ghi"}`}
                disabled={later}
                data-state={done ? "done" : "todo"}
                style={{ "--i": i } as CSSProperties}
                onClick={() => open(d)}
              >
                <small>{weekdayShort(d)}</small>
                <strong>{Number(d.slice(8))}</strong>
                <svg viewBox="-14 -25 28 50" aria-hidden="true">
                  <Print left={i % 2 === 0} />
                </svg>
              </button>
            );
          })}
        </div>
        {moving ? (
          <label className="ui-field jn-start">
            Ngày bắt đầu 7 ngày
            <input
              type="date"
              className="ui-input"
              autoFocus
              value={data.journalStart ?? today}
              onChange={(e) => {
                const first = e.target.value;
                if (!first) return;
                update((old) => startJournal(old, first));
                open(journalDays(first).includes(today) ? today : first);
              }}
            />
          </label>
        ) : (
          <p className="ui-small jn-range">
            {`Bảy ngày của em: ${dm(days[0])} đến ${dm(days[6])}. `}
            <button type="button" className="ui-link" onClick={() => setMoving(true)}>
              Đổi ngày bắt đầu
            </button>
          </p>
        )}
      </section>

      <section className="jn-day" data-ground="deep" key={day} aria-labelledby="jn-day">
        <div className="jn-head">
          <h2 id="jn-day" className="ui-h2">
            {name(day)}, {dm(day)}
          </h2>
          <p className="ui-lead">
            {entries.length ? `Em đã ghi ${spellMinutes(totalOf(entries))} dùng máy.` : "Em chưa ghi lần dùng máy nào."}
          </p>
          <DayStrip
            entries={entries}
            start={form.start}
            length={length}
            hot={hot}
            onMove={(start) => set({ start: toTime(start), end: toTime(start + length) })}
          />
          <ul className="jn-key" aria-hidden="true">
            {PURPOSE_LIST.map((p) => (
              <li key={p} data-purpose={p}>
                {PURPOSES[p]}
              </li>
            ))}
          </ul>
        </div>

        <form className="jn-form" data-ground="paper" onSubmit={submit} noValidate>
          <div>
            <label className="ui-field">
              Em vừa dùng gì?
              <input
                type="text"
                className="ui-input"
                maxLength={60}
                aria-label="Thiết bị hoặc ứng dụng"
                placeholder="Tên thiết bị hoặc ứng dụng"
                value={form.device}
                onChange={(e) => set({ device: e.target.value })}
              />
            </label>
            <div className="ui-pills" role="group" aria-label="Chọn nhanh">
              {chips.map((app) => (
                <button key={app} type="button" aria-pressed={form.device === app} onClick={() => set({ device: app })}>
                  {app}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="jn-times">
              <label className="ui-field">
                Từ
                <input type="time" className="ui-input" aria-label="Bắt đầu lúc" value={form.start} onChange={(e) => set({ start: e.target.value })} />
              </label>
              <label className="ui-field">
                Đến
                <input type="time" className="ui-input" aria-label="Kết thúc lúc" value={form.end} onChange={(e) => set({ end: e.target.value })} />
              </label>
              <output>{`${spellMinutes(length)}${overnight ? ", qua nửa đêm" : ""}`}</output>
            </div>
            <div className="ui-pills" role="group" aria-label="Dài bao lâu">
              {LENGTHS.map((n) => (
                <button key={n} type="button" aria-pressed={length === n} onClick={() => set({ end: toTime(toMinutes(form.start) + n) })}>
                  {spellMinutes(n)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="jn-ask" id="jn-purpose">
              Để làm gì?
            </p>
            <div className="jn-purposes" role="group" aria-labelledby="jn-purpose">
              {PURPOSE_LIST.map((p) => {
                const Icon = PURPOSE_ICONS[p];
                return (
                  <button key={p} type="button" data-purpose={p} aria-pressed={form.purpose === p} onClick={() => set({ purpose: p })}>
                    <Icon size={24} aria-hidden="true" />
                    {PURPOSES[p]}
                  </button>
                );
              })}
            </div>
          </div>

          <Fold title="Ghi thêm" note="Việc học, điều làm em xao nhãng, cách em xử lý">
            <div className="jn-more">
              <div className="ui-field">
                Mức hoàn thành
                <Segmented
                  label="Mức hoàn thành"
                  value={form.completion}
                  options={(Object.keys(COMPLETIONS) as Completion[]).map((id) => ({ id, label: COMPLETIONS[id] }))}
                  onChange={(completion) => set({ completion })}
                />
              </div>
              {(
                [
                  ["tasks", "Nhiệm vụ học tập"],
                  ["distractions", "Điều làm em xao nhãng"],
                  ["coping", "Cách em đã xử lý"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="ui-field">
                  {label}
                  <input type="text" className="ui-input" maxLength={300} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} />
                </label>
              ))}
            </div>
          </Fold>

          {error && (
            <p className="ui-alert" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="ui-btn" data-size="lg">
            Lưu vào nhật ký
          </button>
          <p className="jn-saved" role="status">
            {saved}
          </p>
        </form>

        {entries.length > 0 && (
          <ul className="jn-list" aria-label="Các lần dùng máy trong ngày">
            {entries.map((u) => (
              <Entry key={u.id} entry={u} onHot={setHot} />
            ))}
          </ul>
        )}
      </section>

      <section className="jn-end" key={`end-${day}`} aria-labelledby="jn-end">
        <div>
          <h2 id="jn-end" className="ui-h3">
            Cuối ngày, em tự chấm mấy sao?
          </h2>
          <p className="ui-p">1 thấp nhất, 5 cao nhất.</p>
          <Stars
            label="Tự đánh giá ngày từ 1 đến 5"
            value={data.dayRatings[day] ?? 0}
            say={(n) => `${n}/5`}
            onChange={(n) => update((old) => setDayRating(old, day, n))}
          />
        </div>
        <ToolMinutes day={day} saved={data.screenTime[day] ?? null} written={totalOf(entries)} />
      </section>
    </div>
  );
}
