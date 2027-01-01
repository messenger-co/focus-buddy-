import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import Keyhole from "../doors/Keyhole";
import { SPRING_LAYOUT } from "../foundation/motionTokens";
import { useSay } from "../foundation/reader";
import Avatar from "./Avatar";
import NameForm from "./NameForm";
import RoomWindow from "./RoomArt";
import { MAIN_ROOM, STUDENT_STATUS_LABELS, type DiscordChannel, type StudentPresence } from "./discordTypes";
import { classLabel, shortName, whenShort } from "./threads";
import { Dots } from "./parts";
import type { useDiscordDiscussion } from "./useDiscordDiscussion";

export type Room = ReturnType<typeof useDiscordDiscussion>;

/** A room somebody wrote in this week, or sits in now, stands before the quiet ones. */
const LIVELY_MS = 7 * 86_400_000;

/** The rooms as a list of talks: who wrote last, what, when, and how much is new. */
export default function RoomList({
  room,
  others,
  shown,
  seen,
  replace,
  onEnter,
}: {
  room: Room;
  /** Everyone online but this student. */
  others: StudentPresence[];
  /** The room that is open on the screen. */
  shown: string | null;
  seen: Record<string, string>;
  /** A room is already open beside the list, so moving on does not add a step to the back button. */
  replace: boolean;
  onEnter: () => void;
}) {
  const say = useSay();
  const [editing, setEditing] = useState(false);
  const me = room.profile;
  const { channels, latest } = room;
  // One list with its headings in it, so that a room glides to its new place instead of starting anew.
  const rows = useMemo((): (DiscordChannel | string)[] => {
    const at = (id: string) => Date.parse(latest[id]?.createdAt ?? "") || 0;
    const rest = channels.filter((c) => c.id !== MAIN_ROOM);
    const lively = rest.filter((c) => at(c.id) > Date.now() - LIVELY_MS || others.some((m) => m.channelId === c.id)).sort((a, b) => at(b.id) - at(a.id));
    return [
      ...channels.filter((c) => c.id === MAIN_ROOM),
      ...(lively.length ? ["Đang nói chuyện", ...lively] : []),
      lively.length ? "Các phòng khác" : "Phòng theo chủ đề",
      ...rest.filter((c) => !lively.includes(c)),
    ];
  }, [channels, latest, others]);

  return (
    <section className="tl-rooms" aria-labelledby="tl-title">
      <header className="tl-sky" data-ground="night">
        <Keyhole id="diem-mu" />
        <h1 id="tl-title">Phòng thảo luận</h1>
        <p>
          {others.length ? (
            <>
              <i aria-hidden="true" />
              {others.length} bạn đang ở đây
            </>
          ) : (
            say("Hỏi bài, góp ý và kể cách em giữ tập trung.")
          )}
        </p>
        {others.length > 0 && (
          <ul aria-label="Các bạn đang ở đây">
            {others.slice(0, 12).map((m) => (
              <li key={m.clientId}>
                <Link to={{ search: `?phong=${m.channelId}` }} replace={replace} state={{ fromRooms: true }} onClick={onEnter} title={`Sang phòng của ${m.alias}`}>
                  <Avatar id={m.buddy} size={42} />
                  <span>{shortName(m.alias)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </header>
      <nav aria-label="Các phòng thảo luận">
        <ul>
          {rows.map((c) => {
            if (typeof c === "string")
              return (
                <motion.li key={c === "Đang nói chuyện" ? "lively" : "quiet"} layout="position" transition={SPRING_LAYOUT}>
                  <h2>{c}</h2>
                </motion.li>
              );
            const here = others.filter((m) => m.channelId === c.id);
            const last = latest[c.id];
            const current = c.id === shown;
            const news = current ? 0 : room.newsIn(c.id, seen[c.id] ?? seen.since ?? "");
            const writing = room.typingIn(c.id);
            return (
              <motion.li key={c.id} layout="position" transition={SPRING_LAYOUT}>
                <Link
                  id={`tl-room-${c.id}`}
                  className="tl-row"
                  to={{ search: `?phong=${c.id}` }}
                  replace={replace}
                  state={{ fromRooms: true }}
                  aria-current={current ? "true" : undefined}
                  data-news={news > 0 || undefined}
                  data-end={news > 0 || here.length > 0 || undefined}
                  onClick={onEnter}
                >
                  {current && <motion.span layoutId="tl-here" className="tl-here" transition={SPRING_LAYOUT} aria-hidden="true" />}
                  <RoomWindow id={c.id} lit>
                    {here.length > 0 && <span className="tl-live" />}
                  </RoomWindow>
                  <span className="tl-row-text">
                    <strong>{c.name}</strong>
                    <small>
                      {writing.length ? (
                        <em>
                          <Dots />
                          {writing[0]} đang viết
                        </em>
                      ) : last ? (
                        <>
                          {room.isOwn(last) ? say("Em") : last.alias}: {last.body}
                        </>
                      ) : (
                        say(c.topic)
                      )}
                    </small>
                  </span>
                  <span className="tl-row-end">
                    {last && <time dateTime={last.createdAt}>{whenShort(last.createdAt)}</time>}
                    {news > 0 ? (
                      <b key={news}>{news > 99 ? "99+" : news}</b>
                    ) : (
                      here.length > 0 && (
                        <span className="tl-inside">
                          {here.slice(0, 3).map((m) => (
                            <Avatar key={m.clientId} id={m.buddy} size={22} />
                          ))}
                        </span>
                      )
                    )}
                  </span>
                  {here.length > 0 && <span className="ui-sr">, {here.length} bạn đang ở đây</span>}
                  {news > 0 && <span className="ui-sr">, {news} tin mới</span>}
                </Link>
              </motion.li>
            );
          })}
        </ul>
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
