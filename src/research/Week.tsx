import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Footprints,
  Hourglass,
  Leaf,
  Star,
  type LucideIcon,
} from "lucide-react";
import NightScene from "../ui/scene/NightScene";
import { indexOf, type ResearchData } from "./store";
import { num, two } from "./answers";
import { dm, ROUNDS, spellMinutes, weekday, weekdayShort } from "./labels";
import { dayInVietnam, daysBetween, type NextStep } from "./nextStep";
import Lantern from "./Lantern";

const DAY = 86_400_000;
/** Lanterns drawn for one day; the rest are counted. */
const MOST = 3;
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** What the student did on one day, a line for each kind of record. */
function did(data: ResearchData, day: string): [LucideIcon, string][] {
  const on = <T extends { date: string }>(rows: T[]) => rows.filter((r) => r.date === day);
  const lines: [LucideIcon, string][] = [];
  const golden = on(data.golden);
  if (golden.length) {
    const minutes = golden.reduce((s, g) => s + g.focusedMinutes, 0);
    const lost = golden.reduce((s, g) => s + g.distractions, 0);
    lines.push([
      Hourglass,
      `${golden.length} phiên, ngồi ${num(minutes)} phút, ${lost ? `${lost} lần xao nhãng` : "không xao nhãng lần nào"}`,
    ]);
  }
  const used = on(data.usage).reduce((s, u) => s + u.minutes, 0);
  if (used) lines.push([Footprints, `Nhật ký: ${spellMinutes(used)} dùng máy`]);
  const read = on(data.reading).reduce((s, r) => s + r.minutes, 0);
  if (read) lines.push([BookOpen, `Đọc sâu ${spellMinutes(read)}`]);
  if (data.detox.some((c) => c.outcome?.result === "done" && dayInVietnam(Date.parse(c.startAt)) === day))
    lines.push([Leaf, "24 giờ không Bỏng ngô, trọn vẹn"]);
  for (const a of on(data.assessments)) lines.push([Star, `Tự chấm 5 tiêu chí, trung bình ${two(indexOf(a.scores))} sao`]);
  for (const s of on(data.surveys)) lines.push([ClipboardList, `Khảo sát ${ROUNDS[s.round].toLowerCase()}`]);
  return lines;
}

/** Every day something was saved, for how far back the arrows may go. */
function firstDay(data: ResearchData) {
  return [...data.golden, ...data.usage, ...data.reading, ...data.assessments, ...data.surveys]
    .map((r) => r.date)
    .reduce((a, b) => (a < b ? a : b), "9999");
}

/** Seven days at a time: a lantern on the river for every session, and what the picked day holds. */
export default function Week({ data, now, step }: { data: ResearchData; now: number; step: NextStep }) {
  const [back, setBack] = useState(0);
  /** Which way the river ran last: 1 to older days, -1 to newer ones. */
  const [way, setWay] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const today = dayInVietnam(now);
  const days = Array.from({ length: 7 }, (_, i) => dayInVietnam(now - (back * 7 + 6 - i) * DAY));
  const sessions = data.golden.filter((g) => days.includes(g.date));
  const minutes = sessions.reduce((s, g) => s + g.focusedMinutes, 0);
  const lost = sessions.reduce((s, g) => s + g.distractions, 0);
  const furthest = Math.max(0, Math.floor(daysBetween(firstDay(data), today) / 7));
  const day =
    picked && days.includes(picked)
      ? picked
      : ([...days].reverse().find((d) => did(data, d).length) ?? days[6]);
  const lines = did(data, day);
  const when = back ? `Từ ${dm(days[0])} đến ${dm(days[6])}` : "7 ngày qua";
  const turn = (by: number) => {
    setBack((n) => n + by);
    setWay(by);
    setPicked(null);
  };
  return (
    <section className="wk" data-ground="night" data-panel="" aria-labelledby="wk-title">
      <div className="wk-copy">
        <h2 id="wk-title" className="ui-h2" aria-live="polite">
          {sessions.length
            ? `${when}, em đã ngồi ${sessions.length} phiên`
            : data.golden.length
              ? `${when}, em chưa có phiên nào`
              : "Mỗi phiên 20 phút thắp sáng một chiếc đèn trên sông"}
        </h2>
        <p className="ui-lead">
          {sessions.length
            ? `Tổng ${num(minutes)} phút, ${lost ? `${lost} lần xao nhãng` : "không xao nhãng lần nào"}.`
            : back
              ? "Tuần đó chưa có chiếc đèn nào được thắp."
              : "Chiếc viền vàng là của hôm nay, đang chờ em thắp."}
        </p>
        <div className="wk-next">
          <p>
            {step.id === "rest" ? (
              <strong>Hôm nay em đã làm đủ. Hẹn em ngày mai.</strong>
            ) : (
              <>
                Việc tiếp theo: <strong>{step.title.charAt(0).toLowerCase() + step.title.slice(1)}</strong>
                {!data.golden.length && <span>{step.why}</span>}
              </>
            )}
          </p>
          <Link className="ui-btn" data-kind={step.id === "rest" ? "line" : "gold"} data-size="lg" to={step.to}>
            {step.action}
            <ArrowRight size={20} className="ui-go" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className="wk-turn">
        <button type="button" aria-label="Xem 7 ngày trước đó" disabled={back >= furthest} onClick={() => turn(1)}>
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <p>
          {dm(days[0])} đến {dm(days[6])}
          <small>Đèn sáng hết cỡ là đủ 20 phút</small>
        </p>
        <button type="button" aria-label="Xem 7 ngày sau đó" disabled={!back} onClick={() => turn(-1)}>
          <ChevronRight size={22} aria-hidden="true" />
        </button>
      </div>
      <div className="wk-river">
        <NightScene />
        <span className="wk-water" aria-hidden="true" />
        <ol key={back} data-way={way || undefined}>
          {days.map((d, i) => {
            const own = sessions.filter((g) => g.date === d);
            return (
              <li key={d} style={{ "--i": i } as CSSProperties}>
                <button
                  type="button"
                  aria-pressed={d === day}
                  aria-label={`${weekday(d)} ${dm(d)}, ${own.length ? `${own.length} phiên` : "không có phiên"}`}
                  data-today={d === today || undefined}
                  onClick={() => setPicked(d)}
                >
                  <span className="wk-lamps" data-many={own.length > 1 || undefined}>
                    {own.length ? (
                      own.slice(0, MOST).map((g, n) => (
                        <span key={g.id} style={{ "--n": i + n * 2 } as CSSProperties}>
                          <Lantern share={g.focusedMinutes / (g.plannedMinutes || 20)} />
                        </span>
                      ))
                    ) : (
                      <span style={{ "--n": i } as CSSProperties}>
                        <Lantern share={null} />
                      </span>
                    )}
                    {own.length > MOST && <small>+{own.length - MOST}</small>}
                  </span>
                  <span className="wk-name">{weekdayShort(d)}</span>
                  <span className="wk-date">{Number(d.slice(8, 10))}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="wk-day" key={day}>
        <h3>{dayName(day, today)}</h3>
        {lines.length ? (
          <ul>
            {lines.map(([Icon, text], i) => (
              <li key={text} style={{ "--i": i } as CSSProperties}>
                <Icon size={18} aria-hidden="true" />
                {cap(text)}
              </li>
            ))}
          </ul>
        ) : (
          <p>{day === today ? "Hôm nay em chưa ghi gì." : "Hôm đó em không ghi gì."}</p>
        )}
      </div>
    </section>
  );
}

const dayName = (day: string, today: string) => `${day === today ? "Hôm nay" : weekday(day)}, ${dm(day)}`;
