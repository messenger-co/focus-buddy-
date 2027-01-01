import { Link } from "react-router-dom";
import { Pin } from "lucide-react";
import { useSay } from "../foundation/reader";
import Avatar from "./Avatar";
import type { Leaving } from "./ManagePanel";
import type { Room } from "./RoomList";
import { STUDENT_STATUS_LABELS, type DiscordMessage } from "./discordTypes";
import { classLabel } from "./threads";

/** Three dots that rise one after another while somebody writes. */
export const Dots = () => (
  <span className="tl-dots" aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
);

/** Everybody who is in the discussion now, and where. */
export function People({ room, onOut }: { room: Room; onOut?: (who: Leaving) => void }) {
  const say = useSay();
  const people = room.members.filter((m) => !m.isBot);
  return (
    <ul className="tl-list" hidden={!people.length}>
      {people.map((m) => {
        const at = room.channels.find((c) => c.id === m.channelId);
        const me = m.clientId === room.clientId;
        return (
          <li key={m.clientId}>
            <Avatar id={m.buddy} size={36} />
            <p>
              <strong>{!me ? m.alias : room.profileConfigured ? say(`${m.alias} (em)`) : say("Em (chưa đặt tên)")}</strong>
              {classLabel(m.className)}, {STUDENT_STATUS_LABELS[m.status].toLowerCase()}
            </p>
            {at && at.id !== room.activeChannelId && (
              <Link className="ui-link" to={{ search: `?phong=${at.id}` }} replace state={{ fromRooms: true }}>
                Sang {at.name}
              </Link>
            )}
            {onOut && !me && (
              <button type="button" className="ui-link" onClick={() => onOut({ author: m.clientId, alias: m.alias })}>
                Mời ra khỏi phòng
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** What has been pinned in this room, with the way to it. */
export function Pins({ pins, onJump, onUnpin }: { pins: readonly DiscordMessage[]; onJump: (id: string) => void; onUnpin: (msg: DiscordMessage) => void }) {
  return (
    <ul className="tl-list">
      {pins.map((m) => (
        <li key={m.id}>
          <Pin size={18} aria-hidden="true" />
          <p>
            <strong>{m.alias}</strong>
            {m.body}
          </p>
          <div>
            <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => onJump(m.id)}>
              Xem tin
            </button>
            <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => onUnpin(m)}>
              Bỏ ghim
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
