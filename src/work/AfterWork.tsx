import { useContext, useState, type CSSProperties } from "react";
import { Lock, RotateCcw } from "lucide-react";
import CaseEnd from "../case/CaseEnd";
import { episodeOf } from "../case/episodes";
import { CHALLENGES } from "../challenges/challenges";
import { ReaderContext, useSay } from "../foundation/reader";
import { textOf, type FocusTask } from "../golden/taskBank";
import { copiesOf, usePhotos } from "./photos";
import HowTo from "./HowTo";
import SendTo from "./SendTo";
import TakePhoto from "./TakePhoto";
import { useAnswer } from "./useAnswer";
import { useSent } from "./useSent";
import "./work.css";

/** The team's scenarios come with their answers. The app's own tasks come with a worked example, on paper like the student's page. */
function Answer({ task }: { task?: FocusTask }) {
  const say = useSay();
  const scenario = CHALLENGES.find((c) => c.id === task?.challengeId);
  const episode = episodeOf(task?.id);
  const { answer, failed, again } = useAnswer(scenario || episode ? undefined : task?.id);
  if (episode) return <CaseEnd episode={episode} />;
  if (scenario)
    return (
      <section aria-labelledby="wg-answer">
        <h3 id="wg-answer" className="ui-h4">
          Đáp án
        </h3>
        <ol className="wg-answers">
          {scenario.questions.map((q) => (
            <li key={q.prompt}>
              <p>{q.prompt}</p>
              <strong>{q.rubric}</strong>
            </li>
          ))}
        </ol>
      </section>
    );
  if (!task) return <p className="ui-p">{say("Việc em tự đặt không có đáp án sẵn. Mở sách đối chiếu, hoặc hỏi thầy cô.")}</p>;
  const [about, ...lines] = answer ?? [""];
  return (
    <section aria-labelledby="wg-answer">
      <h3 id="wg-answer" className="ui-h4">
        Đáp án tham khảo
      </h3>
      {answer ? (
        <div className="wg-sample" data-ground="paper">
          <p>{about}</p>
          {lines.map((line, i) => (
            <p key={line} style={{ "--n": i } as CSSProperties}>
              {line}
            </p>
          ))}
        </div>
      ) : failed ? (
        <p className="ui-alert" role="alert">
          Chưa tải được đáp án. Kiểm tra mạng rồi thử lại.{" "}
          <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={again}>
            Thử lại
          </button>
        </p>
      ) : (
        <p className="ui-p" role="status">
          Đang mở đáp án…
        </p>
      )}
      <p className="wg-check">
        {say("Em tự soi:")} {textOf(task.check)}
      </p>
      <p className="ui-small">
        {say("Bài của em khác mẫu là bình thường.")} {!task.reviewed && "Đáp án này do AI soạn, nhóm nghiên cứu chưa duyệt."}
      </p>
    </section>
  );
}

/** What comes after the 20 minutes: the answer to check one's page against, and the page itself into the gallery and, if the student sends it, to the teacher. */
export default function AfterWork({
  title,
  task,
  open,
  again,
  sheet = false,
}: {
  title: string;
  task?: FocusTask;
  /** The answer is there for whoever sat through the 20 minutes. Anybody else is shown how to do it. */
  open: boolean;
  /** Starts the same work over. */
  again?: () => void;
  sheet?: boolean;
}) {
  /** A teacher trying a session out has no gallery of their own. */
  const teaching = useContext(ReaderContext) === "teacher";
  const [saved, setSaved] = useState<string | null>(null);
  const photos = usePhotos();
  const known = useSent(photos);
  const photo = photos?.find((one) => one.id === saved);
  return (
    <div className="wg-after">
      {open ? (
        <Answer task={task} />
      ) : (
        <section aria-labelledby="wg-guide">
          <h3 id="wg-guide" className="ui-h4">
            Cách làm bài này
          </h3>
          <HowTo task={task} whole />
          {again && (
            <button type="button" className="ui-btn wg-again" data-kind="gold" data-size="lg" onClick={again}>
              <RotateCcw size={20} aria-hidden="true" />
              Làm lại 20 phút
            </button>
          )}
          {task && (
            <p className="ui-note wg-shut">
              <Lock size={20} aria-hidden="true" />
              Đáp án mở khi em làm trọn 20 phút.
            </p>
          )}
        </section>
      )}
      {!teaching && (
        // In the sheet it stays in sight however long the answer is.
        <div className="wg-add" data-sheet={(sheet && open) || undefined}>
          {photo && (
            <div className="wg-new">
              <img src={photo.url} alt="Ảnh bài làm vừa thêm" />
              <SendTo key={photo.id} photo={photo.id} copies={copiesOf(photo.sent, known)} known={known} />
            </div>
          )}
          <TakePhoto
            title={title || "Bài làm"}
            kind={photo || !open ? "line" : "gold"}
            label={photo ? "Thêm trang nữa" : undefined}
            hint={photo ? undefined : "Chụp trang giấy em vừa làm"}
            onSaved={setSaved}
          />
          <p className="wg-private">
            {known ? "Ảnh nằm trên máy này cho tới khi em gửi cho thầy cô." : "Ảnh nằm trên máy này."} Chụp trang giấy thôi, đừng chụp mặt người.
          </p>
        </div>
      )}
    </div>
  );
}
