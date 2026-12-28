import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Hourglass } from "lucide-react";
import Modal from "../ui/Modal";
import { DOORS, DOORS_PATH, doorOf, type DoorId } from "./doors";
import { DoorArt, KeyArt } from "./DoorArt";
import { useDoors } from "./useDoors";
import "./doors.css";

/** What a keyhole says: whether there is a key for it, and how to come by one. `fresh`: it has just been found. */
export default function DoorCard({ id, fresh, close }: { id: DoorId; fresh: boolean; close: () => void }) {
  const doors = useDoors();
  const navigate = useNavigate();
  const door = doorOf(id)!;
  const open = doors.open(id);
  const enter = () => {
    if (doors.unlock(id)) navigate(`${DOORS_PATH}/${id}`, { state: { opening: !open } });
  };
  return createPortal(
    <Modal title={fresh ? "Em tìm thấy một lỗ khóa" : `Cửa số ${DOORS.indexOf(door) + 1}`} close={close}>
      <div className="dr-card">
        <div className="dr-stand" data-ground="night">
          <DoorArt id={id} leaf={door.leaf} state={open ? "open" : "found"} />
        </div>
        <div>
          {open ? (
            <p className="ui-p">
              <strong>{door.title}.</strong> {door.about}.
            </p>
          ) : (
            <>
              {doors.opened === 0 && (
                <p className="ui-p">
                  Trang này giấu bảy cánh cửa. Sau mỗi cửa là một phép thử một phút với chính mắt và đầu óc của em.
                </p>
              )}
              <p className="ui-p dr-have">
                {doors.keys > 0 && <KeyArt className="dr-key" />}
                {doors.keys < 1
                  ? "Cửa này cần một chiếc chìa. Em làm trọn một phiên 20 phút trên giấy là có chìa."
                  : doors.opened === 0
                    ? "Chìa đầu tiên tặng em."
                    : `Em đang có ${doors.keys} chìa. Mỗi cửa dùng một chìa.`}
              </p>
            </>
          )}
          <div className="ui-actions">
            {open || doors.keys > 0 ? (
              <button type="button" className="ui-btn" data-kind="gold" onClick={enter}>
                {open ? "Vào trong" : "Mở cửa"}
                <ArrowRight size={19} className="ui-go" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="ui-btn"
                data-kind="gold"
                onClick={() => {
                  close();
                  navigate("/tap-trung-vang");
                }}
              >
                <Hourglass size={18} aria-hidden="true" />
                Làm 20 phút
              </button>
            )}
            <button type="button" className="ui-btn" data-kind="line" onClick={close}>
              Để sau
            </button>
          </div>
        </div>
      </div>
    </Modal>,
    document.querySelector(".app") ?? document.body,
  );
}
