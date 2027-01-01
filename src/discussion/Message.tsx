import { useEffect, useRef, useState, type ReactNode } from "react";
import { DoorOpen, Ellipsis, Flag, Pin, Reply, Trash2 } from "lucide-react";
import { clock } from "../campaign/detoxTime";
import type { DiscordMessage } from "./discordTypes";
import { REACTIONS } from "./reactions";
import { useSay } from "../foundation/reader";

/** The words that were searched for, picked out of a message. */
function Marked({ text, find }: { text: string; find: string }) {
  if (!find) return <>{text}</>;
  const parts: ReactNode[] = [];
  const low = text.toLowerCase();
  let from = 0;
  for (let at = low.indexOf(find); at >= 0; at = low.indexOf(find, from)) {
    parts.push(text.slice(from, at), <mark key={at}>{text.slice(at, at + find.length)}</mark>);
    from = at + find.length;
  }
  return (
    <>
      {parts}
      {text.slice(from)}
    </>
  );
}

export interface MessageActions {
  react: (msg: DiscordMessage, key: string) => void;
  reply: (msg: DiscordMessage) => void;
  pin: (msg: DiscordMessage) => void;
  report: (msg: DiscordMessage) => void;
  remove: (msg: DiscordMessage) => void;
  /** Only for managers of the room. */
  sendOut?: (msg: DiscordMessage) => void;
  jump: (id: string) => void;
}

/** One bubble. Pressing it opens what can be done with it, in words. */
export default function Message({
  msg,
  own,
  erasable,
  fresh,
  flash,
  last,
  open,
  find,
  clientId,
  onOpen,
  act,
}: {
  msg: DiscordMessage;
  own: boolean;
  erasable: boolean;
  /** It arrived while the room was open, so it pops in. */
  fresh: boolean;
  flash: boolean;
  /** The end of a run carries the time. */
  last: boolean;
  open: boolean;
  find: string;
  clientId: string;
  onOpen: (open: boolean) => void;
  act: MessageActions;
}) {
  const say = useSay();
  const box = useRef<HTMLDivElement>(null);
  const [sure, setSure] = useState(false);
  const given = REACTIONS.map((r) => ({ ...r, who: msg.reactions[r.key] ?? [] })).filter((r) => r.who.length);
  const whose = own ? say("tin của em") : `tin của ${msg.alias}`;

  // The tray grows open; the list follows it, so its last row never ends up under the field.
  useEffect(() => {
    if (!open) return setSure(false);
    const end = performance.now() + 380;
    let frame = 0;
    const follow = () => {
      box.current?.scrollIntoView?.({ block: "nearest" });
      if (performance.now() < end) frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [open]);

  return (
    <div
      ref={box}
      id={`tin-${msg.id}`}
      className="tl-msg"
      data-own={own || undefined}
      data-fresh={fresh || undefined}
      data-flash={flash || undefined}
      data-open={open || undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          onOpen(false);
          box.current?.querySelector<HTMLElement>(".tl-more")?.focus();
        }
      }}
    >
      <div className="tl-line">
        <div
          className="tl-bubble"
          onClick={() => {
            // Selecting words to copy is not a press.
            if (!window.getSelection()?.toString()) onOpen(!open);
          }}
        >
          {own && <span className="ui-sr">{say("Em viết: ")}</span>}
          {msg.replyTo && (
            <button
              type="button"
              className="tl-quote"
              aria-label={`Xem tin của ${msg.replyTo.alias} đang được trả lời`}
              onClick={(e) => {
                e.stopPropagation();
                act.jump(msg.replyTo!.id);
              }}
            >
              <strong>{msg.replyTo.alias}</strong>
              <span>{msg.replyTo.excerpt}</span>
            </button>
          )}
          <p>
            <Marked text={msg.body} find={find} />
          </p>
        </div>
        <button
          type="button"
          className="tl-more"
          aria-expanded={open}
          aria-label={`Trả lời hoặc bày tỏ với ${whose}`}
          onClick={() => onOpen(!open)}
        >
          <Ellipsis size={20} aria-hidden="true" />
        </button>
      </div>
      {given.length > 0 && (
        <div className="tl-given">
          {given.map(({ key, say, Icon, tone, who }) => (
            <button
              key={key}
              type="button"
              data-colour={tone}
              aria-pressed={who.includes(clientId)}
              aria-label={`${say}: ${who.length} bạn`}
              onClick={() => act.react(msg, key)}
            >
              <span key={who.length}>
                <Icon size={16} aria-hidden="true" />
              </span>
              {who.length}
            </button>
          ))}
        </div>
      )}
      {open && (
        <div className="tl-tray">
          <div>
            <div className="tl-say" role="group" aria-label={`Bày tỏ với ${whose}`}>
              {REACTIONS.map(({ key, say, Icon, tone }) => (
                <button
                  key={key}
                  type="button"
                  data-colour={tone}
                  aria-pressed={(msg.reactions[key] ?? []).includes(clientId)}
                  onClick={() => {
                    act.react(msg, key);
                    onOpen(false);
                  }}
                >
                  <Icon size={22} aria-hidden="true" />
                  {say}
                </button>
              ))}
            </div>
            <div className="tl-do">
              <button type="button" onClick={() => act.reply(msg)}>
                <Reply size={18} aria-hidden="true" />
                Trả lời
              </button>
              <button type="button" onClick={() => act.pin(msg)}>
                <Pin size={18} aria-hidden="true" />
                {msg.pinned ? "Bỏ ghim" : "Ghim"}
              </button>
              {!own && (
                <button type="button" onClick={() => act.report(msg)}>
                  <Flag size={18} aria-hidden="true" />
                  Báo và ẩn bạn này
                </button>
              )}
              {!own && act.sendOut && (
                <button type="button" onClick={() => act.sendOut!(msg)}>
                  <DoorOpen size={18} aria-hidden="true" />
                  Mời ra khỏi phòng
                </button>
              )}
              {erasable && (
                <button type="button" data-sure={sure || undefined} onClick={() => (sure ? act.remove(msg) : setSure(true))}>
                  <Trash2 size={18} aria-hidden="true" />
                  {sure ? "Xóa thật nhé?" : "Xóa"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {(last || msg.pinned) && (
        <p className="tl-time">
          {msg.pinned && (
            <span>
              <Pin size={14} aria-hidden="true" /> Đã ghim
            </span>
          )}
          {last && <time dateTime={msg.createdAt}>{clock(msg.createdAt)}</time>}
        </p>
      )}
    </div>
  );
}
