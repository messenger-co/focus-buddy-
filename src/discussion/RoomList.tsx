import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { SPRING_LAYOUT } from "../foundation/motionTokens";
import Avatar from "./Avatar";
import Lamp from "./Lamp";
import NameForm from "./NameForm";
import { CHANNEL_CATEGORIES, STUDENT_STATUS_LABELS, type DiscordMessage, type StudentPresence } from "./discordTypes";
import { classLabel, isNews, whenShort } from "./threads";
import type { useDiscordDiscussion } from "./useDiscordDiscussion";

export type Room = ReturnType<typeof useDiscordDiscussion>;

const says = (msg: DiscordMessage, own: boolean) => `${own ? "Em" : msg.alias}: ${msg.body}`;

/** The rooms as a dark corridor: a window is lit while somebody is inside. */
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
  const [editing, setEditing] = useState(false);
  const me = room.profile;
  return (
    <section className="tl-rooms" data-ground="night" data-panel="" aria-labelledby="tl-rooms-title">
      <div className="tl-rooms-top">
        <h2 id="tl-rooms-title" className="ui-h4">
          Chọn một phòng
        </h2>
        <p>
          <Lamp lit /> Sáng đèn là có người trong phòng.
        </p>
      </div>
      <nav aria-label="Các phòng thảo luận">
        {CHANNEL_CATEGORIES.map((group) => (
          <div key={group.id}>
            <h3>{group.label}</h3>
            <ul>
              {room.channels
                .filter((c) => c.category === group.id)
                .map((c) => {
                  const here = others.filter((m) => m.channelId === c.id);
                  const last = room.latest[c.id];
                  const own = !!last && room.isOwn(last);
                  const current = c.id === room.activeChannelId;
                  const news = !own && !current && isNews(seen, c.id, last);
                  return (
                    <li key={c.id}>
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
                        <Lamp room={c.id} lit={here.length > 0 || (current && "me")} />
                        <span className="tl-row-text">
                          <strong>{c.name}</strong>
                          <small>{last ? says(last, own) : c.topic}</small>
                        </span>
                        <span className="tl-row-end">
                          {news && (
                            <span className="tl-news">
                              <span className="ui-sr">Có tin mới</span>
                            </span>
                          )}
                          {here.length > 0 ? (
                            <span className="tl-inside">
                              {here.slice(0, 3).map((m) => (
                                <Avatar key={m.clientId} id={m.buddy} size={24} />
                              ))}
                              {here.length > 3 && <b aria-hidden="true">+{here.length - 3}</b>}
                              <span className="ui-sr">{here.length} bạn đang ở đây</span>
                            </span>
                          ) : (
                            last && <time dateTime={last.createdAt}>{whenShort(last.createdAt)}</time>
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="tl-me">
        {room.profileConfigured && <Avatar id={me.buddy} size={42} />}
        <p>
          <strong>{room.profileConfigured ? me.alias : "Em chưa đặt tên"}</strong>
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
