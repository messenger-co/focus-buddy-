import { useState } from "react";
import { createPortal } from "react-dom";
import { BookOpenCheck } from "lucide-react";
import { CHALLENGES } from "../challenges/challenges";
import { useSay } from "../foundation/reader";
import { textOf, type FocusTask } from "../golden/taskBank";
import Modal from "../ui/Modal";
import TakePhoto from "./TakePhoto";
import "./work.css";

/** The session that has just ended. */
export type Ended = { title: string; task?: FocusTask; counted: boolean };

/** The team's scenarios come with their answers; work out of the student's own book is checked against the book. */
function Answers({ task }: { task?: FocusTask }) {
  const say = useSay();
  const scenario = CHALLENGES.find((c) => c.id === task?.challengeId);
  if (scenario)
    return (
      <ol className="wg-answers">
        {scenario.questions.map((q) => (
          <li key={q.prompt}>
            <p>{q.prompt}</p>
            <strong>{q.rubric}</strong>
          </li>
        ))}
      </ol>
    );
  if (!task) return <p className="ui-p">{say("Việc em tự đặt không có đáp án sẵn. Mở sách đối chiếu, hoặc hỏi thầy cô.")}</p>;
  return (
    <>
      <p className="ui-p">{say("Việc này làm từ sách vở của em nên không có một đáp án chung. Em tự soi lại:")}</p>
      <p className="wg-check">{textOf(task.check)}</p>
      <ol className="wg-answers">
        {task.steps.map((step) => (
          <li key={textOf(step)}>
            <p>{textOf(step)}</p>
          </li>
        ))}
      </ol>
    </>
  );
}

/** After the 20 minutes: look at the answers, or keep a photo of the page. */
export default function SessionDone({ ended, close }: { ended: Ended; close: () => void }) {
  const [answers, setAnswers] = useState(false);
  return createPortal(
    <Modal title={ended.title || "Hết phiên"} close={close}>
      {!ended.counted && <p className="ui-p">Phiên dừng trước khi hết giờ nên không được tính.</p>}
      <div className="wg-ways">
        <button type="button" className="ui-btn" data-kind="gold" aria-expanded={answers} onClick={() => setAnswers(!answers)}>
          <BookOpenCheck size={19} aria-hidden="true" />
          {answers ? "Ẩn đáp án" : "Xem đáp án"}
        </button>
        <TakePhoto title={ended.title || "Bài làm"} kind="line" />
      </div>
      {answers && <Answers task={ended.task} />}
      <p className="wg-private">Ảnh chỉ lưu trên máy này, không gửi đi đâu. Chụp trang giấy thôi, đừng chụp mặt người.</p>
    </Modal>,
    document.querySelector(".app") ?? document.body,
  );
}
