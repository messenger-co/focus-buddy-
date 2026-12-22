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
      <div className="fh-phones" ref={box} data-ground="night" data-panel="">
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
