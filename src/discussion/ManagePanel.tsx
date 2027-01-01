import { useId, useState } from "react";
import { Megaphone } from "lucide-react";
import { Link } from "react-router-dom";
import { callAll, CALL_MAX } from "../site/server";
import { MANAGE_PATH, tellEverybody } from "../site/line";
import { TIMES, untilText } from "./feed";
import type { Room } from "./RoomList";

export type Leaving = { author: string; alias: string };

/** For managers only: a word to everybody, who is out, and sending somebody out. */
export default function ManagePanel({ room, leaving, onLeaving }: { room: Room; leaving: Leaving | null; onLeaving: (who: Leaving | null) => void }) {
  const id = useId();
  const [word, setWord] = useState("");
  const [wipe, setWipe] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const call = (text: string) =>
    callAll(room.profile.alias || "Quản lý trang", text).then(
      () => (tellEverybody(), true),
      () => false,
    );
  const run = async (work: Promise<boolean>, done: string) => {
    setBusy(true);
    const ok = await work;
    setBusy(false);
    setSaid(ok ? done : "Chưa làm được. Bạn kiểm tra mạng rồi thử lại sau vài giây.");
    return ok;
  };
  if (leaving)
    return (
      <>
        <h3 className="ui-h4">Mời {leaving.alias} ra khỏi phòng</h3>
        <p className="ui-small">Trong thời gian này bạn ấy không đọc và không nhắn được ở phòng thảo luận. Chọn bao lâu:</p>
        <label className="tl-wipe">
          <input type="checkbox" className="ui-tick" checked={wipe} onChange={(e) => setWipe(e.target.checked)} />
          <span>Xóa luôn mọi tin bạn ấy đã nhắn</span>
        </label>
        <div className="tl-manage">
          {TIMES.map(({ hours, label }) => (
            <button
              key={label}
              type="button"
              className="ui-btn"
              data-kind="line"
              data-size="sm"
              disabled={busy}
              onClick={async () => {
                if (!(await run(room.sendOut(leaving.author, leaving.alias, hours, wipe), `Đã mời ${leaving.alias} ra khỏi phòng.`))) return;
                setWipe(false);
                onLeaving(null);
              }}
            >
              {label}
            </button>
          ))}
          <button type="button" className="ui-link" onClick={() => onLeaving(null)}>
            Thôi
          </button>
        </div>
        <p className="ui-small" role="status">{said}</p>
      </>
    );
  return (
    <>
      <h3 className="ui-h4">Quản lý phòng</h3>
      <form
        className="tl-manage"
        onSubmit={async (e) => {
          e.preventDefault();
          if (word.trim() && (await run(call(word.trim()), "Đã báo cho mọi người, trên mọi trang."))) setWord("");
        }}
      >
        <label className="ui-field" htmlFor={id}>
          Nhắn cho mọi người, trên mọi trang
        </label>
        <textarea id={id} className="ui-textarea" rows={2} maxLength={CALL_MAX} value={word} onChange={(e) => setWord(e.target.value)} />
        <button type="submit" className="ui-btn" data-size="sm" disabled={busy || !word.trim()}>
          <Megaphone size={18} aria-hidden="true" />
          Báo cho mọi người
        </button>
      </form>
      <p className="ui-small" role="status">{said}</p>
      <p className="ui-small">Để xóa một tin hoặc mời ai ra khỏi phòng, chạm vào tin của bạn ấy.</p>
      <Link className="ui-link" to={MANAGE_PATH}>
        Xem ai đang ở trên trang, mời, xếp lớp
      </Link>
      {room.care.people.length > 0 && (
        <>
          <h4 className="ui-h4">Đang ở ngoài phòng</h4>
          <ul className="tl-list">
            {room.care.people.map((one) => (
              <li key={one.author}>
                <p>
                  <strong>{one.alias}</strong>
                  {untilText(one.until)}
                </p>
                <div>
                  <button type="button" className="ui-btn" data-kind="line" data-size="sm" disabled={busy} onClick={() => void run(room.letIn(one.author), `${one.alias} vào lại được rồi.`)}>
                    Cho vào lại
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
