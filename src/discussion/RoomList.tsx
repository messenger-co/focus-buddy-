import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import Keyhole from "../doors/Keyhole";
import { SPRING_LAYOUT } from "../foundation/motionTokens";
import Avatar from "./Avatar";
import NameForm from "./NameForm";
import RoomWindow from "./RoomArt";
import { CHANNEL_CATEGORIES, STUDENT_STATUS_LABELS, type StudentPresence } from "./discordTypes";
import { classLabel, isNews, whenShort } from "./threads";
import type { useDiscordDiscussion } from "./useDiscordDiscussion";
import { useSay } from "../foundation/reader";

export type Room = ReturnType<typeof useDiscordDiscussion>;

/** The school at night, one window a room: its light is on while somebody is inside. */
export default function RoomList({
  room,
  others,
  seen,
  replace,
  onEnter,
}: {
  room: Room;
  /** Everyone online but this student. */
  others: StudentPresence[];
  seen: Record<string, string>;
  /** A room is already open beside the list, so moving on does not add a step to the back button. */
  replace: boolean;
  onEnter: () => void;
}) {
  const say = useSay();
  const [editing, setEditing] = useState(false);
  const me = room.profile;
  return (
    <section className="tl-rooms" data-ground="night" aria-labelledby="tl-rooms-title">
      <Keyhole id="diem-mu" />
      <div className="tl-rooms-top">
        <h2 id="tl-rooms-title" className="ui-h4">
          Chọn một phòng
        </h2>
        <p>
          <span className="tl-lamp" aria-hidden="true" />
          Sáng đèn là có người trong phòng.
        </p>
      </div>
      <nav aria-label="Các phòng thảo luận">
        {CHANNEL_CATEGORIES.map((group) => {
          const rooms = room.channels.filter((c) => c.category === group.id);
          return (
            <div key={group.id} style={{ "--floors": Math.ceil(rooms.length / 2) } as CSSProperties}>
              <h3>{group.label}</h3>
              <ul>
                {rooms.map((c) => {
                  const here = others.filter((m) => m.channelId === c.id);
                  const last = room.latest[c.id];
                  const current = c.id === room.activeChannelId;
                  const news = !!last && !room.isOwn(last) && !current && isNews(seen, c.id, last);
                  return (
                    <li key={c.id} style={{ "--i": room.channels.indexOf(c) } as CSSProperties}>
                      <Link
                        id={`tl-room-${c.id}`}
                        className="tl-row"
                        to={{ search: `?phong=${c.id}` }}
                        replace={replace}
                        state={{ fromRooms: true }}
                        aria-current={current ? "true" : undefined}
                        data-news={news || undefined}
                        onClick={onEnter}
                      >
                        {current && (
                          <motion.span layoutId="tl-here" className="tl-here" transition={SPRING_LAYOUT} aria-hidden="true" />
                        )}
                        <RoomWindow id={c.id} lit={here.length > 0 || (current && "me")}>
                          {current && (
                            <motion.span layoutId="tl-mine" className="tl-mine" transition={SPRING_LAYOUT}>
                              <Avatar id={me.buddy} size={30} />
                            </motion.span>
                          )}
                          {here.length > 0 && (
                            <span className="tl-inside">
                              {here.slice(0, 3).map((m) => (
                                <Avatar key={m.clientId} id={m.buddy} size={30} />
                              ))}
                              {here.length > 3 && <b>+{here.length - 3}</b>}
                            </span>
                          )}
                          {last && here.length === 0 && !current && <small className="tl-when">{whenShort(last.createdAt)}</small>}
                          {news && <span className="tl-news" />}
                        </RoomWindow>
                        <strong>{c.name}</strong>
                        {here.length > 0 && <span className="ui-sr">, {here.length} bạn đang ở đây</span>}
                        {news && <span className="ui-sr">, có tin mới</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="tl-me" data-new={!room.profileConfigured || undefined}>
        {room.profileConfigured && <Avatar id={me.buddy} size={42} />}
        <p>
          <strong>{room.profileConfigured ? me.alias : say("Em chưa đặt tên")}</strong>
          <small>
            {room.profileConfigured
              ? `${classLabel(me.className)}, ${STUDENT_STATUS_LABELS[me.status].toLowerCase()}`
              : "Đặt tên để nhắn với các bạn."}
          </small>
        </p>
        <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => setEditing(true)}>
          {room.profileConfigured ? (
            <>
              Đổi<span className="ui-sr"> tên và hình</span>
            </>
          ) : (
            "Đặt tên"
          )}
        </button>
      </div>
      {editing && (
        <div className="tl-me-form">
          <NameForm
            profile={me}
            others={others}
            joining={!room.profileConfigured}
            onCancel={() => setEditing(false)}
            onSave={(next) => {
              const result = room.updateProfile(next);
              if (result.ok) setEditing(false);
              return result;
            }}
          />
        </div>
      )}
    </section>
  );
}
