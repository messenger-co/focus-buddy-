import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Megaphone, RotateCw, Send, Users, X } from "lucide-react";
import { useSay } from "../foundation/reader";
import { BOARD_PATH } from "../streak/paths";
import { visitId } from "./line";
import { placeName } from "./places";
import { noteDone, type Call, type Note } from "./server";
import "./site.css";

/** Seconds between the words "the page loads again" and the moment it does. */
const COUNT = 8;

function Notice({ icon, title, role, children, actions, onClose }: { icon: ReactNode; title: string; role: "alert" | "status"; children?: ReactNode; actions?: ReactNode; onClose?: () => void }) {
  return (
    <section className="mg-notice" role={role} data-ground="night">
      {icon}
      <div>
        <strong>{title}</strong>
        {children}
        {actions && <div className="mg-acts">{actions}</div>}
      </div>
      {onClose && (
        <button type="button" className="mg-x" aria-label="Cất thông báo" onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

/** Over whatever page is open, under its top bar. */
export default function Notices({
  call,
  notes,
  again,
  onCall,
  onNote,
}: {
  call: Call | null;
  notes: readonly Note[];
  again: boolean;
  onCall: (id: string) => void;
  onNote: (id: string) => void;
}) {
  const say = useSay();
  const navigate = useNavigate();
  const settle = (note: Note, to?: string) => {
    onNote(note.id);
    // If the server does not hear of it, the note comes once more on the next visit.
    noteDone(note.id, visitId()).catch(() => {});
    if (to) navigate(to);
  };
  return (
    <div className="mg-notices" data-over="" data-buddy-avoid="">
      {again && <Again />}
      {call && (
        <Notice key={call.id} icon={<Megaphone size={26} aria-hidden="true" />} title={`${call.alias} nhắn cả trang`} role="alert" onClose={() => onCall(call.id)}>
          <p>{call.body}</p>
        </Notice>
      )}
      {notes.map((note) => {
        if (note.kind === "class")
          return (
            <Notice
              key={note.id}
              icon={<Users size={26} aria-hidden="true" />}
              title={say(`Em vừa được thêm vào lớp ${note.title} của ${note.sender}`)}
              role="status"
              actions={
                <>
                  <button type="button" className="ui-btn" data-kind="gold" data-size="sm" onClick={() => settle(note)}>
                    Đã hiểu
                  </button>
                  <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => settle(note, BOARD_PATH)}>
                    {say("Xem lớp của em")}
                  </button>
                </>
              }
            >
              <p>{say("Thầy cô của lớp thấy tên em, và chỉ thấy ảnh bài làm em tự gửi. Nếu không phải lớp của em, em rời lớp ở Bảng xếp hạng.")}</p>
            </Notice>
          );
        const place = placeName(note.path);
        if (!place) return null;
        return (
          <Notice
            key={note.id}
            icon={<Send size={25} aria-hidden="true" />}
            title={say(`${note.sender} mời em`)}
            role="alert"
            actions={
              <>
                <button type="button" className="ui-btn" data-kind="gold" data-size="sm" onClick={() => settle(note, note.path!)}>
                  Vào ngay
                </button>
                <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => settle(note)}>
                  Để sau
                </button>
              </>
            }
          >
            <p>{note.path!.startsWith("/thao-luan") ? `Sang phòng “${place}” ở Thảo luận nhé.` : `Cùng vào “${place}” nhé.`}</p>
          </Notice>
        );
      })}
    </div>
  );
}

function Again() {
  const [left, setLeft] = useState(COUNT);
  useEffect(() => {
    if (left <= 0) return window.location.reload();
    const timer = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [left]);
  return (
    <Notice
      icon={<RotateCw size={25} aria-hidden="true" />}
      title="Trang sắp tải lại"
      role="status"
      actions={
        <button type="button" className="ui-btn" data-kind="gold" data-size="sm" onClick={() => window.location.reload()}>
          Tải lại ngay
        </button>
      }
    >
      <p>Người quản lý vừa khởi động lại trang. Còn {Math.max(left, 0)} giây.</p>
    </Notice>
  );
}
