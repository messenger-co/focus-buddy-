import { Users } from "lucide-react";
import { familyOutcome, parentsIn, type ParentMeta } from "./familyRoom";
import { FAMILY_GOLDEN_PATH } from "./prefix";
import { familyRoomAvailable, useFamilyRoom } from "./useFamilyRoom";

export const FAMILY_PRIVACY =
  "Chỉ vai (con hay bố mẹ), phiên đang ở bước nào, và bố mẹ đã sẵn sàng hay đã xong chưa. Không có tên, nhiệm vụ hay câu trả lời tự đánh giá. Thông tin đi qua máy chủ Supabase Realtime và không được lưu lại. Ai biết mã cũng vào được phòng, nên chỉ đưa mã cho bố mẹ.";

function joinUrl() {
  if (typeof window === "undefined") return FAMILY_GOLDEN_PATH;
  return `${window.location.origin}${window.location.pathname}#${FAMILY_GOLDEN_PATH}`;
}

/** Prepare step: the student opens a family room and shows the code to a parent. */
export default function FamilyRoomCard({ online }: { online: boolean }) {
  const [room, api] = useFamilyRoom("child");
  const self = room.self?.role === "child" ? room.self : null;
  const parents = self ? parentsIn(room, self.round) : [];
  const ready = parents.filter((p) => p.ready).length;
  const blocked = !familyRoomAvailable
    ? "Bản này chưa kết nối máy chủ của app nên chưa mở được phòng gia đình."
    : !online
      ? "Cần có mạng để mở phòng gia đình."
      : null;

  return (
    <details className="gf-family" open={room.code ? true : undefined}>
      <summary>
        <Users size={20} aria-hidden="true" />
        <span>
          Làm cùng bố mẹ
          <small>Không bắt buộc</small>
        </span>
      </summary>
      {!room.code ? (
        <>
          <p>
            Em canh giờ cho cả nhà: tạo mã 4 số, bố mẹ nhập mã trên máy của bố mẹ, rồi cả nhà cùng cất máy trong 20 phút
            của em. Phiên gia đình chỉ được tính khi cả hai cùng xong.
          </p>
          <button type="button" className="ui-btn" data-kind="soft" disabled={!!blocked} onClick={api.create}>
            Tạo mã cho bố mẹ
          </button>
          {blocked && <p>{blocked}</p>}
        </>
      ) : (
        <>
          <p className="gf-family-code-row">
            Mã phòng
            <strong className="gf-family-code">
              {room.code.split("").map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </strong>
          </p>
          <p className="gf-family-status" role="status">
            {room.status === "connecting"
              ? "Đang mở phòng…"
              : room.status === "error"
                ? "Chưa kết nối được phòng. Kiểm tra mạng rồi bấm Thử lại."
                : parents.length === 0
                  ? "Đang chờ bố mẹ vào phòng…"
                  : ready === 0
                    ? `Bố mẹ đã vào phòng${parents.length > 1 ? ` (${parents.length} máy)` : ""}, đang chuẩn bị.`
                    : `Bố mẹ đã sẵn sàng${parents.length > 1 ? ` (${ready}/${parents.length} máy)` : ""}. Em bắt đầu khi tích đủ bốn việc.`}
          </p>
          <p>
            Bố mẹ mở Focus Buddy trên máy của bố mẹ, bấm “Bố mẹ có mã 4 số?” dưới mẫu đăng nhập rồi nhập mã, không cần tài
            khoản. Đường dẫn: <span className="gf-family-url">{joinUrl()}</span>
          </p>
          {parents.length > 1 && (
            <p>Nếu số máy nhiều hơn số người lớn đang làm cùng em, bấm Đổi mã và chỉ đưa mã mới cho bố mẹ.</p>
          )}
          <div className="ui-actions">
            {room.status === "error" && (
              <button type="button" className="ui-btn" data-kind="soft" data-size="sm" onClick={api.retry}>
                Thử lại
              </button>
            )}
            <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={api.create}>
              Đổi mã
            </button>
            <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={api.leave}>
              Đóng phòng
            </button>
          </div>
        </>
      )}
      <details className="ui-why">
        <summary>Hai máy chia sẻ những gì?</summary>
        <p>{FAMILY_PRIVACY}</p>
      </details>
    </details>
  );
}

function parentLine(parents: readonly ParentMeta[]) {
  if (parents.some((p) => p.result === "phone")) return "Bố mẹ cho biết đã cầm máy trong phiên.";
  if (parents.some((p) => p.result === "stopped")) return "Bố mẹ đã dừng sớm.";
  if (parents.some((p) => p.result === "done")) return "Bố mẹ đã xong, không cầm máy.";
  if (parents.length) return "Bố mẹ chưa bấm xong. Nhắc bố mẹ mở lại trang Giờ vàng cùng con.";
  return "Chưa thấy máy của bố mẹ. Máy có thể đang tắt màn hình; nhắc bố mẹ mở lại trang Giờ vàng cùng con.";
}

/** Evaluate step: whether this round counts as a family session, read live from the room. */
export function FamilyRoundResult({ round, endedEarly }: { round: number; endedEarly: boolean }) {
  const [room] = useFamilyRoom("child");
  const parents = room.code ? parentsIn(room, round) : [];
  const counted = familyOutcome(parents, endedEarly) === "both-done";
  return (
    <section className="gf-family-result" aria-labelledby="gf-family-result-title">
      <h3 id="gf-family-result-title" className="ui-h4">
        <Users size={19} aria-hidden="true" /> Phiên gia đình
      </h3>
      <p role="status">{room.code ? parentLine(parents) : "Phòng gia đình đã đóng nên không còn thấy bố mẹ."}</p>
      <p>
        <strong>
          {counted
            ? "Được tính: cả hai cùng xong."
            : endedEarly
              ? "Chưa được tính: phiên của em dừng trước 20 phút."
              : "Chưa được tính: cần bố mẹ bấm xong mà không cầm máy."}
        </strong>
      </p>
      <p className="ui-small">Kết quả được ghi lúc em bấm “Xem phản hồi”.</p>
    </section>
  );
}
