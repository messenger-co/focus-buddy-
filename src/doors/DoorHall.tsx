import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { DOORS, DOORS_PATH, type DoorId } from "./doors";
import DoorCard from "./DoorCard";
import { DoorArt, KeyArt } from "./DoorArt";
import { useDoors } from "./useDoors";
import "./doors.css";

/** The corridor with all seven doors, and an eighth at its end. */
export default function DoorHall({ level: Heading = "h2" }: { level?: "h1" | "h2" }) {
  const doors = useDoors();
  const [card, setCard] = useState<DoorId | null>(null);
  /** A door that only waits for the key in hand. */
  const ready = doors.keys > 0 ? DOORS.find(({ id }) => doors.seen(id) && !doors.open(id)) : undefined;
  return (
    <section className="dr-hall" data-ground="night" data-panel="" aria-labelledby="dr-hall">
      <header>
        <div>
          <Heading id="dr-hall" className="ui-h2">
            {doors.teaching ? "Bảy cánh cửa giấu trong trang" : doors.all ? "Em đã mở cả bảy cánh cửa" : "Trang này giấu bảy cánh cửa"}
          </Heading>
          <p className="ui-lead">
            {doors.teaching
              ? "Học sinh tìm lỗ khóa trong các hình vẽ, và mở mỗi cửa bằng một phiên 20 phút trọn vẹn. Thầy cô vào xem được ngay."
              : doors.all
                ? "Cánh cửa cuối hành lang vừa mở. Vào đó em đổi vai."
                : "Sau mỗi cửa là một phép thử một phút với chính mắt và đầu óc của em. Tìm lỗ khóa trong các hình vẽ, rồi mở bằng chìa."}
          </p>
        </div>
        {!doors.teaching && !doors.all && (
          <p className="dr-count">
            <KeyArt className="dr-key" />
            <strong>{doors.keys}</strong> chìa
          </p>
        )}
      </header>
      <ol className="dr-row">
        {DOORS.map((door, i) => {
          const open = doors.open(door.id);
          const seen = doors.seen(door.id);
          const face = (
            <>
              <DoorArt id={door.id} leaf={door.leaf} state={open ? "open" : seen ? "found" : "dark"} />
              <strong>{open ? door.title : `Cửa số ${i + 1}`}</strong>
              <small>{doors.teaching ? door.where : open ? "Đã mở" : seen ? (doors.keys ? "Mở được rồi" : "Cần một chìa") : "Chưa thấy lỗ khóa"}</small>
            </>
          );
          return (
            <li key={door.id} data-state={open ? "open" : seen ? "found" : "dark"}>
              {open ? (
                <Link to={`${DOORS_PATH}/${door.id}`}>{face}</Link>
              ) : seen ? (
                <button type="button" onClick={() => setCard(door.id)}>
                  {face}
                </button>
              ) : (
                <span>{face}</span>
              )}
            </li>
          );
        })}
        <li data-state={doors.all ? "open" : "dark"}>
          {doors.all ? (
            <Link to={`${DOORS_PATH}/cua-cuoi`}>
              <DoorArt id="cua-cuoi" leaf="#8a94a8" state="open" />
              <strong>Đổi vai</strong>
              <small>Em làm người thử</small>
            </Link>
          ) : (
            <span>
              <DoorArt id="cua-cuoi" leaf="#8a94a8" state="dark" />
              <strong>Cửa cuối</strong>
              <small>Mở khi đủ bảy cửa</small>
            </span>
          )}
        </li>
      </ol>
      {!doors.teaching && !doors.all && (
        <div className="dr-next">
          <p>
            {ready ? (
              <>Em có chìa cho cửa số {DOORS.indexOf(ready) + 1}.</>
            ) : doors.keys > 0 && doors.next ? (
              <>
                <strong>Gợi ý:</strong> {doors.next.clue}
              </>
            ) : (
              "Mỗi phiên 20 phút trọn vẹn cho em một chìa và một gợi ý."
            )}
          </p>
          {ready ? (
            <button type="button" className="ui-btn" data-kind="gold" onClick={() => setCard(ready.id)}>
              Mở cửa số {DOORS.indexOf(ready) + 1}
              <ArrowRight size={19} className="ui-go" aria-hidden="true" />
            </button>
          ) : (
            doors.keys < 1 && (
              <Link className="ui-btn" data-kind="gold" to="/tap-trung-vang">
                Làm 20 phút
                <ArrowRight size={19} className="ui-go" aria-hidden="true" />
              </Link>
            )
          )}
        </div>
      )}
      {card && <DoorCard id={card} fresh={false} close={() => setCard(null)} />}
    </section>
  );
}
