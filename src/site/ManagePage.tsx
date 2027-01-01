import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Megaphone, RotateCw, Search, Send, UserMinus, UserPlus, Users } from "lucide-react";
import { oneLine } from "../account/text";
import { pageTitle } from "../shell/nav";
import { PLACES } from "./places";
import { tellEverybody, useLine, useManager } from "./line";
import {
  addToClass,
  CALL_MAX,
  callAll,
  endCall,
  invite,
  readOnline,
  readSchool,
  restartSite,
  takeFromClass,
  type Online,
  type School,
  type Visitor,
} from "./server";
import "./site.css";

const EVERY_MS = 10_000;
const SENDER_KEY = "focus-buddy-manager-name-v1";
const SENDER = "Quản lý trang";

/** One person, on however many tabs and devices. */
type Person = Visitor & { visits: string[] };
function peopleOf(list: readonly Visitor[]): Person[] {
  const all = new Map<string, Person>();
  for (const one of list) {
    const key = one.account ?? one.visit;
    const known = all.get(key);
    if (known) known.visits.push(one.visit);
    else all.set(key, { ...one, visits: [one.visit] });
  }
  return [...all.values()];
}
const ROLES = { student: "học sinh", teacher: "thầy cô", guest: "khách" } as const;
const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
const words = (reason: unknown) => (reason instanceof Error ? reason.message : "Chưa làm được. Bạn thử lại nhé.");

/** What is being done, and what came of it, in the words under the button. */
function useWork() {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ text: string; bad?: boolean } | null>(null);
  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    setSaid(null);
    try {
      setSaid({ text: await work() });
      return true;
    } catch (reason) {
      setSaid({ text: words(reason), bad: true });
      return false;
    } finally {
      setBusy(false);
    }
  };
  const line = (
    <p className="mg-said" role="status" data-bad={said?.bad || undefined}>
      {said?.text}
    </p>
  );
  return { busy, run, line };
}

/** For managers: who is there, a word to all of them, invitations, classes, and loading the site again everywhere. */
export default function ManagePage() {
  const manager = useManager();
  // The server needs a moment to say who this is; without a network it never does.
  const asked = useLine() !== null;
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(true), 6000);
    return () => window.clearTimeout(timer);
  }, []);
  const [online, setOnline] = useState<Online | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [problem, setProblem] = useState("");
  const look = useCallback(async () => {
    try {
      setOnline(await readOnline());
      setProblem("");
    } catch (reason) {
      setProblem(words(reason));
    }
  }, []);
  const lookAtSchool = useCallback(() => readSchool().then(setSchool, (reason) => setProblem(words(reason))), []);
  useEffect(() => {
    if (!manager) return;
    void look();
    void lookAtSchool();
    const often = window.setInterval(() => document.visibilityState === "visible" && void look(), EVERY_MS);
    return () => window.clearInterval(often);
  }, [manager, look, lookAtSchool]);

  const people = useMemo(() => peopleOf(online?.people ?? []), [online]);
  const [sender, setSender] = useState(() => {
    try {
      return localStorage.getItem(SENDER_KEY) || SENDER;
    } catch {
      return SENDER;
    }
  });
  const from = oneLine(sender, 40).trim() || SENDER;
  const keepSender = (name: string) => {
    setSender(name);
    try {
      localStorage.setItem(SENDER_KEY, name);
    } catch {
      /* For this visit only. */
    }
  };

  if (!manager)
    return (
      <div className="ui-page">
        <header className="ui-top">
          <h1 className="ui-h1">Quản lý trang</h1>
          <p className="ui-p" role="status">
            {asked || late ? "Trang này dành cho người quản lý. Nếu bạn là người quản lý, hãy đăng nhập đúng tài khoản." : "Đang mở…"}
          </p>
        </header>
        {(asked || late) && (
          <Link className="ui-btn" to="/">
            Về trang chủ
          </Link>
        )}
      </div>
    );
  return (
    <div className="ui-page mg">
      <Now people={people} loaded={online !== null} />
      {problem && (
        <p className="ui-alert" role="alert">
          {problem}
        </p>
      )}
      <div className="mg-desk">
        <People people={people} school={school} from={from} changed={() => void Promise.all([look(), lookAtSchool()])} />
        <div className="mg-side">
          <Word online={online} from={from} sender={sender} onSender={keepSender} changed={look} />
          <Classes school={school} changed={() => void lookAtSchool()} />
        </div>
      </div>
    </div>
  );
}

function Now({ people, loaded }: { people: Person[]; loaded: boolean }) {
  const [sure, setSure] = useState(false);
  const { busy, run, line } = useWork();
  const count = (role: Visitor["role"]) => people.filter((one) => one.role === role).length;
  return (
    <section className="mg-now" data-ground="night" aria-labelledby="mg-title">
      <div>
        <h1 id="mg-title" className="ui-h4">
          Quản lý trang
        </h1>
        <p className="mg-count" aria-live="polite">
          <b key={people.length}>{loaded ? people.length : "…"}</b> người đang ở đây
        </p>
        <p>
          {(["student", "teacher", "guest"] as const)
            .filter((role) => count(role))
            .map((role) => `${count(role)} ${ROLES[role]}`)
            .join(", ") || "Đang đếm…"}
          . Số này tự cập nhật.
        </p>
      </div>
      <div className="mg-again">
        {sure ? (
          <>
            <p>Mọi trang đang mở sẽ tải lại. Ai đang trong phiên 20 phút thì tải lại khi xong phiên.</p>
            <div className="mg-acts">
              <button
                type="button"
                className="ui-btn"
                data-kind="gold"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await restartSite();
                    tellEverybody();
                    setSure(false);
                    return "Đã khởi động lại. Các trang đang mở sẽ tải lại trong ít giây.";
                  })
                }
              >
                Khởi động lại
              </button>
              <button type="button" className="ui-btn" data-kind="line" onClick={() => setSure(false)}>
                Thôi
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="ui-btn" data-kind="line" onClick={() => setSure(true)}>
            <RotateCw size={19} aria-hidden="true" />
            Khởi động lại trang
          </button>
        )}
        {line}
      </div>
    </section>
  );
}

/** A tick, a face and a name: the same row in both lists. */
function Row({ name, note, ticked, onTick, children }: { name: string; note: string; ticked: boolean; onTick: (on: boolean) => void; children?: ReactNode }) {
  return (
    <li className="mg-row">
      <label>
        <input type="checkbox" className="ui-tick" checked={ticked} onChange={(e) => onTick(e.target.checked)} />
        <span className="mg-face" aria-hidden="true">
          {name.split(" ").at(-1)!.charAt(0).toLocaleUpperCase("vi")}
        </span>
        <span>
          <strong>{name}</strong>
          <small>{note}</small>
        </span>
      </label>
      {children}
    </li>
  );
}

const PlaceOptions = () => (
  <>
    {PLACES.map((group) => (
      <optgroup key={group.title} label={group.title}>
        {group.places.map((place) => (
          <option key={place.path} value={place.path}>
            {place.name}
          </option>
        ))}
      </optgroup>
    ))}
  </>
);

function People({ people, school, from, changed }: { people: Person[]; school: School | null; from: string; changed: () => void }) {
  const id = useId();
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [place, setPlace] = useState(PLACES[0].places[0].path);
  const [group, setGroup] = useState("");
  const { busy, run, line } = useWork();
  const keyOf = (one: Person) => one.account ?? one.visit;
  const others = people.filter((one) => !one.me);
  const chosen = others.filter((one) => ticked.has(keyOf(one)));
  const students = chosen.filter((one) => one.role === "student");
  const into = group || school?.classes[0]?.id || "";
  const all = others.length > 0 && chosen.length === others.length;
  return (
    <section className="mg-card" aria-labelledby={id}>
      <header>
        <h2 id={id} className="ui-h3">
          Ai đang ở đây
        </h2>
        {others.length > 0 && (
          <label className="mg-all">
            <input type="checkbox" className="ui-tick" checked={all} onChange={(e) => setTicked(new Set(e.target.checked ? others.map(keyOf) : []))} />
            Chọn tất cả
          </label>
        )}
      </header>
      {others.length === 0 && <p className="ui-p">Lúc này chưa có ai khác mở trang.</p>}
      <ul className="mg-list">
        {others.map((one) => {
          const name = one.name || (one.role === "teacher" ? "Thầy cô chưa điền tên" : "Khách");
          const note = [one.username && `@${one.username}`, one.classes.length ? `lớp ${one.classes.join(", ")}` : one.role === "student" ? "chưa vào lớp nào" : one.role === "teacher" ? "thầy cô" : "không có tài khoản"]
            .filter(Boolean)
            .join(", ");
          return (
            <Row
              key={keyOf(one)}
              name={name}
              note={note}
              ticked={ticked.has(keyOf(one))}
              onTick={(on) =>
                setTicked((old) => {
                  const next = new Set(old);
                  if (on) next.add(keyOf(one));
                  else next.delete(keyOf(one));
                  return next;
                })
              }
            >
              <span className="mg-at">{pageTitle(one.page)}</span>
            </Row>
          );
        })}
      </ul>
      {others.length > 0 && (
        <div className="mg-do">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                const asked = await invite(all ? null : chosen.flatMap((one) => one.visits), place, from);
                tellEverybody();
                return asked ? "Đã gửi lời mời. Ai đang trong phiên 20 phút sẽ thấy khi xong phiên." : "Các bạn này vừa rời trang.";
              });
            }}
          >
            <label htmlFor={`${id}-to`}>{chosen.length ? `Mời ${chosen.length} người vào` : "Chọn người ở trên để mời vào"}</label>
            <select id={`${id}-to`} className="ui-select" value={place} onChange={(e) => setPlace(e.target.value)}>
              <PlaceOptions />
            </select>
            <button type="submit" className="ui-btn" disabled={busy || !chosen.length}>
              <Send size={18} aria-hidden="true" />
              Mời
            </button>
          </form>
          {Boolean(school?.classes.length) && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  const added = await addToClass(into, students.map((one) => one.account!));
                  tellEverybody();
                  changed();
                  return added ? `Đã thêm ${added} học sinh vào lớp. Các em nhận được thông báo.` : "Các em này đã ở trong lớp rồi.";
                });
              }}
            >
              <label htmlFor={`${id}-class`}>{students.length ? `Thêm ${students.length} học sinh vào` : "Chọn học sinh có tài khoản để thêm vào"}</label>
              <select id={`${id}-class`} className="ui-select" value={into} onChange={(e) => setGroup(e.target.value)}>
                {school!.classes.map((one) => (
                  <option key={one.id} value={one.id}>
                    Lớp {one.name}, {one.teacher}
                  </option>
                ))}
              </select>
              <button type="submit" className="ui-btn" data-kind="line" disabled={busy || !students.length}>
                <UserPlus size={18} aria-hidden="true" />
                Thêm
              </button>
            </form>
          )}
          {line}
        </div>
      )}
    </section>
  );
}

function Word({ online, from, sender, onSender, changed }: { online: Online | null; from: string; sender: string; onSender: (name: string) => void; changed: () => Promise<void> }) {
  const id = useId();
  const [text, setText] = useState("");
  const { busy, run, line } = useWork();
  return (
    <section className="mg-card" aria-labelledby={id}>
      <h2 id={id} className="ui-h3">
        Nhắn cho cả trang
      </h2>
      <p className="ui-p">Lời nhắn hiện trên mọi trang, kèm một tiếng chuông. Trong phiên 20 phút thì hiện mà không kêu.</p>
      <form
        className="mg-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const sent = await run(async () => {
            await callAll(from, text.trim());
            tellEverybody();
            void changed();
            return "Đã nhắn. Ai mở trang trong 24 giờ tới cũng thấy.";
          });
          if (sent) setText("");
        }}
      >
        <label className="ui-field" htmlFor={`${id}-text`}>
          Lời nhắn
        </label>
        <textarea id={`${id}-text`} className="ui-textarea" rows={3} maxLength={CALL_MAX} value={text} onChange={(e) => setText(e.target.value)} />
        <label className="ui-field" htmlFor={`${id}-from`}>
          Người gửi
        </label>
        <input id={`${id}-from`} className="ui-input" maxLength={40} value={sender} autoComplete="off" onChange={(e) => onSender(e.target.value)} />
        <button type="submit" className="ui-btn" data-kind="gold" disabled={busy || !text.trim()}>
          <Megaphone size={19} aria-hidden="true" />
          Nhắn cho mọi người
        </button>
      </form>
      {line}
      {Boolean(online?.calls.length) && (
        <ul className="mg-calls">
          {online!.calls.map((one, i) => (
            <li key={one.id}>
              <p>
                <strong>{i ? "Trước đó" : "Đang hiện"}</strong>
                {one.body}
              </p>
              <button type="button" className="ui-link" disabled={busy} onClick={() => void run(async () => (await endCall(one.id), tellEverybody(), await changed(), "Đã gỡ lời nhắn."))}>
                Gỡ
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Classes({ school, changed }: { school: School | null; changed: () => void }) {
  const id = useId();
  const [picked, setPicked] = useState("");
  const [find, setFind] = useState("");
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const { busy, run, line } = useWork();
  const one = school?.classes.find((c) => c.id === picked) ?? school?.classes[0];
  const inside = school?.students.filter((s) => one && s.classes.includes(one.id)) ?? [];
  const looked = plain(find.trim());
  const outside = school?.students.filter((s) => one && !s.classes.includes(one.id) && (!looked || plain(`${s.name} ${s.username}`).includes(looked))) ?? [];
  const chosen = outside.filter((s) => ticked.has(s.id));
  return (
    <section className="mg-card" aria-labelledby={id}>
      <h2 id={id} className="ui-h3">
        Xếp lớp
      </h2>
      {school && !one && <p className="ui-p">Chưa có lớp nào. Thầy cô tạo lớp ở Góc thầy cô, rồi lớp hiện ở đây.</p>}
      {one && (
        <>
          <label className="ui-field" htmlFor={`${id}-class`}>
            Lớp
          </label>
          <select
            id={`${id}-class`}
            className="ui-select"
            value={one.id}
            onChange={(e) => {
              setPicked(e.target.value);
              setTicked(new Set());
            }}
          >
            {school!.classes.map((c) => (
              <option key={c.id} value={c.id}>
                Lớp {c.name}, {c.teacher}
              </option>
            ))}
          </select>
          <h3 className="ui-h4">
            <Users size={19} aria-hidden="true" /> {inside.length ? `${inside.length} em trong lớp` : "Lớp chưa có em nào"}
          </h3>
          {inside.length > 0 && (
            <ul className="mg-in">
              {inside.map((s) => (
                <li key={s.id}>
                  {s.name}
                  <button
                    type="button"
                    className="mg-x"
                    aria-label={`Đưa ${s.name} ra khỏi lớp ${one.name}`}
                    title="Đưa ra khỏi lớp"
                    disabled={busy}
                    onClick={() => void run(async () => (await takeFromClass(one.id, s.id), changed(), `Đã đưa ${s.name} ra khỏi lớp ${one.name}.`))}
                  >
                    <UserMinus size={17} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label className="ui-field" htmlFor={`${id}-find`}>
            Thêm học sinh vào lớp {one.name}
          </label>
          <span className="mg-find">
            <Search size={18} aria-hidden="true" />
            <input id={`${id}-find`} className="ui-input" type="search" value={find} placeholder="Tìm theo tên" autoComplete="off" onChange={(e) => setFind(e.target.value)} />
          </span>
          <ul className="mg-list mg-short">
            {outside.slice(0, 200).map((s) => (
              <Row
                key={s.id}
                name={s.name}
                note={`@${s.username}`}
                ticked={ticked.has(s.id)}
                onTick={(on) =>
                  setTicked((old) => {
                    const next = new Set(old);
                    if (on) next.add(s.id);
                    else next.delete(s.id);
                    return next;
                  })
                }
              />
            ))}
          </ul>
          {outside.length === 0 && <p className="ui-small">{looked ? "Không có em nào khớp." : "Mọi học sinh có tài khoản đều đã ở trong lớp."}</p>}
          <button
            type="button"
            className="ui-btn"
            disabled={busy || !chosen.length}
            onClick={() =>
              void run(async () => {
                const added = await addToClass(one.id, chosen.map((s) => s.id));
                setTicked(new Set());
                tellEverybody();
                changed();
                return `Đã thêm ${added} em vào lớp ${one.name}. Các em nhận được thông báo.`;
              })
            }
          >
            <UserPlus size={19} aria-hidden="true" />
            {chosen.length ? `Thêm ${chosen.length} em` : "Thêm vào lớp"}
          </button>
          {line}
        </>
      )}
    </section>
  );
}
