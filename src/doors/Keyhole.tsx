import { useState } from "react";
import { findDoor, type DoorId } from "./doors";
import DoorCard from "./DoorCard";
import { KeyholeArt } from "./DoorArt";
import { useDoors } from "./useDoors";
import "./doors.css";

/** A small keyhole in the picture of a page. Nothing points at it: now and then it catches the light. Where it sits is in doors.css. */
export default function Keyhole({ id }: { id: DoorId }) {
  const doors = useDoors();
  const [card, setCard] = useState<{ fresh: boolean } | null>(null);
  const open = doors.open(id);
  return (
    <>
      <button
        type="button"
        className="kh"
        data-door={id}
        data-state={open ? "open" : doors.seen(id) ? "found" : undefined}
        aria-label="Một lỗ khóa nhỏ"
        onClick={() => {
          setCard({ fresh: !doors.seen(id) });
          findDoor(id);
        }}
      >
        <svg viewBox="0 0 24 36" aria-hidden="true">
          <KeyholeArt lit={open} />
        </svg>
      </button>
      {card && <DoorCard id={id} fresh={card.fresh} close={() => setCard(null)} />}
    </>
  );
}
