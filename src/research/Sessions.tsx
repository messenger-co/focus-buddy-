import { useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { decimal } from "../foundation/language";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { findTask, textOf } from "../golden/taskBank";
import { isFullSession } from "./analysis";
import { COMPLETIONS, dm, dmy, weekday } from "./labels";
import type { GoldenRecord, ResearchData } from "./store";

/** The task's title in the current language; ids from older task banks stay as saved. */
const taskTitle = (id: string) => {
  const task = findTask(id);
  return task ? textOf(task.title) : id;
};
const minutes = (n: number) => `${decimal(n, Number.isInteger(n) ? 0 : 1)} phút`;
const PAGE = 24;
const TURN = 2 * Math.PI * 44;

/** The part of a whole session that was done, as a golden arc. */
function Ring({ session }: { session: GoldenRecord }) {
  const part = Math.min(1, session.focusedMinutes / (session.plannedMinutes || 20));
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="44" />
      <circle cx="50" cy="50" r="44" strokeDasharray={`${(part * TURN).toFixed(1)} ${TURN.toFixed(1)}`} style={{ "--turn": TURN.toFixed(1) } as CSSProperties} />
    </svg>
  );
}

/** Every saved 20-minute session as a ring; the one that is picked tells the rest. */
export default function Sessions({ data }: { data: ResearchData }) {
  const list = [...data.golden].sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
  const [picked, setPicked] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);
  const card = useRef<HTMLElement>(null);
  const session = list.find((g) => g.id === picked) ?? list[0];
  if (!session)
    return (
      <section className="ss-empty" data-ground="night">
        <h2 className="ui-h2">Chưa có phiên nào</h2>
        <p className="ui-lead">Phiên đầu tiên chỉ cần một việc vừa sức trên giấy và 20 phút không điện thoại.</p>
        <Link className="ui-btn" data-kind="gold" data-size="lg" to="/tap-trung-vang/nhiem-vu">
          Bắt đầu 20 phút
          <ArrowRight size={20} className="ui-go" aria-hidden="true" />
        </Link>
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
    <div className="ss">
      <article className="ss-card" data-ground="night" ref={card} aria-live="polite">
        <div className="ss-ring" key={session.id}>
          <Ring session={session} />
          <p>
            <strong>{decimal(session.focusedMinutes, Number.isInteger(session.focusedMinutes) ? 0 : 1)}</strong>
            phút theo đồng hồ
          </p>
        </div>
        <div className="ss-facts" key={`f-${session.id}`}>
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
      <section aria-labelledby="ss-all">
        <h2 id="ss-all" className="ui-h3">
          {list.length} phiên đã lưu
        </h2>
        <ul className="ss-rings">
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
                <Ring session={g} />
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
      <Link className="ui-row ss-more" to="/hanh-trinh">
        <span className="ui-row-text">
          <strong>Em có tập trung tốt hơn không?</strong>
          <small>Trang Tiến trình so các phiên này theo từng tuần.</small>
        </span>
        <ArrowRight size={20} className="ui-go" aria-hidden="true" />
      </Link>
    </div>
  );
}
