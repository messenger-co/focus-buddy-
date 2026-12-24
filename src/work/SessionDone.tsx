import { createPortal } from "react-dom";
import type { FocusTask } from "../golden/taskBank";
import Modal from "../ui/Modal";
import AfterWork from "./AfterWork";

/** The session that has just ended. */
export type Ended = { title: string; task?: FocusTask; counted: boolean };

/** The sheet that opens when a session on the clock page is over. */
export default function SessionDone({ ended, close }: { ended: Ended; close: () => void }) {
  return createPortal(
    <Modal title={ended.title || "Hết phiên"} close={close}>
      {!ended.counted && <p className="ui-p">Phiên dừng trước khi hết giờ nên không được tính.</p>}
      <AfterWork title={ended.title} task={ended.task} />
    </Modal>,
    document.querySelector(".app") ?? document.body,
  );
}
