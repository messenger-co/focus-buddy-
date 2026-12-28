import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Presentation, X } from "lucide-react";
import { AccountError } from "../account/server";
import { useSend } from "../account/useSend";
import { readLive, setGoal, type ClassLive as Live, type CodedClass } from "../streak/server";
import { useModalFocus } from "../ui/useModalFocus";
import { useStayAwake } from "../foundation/awake";
import ClassClock from "./ClassClock";
import ClassPicture from "./ClassPicture";
import "./together.css";

/** Asks again and again while it is on the screen, and not while nobody looks. */
function useLive(id: string, everyMs: number) {
  const [live, setLive] = useState<Live | null>(null);
  const [problem, setProblem] = useState("");
  const load = useCallback(async () => {
    try {
      setLive(await readLive(id));
      setProblem("");
    } catch (reason) {
      setProblem(reason instanceof Error ? reason.message : "Chưa mở được phần này.");
    }
  }, [id]);
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => document.visibilityState === "visible" && void load(), everyMs);
    return () => window.clearInterval(timer);
  }, [load, everyMs]);
  return { live, problem, load };
}
/** Whether the server has this part yet: a site whose database has not been brought up to date simply does not offer it. */
export function useTogether(id: string | undefined): boolean {
  const [there, setThere] = useState(false);
  useEffect(() => {
    if (!id) return;
    let here = true;
    readLive(id).then(
      () => here && setThere(true),
      (reason: unknown) => here && setThere(!(reason instanceof AccountError && reason.code === "closed")),
    );
    return () => {
      here = false;
    };
  }, [id]);
  return there;
}

const MINUTE = 60_000;
const minutesSince = (at: string) => Math.max(0, Math.floor((Date.now() - Date.parse(at)) / MINUTE));

/** The page of the register where a whole class sits together: who is at it now, and the picture they light. */
export default function ClassLive({ one }: { one: CodedClass }) {
  const { live, problem, load } = useLive(one.id, 15_000);
  const [wall, setWall] = useState(false);
  const [target, setTarget] = useState("");
  const { busy, problem: refused, done, send } = useSend();
  if (!live)
    return problem ? (
      <p className="ui-alert" role="alert">
        {problem}
      </p>
    ) : (
      <p className="ui-p" role="status">
        Đang xem lớp {one.name}…
      </p>
    );
  const wanted = Number(target || live.target);
  const full = live.lit >= live.target;
  const change = (anew: boolean) =>
    void send(
      async () => {
        await setGoal(one.id, wanted, anew);
        await load();
      },
      anew ? "Đã treo bức tranh mới." : "Đã đổi số phiên.",
    );
  return (
    <div className="cl-tab">
      <div className="cl-frame" data-ground="night">
        <ClassPicture lit={live.lit} target={live.target} />
      </div>
      <div className="cl-now">
        <h3 className="ui-h4">
          {live.lit} trên {live.target} phiên{full && ", cả phố đã sáng"}
        </h3>
        <p>Mỗi phiên trọn 20 phút của một em thắp thêm đèn trong tranh. Hôm nay lớp làm được {live.today} phiên.</p>
        <button type="button" className="ui-btn" data-kind="gold" onClick={() => setWall(true)}>
          <Presentation size={18} aria-hidden="true" />
          Chiếu lên bảng
        </button>
      </div>
      <section aria-labelledby="cl-sit">
        <h3 id="cl-sit" className="ui-h4">
          {live.sitting.length ? `${live.sitting.length} em đang ngồi 20 phút` : "Lúc này chưa có em nào đang ngồi 20 phút"}
        </h3>
        {live.sitting.length > 0 && (
          <ul className="cl-names">
            {live.sitting.map((who) => (
              <li key={who.name + who.since}>
                {who.name} <small>{minutesSince(who.since)} phút</small>
              </li>
            ))}
          </ul>
        )}
        <p className="ui-small">Danh sách này chỉ cho biết lúc này, không được lưu lại.</p>
      </section>
      <form
        noValidate
        className="cl-goal"
        onSubmit={(e) => {
          e.preventDefault();
          change(false);
        }}
      >
        <label htmlFor="cl-target">Số phiên để thắp sáng cả phố</label>
        <input id="cl-target" className="ui-input" inputMode="numeric" value={target || String(live.target)} maxLength={3} onChange={(e) => setTarget(e.target.value.replace(/\D/g, ""))} />
        <button type="submit" className="ui-btn" data-kind="line" data-size="sm" disabled={busy || wanted === live.target}>
          Đổi số phiên
        </button>
        <button type="button" className="ui-btn" data-kind="line" data-size="sm" disabled={busy} onClick={() => change(true)}>
          Treo tranh mới
        </button>
        {(refused || done) && (
          <p role={refused ? "alert" : "status"} className={refused ? "ui-alert" : "ui-small"}>
            {refused ? refused.message : done}
          </p>
        )}
      </form>
      {wall && <Wall one={one} close={() => setWall(false)} />}
    </div>
  );
}

/** For the projector: numbers and lights, no names. Nobody is shown who is not sitting. */
function Wall({ one, close }: { one: CodedClass; close: () => void }) {
  const { live, problem } = useLive(one.id, 5_000);
  const box = useRef<HTMLDivElement>(null);
  useModalFocus(box, close);
  useStayAwake(true);
  const sitting = live?.sitting.length ?? 0;
  return createPortal(
    <div ref={box} className="cl-wall" data-ground="night" role="dialog" aria-modal="true" aria-label={`Lớp ${one.name} cùng ngồi học`} tabIndex={-1}>
      <header>
        <h2 className="ui-h2">Lớp {one.name} cùng thắp sáng phố</h2>
        <button type="button" className="ui-btn" data-kind="line" onClick={close}>
          <X size={19} aria-hidden="true" />
          Đóng
        </button>
      </header>
      {live ? (
        <>
          <ClassPicture lit={live.lit} target={live.target} />
          <footer>
            <p>
              <strong>{live.lit}</strong> trên {live.target} phiên
            </p>
            <ClassClock id={one.id} />
            <div role="status">
              <p>{sitting ? `${sitting} em đang ngồi 20 phút` : "Úp máy xuống, lấy giấy bút, cùng bắt đầu"}</p>
              <span className="cl-lamps" aria-hidden="true">
                {Array.from({ length: Math.min(100, Math.max(live.students, sitting)) }, (_, i) => (
                  <i key={i} data-on={i < sitting || undefined} />
                ))}
              </span>
            </div>
          </footer>
        </>
      ) : (
        <p role="status">{problem || "Đang mở…"}</p>
      )}
    </div>,
    document.querySelector(".app") ?? document.body,
  );
}
