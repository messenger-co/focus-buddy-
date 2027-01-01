import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Poster } from "../ui/Poster";
import { DoorClosed } from "lucide-react";
import { untilText } from "./feed";
import RoomList from "./RoomList";
import Talk from "./Talk";
import { markSeen, readSeen } from "./threads";
import { useDiscordDiscussion } from "./useDiscordDiscussion";
import { useSay } from "../foundation/reader";
import "./discussion.css";

const PHOTOS = ["students-standee-1", "students-standee-4", "students-standee-3"];

/**
 * A list of rooms and the room that is open. On a phone they are two screens,
 * and the address says which one, so the phone's own back button works.
 */
export default function Discussion({ openAccount }: { openAccount: () => void }) {
  const say = useSay();
  const room = useDiscordDiscussion();
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const asked = params.get("phong");
  const open = room.channels.some((c) => c.id === asked) ? asked : null;
  const [seen, setSeen] = useState(readSeen);
  const title = useRef<HTMLHeadingElement>(null);
  /** Set by a press on a room or on the back arrow; the page then moves the keyboard along. */
  const moving = useRef<"in" | "out" | null>(null);
  const listAt = useRef(0);
  const { activeChannelId, switchChannel, latest, clientId } = room;
  const others = useMemo(
    () => room.members.filter((m) => !m.isBot && m.clientId !== clientId),
    [room.members, clientId],
  );

  useLayoutEffect(() => {
    if (open && open !== activeChannelId) switchChannel(open);
  }, [open, activeChannelId, switchChannel]);

  useEffect(() => {
    const way = moving.current;
    moving.current = null;
    if (way === "in") title.current?.focus({ preventScroll: true });
    if (way === "out") {
      window.scrollTo?.(0, listAt.current);
      document.getElementById(`tl-room-${activeChannelId}`)?.focus({ preventScroll: true });
    }
    // Only a change of screen moves the keyboard, so the room's id is left out.
  }, [open]);

  const { out } = room.care;

  // What has been on screen counts as read.
  const at = latest[activeChannelId]?.createdAt;
  useEffect(() => {
    if (at) setSeen((old) => markSeen(old, activeChannelId, at));
  }, [activeChannelId, at]);

  return (
    <div className="ui-page tl" data-open={open ? "" : undefined} data-no-reveal="">
      {out && (
        <section className="tl-out" role="status">
          <DoorClosed size={34} aria-hidden="true" />
          <h2 className="ui-h3">{say("Em đang ở ngoài phòng thảo luận")}</h2>
          <p className="ui-p">{say(`Người quản lý phòng đã mời em ra ngoài ${untilText(out.until)}. Nếu em thấy chưa đúng, hãy nói với thầy cô. Các trang khác em vẫn dùng như thường.`)}</p>
        </section>
      )}
      <div className="tl-desk" hidden={Boolean(out)}>
        <RoomList
          room={room}
          others={others}
          seen={seen}
          replace={!!open}
          onEnter={() => {
            if (!open) listAt.current = window.scrollY;
            moving.current = "in";
          }}
        />
        <Talk
          room={room}
          others={others}
          title={title}
          openAccount={openAccount}
          onLeave={() => {
            moving.current = "out";
            if ((state as { fromRooms?: boolean } | null)?.fromRooms) navigate(-1);
            else setParams({}, { replace: true });
          }}
        />
      </div>

      <section className="tl-yard" aria-labelledby="tl-yard">
        <div>
          <h2 id="tl-yard" className="ui-h2">
            Ở sân trường
          </h2>
          <p className="ui-p">Giờ ra chơi, các bạn đọc bảng giới thiệu về Não bỏng ngô. Chạm vào ảnh để xem lớn.</p>
        </div>
        <div className="tl-photos">
          {PHOTOS.map((id) => (
            <Poster key={id} id={id} among={PHOTOS} sizes="(max-width: 640px) 62vw, 260px" />
          ))}
        </div>
      </section>
    </div>
  );
}
