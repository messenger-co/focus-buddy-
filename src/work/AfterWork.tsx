import { useContext, useState } from "react";
import { BookOpenCheck } from "lucide-react";
import { CHALLENGES } from "../challenges/challenges";
import { ReaderContext, useSay } from "../foundation/reader";
import { textOf, type FocusTask } from "../golden/taskBank";
import { copiesOf, usePhotos } from "./photos";
import SendTo from "./SendTo";
import TakePhoto from "./TakePhoto";
import { useSent } from "./useSent";
import "./work.css";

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

/** What comes after the 20 minutes: the answers, and a photo of the page for the student and, if they send it, for the teacher. */
export default function AfterWork({ title, task }: { title: string; task?: FocusTask }) {
  /** A teacher trying a session out has no gallery of their own. */
  const teaching = useContext(ReaderContext) === "teacher";
  const [answers, setAnswers] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const photos = usePhotos();
  const known = useSent(photos);
  const photo = photos?.find((one) => one.id === saved);
  return (
    <div className="wg-after">
      <div className="wg-ways">
        <button type="button" className="ui-btn" data-kind="gold" aria-expanded={answers} onClick={() => setAnswers(!answers)}>
          <BookOpenCheck size={19} aria-hidden="true" />
          {answers ? "Ẩn đáp án" : "Xem đáp án"}
        </button>
        {!teaching && <TakePhoto title={title || "Bài làm"} kind="line" label={photo ? "Chụp thêm trang nữa" : undefined} onSaved={setSaved} />}
      </div>
      {photo && (
        <div className="wg-new">
          <img src={photo.url} alt="Ảnh bài làm vừa chụp" />
          <SendTo key={photo.id} photo={photo.id} copies={copiesOf(photo.sent, known)} known={known} />
        </div>
      )}
      {answers && <Answers task={task} />}
      {!teaching && (
        <p className="wg-private">
          {known ? "Ảnh nằm trên máy này cho tới khi em gửi cho thầy cô." : "Ảnh nằm trên máy này."} Chụp trang giấy thôi, đừng chụp mặt người.
        </p>
      )}
    </div>
  );
}
