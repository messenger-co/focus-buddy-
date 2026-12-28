import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Apple, ArrowRight, BookOpen, Footprints, Lock, PencilLine } from "lucide-react";
import AnimatedBuddySvg from "../buddy2/AnimatedBuddySvg";
import { ACCESSORIES, COMPANIONS, type BuddyAccessory, type CompanionColor, type CompanionKind } from "../data";
import { runRuleModeration } from "../discussion/moderation";
import { motionAllowed } from "../foundation/motion";
import { useSay } from "../foundation/reader";
import type { Buddy } from "../state";
import { LEVELS, NEEDS, wearName, type Need } from "./care";
import Meter from "./Meter";
import Room from "./Room";
import { useCare } from "./useCare";
import "./care.css";

const ICONS: Record<Need, typeof Apple> = { an: Apple, doc: BookOpen, dao: Footprints };
/** How long Buddy is busy with what has just been given. */
const BUSY_MS = 3600;
export const NAME_MAX = 24;

/** Buddy at home: three needs, one turn for every whole session, and a room that fills up as Buddy grows. */
export default function CarePage({ buddy }: { buddy: Buddy }) {
  const say = useSay();
  const care = useCare();
  const { profile } = buddy.progress;
  const { name } = care;
  const room = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState<{ need: Need; n: number } | null>(null);
  const [word, setWord] = useState("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const give = (need: (typeof NEEDS)[number]) => {
    if (busy) return;
    if (!care.give(need.id)) return setWord("Trình duyệt này đang chặn lưu dữ liệu nên chưa chăm được.");
    setBusy({ need: need.id, n: Date.now() });
    setWord(`${name} ${need.done}.`);
    timer.current = window.setTimeout(() => setBusy(null), BUSY_MS);
    // On a small screen the buttons are further down than the room.
    room.current?.scrollIntoView?.({ block: "nearest", behavior: motionAllowed() ? "smooth" : "auto" });
  };
  const wear = (accessory: BuddyAccessory) =>
    void buddy.savePreferences({ ...profile, accessory }).catch(() => setWord("Chưa lưu được. Em thử lại nhé."));
  const hour = new Date(Date.now() + 7 * 3_600_000).getUTCHours();
  const night = hour >= 18 || hour < 6;
  const { level, next, share } = care.growth;
  const wearing = profile.accessory;
  const kind = COMPANIONS.find((one) => one.id === profile.companion)?.name ?? "Buddy";
  const pose = busy ? (busy.need === "doc" ? "reading_paper" : busy.need === "an" ? "happy" : "waving") : care.mood === "sleepy" ? "sleeping" : "idle";
  const face = busy ? "happy" : care.mood === "sleepy" ? "sleeping" : care.mood === "bright" ? "happy" : "normal";
  return (
    <div className="ui-page ca">
      <section ref={room} className="ca-home" data-night={night || undefined} aria-label={`Phòng của ${name}`}>
        <Room level={level} night={night} />
        <Room level={level} night={night} narrow />
        <div className="ca-who" data-busy={busy?.need}>
          <AnimatedBuddySvg kind={profile.companion as CompanionKind} color={profile.color as CompanionColor} accessory={wearing} state={pose} expression={face} size={236} />
          {busy && (
            <span key={busy.n} className="ca-gift" data-need={busy.need} aria-hidden="true">
              {(() => {
                const Icon = ICONS[busy.need];
                return <Icon size={34} />;
              })()}
            </span>
          )}
        </div>
      </section>

      <div className="ca-desk">
        <section className="ca-needs" aria-labelledby="ca-title">
          <div className="ca-head">
            <h1 id="ca-title" className="ui-h2">
              {name}
            </h1>
            <Rename key={name} name={name} kind={kind} save={(buddy_name) => buddy.savePreferences({ ...profile, buddy_name })} />
          </div>
          <p className="ca-word" role="status">
            {word ||
              (care.mood === "sleepy"
                ? say(`${name} đang ngái ngủ. Một phiên 20 phút là bạn ấy dậy chơi với em.`)
                : care.mood === "bright"
                  ? `${name} đang rất khỏe.`
                  : `${name} vẫn ổn. Chăm thêm một chút là khỏe hẳn.`)}
          </p>
          <ul>
            {NEEDS.map((need) => {
              const Icon = ICONS[need.id];
              const value = care.bars[need.id];
              return (
                <li key={need.id}>
                  <span className="ca-icon" data-need={need.id}>
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <span className="ca-label">
                    {need.bar} <b>{value}%</b>
                  </span>
                  <Meter need={need.id} value={value} label={need.bar} />
                  <button type="button" className="ui-btn" data-kind="line" data-size="sm" disabled={!care.turns || busy !== null} onClick={() => give(need)}>
                    {need.act}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="ca-turns" data-buddy-avoid="">
            <p>
              <strong>{care.turns ? say(`Em còn ${care.turns} lượt chăm`) : "Hết lượt chăm"}</strong>
              <span>{say(`Mỗi phiên trọn 20 phút: ${name} khỏe lên, và em có thêm một lượt.`)}</span>
            </p>
            <Link className="ui-btn" data-kind={care.turns ? "line" : "gold"} to="/tap-trung-vang">
              Bắt đầu 20 phút
              <ArrowRight size={18} className="ui-go" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="ca-grow" aria-labelledby="ca-grow">
          <h2 id="ca-grow" className="ui-h3">
            Cấp {level}
          </h2>
          <p>
            {next
              ? `Thêm ${next.at - care.whole} phiên trọn vẹn thì lên cấp ${level + 1}: phòng có thêm ${next.thing}, ${name} có thêm ${wearName(next.wear)}.`
              : `${name} đã lớn hết cỡ sau ${care.whole} phiên trọn vẹn.`}
          </p>
          <Meter value={share * 100} />
          <h3 className="ui-h4">Đồ để mặc</h3>
          <ul className="ca-wear">
            {LEVELS.map((one, i) => {
              // What Buddy already wears, from the time before there were levels, stays.
              const open = level > i || wearing === one.wear;
              return (
                <li key={one.wear}>
                  <button type="button" aria-pressed={wearing === one.wear} disabled={!open} onClick={() => wear(one.wear)}>
                    {!open && <Lock size={14} aria-hidden="true" />}
                    {ACCESSORIES.find((item) => item.id === one.wear)?.name}
                    {!open && <span>cấp {i + 1}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** A name of the student's own choice. An empty one brings the old name back. */
function Rename({ name, kind, save }: { name: string; kind: string; save: (name: string) => Promise<unknown> }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(name);
  const [problem, setProblem] = useState("");
  if (!open)
    return (
      <button type="button" className="ca-pen" aria-label={`Đặt tên khác cho ${name}`} title="Đặt tên khác" onClick={() => setOpen(true)}>
        <PencilLine size={18} aria-hidden="true" />
      </button>
    );
  return (
    <form
      noValidate
      className="ca-name"
      onSubmit={(e) => {
        e.preventDefault();
        const wanted = text.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
        if (wanted && runRuleModeration(wanted).decision === "block") return setProblem("Tên này chưa dùng được. Em thử tên khác nhé.");
        void save(wanted === kind ? "" : wanted).then(
          () => setOpen(false),
          () => setProblem("Chưa lưu được. Em thử lại nhé."),
        );
      }}
    >
      <label htmlFor={id} className="ui-sr">
        Tên mới
      </label>
      <input id={id} className="ui-input" value={text} maxLength={NAME_MAX} autoComplete="off" autoFocus onChange={(e) => (setText(e.target.value), setProblem(""))} />
      <button type="submit" className="ui-btn" data-size="sm">
        Lưu
      </button>
      {problem && (
        <p className="ui-alert" role="alert">
          {problem}
        </p>
      )}
    </form>
  );
}
