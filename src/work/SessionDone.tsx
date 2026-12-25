import { createPortal } from "react-dom";
import { useSay } from "../foundation/reader";
import type { FocusTask } from "../golden/taskBank";
import Modal from "../ui/Modal";
import AfterWork from "./AfterWork";

/** The session that has just ended. */
export type Ended = { title: string; task?: FocusTask; counted: boolean };

/** The sheet that opens by itself when a session on the clock page is over: the answer, and the way into the gallery. */
export default function SessionDone({ ended, close }: { ended: Ended; close: () => void }) {
  const say = useSay();
  // A mission of the student's own has nothing to be held against.
  const answer = ended.task !== undefined;
  const word = ended.counted
    ? `Hết 20 phút rồi.${answer ? " Em so trang giấy với đáp án nhé." : ""}`
    : `Phiên dừng trước khi hết giờ nên không được tính.${answer ? " Em vẫn xem được đáp án." : ""}`;
  return createPortal(
    <Modal title={ended.title || "Hết phiên"} close={close}>
      <p className="ui-p wg-over">{say(word)}</p>
      <AfterWork title={ended.title} task={ended.task} sheet />
    </Modal>,
    document.querySelector(".app") ?? document.body,
  );
}
