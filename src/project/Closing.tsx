import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import GatherCanvas from "../ui/gather/GatherCanvas";
import "./closing.css";

/** The dial's radius as a share of the field's smaller side; `--share` in closing.css is twice this. */
const RADIUS = 0.39;
const SMALL = { count: 18, zone: { x0: 0.02, x1: 0.98, y0: 0.02, y1: 0.98 }, radius: 0.44 };
const MINUTES = Array.from({ length: 20 }, (_, i) => i + 1);
/** When the light, half a second after it sets off, passes a minute. */
const passes = (minute: number) => ({ "--at": `${(0.5 + (minute / 20) * 2.4).toFixed(2)}s` }) as CSSProperties;
/** Where a minute stands on a ring round the middle. */
const at = (minute: number, r: number) => {
  const turn = (minute / 20) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(turn) * r, Math.sin(turn) * r] as const;
};

/**
 * The end of the introduction: the scattered kernels gather into the dial of
 * 20 minutes the moment it is reached, and the light runs round it once.
 */
export default function Closing() {
  const dial = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!dial.current || typeof IntersectionObserver !== "function") {
      setHeld(true);
      return;
    }
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setHeld(true);
        seen.disconnect();
      },
      { threshold: 0.62 },
    );
    seen.observe(dial.current);
    return () => seen.disconnect();
  }, []);

  return (
    <section className="pj-close" data-ground="night" aria-labelledby="pj-close">
      <div className="fin" data-held={held || undefined}>
        <GatherCanvas shape="ring" radius={RADIUS} narrow={SMALL} line={false} gathered={held} count={34} seed={77} alive />
        <div className="fin-dial" ref={dial}>
          <svg viewBox="-200 -200 400 400" aria-hidden="true">
            <circle className="fin-track" r="200" />
            {MINUTES.filter((m) => m % 5).map((m) => {
              const [x1, y1] = at(m, 212);
              const [x2, y2] = at(m, 222);
              return <path key={m} className="fin-tick" style={passes(m)} d={`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`} />;
            })}
            <g transform="rotate(-90)">
              <circle className="fin-glow" r="200" pathLength="1" />
              <circle className="fin-light" r="200" pathLength="1" />
            </g>
            <g className="fin-run">
              <circle cy="-200" r="17" />
              <circle cy="-200" r="8.5" />
            </g>
          </svg>
          {[5, 10, 15, 20].map((m) => {
            const [x, y] = at(m, 50);
            return (
              <span key={m} className="fin-mark" aria-hidden="true" style={{ ...passes(m), left: `${50 + x}%`, top: `${50 + y}%` }}>
                {m}
              </span>
            );
          })}
        </div>
        <div className="fin-words" data-gather-clear="">
          <h2 id="pj-close" className="ui-h1">
            Chỉ 20 phút thôi
          </h2>
          <p className="ui-lead">Chuẩn bị giấy bút, úp điện thoại xuống, chọn một việc.</p>
          <Link className="ui-btn" data-kind="gold" data-size="lg" to="/tap-trung-vang">
            Bắt đầu
            <ArrowRight size={20} className="ui-go" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
