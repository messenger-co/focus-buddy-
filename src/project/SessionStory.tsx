import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motionAllowed } from "../foundation/motion";
import DeskScene from "../ui/desk/DeskScene";
import { useSay } from "../foundation/reader";
import "./session-story.css";

const MINUTES = 20;
const STEPS = [
  { title: "Chọn một việc trên giấy", text: "App gợi ý một bài vừa sức. Em đổi bài khác lúc nào cũng được." },
  { title: "Úp điện thoại xuống", text: "Những hạt bỏng ngô thôi bay tứ tung và gom lại thành một vòng sáng." },
  { title: "Làm trọn 20 phút", text: "Chỉ một việc. Muốn cầm điện thoại thì gạch một vạch ở lề, rồi làm tiếp." },
  { title: "Tự nhìn lại", text: "Em ghi mình làm tới đâu và xao nhãng mấy lần. Không ai chấm điểm em." },
] as const;
/** Where each step begins on the way down the section, 0 to 1. */
const FROM = [0, 0.15, 0.33, 0.82] as const;
const part = (p: number, from: number, to: number) => Math.min(1, Math.max(0, (p - from) / (to - from)));

/**
 * One session told by scrolling: the desk stays in place while the phone turns
 * over, the kernels gather, the lines get written and the ring fills. With less
 * motion, or on a screen too low to hold it, the same four steps stand beside
 * the finished desk.
 */
export default function SessionStory() {
  const say = useSay();
  const [still] = useState(() => !motionAllowed() || window.matchMedia?.("(max-height: 559px)")?.matches === true);
  const [step, setStep] = useState(still ? STEPS.length - 1 : 0);
  const section = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const desk = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLElement>(null);

  useEffect(() => {
    // Only what has changed is written: each word here makes the browser look at the whole desk again.
    const told = new Map<string, string>();
    const news = (name: string, value: string) => told.get(name) !== value && !!told.set(name, value);
    const tell = (node: HTMLElement | null, name: string, value: string) => {
      if (node && news(name, value)) node.style.setProperty(name, value);
    };
    const show = (run: number, stars: number) => {
      tell(desk.current, "--ink", run.toFixed(3));
      tell(desk.current, "--fill", run.toFixed(3));
      tell(desk.current, "--stars", stars.toFixed(2));
      const over = run === 1 && !still;
      const left = over ? "Xong" : String(still ? MINUTES : Math.max(1, Math.round(MINUTES * (1 - run))));
      if (!count.current || !news("left", left)) return;
      count.current.textContent = left;
      count.current.parentElement?.toggleAttribute("data-over", over);
    };
    if (still) {
      show(1, 4);
      return;
    }
    let frame = 0;
    const paint = () => {
      frame = 0;
      const box = section.current?.getBoundingClientRect();
      if (!box || !pin.current || box.top > window.innerHeight || box.bottom < 0) return;
      const room = box.height - pin.current.offsetHeight;
      const top = parseFloat(getComputedStyle(pin.current).top) || 0;
      const p = room > 0 ? Math.min(1, Math.max(0, (top - box.top) / room)) : 0;
      show(part(p, 0.36, 0.8), part(p, 0.84, 0.94) * 4);
      tell(section.current, "--p", p.toFixed(3));
      setStep(FROM.filter((from) => p >= from).length - 1);
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    ask();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [still]);

  /** Scrolls to where a step is told. */
  const go = (i: number) => {
    const box = section.current?.getBoundingClientRect();
    if (!box || !pin.current) return;
    const top = parseFloat(getComputedStyle(pin.current).top) || 0;
    const p = i === 2 ? 0.6 : i === 3 ? 0.97 : FROM[i] + 0.06;
    window.scrollTo({ top: window.scrollY + box.top - top + (box.height - pin.current.offsetHeight) * p, behavior: "smooth" });
  };

  return (
    <section className="sy" ref={section} data-ground="night" data-still={still || undefined} data-desk="" aria-labelledby="sy-title">
      <div className="sy-pin" ref={pin}>
        <h2 id="sy-title" className="ui-h2">
          20 phút ấy trông thế nào?
        </h2>
        <DeskScene host={desk} down={step > 0} className="sy-desk">
          <p className="sy-count" data-gather-clear="">
            <strong ref={count}>{MINUTES}</strong>phút
          </p>
        </DeskScene>
        <ol className="sy-steps">
          {STEPS.map((s, i) => (
            <li key={s.title} data-on={still || step === i || undefined} data-past={i < step || undefined} style={{ "--n": i } as CSSProperties}>
              <h3>{still ? s.title : <button type="button" aria-current={step === i ? "step" : undefined} onClick={() => go(i)}>{s.title}</button>}</h3>
              <div>
                <p>{say(s.text)}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link className="ui-btn" data-kind="gold" data-size="lg" to="/tap-trung-vang">
          Bắt đầu 20 phút
          <ArrowRight size={20} className="ui-go" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
