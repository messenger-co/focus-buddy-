import { useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { decimal } from "../foundation/language";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { findTask, textOf } from "../golden/taskBank";
import NightScene from "../ui/scene/NightScene";
import { isFullSession } from "./analysis";
import { COMPLETIONS, dm, dmy, weekday } from "./labels";
import Lantern from "./Lantern";
import StepPicture from "./StepPicture";
import type { ResearchData } from "./store";

/** The task's title in the current language; ids from older task banks stay as saved. */
const taskTitle = (id: string) => {
  const task = findTask(id);
  return task ? textOf(task.title) : id;
};
const minutes = (n: number) => `${decimal(n, Number.isInteger(n) ? 0 : 1)} phút`;
const PAGE = 24;

/** Every saved 20-minute session as a lantern; the one that is picked tells the rest. */
export default function Sessions({ data }: { data: ResearchData }) {
  const list = [...data.golden].sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
  const [picked, setPicked] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);
  const card = useRef<HTMLElement>(null);
  const session = list.find((g) => g.id === picked) ?? list[0];
  if (!session)
    return (
      <section className="ses-empty" data-ground="night" data-panel="">
        <NightScene />
        <h2 className="ui-h2">Chưa có phiên nào</h2>
        <p className="ui-lead">Phiên đầu tiên chỉ cần một việc vừa sức trên giấy và 20 phút không điện thoại.</p>
        <Link className="ui-btn" data-kind="gold" data-size="lg" to="/tap-trung-vang/nhiem-vu">
          Bắt đầu 20 phút
          <ArrowRight size={20} className="ui-go" aria-hidden="true" />
        </Link>
        <span className="ses-lamp">
          <Lantern share={null} />
        </span>
      </section>
    );
  const facts: [string, string][] = [
    ["Em ghi", COMPLETIONS[session.completion]],
    ["Em đoán đã ngồi", session.feltMinutes === null ? "Không ghi" : minutes(session.feltMinutes)],
    ["Xao nhãng", `${session.distractions} lần`],
    ["Trong đó, muốn cầm điện thoại", session.phoneUrges === null ? "Không ghi" : `${session.phoneUrges} lần`],
    ["Em tự chấm mức tập trung", `${session.focusRating} trên 5`],
  ];
  return (
    <div className="ses">
      <article className="ses-card" data-ground="night" data-panel="" ref={card} aria-live="polite">
        <div className="ses-sky">
          <NightScene />
          <p key={session.id}>
            <strong>{decimal(session.focusedMinutes, Number.isInteger(session.focusedMinutes) ? 0 : 1)}</strong>
            phút theo đồng hồ
          </p>
          <span className="ses-lamp" key={`l-${session.id}`}>
            <Lantern share={session.focusedMinutes / (session.plannedMinutes || 20)} />
          </span>
        </div>
        <div className="ses-facts" key={`f-${session.id}`}>
          <h2 className="ui-h2">{taskTitle(session.taskId)}</h2>
          <p className="ui-p">
            {`${weekday(session.date)}, ${dmy(session.date)}. ${session.endedEarly ? "Em dừng sớm phiên này." : isFullSession(session) ? "Trọn vẹn, không lần xao nhãng nào." : "Em ngồi đủ thời gian."}`}
          </p>
          <dl className="ui-facts">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </article>
      <section className="ses-river" data-ground="night" aria-labelledby="ss-all">
        <h2 id="ss-all" className="ui-h3">
          {list.length} phiên đã lưu
        </h2>
        <ul className="ses-lamps">
          {list.slice(0, shown).map((g, i) => (
            <li key={g.id} style={{ "--i": Math.min(i, 24) } as CSSProperties}>
              <button
                type="button"
                aria-pressed={g.id === session.id}
                aria-label={`${weekday(g.date)} ${dm(g.date)}, ${taskTitle(g.taskId)}, ${minutes(g.focusedMinutes)}`}
                onClick={() => {
                  setPicked(g.id);
                  card.current?.scrollIntoView?.({ behavior: prefersLessMotion() ? "auto" : "smooth", block: "nearest" });
                }}
              >
                <span style={{ "--n": i } as CSSProperties}>
                  <Lantern share={g.focusedMinutes / (g.plannedMinutes || 20)} />
                </span>
                {dm(g.date)}
              </button>
            </li>
          ))}
        </ul>
        {list.length > shown && (
          <button type="button" className="ui-btn" data-kind="soft" onClick={() => setShown((n) => n + PAGE)}>
            Xem thêm {Math.min(PAGE, list.length - shown)} phiên
          </button>
        )}
      </section>
      <section className="rx-next" aria-labelledby="ses-more">
        <StepPicture id="index-again" />
        <div>
          <h2 id="ses-more" className="ui-h3">
            Em có tập trung tốt hơn không?
          </h2>
          <p className="ui-p">Trang Tiến trình so các phiên này theo từng tuần.</p>
        </div>
        <Link className="ui-btn" to="/hanh-trinh">
          Xem Tiến trình
          <ArrowRight size={19} className="ui-go" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
