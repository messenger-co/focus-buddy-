import { createPortal } from "react-dom";
import { useSay, useShowing } from "../foundation/reader";
import type { FocusTask } from "../golden/taskBank";
import Modal from "../ui/Modal";
import { CareEarned } from "../care/CareBar";
import KeyEarned from "../doors/KeyEarned";
import LightEarned from "../together/LightEarned";
import AfterWork from "./AfterWork";

/** The session that has just ended. */
export type Ended = {
  title: string;
  task?: FocusTask;
  counted: boolean;
  /** Ended by the quick presses on the clock: the answer opens all the same. */
  tapped?: boolean;
};

/** The sheet that opens by itself when a session on the clock page is over: the answer, and the way into the gallery. */
export default function SessionDone({ ended, close, again }: { ended: Ended; close: () => void; again?: () => void }) {
  const say = useSay();
  // A mission of the student's own has nothing to be held against.
  const answer = ended.task !== undefined;
  const open = useShowing() || ended.counted || Boolean(ended.tapped);
  const word = ended.counted
    ? `Hết 20 phút rồi.${answer ? " Em so trang giấy với đáp án nhé." : ""}`
    : `Phiên dừng trước khi hết giờ nên không được tính.${answer && open ? " Em vẫn xem được đáp án." : ""}`;
  return createPortal(
    <Modal title={ended.title || "Hết phiên"} close={close}>
      <p className="ui-p wg-over">{say(word)}</p>
      {ended.counted && (
        <>
          <CareEarned />
          <KeyEarned />
          <LightEarned />
        </>
      )}
      <AfterWork title={ended.title} task={ended.task} open={open} again={again} sheet />
    </Modal>,
    document.querySelector(".app") ?? document.body,
  );
}
