import { useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { FAMILY_GOLDEN_PATH } from "../golden/prefix";
import GatherCanvas from "../ui/gather/GatherCanvas";
import "../ui/gather/gather.css";

type House = "school" | "family" | "student";

const at = (i: number) => ({ "--i": i }) as CSSProperties;

/** The school, the home and the student's own room, seen from the street in the evening. */
function HouseArt({ house }: { house: House }) {
  if (house === "school")
    return (
      <svg viewBox="0 0 260 230" aria-hidden="true">
        <path className="fh-pole" d="M130 36V6" />
        <path className="fh-flag" d="M131 7c8-5 15 4 25 0v15c-10 4-17-5-25 0z" />
        <rect className="fh-wall" x="10" y="104" width="240" height="126" rx="5" />
        <path className="fh-roof" d="M82 66 130 34l48 32z" />
        <rect className="fh-front" x="88" y="64" width="84" height="166" rx="3" />
        <circle className="fh-win" style={at(0)} cx="130" cy="85" r="12" />
        <path className="fh-who" d="M130 78v7l5 3" fill="none" strokeWidth="2.4" />
        <rect className="fh-win" style={at(1)} x="101" y="110" width="58" height="46" rx="3" />
        <g className="fh-who">
          <rect x="107" y="117" width="27" height="19" rx="2" />
          <circle cx="147" cy="127" r="5.8" />
          <path d="M137 156v-11a10 10 0 0 1 20 0v11z" />
        </g>
        {[24, 57, 179, 212].map((x, col) =>
          [122, 168].map((y, row) => (
            <rect key={`${x}-${y}`} className="fh-win" style={at(2 + col + row)} x={x} y={y} width="24" height="30" rx="3" />
          )),
        )}
        <path className="fh-win" style={at(7)} d="M116 230v-38a14 14 0 0 1 28 0v38z" />
      </svg>
    );
  if (house === "family")
    return (
      <svg viewBox="0 0 260 230" aria-hidden="true">
        <path className="fh-pole" d="M26 230v-46" />
        <circle className="fh-tree" cx="26" cy="166" r="22" />
        <rect className="fh-wall" x="54" y="112" width="156" height="118" rx="3" />
        <path className="fh-roof" d="M36 122 132 44l96 78z" />
        <circle className="fh-win" style={at(0)} cx="132" cy="92" r="12" />
        <rect className="fh-win" style={at(1)} x="70" y="140" width="78" height="54" rx="3" />
        <g className="fh-who">
          <circle cx="92" cy="160" r="7.4" />
          <path d="M77 194v-9a15 15 0 0 1 30 0v9z" />
          <circle cx="126" cy="168" r="5.8" />
          <path d="M115 194v-6a11 11 0 0 1 22 0v6z" />
        </g>
        <path className="fh-win" style={at(2)} d="M164 230v-68a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v68z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 260 230" aria-hidden="true">
      <g className="fh-bike">
        <circle cx="22" cy="215" r="13.500" />
        <circle cx="62" cy="215" r="13.500" />
        <path d="m22 215 11-20h17l12 20M33 195l9 20 8-20m-22-5h9m13 5-3-8h8" />
      </g>
      <circle className="fh-tree" cx="112" cy="48" r="10" />
      <circle className="fh-tree" cx="130" cy="44" r="13" />
      <circle className="fh-tree" cx="200" cy="50" r="9" />
      <rect className="fh-wall" x="90" y="62" width="130" height="168" rx="3" />
      <rect className="fh-roof" x="80" y="54" width="150" height="14" rx="5" />
      <rect className="fh-win" style={at(0)} x="106" y="84" width="98" height="64" rx="3" />
      <g className="fh-who">
        <circle cx="140" cy="112" r="8.500" />
        <path d="M122 139v-3a18 15 0 0 1 36 0v3z" />
        <path d="M106 138h98v5h-98z" />
        <path d="M186 138v-21l-11-9" fill="none" strokeWidth="3.4" />
        <path d="m164 111 9-12 11 9z" />
      </g>
      <rect className="fh-roof" x="98" y="150" width="114" height="7" rx="3.500" />
      <rect className="fh-win" style={at(1)} x="106" y="178" width="44" height="30" rx="3" />
      <path className="fh-win" style={at(2)} d="M168 230v-50a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v50z" />
    </svg>
  );
}

const HOUSES: readonly { id: House; name: string; role: string; next: ReactNode }[] = [
  {
    id: "school",
    name: "Nhà trường",
    role: "Định hướng, hướng dẫn và theo dõi học sinh trong quá trình rèn luyện.",
    next: (
      <Link className="ui-btn" to="/popcorn-detox">
        Xem Popcorn Brain Detox
        <ArrowRight size={19} className="ui-go" aria-hidden="true" />
      </Link>
    ),
  },
  {
    id: "family",
    name: "Gia đình",
    role: "Đồng hành cùng con, thiết lập quy tắc sử dụng thiết bị số và hỗ trợ con.",
    next: (
      <>
        <Link className="ui-btn" data-kind="gold" to={FAMILY_GOLDEN_PATH}>
          Nhập mã của con
          <ArrowRight size={19} className="ui-go" aria-hidden="true" />
        </Link>
        <Link className="ui-btn" data-kind="line" to="/ba-nha-dong-hanh#quy-tac">
          Quy tắc gia đình số
        </Link>
      </>
    ),
  },
  {
    id: "student",
    name: "Học sinh",
    role: "Tự lập kế hoạch, thực hiện đúng cam kết và tự đánh giá.",
    next: (
      <>
        <Link className="ui-btn" to="/ba-nha-dong-hanh#cam-ket">
          Cam kết học tập tập trung
          <ArrowRight size={19} className="ui-go" aria-hidden="true" />
        </Link>
        <Link className="ui-btn" data-kind="line" to="/nghien-cuu#nhat-ky">
          Nhật ký Dấu chân số
        </Link>
      </>
    ),
  },
];

/**
 * The three houses of the model on one street. Pressing a house lights it and
 * says what its people do; once all three are lit, the scattered kernels gather
 * into the one road that runs past their doors.
 */
export default function Street() {
  const [here, setHere] = useState<House>("family");
  const [lit, setLit] = useState<readonly House[]>(["family"]);
  const all = lit.length === HOUSES.length;
  const chosen = HOUSES.find((h) => h.id === here)!;
  return (
    <section className="fh-street" data-ground="deep" aria-labelledby="fh-street">
      <div className="fh-intro">
        <h2 id="fh-street" className="ui-h2">
          Một hành trình tập trung số
        </h2>
        <p className="ui-lead">
          Nhà trường, gia đình và học sinh cùng phối hợp, để em dùng thiết bị số hợp lý, tự quản lý thời gian và dùng
          công nghệ cho việc học.
        </p>
      </div>
      <div className="fh-scene">
        <GatherCanvas
          gathered={all}
          count={20}
          seed={5}
          zone={{ x0: 0.02, x1: 0.98, y0: 0.06, y1: 0.48 }}
          narrow={{ count: 10, zone: { x0: 0.04, x1: 0.96, y0: 0.12, y1: 0.4 } }}
          course={{ y: 0.966, swell: 0.006 }}
          alive
        />
        <div className="fh-houses" role="group" aria-label="Ba nhà, bấm vào từng nhà để xem ai làm gì">
          {HOUSES.map((h) => (
            <button
              key={h.id}
              type="button"
              aria-pressed={here === h.id}
              data-lit={lit.includes(h.id) || undefined}
              onClick={() => {
                setHere(h.id);
                setLit((old) => (old.includes(h.id) ? old : [...old, h.id]));
              }}
            >
              <HouseArt house={h.id} />
              <span>{h.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="fh-role" aria-live="polite">
        <div key={here}>
          <p className="fh-does">
            <strong>{chosen.name}:</strong> {chosen.role}
          </p>
          <div className="ui-actions">{chosen.next}</div>
        </div>
        <p className="fh-hint">
          {all
            ? "Cả ba nhà đã sáng đèn và nối với nhau trên cùng một con đường."
            : "Bấm vào từng nhà để thắp đèn và xem ai làm gì."}
        </p>
      </div>
    </section>
  );
}
