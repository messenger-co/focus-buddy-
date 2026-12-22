import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motionAllowed } from "../foundation/motion";
import { FAMILY_GOLDEN_PATH, GOLDEN_TASK_PATH } from "../golden/prefix";
import TwoPhones from "./TwoPhones";

const CODE = "4072";
const STEPS = [
  { title: "Con tạo mã 4 số", text: "Trên trang 20 phút tập trung vàng, ở máy của con." },
  { title: "Bố mẹ nhập mã", text: "Trên máy của bố mẹ, để vào cùng phiên với con." },
  { title: "Cả nhà cất điện thoại", text: "Trong 20 phút, con là người canh giờ." },
] as const;
const STEP_MS = 2400;

/** What else lies on the table: a cup of tea and two pencils, seen from above. */
function Table() {
  return (
    <>
      <svg className="fh-cup" viewBox="0 0 110 100" aria-hidden="true">
        <circle cx="50" cy="50" r="46" fill="#f6ead6" />
        <circle cx="50" cy="50" r="33" fill="#e2cfb2" />
        <path d="M76 40h16a10 10 0 0 1 0 20H76" fill="none" stroke="#c63d24" strokeWidth="8" />
        <circle cx="50" cy="50" r="29" fill="#c63d24" />
        <circle cx="50" cy="50" r="23" fill="#8a4312" />
        <path className="fh-tea" d="M34 44a18 18 0 0 1 20-11" fill="none" stroke="#ffd59a" strokeOpacity="0.8" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <svg className="fh-pencils" viewBox="0 0 120 100" aria-hidden="true">
        {[
          ["#ffbf3c", 28],
          ["#2f7f63", 52],
        ].map(([colour, y]) => (
          <g key={y} transform={`rotate(24 60 ${y})`}>
            <path d={`M20 ${Number(y) - 5}h70v10H20Z`} fill={String(colour)} />
            <path d={`M20 ${Number(y) - 1.6}h70v3.2H20Z`} fill="#fff" fillOpacity="0.28" />
            <path d={`M90 ${Number(y) - 5}l15 5-15 5Z`} fill="#f2d3a4" />
            <path d={`M100 ${Number(y) - 1.7}l5 1.7-5 1.7Z`} fill="#14264d" />
            <path d={`M10 ${Number(y) - 5}h10v10H10a4 4 0 0 1-4-4v-2a4 4 0 0 1 4-4Z`} fill="#e58b75" />
          </g>
        ))}
      </svg>
    </>
  );
}

/**
 * "Giờ vàng cùng con" in three pictures: a code on the child's phone, the same
 * code on the parent's, then both phones face down inside one ring. It plays
 * once when it comes into view; pressing a step shows that step.
 */
export default function Together() {
  const [step, setStep] = useState(() => (motionAllowed() ? 0 : 2));
  const box = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const stop = () => timers.current.forEach((id) => window.clearTimeout(id));
  useEffect(() => {
    if (!motionAllowed() || !box.current || typeof IntersectionObserver !== "function") return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        seen.disconnect();
        timers.current = [1, 2].map((n) => window.setTimeout(() => setStep(n), n * STEP_MS));
      },
      { threshold: 0.6 },
    );
    seen.observe(box.current);
    return () => {
      seen.disconnect();
      timers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);
  return (
    <section className="fh-together" aria-labelledby="fh-together">
      <div className="fh-phones" ref={box}>
        <Table />
        <TwoPhones
          child={{ screen: { digits: CODE }, down: step === 2, lit: step === 2 }}
          parent={{ screen: { digits: step ? CODE : "" }, down: step === 2, lit: step === 2 }}
          front={step === 0 ? "child" : step === 1 ? "parent" : undefined}
        />
      </div>
      <div className="fh-how">
        <h2 id="fh-together" className="ui-h2">
          Giờ vàng cùng con
        </h2>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <button
                type="button"
                aria-pressed={step === i}
                onClick={() => {
                  stop();
                  setStep(i);
                }}
              >
                <b aria-hidden="true">{i + 1}</b>
                <span>
                  <strong>{s.title}</strong>
                  <small>{s.text}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="ui-p">Phiên gia đình chỉ được tính khi cả hai cùng xong.</p>
        <div className="ui-actions">
          <Link className="ui-btn" to={FAMILY_GOLDEN_PATH}>
            Bố mẹ: nhập mã
            <ArrowRight size={19} className="ui-go" aria-hidden="true" />
          </Link>
          <Link className="ui-btn" data-kind="line" to={GOLDEN_TASK_PATH}>
            Con: mở phiên 20 phút
          </Link>
        </div>
      </div>
    </section>
  );
}
