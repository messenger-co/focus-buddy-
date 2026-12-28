import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { motionAllowed } from "../foundation/motion";
import { NotFound } from "../shell/LostPage";
import { DOORS, DOORS_PATH, doorOf, keepMark, type Door } from "./doors";
import { DoorArt } from "./DoorArt";
import DoorHall from "./DoorHall";
import { ROOMS } from "./rooms/rooms";
import { useDoors } from "./useDoors";
import "./rooms.css";

const Back = () => (
  <Link className="ui-link" to={DOORS_PATH}>
    <ArrowLeft size={19} aria-hidden="true" />
    Bảy cánh cửa
  </Link>
);

/** An address that somebody was told: the door is there, but it has to be found and unlocked. */
function Shut({ door, last }: { door?: Door; last?: boolean }) {
  const doors = useDoors();
  return (
    <section className="rm-shut" data-ground="night" data-panel="" aria-labelledby="rm-shut">
      <DoorArt id={door?.id ?? "cua-cuoi"} leaf={door?.leaf ?? "#8a94a8"} state={door && doors.seen(door.id) ? "found" : "dark"} />
      <div>
        <h1 id="rm-shut" className="ui-h1">
          Cửa này còn khóa
        </h1>
        <p className="ui-lead">
          {last
            ? "Cánh cửa cuối tự mở khi em đã mở đủ bảy cửa kia."
            : door && doors.seen(door.id)
              ? "Em đã thấy lỗ khóa của nó. Chỉ còn thiếu một chiếc chìa."
              : "Lỗ khóa của nó nằm đâu đó trong các hình vẽ. Tìm thấy rồi mới mở được, kể cả khi bạn em đã chỉ đường tới đây."}
        </p>
        <Link className="ui-btn" data-kind="gold" to={DOORS_PATH}>
          Về các cánh cửa
        </Link>
      </div>
    </section>
  );
}

/** Behind a door: the test, and once it is over, what it was about. */
function Behind({ door, opening }: { door: Door; opening: boolean }) {
  const doors = useDoors();
  const room = ROOMS[door.id];
  const [before] = useState(doors.mark(door.id));
  const [mark, setMark] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);
  const [entering, setEntering] = useState(opening && motionAllowed());
  const why = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!entering) return;
    const timer = window.setTimeout(() => setEntering(false), 1700);
    return () => window.clearTimeout(timer);
  }, [entering]);
  return (
    <>
      <header className="rm-head">
        <Back />
        <h1 className="ui-h1">{door.title}</h1>
        {before && !mark && <p className="ui-p">Lần trước: {before}</p>}
      </header>
      <section className="rm-stage" data-ground="night" data-panel="" data-entering={entering || undefined} aria-label={door.about}>
        {entering && (
          <div className="rm-entry">
            <DoorArt id={door.id} leaf={door.leaf} state="open" turning />
          </div>
        )}
        <room.Play
          key={turn}
          done={(text) => {
            setMark(text);
            keepMark(door.id, text);
          }}
        />
      </section>
      {mark && (
        <section ref={why} className="rm-why" aria-labelledby="rm-why">
          <h2 id="rm-why" className="ui-h2">
            Chuyện gì vừa xảy ra?
          </h2>
          {room.why.map((line) => (
            <p key={line} className="ui-p">
              {line}
            </p>
          ))}
          <p className="rm-ask">{room.ask}</p>
          <p className="ui-small">Nguồn: {room.source}.</p>
          <div className="ui-actions">
            <button
              type="button"
              className="ui-btn"
              onClick={() => {
                setMark(null);
                setTurn(turn + 1);
                document.querySelector(".rm-head")?.scrollIntoView?.({ block: "start" });
              }}
            >
              <RotateCcw size={18} aria-hidden="true" />
              Thử lại
            </button>
            <Link className="ui-btn" data-kind="line" to={DOORS_PATH}>
              Về các cánh cửa
            </Link>
          </div>
        </section>
      )}
    </>
  );
}

const TESTS = [
  {
    title: "Màu hay chữ, bản giấy",
    steps: [
      "Lấy bút màu viết 10 chữ ĐỎ, XANH, VÀNG, ĐEN. Mỗi chữ dùng mực khác với tên của nó.",
      "Nhờ người thử nói to màu mực, đừng đọc chữ. Bấm giờ.",
      "Viết một tờ nữa, lần này chữ nào mực nấy. Bấm giờ lại rồi so.",
    ],
  },
  {
    title: "Điểm mù trên giấy",
    steps: [
      "Vẽ một dấu cộng bên trái, một chấm đen to bằng hạt ngô bên phải, cách nhau 8 cm.",
      "Người thử che mắt trái, mắt phải nhìn dấu cộng, đưa tờ giấy từ xa lại gần thật chậm.",
      "Khoảng 30 cm thì chấm đen biến mất. Hỏi xem họ thấy gì ở chỗ đó.",
    ],
  },
  {
    title: "Một việc, hai việc",
    steps: [
      "Nhờ người thử viết từ 1 tới 10, rồi viết A, B, C, D, E, G, H, I, K, L. Bấm giờ.",
      "Lần hai viết xen kẽ: 1, A, 2, B… tới 10, L. Bấm giờ.",
      "Lần nào cũng viết bấy nhiêu thứ. Hỏi họ vì sao lần sau lâu hơn.",
    ],
  },
];

/** The eighth door: whoever was tested seven times now tests somebody else, on paper. */
function Last() {
  const doors = useDoors();
  return (
    <>
      <header className="rm-head">
        <Back />
        <h1 className="ui-h1">Giờ tới lượt em làm người thử</h1>
        <p className="ui-lead">Em đã ngồi thử bảy lần. Ba phép dưới đây chỉ cần giấy, bút và một người chịu ngồi yên hai phút: bố mẹ, anh chị em, hay bạn cùng bàn.</p>
      </header>
      <ol className="rm-tests">
        {TESTS.map((test) => (
          <li key={test.title} data-ground="paper">
            <h2 className="ui-h3">{test.title}</h2>
            <ol>
              {test.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      <p className="ui-note">Hỏi xem họ có muốn thử không đã. Xong thì kể cho họ nghe phép thử nói lên điều gì.</p>
      {DOORS.some(({ id }) => doors.mark(id)) && (
        <section className="rm-marks" aria-labelledby="rm-marks">
          <h2 id="rm-marks" className="ui-h2">
            Sổ của em
          </h2>
          <dl>
            {DOORS.filter(({ id }) => doors.mark(id)).map((door) => (
              <div key={door.id}>
                <dt>{door.title}</dt>
                <dd>{doors.mark(door.id)}</dd>
              </div>
            ))}
          </dl>
          <p className="ui-small">Chỉ nằm trên máy này. Đây là trò thử cho vui mắt, không phải bài đo năng lực.</p>
        </section>
      )}
    </>
  );
}

/** The corridor, or the room behind the door in the address. */
export default function DoorsPage() {
  const { id } = useParams();
  const doors = useDoors();
  const state = useLocation().state as { opening?: boolean } | null;
  const door = doorOf(id);
  if (id && id !== "cua-cuoi" && !door) return <NotFound />;
  return (
    <div className="ui-page rm" data-no-reveal="">
      {!id ? (
        <DoorHall level="h1" />
      ) : door ? (
        doors.open(door.id) ? (
          <Behind key={door.id} door={door} opening={Boolean(state?.opening)} />
        ) : (
          <Shut door={door} />
        )
      ) : doors.all ? (
        <Last />
      ) : (
        <Shut last />
      )}
    </div>
  );
}
