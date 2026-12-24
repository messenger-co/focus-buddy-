import { useEffect, useState } from "react";
import { useSend } from "../account/useSend";
import { Fold } from "../ui/Fold";
import SmallArt from "../ui/scene/SmallArt";
import ClassCode from "./ClassCode";
import { letterDay } from "./letterDay";
import { CLASS_ID } from "./paths";
import { leaveClass, readLetters, type Day, type JoinedClass, type Letter } from "./server";
import "./board.css";

/** The student's classes: the code that opens one, and every letter that came from it. */
export default function ClassBox({ day, onChanged }: { day: Day | null; onChanged: () => Promise<void> }) {
  const [letters, setLetters] = useState<Letter[] | null>(null);
  const classes = day?.classes ?? [];
  const joined = classes.map((one) => one.id).join();
  const waiting = day?.letters.length ?? 0;
  useEffect(() => {
    let live = true;
    if (joined) readLetters().then((all) => live && setLetters(all), () => {});
    else setLetters(null);
    return () => {
      live = false;
    };
  }, [joined, waiting]);
  if (!classes.length) return null;
  return (
    <section className="bx-class" id={CLASS_ID} tabIndex={-1} aria-labelledby="bx-class">
      <div className="bx-card">
        <h2 id="bx-class" className="ui-h3">
          Lớp của em
        </h2>
        <p className="ui-p">Thư của thầy cô các lớp này sẽ tự mở trên màn hình của em.</p>
        {classes.length > 0 && (
          <ul className="bx-classes">
            {classes.map((one) => (
              <li key={one.id}>
                <Joined one={one} onChanged={onChanged} />
              </li>
            ))}
          </ul>
        )}
        <ClassCode label="Vào thêm một lớp" onChanged={onChanged} />
      </div>
      {classes.length > 0 && (
        <div className="bx-post">
          <h3 className="ui-h4">Thư của thầy cô</h3>
          {letters?.length ? (
            <div className="ui-folds">
              {letters.map((one) => (
                <Fold key={one.id} icon={<SmallArt id="envelope" />} title={one.from} note={`Lớp ${one.class}, ${letterDay(one.at)}${one.mine ? ", gửi riêng em" : ""}`}>
                  <p className="bx-words">{one.body}</p>
                </Fold>
              ))}
            </div>
          ) : (
            <p className="ui-p">Chưa có thư nào. Khi thầy cô gửi, thư sẽ tự mở trên màn hình của em.</p>
          )}
        </div>
      )}
    </section>
  );
}

function Joined({ one, onChanged }: { one: JoinedClass; onChanged: () => Promise<void> }) {
  const { busy, problem, send } = useSend();
  return (
    <>
      <span>
        <strong>Lớp {one.name}</strong>
        <small>{one.teacher || "Thầy cô chưa ghi tên"}</small>
      </span>
      <button
        type="button"
        className="ui-btn"
        data-kind="line"
        data-size="sm"
        disabled={busy}
        aria-label={`Rời lớp ${one.name}`}
        onClick={() =>
          void send(async () => {
            await leaveClass(one.id);
            await onChanged();
          })
        }
      >
        Rời lớp
      </button>
      {problem && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
    </>
  );
}
