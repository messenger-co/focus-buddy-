import { useState } from "react";
import { GraduationCap } from "lucide-react";
import ClassCode from "./ClassCode";
import { CLASS_ID } from "./paths";
import type { Day, JoinedClass } from "./server";
import "./streak.css";

/** For a student without a class: the place for the teacher's code, where nobody has to look for it. */
export default function ClassAsk({ day, onChanged }: { day: Day | null; onChanged: () => Promise<void> }) {
  const [joined, setJoined] = useState<JoinedClass | null>(null);
  if (!day || (day.classes.length > 0 && !joined)) return null;
  return (
    <section className="stk-ask" id={joined ? undefined : CLASS_ID} tabIndex={-1} aria-labelledby="stk-ask" data-buddy-avoid="">
      <span aria-hidden="true">
        <GraduationCap size={28} />
      </span>
      <div>
        <h2 id="stk-ask" className="ui-h3">
          {joined ? `Em đã vào lớp ${joined.name}` : "Nhập mã lớp"}
        </h2>
        <p role="status">{joined ? "Khi thầy cô gửi thư, thư sẽ tự mở trên màn hình của em." : "Thầy cô đưa em mã 6 ký tự. Nhập một lần để nhận thư của thầy cô."}</p>
      </div>
      {!joined && <ClassCode label="Mã lớp" onJoined={setJoined} onChanged={onChanged} />}
    </section>
  );
}
