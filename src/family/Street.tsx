import { useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Keyhole from "../doors/Keyhole";
import { FAMILY_GOLDEN_PATH } from "../golden/prefix";
import GatherCanvas from "../ui/gather/GatherCanvas";
import Evening from "./Evening";
import Rider from "./Rider";
import "../ui/gather/gather.css";

type House = "school" | "family" | "student";

const at = (i: number) => ({ "--i": i }) as CSSProperties;

/** Window panes: glass that lights up, with its bars drawn over it. */
function Pane({ x, y, w, h, i, cross = true }: { x: number; y: number; w: number; h: number; i: number; cross?: boolean }) {
  return (
    <>
      <rect className="fh-win" style={at(i)} x={x} y={y} width={w} height={h} rx="2.5" />
      {cross && <path className="fh-bar" d={`M${x + w / 2} ${y}v${h}M${x} ${y + h * 0.42}h${w}`} />}
    </>
  );
}

/** The school, the home and the student's own room, seen from the street at dusk. */
function HouseArt({ house }: { house: House }) {
  if (house === "school")
    return (
      <svg viewBox="0 0 260 240" aria-hidden="true">
        <ellipse className="fh-glow" cx="130" cy="235" rx="138" ry="11" />
        <path className="fh-pole" d="M130 46V8" />
        <path className="fh-flag" d="M132 9c10-6 18 5 31 0v18c-13 5-21-6-31 0z" />
        <rect className="fh-side" x="10" y="110" width="240" height="123" />
        <path className="fh-roof" d="M0 112h260l-13-19H13Z" />
        <path className="fh-trim" d="M10 168h240v5H10Z" />
        <rect className="fh-wall" x="84" y="76" width="92" height="157" />
        <path className="fh-roof" d="M72 80 130 41l58 39Z" />
        <circle className="fh-win" style={at(0)} cx="130" cy="66" r="8.5" />
        <path className="fh-bar" d="M130 61v5l3.5 2.5" />
        <path className="fh-trim" d="M94 87h72v9H94Z" />
        <rect className="fh-win" style={at(1)} x="99" y="103" width="62" height="50" rx="2.5" />
        <g className="fh-who">
          <path d="M105 109h30v20h-30Z" />
          <circle cx="147" cy="123" r="6" />
          <path d="M136 153v-11a11 11 0 0 1 22 0v11Z" />
          <path d="m139 137-9-12 3-2 9 10Z" />
          <circle cx="112" cy="142" r="4.5" />
          <path d="M104 153v-2a8 6 0 0 1 16 0v2Z" />
        </g>
        {[20, 51, 185, 216].map((x, col) =>
          [122, 182].map((y, row) => <Pane key={`${x}-${y}`} x={x} y={y} w={24} h={34} i={2 + col + row} />),
        )}
        <path className="fh-win" style={at(7)} d="M112 233v-36a18 18 0 0 1 36 0v36Z" />
        <path className="fh-bar" d="M130 179v54" />
        <path className="fh-trim" d="M100 228h60v6h-60Z" />
        <path className="fh-leaf" d="M-2 233c-5-18 8-29 18-24 7-9 24-3 22 9 7 4 5 13 0 15ZM222 233c-3-12 6-20 14-17 6-7 20-3 20 8 6 2 6 7 3 9Z" />
      </svg>
    );
  if (house === "family")
    return (
      <svg viewBox="0 0 260 240" aria-hidden="true">
        <ellipse className="fh-glow" cx="138" cy="235" rx="120" ry="11" />
        <path className="fh-stem" d="M30 233c3-44 2-80-2-112" />
        <path className="fh-frond" d="M28 121c-8-15-22-18-33-10M28 121C22 104 8 98-4 98M28 121c0-18-6-28-16-34M28 121c4-17 14-25 26-26M28 121c8-14 21-17 32-9M28 121c-10-5-22-2-28 8M28 121c10-5 21-1 27 9" />
        <g className="fh-smoke">
          {[0, 1, 2].map((i) => (
            <circle key={i} style={at(i)} cx="197" cy="50" r="7" />
          ))}
        </g>
        <path className="fh-side" d="M190 82v-26h15v38Z" />
        <rect className="fh-wall" x="62" y="132" width="154" height="101" />
        <path className="fh-roof" d="M40 137 139 57l99 80Z" />
        <path className="fh-tiles" d="M84 112h110M106 94h66M62 128h154" />
        <circle className="fh-win" style={at(0)} cx="139" cy="104" r="10" />
        <path className="fh-bar" d="M139 94v20M129 104h20" />
        <path className="fh-trim" d="M50 153h178l-9 10H59Z" />
        <path className="fh-trim" d="M64 163h6v70h-6ZM208 163h6v70h-6Z" />
        <rect className="fh-win" style={at(1)} x="82" y="172" width="70" height="42" rx="2.5" />
        <g className="fh-who">
          <circle cx="103" cy="190" r="6.5" />
          <path d="M91 214v-7a12 12 0 0 1 24 0v7Z" />
          <circle cx="133" cy="195" r="5" />
          <path d="M124 214v-4a9 9 0 0 1 18 0v4Z" />
        </g>
        <path className="fh-win" style={at(2)} d="M166 233v-58a3 3 0 0 1 3-3h26a3 3 0 0 1 3 3v58Z" />
        <path className="fh-bar" d="M182 172v61M190 204h.1" />
        <path className="fh-leaf" d="M224 233h20l-3-13h-14ZM234 221c-10-4-13-12-10-20 5 3 8 8 9 13 0-9 3-16 9-19 3 9 0 19-8 26Z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 260 240" aria-hidden="true">
      <ellipse className="fh-glow" cx="142" cy="235" rx="104" ry="11" />
      <g className="fh-bike">
        <circle cx="16" cy="218" r="14" />
        <circle cx="58" cy="218" r="14" />
        <path d="m16 218 11-21h18l13 21M27 197l10 21 8-21m-23-5h9m14 5-3-8h8" />
      </g>
      <path className="fh-trim" d="M176 46v-8h28v8M172 20h36a4 4 0 0 1 4 4v11a4 4 0 0 1-4 4h-36a4 4 0 0 1-4-4V24a4 4 0 0 1 4-4Z" />
      <path className="fh-leaf" d="M96 47c-5-11 3-19 11-15 3-12 19-12 21-1 9-2 15 8 10 16Z" />
      <rect className="fh-side" x="198" y="58" width="18" height="175" />
      <rect className="fh-wall" x="88" y="54" width="112" height="179" />
      <path className="fh-roof" d="M80 46h144v11H80Z" />
      <rect className="fh-win" style={at(0)} x="102" y="72" width="84" height="58" rx="2.5" />
      <g className="fh-who">
        <circle cx="131" cy="96" r="7" />
        <path d="M116 119v-3a15 13 0 0 1 30 0v3Z" />
        <path d="M102 118h84v5h-84Z" />
        <path d="M169 118v-18l-9-8" fill="none" strokeWidth="3" />
        <path d="m150 95 8-10 9 8Z" />
      </g>
      <path className="fh-trim" d="M80 138h130v7H80Z" />
      <path className="fh-rail" d="M90 138v-13M104 138v-13M118 138v-13M132 138v-13M146 138v-13M160 138v-13M174 138v-13M188 138v-13M202 138v-13M84 125h124" />
      <path className="fh-trim" d="M94 168h100l6 9H88Z" />
      <Pane x={102} y={186} w={34} h={28} i={1} />
      <path className="fh-win" style={at(2)} d="M152 233v-46a3 3 0 0 1 3-3h26a3 3 0 0 1 3 3v46Z" />
      <path className="fh-bar" d="M168 184v49" />
      <path className="fh-leaf" d="M222 233h22l-3-14h-16ZM233 220c-12-5-14-14-11-23 6 4 9 9 10 15 0-10 4-18 11-21 3 10-1 22-10 29Z" />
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
        <div className="fh-sky" aria-hidden="true">
          <Evening />
        </div>
        <div className="fh-ground" aria-hidden="true" />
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
        <Rider />
        <Keyhole id="cua-so" />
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
