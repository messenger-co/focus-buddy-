import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft, Lightbulb, Pin, Reply, Search, Send, ShieldCheck, UserCog, WifiOff, X } from "lucide-react";
import { sampleRole } from "../sample/role";
import { clock } from "../campaign/detoxTime";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { Fold } from "../ui/Fold";
import Avatar from "./Avatar";
import ManagePanel, { type Leaving } from "./ManagePanel";
import Message, { type MessageActions } from "./Message";
import NameForm from "./NameForm";
import RoomWindow from "./RoomArt";
import type { Room } from "./RoomList";
import { HOUSE_RULES, STUDENT_STATUS_LABELS, type DiscordMessage, type StudentPresence } from "./discordTypes";
import { MAX_DISCUSSION_MESSAGE_LENGTH, normalizeMessageText } from "./moderation";
import { classLabel, dayLabel, groupMessages } from "./threads";
import { useSay } from "../foundation/reader";

const RULES_ROOM = "noi-quy";
const LIMIT = MAX_DISCUSSION_MESSAGE_LENGTH;
type Panel = "people" | "search" | "pins" | "checks" | "manage";

/** A drawer under the room's name. One is open at a time. */
function Drawer({ id, label, onClose, children }: { id: string; label: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="tl-drawer" id={id} role="region" aria-label={label}>
      <div>
        <button type="button" className="tl-tool" aria-label="Đóng" onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
        {children}
      </div>
    </div>
  );
}

/** Three dots that rise one after another while somebody writes. */
const Dots = () => (
  <span className="tl-dots" aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
);

/** One room: what was said in it, and the place to write. */
export default function Talk({
  room,
  others,
  title,
  onLeave,
  openAccount,
}: {
  room: Room;
  others: StudentPresence[];
  /** The room's name, so the page can hand the keyboard over to it. */
  title: RefObject<HTMLHeadingElement | null>;
  onLeave: () => void;
  openAccount: () => void;
}) {
  const say = useSay();
  const { activeChannel: channel, messages, isOwn, clientId } = room;
  const id = channel.id;
  const panelId = useId();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [replyTo, setReplyTo] = useState<DiscordMessage | null>(null);
  const [opened, setOpened] = useState("");
  const [flash, setFlash] = useState("");
  const [naming, setNaming] = useState(false);
  const [helping, setHelping] = useState(false);
  const [waiting, setWaiting] = useState("");
  const [missed, setMissed] = useState(0);
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const atEnd = useRef(true);
  const shown = useRef({ id, count: 0 });
  /** The room on screen and since when, set while rendering so its history counts as old at once. */
  const visit = useRef({ id: "", at: 0 });
  if (visit.current.id !== id) visit.current = { id, at: Date.now() };
  const sentAt = useRef(0);
  const entrances = useRef(new Map<string, boolean>());
  const sent = useRef<{ id: string; text: string; reply: DiscordMessage | null } | null>(null);

  const draft = drafts[id] ?? "";
  const write = (text: string) => setDrafts((old) => ({ ...old, [id]: text }));
  const find = query.trim().toLowerCase();
  const said = useMemo(
    () => messages.filter((m) => m.id !== "seed-rules-1" && (!find || m.body.toLowerCase().includes(find) || m.alias.toLowerCase().includes(find))),
    [messages, find],
  );
  const days = useMemo(() => groupMessages(said, isOwn), [said, isOwn]);
  const pins = messages.filter((m) => m.pinned && m.id !== "seed-rules-1");
  const people = room.members.filter((m) => !m.isBot);
  const typing = room.typingNames.slice(0, 2).join(" và ");
  // Shown at once while the message is being read by the filter, then replaced by the real one.
  const checking = room.sending && waiting && said.at(-1)?.body !== waiting ? waiting : "";

  // A new room starts at its latest message with every drawer closed.
  useEffect(() => {
    setPanel(null);
    setQuery("");
    setReplyTo(null);
    setOpened("");
    setHelping(false);
    setMissed(0);
    setLeaving(null);
  }, [id]);

  useLayoutEffect(() => {
    const box = log.current;
    const before = shown.current;
    shown.current = { id, count: said.length };
    if (!box || find) return;
    const moved = before.id !== id;
    const added = moved ? 0 : said.length - before.count;
    const last = said.at(-1);
    // An empty room starts at its question, not at the end of the suggestions.
    if (!last && !checking) return void box.scrollTo?.(0, 0);
    if (moved || atEnd.current || checking || (added > 0 && last && isOwn(last))) {
      atEnd.current = true;
      box.scrollTo?.({ top: box.scrollHeight, behavior: added === 1 && !prefersLessMotion() ? "smooth" : "auto" });
    } else if (added > 0) setMissed((n) => n + added);
  }, [id, said, find, checking, typing, isOwn]);

  // The field grows with what is written, up to about five lines.
  useLayoutEffect(() => {
    const box = field.current;
    if (!box) return;
    box.style.height = "auto";
    if (box.scrollHeight) box.style.height = `${Math.min(box.scrollHeight + 3, 150)}px`;
  }, [draft, id, room.profileConfigured]);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(""), 1800);
    return () => window.clearTimeout(timer);
  }, [flash]);

  // A notice with nothing to press leaves by itself.
  const { notice, canUndoHide, clearNotice, rejection } = room;
  useEffect(() => {
    if (!notice || canUndoHide) return;
    const timer = window.setTimeout(clearNotice, 6000);
    return () => window.clearTimeout(timer);
  }, [notice, canUndoHide, clearNotice]);

  /**
   * A message that arrives while the room is open makes an entrance, unless its
   * "Đang kiểm tra" bubble already did. Decided once, so nothing replays later.
   */
  function arrives(msg: DiscordMessage, own: boolean) {
    const known = entrances.current.get(msg.id);
    if (known !== undefined) return known;
    const now = Date.parse(msg.createdAt) > visit.current.at && !(own && Date.now() - sentAt.current > 220);
    entrances.current.set(msg.id, now);
    return now;
  }

  /** What was not sent goes back into the field, so nothing has to be written twice. */
  function giveBack() {
    const last = sent.current;
    sent.current = null;
    setWaiting("");
    if (!last) return;
    setDrafts((old) => ({ ...old, [last.id]: old[last.id] || last.text }));
    setReplyTo((now) => now ?? last.reply);
  }
  useEffect(() => {
    if (rejection) giveBack();
  }, [rejection]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const text = normalizeMessageText(draft);
    if (!text || room.sending) return;
    sent.current = { id, text: draft, reply: replyTo };
    sentAt.current = Date.now();
    setWaiting(text);
    write("");
    setHelping(false);
    setReplyTo(null);
    if (!(await room.sendMessage(text, replyTo))) giveBack();
  }
  function onKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    // On a phone the return key starts a new line; a keyboard that is still composing a letter keeps it.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    if (window.matchMedia?.("(pointer: coarse)")?.matches) return;
    event.preventDefault();
    void submit();
  }

  const toField = () =>
    window.setTimeout(() => {
      const box = field.current;
      box?.focus();
      box?.setSelectionRange(box.value.length, box.value.length);
    }, 40);
  /** Reading is open to everyone; a name is asked for at the first thing a student wants to say. */
  function asNamed(then: () => void) {
    if (!room.profileConfigured) return setNaming(true);
    then();
  }
  function begin(opener: string) {
    write(opener);
    if (room.profileConfigured) toField();
    else setNaming(true);
  }
  const askOut = (who: Leaving) => {
    setLeaving(who);
    setPanel("manage");
  };
  const act: MessageActions = {
    react: (msg, key) => asNamed(() => room.toggleReaction(msg.id, key)),
    reply: (msg) =>
      asNamed(() => {
        setReplyTo(msg);
        setOpened("");
        toField();
      }),
    pin: (msg) =>
      asNamed(() => {
        room.togglePin(msg.id);
        setOpened("");
      }),
    report: (msg) => {
      setOpened("");
      room.reportMessage(msg.id);
    },
    remove: (msg) => {
      setOpened("");
      room.deleteMessage(msg.id);
    },
    sendOut: room.care.manager
      ? (msg) => {
          setOpened("");
          askOut({ author: msg.authorId, alias: msg.alias });
        }
      : undefined,
    jump: (to) => {
      const target = document.getElementById(`tin-${to}`);
      if (!target) return;
      target.scrollIntoView?.({ block: "center", behavior: prefersLessMotion() ? "auto" : "smooth" });
      setFlash(to);
    },
  };

  const toggle = (next: Panel) => setPanel((now) => (now === next ? null : next));
  const close = () => {
    setPanel(null);
    setQuery("");
  };
  // Made-up talk (src/sample) lies on this device too, but nothing is wrong with the network.
  const offline = room.connectionState === "local" && !sampleRole();
  const openers = (
    <div className="ui-pills tl-openers">
      {channel.openers.map((text) => (
        <button key={text} type="button" onClick={() => begin(text)}>
          {text.trim().replace(/[:,]$/, "")}
          {/[?!]$/.test(text) ? "" : "…"}
        </button>
      ))}
    </div>
  );

  return (
    <section className="tl-talk" aria-labelledby="tl-room-name">
      <header className="tl-head">
        <button type="button" className="tl-tool tl-back" aria-label="Về danh sách phòng" onClick={onLeave}>
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <RoomWindow key={id} id={id} lit />
        <div>
          <h2 id="tl-room-name" className="ui-h4" ref={title} tabIndex={-1}>
            {channel.name}
          </h2>
          <p>{say(channel.topic)}</p>
        </div>
        <button
          type="button"
          className="tl-who"
          aria-expanded={panel === "people"}
          aria-controls={panel === "people" ? panelId : undefined}
          onClick={() => toggle("people")}
        >
          {offline ? (
            <>
              <WifiOff size={18} aria-hidden="true" />
              Ngoại tuyến
            </>
          ) : (
            <>
              {people.slice(0, 3).map((m) => (
                <Avatar key={m.clientId} id={m.buddy} size={26} />
              ))}
              {room.connectionState === "connecting" ? "Đang vào" : people.length ? `${people.length} người` : "Chưa có ai"}
            </>
          )}
        </button>
        {room.care.manager && (
          <button
            type="button"
            className="tl-tool"
            aria-label="Quản lý phòng"
            title="Quản lý phòng"
            aria-expanded={panel === "manage"}
            aria-controls={panel === "manage" ? panelId : undefined}
            onClick={() => {
              setLeaving(null);
              toggle("manage");
            }}
          >
            <UserCog size={21} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className="tl-tool"
          aria-label="Tìm trong phòng"
          aria-expanded={panel === "search"}
          aria-controls={panel === "search" ? panelId : undefined}
          onClick={() => (panel === "search" ? close() : setPanel("search"))}
        >
          <Search size={20} aria-hidden="true" />
        </button>
      </header>

      {pins.length > 0 && panel !== "pins" && (
        <button type="button" className="tl-pinned" onClick={() => toggle("pins")}>
          <Pin size={17} aria-hidden="true" />
          <span>
            <strong>{pins.length > 1 ? `${pins.length} tin đã ghim` : "Tin đã ghim"}</strong> {pins.at(-1)!.body}
          </span>
        </button>
      )}
      {panel === "pins" && (
        <Drawer id={panelId} label="Tin đã ghim" onClose={close}>
          <h3 className="ui-h4">Tin đã ghim</h3>
          {pins.length === 0 && <p className="ui-small">Phòng này không còn tin nào được ghim.</p>}
          <ul className="tl-list">
            {pins.map((m) => (
              <li key={m.id}>
                <Pin size={18} aria-hidden="true" />
                <p>
                  <strong>{m.alias}</strong>
                  {m.body}
                </p>
                <div>
                  <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => act.jump(m.id)}>
                    Xem tin
                  </button>
                  <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => act.pin(m)}>
                    Bỏ ghim
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Drawer>
      )}
      {panel === "manage" && room.care.manager && (
        <Drawer id={panelId} label="Quản lý phòng" onClose={close}>
          <ManagePanel room={room} leaving={leaving} onLeaving={setLeaving} />
        </Drawer>
      )}
      {panel === "search" && (
        <Drawer id={panelId} label="Tìm trong phòng" onClose={close}>
          <label className="ui-field">
            Tìm trong phòng {channel.name}
            <input
              className="ui-input"
              type="search"
              autoFocus
              value={query}
              placeholder="Một từ, hoặc tên bạn"
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <p className="ui-small" role="status">
            {find ? (said.length ? `Có ${said.length} tin.` : say("Không có tin nào khớp. Em thử một từ khác.")) : ""}
          </p>
        </Drawer>
      )}
      {panel === "people" && (
        <Drawer id={panelId} label="Ai đang ở đây" onClose={close}>
          <h3 className="ui-h4">
            {offline ? say("Em đang ngoại tuyến") : others.length ? `${people.length} người đang ở phòng thảo luận` : "Lúc này chưa có bạn nào khác"}
          </h3>
          {offline ? (
            <p className="ui-small">{say("Tin em viết chỉ lưu trên máy này. Khi có mạng, tải lại trang để gặp các bạn.")}</p>
          ) : (
            !others.length && <p className="ui-small">{say("Em cứ viết trước. Bạn vào sau vẫn đọc được.")}</p>
          )}
          <ul className="tl-list" hidden={!people.length}>
            {people.map((m) => {
              const at = room.channels.find((c) => c.id === m.channelId);
              return (
                <li key={m.clientId}>
                  <Avatar id={m.buddy} size={36} />
                  <p>
                    <strong>
                      {m.clientId !== clientId
                        ? m.alias
                        : room.profileConfigured
                          ? say(`${m.alias} (em)`)
                          : say("Em (chưa đặt tên)")}
                    </strong>
                    {classLabel(m.className)}, {STUDENT_STATUS_LABELS[m.status].toLowerCase()}
                  </p>
                  {at && at.id !== id && (
                    <Link className="ui-link" to={{ search: `?phong=${at.id}` }} replace state={{ fromRooms: true }}>
                      Sang {at.name}
                    </Link>
                  )}
                  {room.care.manager && m.clientId !== clientId && (
                    <button type="button" className="ui-link" onClick={() => askOut({ author: m.clientId, alias: m.alias })}>
                      Mời ra khỏi phòng
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {room.mutedCount > 0 && (
            <p className="tl-muted">
              {say("Em đang ẩn ")}{room.mutedCount} bạn.
              <button type="button" className="ui-link" onClick={room.unmuteAll}>
                Hiện lại
              </button>
            </p>
          )}
        </Drawer>
      )}
      {panel === "checks" && (
        <Drawer id={panelId} label="Cách kiểm tra tin nhắn" onClose={close}>
          <h3 className="ui-h4">Tin nhắn được kiểm tra thế nào?</h3>
          <p>
            Trước khi tin đến các bạn, bộ lọc của app tìm lời tục, số điện thoại, đường liên kết và nội dung không an toàn.
            {room.moderationStatus.groqConfigured
              ? " Sau đó AI đọc thêm một lượt."
              : " Khi kết nối được máy chủ, AI đọc thêm một lượt."}{" "}
            {say("Tin chưa phù hợp thì không gửi đi, và em được biết vì sao.")}
          </p>
          <p>{say("Thấy tin nào làm em lo? Chạm vào tin đó, chọn “Báo và ẩn bạn này”, rồi kể với thầy cô.")}</p>
          <dl className="ui-facts">
            <div>
              <dt>Tin đã kiểm tra</dt>
              <dd>{room.moderationStatus.checkedCount}</dd>
            </div>
            <div>
              <dt>Tin không cho gửi</dt>
              <dd>{room.moderationStatus.blockedCount}</dd>
            </div>
          </dl>
          {room.moderationLog.length > 0 && (
            <Fold title="Các lượt kiểm tra gần đây">
              <ul className="tl-list">
                {room.moderationLog.map((entry) => (
                  <li key={entry.id}>
                    <p>
                      <strong>{entry.decision === "block" ? "Không cho gửi" : "Cho gửi"}</strong>
                      {clock(entry.createdAt)}, phòng {room.channels.find((c) => c.id === entry.channelId)?.name ?? "khác"}. {entry.reason}
                    </p>
                  </li>
                ))}
              </ul>
            </Fold>
          )}
          {room.moderationStatus.groqConfigured && (
            <p className="ui-small">AI kiểm tra: {room.moderationStatus.model}, chạy trên Groq.</p>
          )}
          <button type="button" className="ui-link" onClick={openAccount}>
            Mở cài đặt tài khoản
          </button>
        </Drawer>
      )}

      <div className="tl-stage">
        <div
          key={id}
          ref={log}
          className="tl-log"
          role="log"
          aria-live="polite"
          aria-label={`Tin nhắn phòng ${channel.name}`}
          onScroll={(e) => {
            const box = e.currentTarget;
            atEnd.current = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
            if (atEnd.current && missed) setMissed(0);
          }}
        >
          {!find && (
            <div className="tl-opening" data-alone={said.length === 0 || undefined}>
              <RoomWindow id={id} lit live={said.length === 0} />
              <h3 className="ui-h3">{say(channel.prompt)}</h3>
              {id === RULES_ROOM ? (
                <ol>
                  {HOUSE_RULES.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ol>
              ) : (
                <>
                  <p>{said.length === 0 ? "Phòng chưa có tin nào. " : ""}Chạm vào một câu để viết tiếp.</p>
                  {openers}
                </>
              )}
            </div>
          )}
          {days.map((day) => (
            <div key={day.day} className="tl-day">
              <p>{dayLabel(day.day)}</p>
              {day.runs.map((run) => (
                <div key={run.key} className="tl-run" data-own={run.own || undefined}>
                  {!run.own && (
                    <p className="tl-by">
                      <Avatar id={run.first.buddy} size={36} />
                      <strong>{run.first.alias}</strong>
                      <span>{run.first.roleLabel || classLabel(run.first.className)}</span>
                    </p>
                  )}
                  {run.items.map((msg, i) => (
                    <Message
                      key={msg.id}
                      msg={msg}
                      own={run.own}
                      erasable={(run.own || room.care.manager) && room.canDelete(msg)}
                      fresh={arrives(msg, run.own)}
                      flash={flash === msg.id}
                      last={i === run.items.length - 1}
                      open={opened === msg.id}
                      find={find}
                      clientId={clientId}
                      onOpen={(open) => setOpened(open ? msg.id : "")}
                      act={act}
                    />
                  ))}
                </div>
              ))}
            </div>
          ))}
          {checking && (
            <div className="tl-run" data-own="">
              <div className="tl-msg" data-own="" data-checking="">
                <div className="tl-line">
                  <div className="tl-bubble">
                    <p>{checking}</p>
                  </div>
                </div>
                <p className="tl-time">Đang kiểm tra…</p>
              </div>
            </div>
          )}
          {typing && (
            <p className="tl-typing" aria-live="off">
              <Dots />
              {typing} đang viết
            </p>
          )}
        </div>
        {missed > 0 && (
          <button
            type="button"
            className="ui-btn tl-latest"
            data-size="sm"
            onClick={() => {
              const box = log.current;
              box?.scrollTo?.({ top: box.scrollHeight, behavior: prefersLessMotion() ? "auto" : "smooth" });
              setMissed(0);
            }}
          >
            <ArrowDown size={17} aria-hidden="true" />
            {missed} tin mới
          </button>
        )}
      </div>

      <div className="tl-dock" data-buddy-avoid="">
        {rejection ? (
          <div className="ui-alert tl-word" role="alert">
            <p>
              <strong>Tin này chưa được gửi.</strong> {rejection.reason}{say(" Em sửa lại rồi gửi nhé.")}
            </p>
            <button type="button" className="tl-tool" aria-label="Đóng lời nhắc" onClick={room.clearRejection}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        ) : (
          notice && (
            <div className="ui-note tl-word" role="status">
              <p>{notice}</p>
              {canUndoHide && (
                <button type="button" className="ui-link" onClick={room.undoHide}>
                  Hoàn tác
                </button>
              )}
              <button type="button" className="tl-tool" aria-label="Đóng lời nhắn" onClick={clearNotice}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          )
        )}
        {naming ? (
          <NameForm
            profile={room.profile}
            others={others}
            joining
            onCancel={() => setNaming(false)}
            onSave={(next) => {
              const result = room.updateProfile(next);
              if (result.ok) {
                setNaming(false);
                toField();
              }
              return result;
            }}
          />
        ) : !room.profileConfigured ? (
          <button type="button" className="tl-knock" onClick={() => setNaming(true)}>
            <Avatar id={room.profile.buddy} size={40} />
            <span>{draft || "Viết cho các bạn…"}</span>
            <b className="ui-btn">Đặt tên để nhắn</b>
          </button>
        ) : (
          <form onSubmit={(e) => void submit(e)}>
            {replyTo && (
              <div className="tl-replying">
                <Reply size={18} aria-hidden="true" />
                <p>
                  Trả lời <strong>{isOwn(replyTo) ? say("tin của em") : replyTo.alias}</strong>
                  <span>{replyTo.body}</span>
                </p>
                <button type="button" className="tl-tool" aria-label="Bỏ trả lời" onClick={() => setReplyTo(null)}>
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            )}
            {helping && openers}
            <div className="tl-write">
              <button
                type="button"
                className="tl-tool"
                aria-label="Gợi ý câu mở đầu"
                aria-expanded={helping}
                onClick={() => setHelping((on) => !on)}
              >
                <Lightbulb size={22} aria-hidden="true" />
              </button>
              <textarea
                ref={field}
                className="ui-textarea"
                rows={1}
                maxLength={LIMIT}
                value={draft}
                aria-label={`Nhắn vào phòng ${channel.name}`}
                placeholder="Viết cho các bạn…"
                onChange={(e) => {
                  write(e.target.value);
                  if (rejection) room.clearRejection();
                  room.sendTyping();
                }}
                onKeyDown={onKey}
              />
              <button
                type="submit"
                className="ui-btn tl-send"
                disabled={room.sending || !draft.trim()}
                // The field keeps the cursor, so a phone's keyboard stays open.
                onPointerDown={(e) => e.preventDefault()}
              >
                <Send size={19} aria-hidden="true" />
                <span>{room.sending ? "Đang gửi" : "Gửi"}</span>
              </button>
            </div>
          </form>
        )}
        {!naming && (
          <p className="tl-foot">
            <button type="button" aria-expanded={panel === "checks"} onClick={() => toggle("checks")}>
              <ShieldCheck size={17} aria-hidden="true" />
              Mỗi tin được kiểm tra trước khi gửi
            </button>
            {draft.length > LIMIT - 100 && <span role="status">Còn {LIMIT - draft.length} ký tự</span>}
          </p>
        )}
      </div>
    </section>
  );
}
