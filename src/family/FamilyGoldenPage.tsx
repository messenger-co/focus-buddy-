import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useOnline } from "../foundation/useOnline";
import { FAMILY_PRIVACY } from "../golden/FamilyRoomCard";
import { childIn, CODE_PATTERN, familyOutcome, parentsIn, type ParentResult } from "../golden/familyRoom";
import { familyRoomAvailable, useFamilyRoom } from "../golden/useFamilyRoom";
import { Pick } from "../ui/Pick";
import TwoPhones, { type Side } from "./TwoPhones";
import "./family.css";

const PARENT_CHECKS = [
  "Máy này đã tắt tiếng hoặc bật Không làm phiền.",
  "Bố mẹ có một việc không cần màn hình để làm cùng lúc với con (đọc sách, viết, việc nhà).",
];
const RESULT_WORDS: Record<ParentResult, Side["screen"]> = {
  pending: { word: "Chờ trả lời" },
  done: { word: "Đã xong", ok: true },
  phone: { word: "Có cầm máy" },
  stopped: { word: "Dừng sớm" },
};
const WAITING: Side = { screen: { word: "Chờ kết nối" }, down: false, lit: false };

/**
 * "Giờ vàng cùng con", the parent's side of the family room. The student's
 * device keeps the time; this page shows no clock, only where the student is,
 * and asks the parent to say when they are ready and whether they finished.
 */
export default function FamilyGoldenPage() {
  const [room, api] = useFamilyRoom("parent");
  const online = useOnline();
  const [code, setCode] = useState("");
  const [checks, setChecks] = useState<number[]>([]);
  const [confirmStop, setConfirmStop] = useState(false);
  const self = room.self?.role === "parent" ? room.self : null;
  const child = childIn(room);
  const kids = room.others.filter((m) => m.role === "child").length;
  // Each new session of the child is a new round: the parent gets ready again.
  useEffect(() => {
    setChecks([]);
    setConfirmStop(false);
  }, [self?.round]);
  const blocked = !familyRoomAvailable
    ? "Bản này chưa kết nối máy chủ của app nên chưa vào được phòng."
    : !online
      ? "Cần có mạng để vào phòng."
      : null;

  const leave = () => {
    setChecks([]);
    setConfirmStop(false);
    api.leave();
  };

  // The picture and the words always come from the same state of the room.
  let kid: Side = WAITING;
  let parent: Side = WAITING;
  let body: ReactNode;
  const step = (title: string, children?: ReactNode) => (
    <div className="fg-step" key={title}>
      <div role="status">
        <h2 className="ui-h2">{title}</h2>
      </div>
      {children}
    </div>
  );
  if (!room.code) {
    kid = { screen: { digits: "••••" }, down: false, lit: false };
    parent = { screen: { digits: code }, down: false, lit: false };
    body = (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (CODE_PATTERN.test(code) && !blocked) api.join(code);
        }}
      >
        <h2 id="fg-title" className="ui-h2">
          Bố mẹ nhập mã của con
        </h2>
        <label htmlFor="fg-code">Mã 4 số trên máy của con</label>
        <div className="fg-code">
          <input
            id="fg-code"
            className="ui-input"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
          />
          {[0, 1, 2, 3].map((i) => (
            <b
              key={i}
              aria-hidden="true"
              data-on={code[i] ? "" : undefined}
              data-next={i === Math.min(code.length, 3) ? "" : undefined}
            >
              {code[i]}
            </b>
          ))}
        </div>
        <button
          type="submit"
          className="ui-btn"
          data-kind="gold"
          data-size="lg"
          disabled={!CODE_PATTERN.test(code) || !!blocked}
        >
          Vào phòng
          <ArrowRight size={20} className="ui-go" aria-hidden="true" />
        </button>
        {blocked && <p>{blocked}</p>}
        <p>
          Chưa có mã? Trên máy của con: mở 20 phút tập trung vàng, chọn một bài, bấm “Làm cùng bố mẹ” rồi “Tạo mã cho bố
          mẹ”.
        </p>
      </form>
    );
  } else if (room.status === "connecting") body = step("Đang vào phòng…");
  else if (room.status === "error")
    body = step(
      "Chưa kết nối được phòng",
      <>
        <p>Kiểm tra mạng rồi bấm Thử lại.</p>
        <button type="button" className="ui-btn" onClick={api.retry}>
          Thử lại
        </button>
      </>,
    );
  else if (!child || !self)
    body = step(
      "Chưa thấy máy của con trong phòng này",
      <p>
        Kiểm tra lại mã; máy của con cần mở trang 20 phút tập trung vàng và có mạng. Nếu máy của con vừa tắt màn hình,
        phòng tự nối lại khi con mở máy.
      </p>,
    );
  else if (child.stage === "prepare") {
    kid = { screen: { word: "Đang chuẩn bị" }, down: false, lit: false };
    parent = { screen: { word: "Đang chuẩn bị" }, down: self.ready, lit: self.ready };
    body = self.ready
      ? step(
          "Con đã thấy bố mẹ sẵn sàng.",
          <p>
            Úp điện thoại xuống hoặc để ra xa, rồi chờ con bắt đầu. Trang này không đếm giờ: con là người canh giờ.
          </p>,
        )
      : step(
          "Con đang chuẩn bị phiên 20 phút.",
          <>
            <fieldset className="ui-picks">
              <legend>Bố mẹ cũng chuẩn bị hai việc:</legend>
              {PARENT_CHECKS.map((text, i) => (
                <Pick
                  key={i}
                  title={text}
                  on={checks.includes(i)}
                  onChange={(on) => setChecks((c) => (on ? [...c, i] : c.filter((x) => x !== i)))}
                />
              ))}
            </fieldset>
            <button
              type="button"
              className="ui-btn"
              data-kind="gold"
              data-size="lg"
              disabled={checks.length < PARENT_CHECKS.length}
              onClick={() => api.setParent({ ready: true })}
            >
              Bố mẹ sẵn sàng
            </button>
            {checks.length < PARENT_CHECKS.length && <p>Bấm vào cả hai việc trên để tiếp tục.</p>}
          </>,
        );
  } else if (child.stage === "work") {
    const stopped = self.result === "stopped";
    kid = { screen: { word: "Đã xong", ok: true }, down: true, lit: true };
    parent = { screen: RESULT_WORDS[self.result], down: !stopped, lit: !stopped };
    body = step(
      "Con đang làm phiên 20 phút.",
      stopped ? (
        <p>Bố mẹ đã dừng sớm. Phiên này sẽ không được tính là phiên gia đình.</p>
      ) : (
        <>
          <p>Bố mẹ cất điện thoại nhé. Khi con báo xong, mở lại trang này để bấm xong.</p>
          {!confirmStop ? (
            <button type="button" className="ui-btn" data-kind="line" onClick={() => setConfirmStop(true)}>
              Bố mẹ phải dừng sớm
            </button>
          ) : (
            <div className="ui-actions" role="group" aria-label="Xác nhận dừng sớm">
              <button type="button" className="ui-btn" onClick={() => setConfirmStop(false)}>
                Làm tiếp
              </button>
              <button
                type="button"
                className="ui-btn"
                data-kind="line"
                onClick={() => {
                  setConfirmStop(false);
                  api.setParent({ result: "stopped" });
                }}
              >
                Dừng, phiên này không tính
              </button>
            </div>
          )}
        </>
      ),
    );
  } else {
    const counted = familyOutcome([self, ...parentsIn(room, self.round)], child.endedEarly) === "both-done";
    kid = {
      screen: child.endedEarly ? { word: "Dừng sớm" } : { word: "Đã xong", ok: true },
      down: false,
      lit: !child.endedEarly,
    };
    parent = { screen: RESULT_WORDS[self.result], down: false, lit: self.result === "done" };
    body = step(
      child.endedEarly ? "Con đã dừng phiên trước 20 phút." : "Con đã xong phiên 20 phút.",
      self.result === "pending" ? (
        <>
          <p className="fg-outcome">Trong phiên vừa rồi, bố mẹ có cầm điện thoại không?</p>
          <div className="ui-actions">
            <button type="button" className="ui-btn" data-kind="gold" onClick={() => api.setParent({ result: "done" })}>
              Không, bố mẹ đã xong
            </button>
            <button type="button" className="ui-btn" data-kind="line" onClick={() => api.setParent({ result: "phone" })}>
              Có cầm máy
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="fg-outcome">
            {counted
              ? "Được tính: cả nhà cùng xong phiên Giờ vàng."
              : "Phiên này chưa được tính là phiên gia đình. Lần sau cả nhà thử lại nhé."}
          </p>
          <p>Con sẽ thấy kết quả này ở bước tự đánh giá trên máy của con.</p>
          {self.result !== "stopped" && (
            <button type="button" className="ui-link" onClick={() => api.setParent({ result: "pending" })}>
              Chọn lại câu trả lời
            </button>
          )}
        </>
      ),
    );
  }

  return (
    <div className="ui-page fg" data-tone="family" data-no-reveal="">
      <header className="ui-top">
        <h1 className="ui-h1">Giờ vàng cùng con</h1>
      </header>
      <section className="fg-room" data-ground="deep" aria-labelledby="fg-title">
        <TwoPhones child={kid} parent={parent} working={child?.stage === "work" && self?.result !== "stopped"} />
        <div className="fg-now">
          {room.code && (
            <p id="fg-title" className="ui-chip">
              Phòng {room.code}
            </p>
          )}
          {kids > 1 && (
            <p className="ui-alert" role="alert">
              Có {kids} máy của học sinh dùng mã này. Nhờ con bấm “Đổi mã” rồi nhập mã mới.
            </p>
          )}
          {body}
          {room.code && (
            <button type="button" className="ui-link" onClick={leave}>
              Rời phòng
            </button>
          )}
        </div>
      </section>
      <div className="fg-foot">
        <p className="ui-p">Trong 20 phút, cả nhà cất điện thoại. Phiên gia đình chỉ được tính khi cả hai cùng xong.</p>
        <details className="ui-why">
          <summary>Hai máy chia sẻ những gì?</summary>
          <p>{FAMILY_PRIVACY}</p>
        </details>
        <Link className="ui-link" to="/ba-nha-dong-hanh">
          Về Ba nhà đồng hành
        </Link>
      </div>
    </div>
  );
}
