import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useOnline } from "../foundation/useOnline";
import { FAMILY_PRIVACY } from "../golden/FamilyRoomCard";
import { childIn, CODE_PATTERN, familyOutcome, parentsIn } from "../golden/familyRoom";
import { familyRoomAvailable, useFamilyRoom } from "../golden/useFamilyRoom";
import "../research/research.css";
import "../golden/family.css";

const PARENT_CHECKS = [
  "Máy này đã tắt tiếng hoặc bật Không làm phiền.",
  "Bố mẹ có một việc không cần màn hình để làm cùng lúc với con (đọc sách, viết, việc nhà).",
];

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

  let body: React.ReactNode = null;
  if (room.status === "connecting") body = <p role="status">Đang vào phòng…</p>;
  else if (room.status === "error")
    body = (
      <div className="fg-step">
        <p role="status">Chưa kết nối được phòng. Kiểm tra mạng rồi bấm Thử lại.</p>
        <div className="button-row">
          <button type="button" className="button secondary" onClick={api.retry}>
            Thử lại
          </button>
        </div>
      </div>
    );
  else if (!child || !self)
    body = (
      <div className="fg-step">
        <p role="status">
          Chưa thấy máy của con trong phòng này. Kiểm tra lại mã; máy của con cần mở trang Giờ vàng và có mạng. Nếu máy của con vừa tắt màn hình, phòng tự nối lại khi con mở máy.
        </p>
      </div>
    );
  else if (child.stage === "prepare")
    body = self.ready ? (
      <div className="fg-step">
        <p className="fg-lead" role="status">
          Con đã thấy bố mẹ sẵn sàng.
        </p>
        <p>Úp điện thoại xuống hoặc để ra xa, rồi chờ con bắt đầu. Trang này không đếm giờ: con là người canh giờ.</p>
      </div>
    ) : (
      <div className="fg-step">
        <p className="fg-lead" role="status">
          Con đang chuẩn bị phiên 20 phút.
        </p>
        <fieldset className="fg-checks">
          <legend className="sr-only">Bố mẹ chuẩn bị</legend>
          {PARENT_CHECKS.map((text, i) => (
            <label key={i}>
              <input
                type="checkbox"
                checked={checks.includes(i)}
                onChange={(e) => setChecks((c) => (e.target.checked ? [...c, i] : c.filter((x) => x !== i)))}
              />
              {text}
            </label>
          ))}
        </fieldset>
        <div className="button-row">
          <button
            type="button"
            className="button primary"
            disabled={checks.length < PARENT_CHECKS.length}
            onClick={() => api.setParent({ ready: true })}
          >
            Bố mẹ sẵn sàng
          </button>
        </div>
      </div>
    );
  else if (child.stage === "work")
    body = (
      <div className="fg-step">
        <p className="fg-lead" role="status">
          Con đang làm phiên 20 phút.
        </p>
        {self.result === "stopped" ? (
          <p>Bố mẹ đã dừng sớm. Phiên này sẽ không được tính là phiên gia đình.</p>
        ) : (
          <>
            <p>Bố mẹ cất điện thoại nhé. Khi con báo xong, mở lại trang này để bấm xong.</p>
            {!confirmStop ? (
              <div className="button-row">
                <button type="button" className="text-link" onClick={() => setConfirmStop(true)}>
                  Bố mẹ phải dừng sớm
                </button>
              </div>
            ) : (
              <div className="button-row" role="group" aria-label="Xác nhận dừng sớm">
                <button type="button" className="button secondary" onClick={() => setConfirmStop(false)}>
                  Làm tiếp
                </button>
                <button
                  type="button"
                  className="button primary"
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
        )}
      </div>
    );
  else {
    const counted = familyOutcome([self, ...parentsIn(room, self.round)], child.endedEarly) === "both-done";
    body = (
      <div className="fg-step">
        <p className="fg-lead" role="status">
          {child.endedEarly ? "Con đã dừng phiên trước 20 phút." : "Con đã xong phiên 20 phút."}
        </p>
        {self.result === "pending" ? (
          <>
            <p>Trong phiên vừa rồi, bố mẹ có cầm điện thoại không?</p>
            <div className="button-row">
              <button type="button" className="button primary" onClick={() => api.setParent({ result: "done" })}>
                Không, bố mẹ đã xong
              </button>
              <button type="button" className="button secondary" onClick={() => api.setParent({ result: "phone" })}>
                Có cầm máy
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="gf-family-outcome">
              {counted
                ? "Được tính: cả nhà cùng xong phiên Giờ vàng."
                : "Phiên này chưa được tính là phiên gia đình. Lần sau cả nhà thử lại nhé."}
            </p>
            <p className="muted">Con sẽ thấy kết quả này ở bước tự đánh giá trên máy của con.</p>
            {self.result !== "stopped" && (
              <div className="button-row">
                <button type="button" className="text-link" onClick={() => api.setParent({ result: "pending" })}>
                  Chọn lại câu trả lời
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="research-page fg-page">
      <header className="research-hero no-media">
        <div>
          <h1>Giờ vàng cùng con</h1>
          <p>
            Con là người canh giờ. Bố mẹ nhập mã 4 số trên máy của con để vào cùng phiên 20 phút; trong phiên, cả nhà cất điện thoại. Phiên gia đình chỉ được tính khi cả hai cùng xong.
          </p>
        </div>
      </header>

      <section className="card research-section fg-room" aria-labelledby="fg-title">
        {!room.code ? (
          <form
            className="fg-join"
            onSubmit={(e) => {
              e.preventDefault();
              if (CODE_PATTERN.test(code) && !blocked) api.join(code);
            }}
          >
            <h2 id="fg-title">Vào phòng của con</h2>
            <label htmlFor="fg-code">Mã 4 số trên máy của con</label>
            <div className="fg-join-row">
              <input
                id="fg-code"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
              />
              <button type="submit" className="button primary" disabled={!CODE_PATTERN.test(code) || !!blocked}>
                Vào phòng
              </button>
            </div>
            {blocked && <p className="muted">{blocked}</p>}
          </form>
        ) : (
          <>
            <h2 id="fg-title">Phòng {room.code}</h2>
            {kids > 1 && (
              <p className="form-error" role="alert">
                Có {kids} máy của học sinh dùng mã này. Nhờ con bấm “Đổi mã” rồi nhập mã mới.
              </p>
            )}
            {body}
            <div className="fg-footer">
              <button type="button" className="text-link" onClick={leave}>
                Rời phòng
              </button>
            </div>
          </>
        )}
        <details className="gf-privacy">
          <summary>Hai máy chia sẻ những gì?</summary>
          <p>{FAMILY_PRIVACY}</p>
        </details>
      </section>

      <p className="muted">
        <Link className="inline-link" to="/ba-nha-dong-hanh">
          Về Ba nhà đồng hành
        </Link>
      </p>
    </div>
  );
}
