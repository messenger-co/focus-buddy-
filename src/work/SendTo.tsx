import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Send, Undo2 } from "lucide-react";
import { GuestDoor } from "../account/guest";
import { useSend } from "../account/useSend";
import type { JoinedClass, SentWork } from "../streak/server";
import { MyClasses, recipient } from "./classes";
import { sendPhoto, takeBackCopy, type Copy } from "./photos";

/**
 * Whom a photo can go to, one button for each class, and whom it has gone to. Nothing is sent
 * without a press here.
 */
export default function SendTo({
  photo,
  copies,
  known,
}: {
  /** The photo's number on this device; null for one that was sent from another device. */
  photo: string | null;
  copies: readonly Copy[];
  /** What the server says about the student's photos; null until it has answered, and nothing can be sent before. */
  known: readonly SentWork[] | null;
}) {
  const classes = useContext(MyClasses);
  const signIn = useContext(GuestDoor);
  const { busy, problem, send } = useSend();
  /** What is under way: the class it goes to, or the copy that comes back. */
  const [doing, setDoing] = useState("");
  if (signIn)
    return (
      <p className="wg-hint">
        Muốn thầy cô xem bài? <button type="button" className="ui-link" onClick={signIn}>Đăng nhập</button> rồi vào lớp.
      </p>
    );
  if (!classes || (!known && !copies.length)) return null;
  if (!classes.length)
    return (
      <p className="wg-hint">
        Muốn thầy cô xem bài? <Link className="ui-link is-inline" to="/">Nhập mã lớp ở Trang chủ</Link> trước.
      </p>
    );
  const seenBy = (copy: Copy) => known?.find((one) => one.id === copy.id)?.seen ?? false;
  const left: readonly JoinedClass[] = photo && known ? classes.filter((one) => !copies.some((copy) => copy.class === one.id)) : [];
  const start = (what: string, work: () => Promise<void>) => {
    setDoing(what);
    void send(work);
  };
  return (
    <div className="wg-send">
      {copies.length > 0 && (
        <ul>
          {copies.map((copy) => (
            <li key={copy.id}>
              <span>
                <Check size={17} strokeWidth={2.6} aria-hidden="true" />
                {seenBy(copy) ? `${recipient(copy)} đã xem` : `Đã gửi ${recipient(copy)}`}
              </span>
              <button type="button" className="ui-btn" data-kind="line" data-size="sm" disabled={busy} onClick={() => start(copy.id, () => takeBackCopy(copy.id))}>
                <Undo2 size={16} aria-hidden="true" />
                {busy && doing === copy.id ? "Đang thu hồi…" : "Thu hồi"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {left.map((one) => (
        <button key={one.id} type="button" className="ui-btn" disabled={busy} onClick={() => start(one.id, () => sendPhoto(photo!, one))}>
          <Send size={18} aria-hidden="true" />
          {busy && doing === one.id ? "Đang gửi…" : `Gửi cho ${recipient(one)}`}
        </button>
      ))}
      {problem && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
      <p className="ui-sr" role="status">
        {!busy && copies.length > 0 ? `Đã gửi ${copies.map(recipient).join(" và ")}` : ""}
      </p>
    </div>
  );
}
