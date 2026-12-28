import { Flag, LifeBuoy, PenLine } from "lucide-react";
import { useSay } from "../foundation/reader";
import { textOf, type FocusTask } from "../golden/taskBank";
import { useGuide } from "./useGuide";
import "./work.css";

/**
 * How to do a task, for whoever is not through with it. It helps to begin and to go on, and never
 * gives the answer. `whole`: the task itself stands in front of it, for it is not on the page.
 */
export default function HowTo({ task, whole = false }: { task?: FocusTask; whole?: boolean }) {
  const say = useSay();
  const { guide, failed, again } = useGuide(task?.id);
  if (!guide)
    return failed ? (
      <p className="ui-alert" role="alert">
        Chưa tải được hướng dẫn. Kiểm tra mạng rồi thử lại.{" "}
        <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={again}>
          Thử lại
        </button>
      </p>
    ) : (
      <p className="ui-p" role="status">
        Đang mở hướng dẫn…
      </p>
    );
  if ("hints" in guide) {
    const [scene, ...questions] = task!.steps;
    return (
      <div className="wg-how">
        {whole && <p>{textOf(scene)}</p>}
        {/* During a session the task stands above: there the situation is number 1, and the questions follow. */}
        <ol className="wg-hints" start={whole ? 1 : 2}>
          {guide.hints.map((hint, i) => (
            <li key={hint}>
              {whole && <strong>{textOf(questions[i])}</strong>}
              <p>{say(hint)}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  const rows = [
    { icon: <Flag />, name: "Bắt đầu thế nào?", text: guide.begin },
    { icon: <PenLine />, name: "Một dòng mẫu", text: guide.model },
    { icon: <LifeBuoy />, name: "Khi bí", text: guide.stuck },
  ];
  return (
    <div className="wg-how">
      {whole && task && (
        <ol className="wg-steps">
          {task.steps.map((step, i) => (
            <li key={i}>{textOf(step)}</li>
          ))}
        </ol>
      )}
      <dl>
        {rows.map((row) => (
          <div key={row.name}>
            <dt>
              {row.icon}
              {row.name}
            </dt>
            <dd>{say(row.text)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The same during a session: one line, opened by whoever is stuck. */
export const Stuck = ({ task, className }: { task?: FocusTask; className: string }) => (
  <details className={className}>
    <summary>Em bí? Xem cách làm</summary>
    <HowTo task={task} />
  </details>
);
