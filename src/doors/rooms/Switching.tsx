import { useMemo, useRef, useState, type CSSProperties } from "react";
import { seconds, shuffled, type Play } from "./play";

const ROUNDS = [
  { order: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], rule: "Chạm lần lượt từ 1 tới 10, nhanh hết sức." },
  { order: ["1", "A", "2", "B", "3", "C", "4", "D", "5", "E"], rule: "Chạm xen kẽ: 1, A, 2, B, 3, C, 4, D, 5, E." },
];
/** Sixteen places in a square, each a little off its middle, so that the eye has to look for the next one. */
const places = () => shuffled(Array.from({ length: 16 }, (_, i) => i)).map((at) => ({
  x: ((at % 4) + 0.5) * 25 + (Math.random() - 0.5) * 8,
  y: (Math.floor(at / 4) + 0.5) * 25 + (Math.random() - 0.5) * 8,
}));

/** Ten presses by one rule, then ten presses by two that take turns. */
export default function Switching({ done }: Play) {
  const [round, setRound] = useState(0);
  const [running, setRunning] = useState(false);
  const [at, setAt] = useState(0);
  const [miss, setMiss] = useState<string | null>(null);
  const [times, setTimes] = useState<number[]>([]);
  const began = useRef(0);
  const { order, rule } = ROUNDS[Math.min(round, 1)];
  const spots = useMemo(places, [round]);
  const press = (label: string) => {
    if (label !== order[at]) return setMiss(`${label}${at}`);
    setMiss(null);
    if (at === 0) began.current = performance.now();
    if (at + 1 < order.length) return setAt(at + 1);
    const all = [...times, (performance.now() - began.current) / 1000];
    setTimes(all);
    setRunning(false);
    setAt(0);
    setRound(round + 1);
    if (all.length === 2) done(`Một luật: ${seconds(all[0])} giây. Hai luật xen kẽ: ${seconds(all[1])} giây.`);
  };
  return (
    <div className="rm-play">
      <div className="rm-box rm-dots">
        {running ? (
          order.map((label, i) => (
            <button
              key={`${round}${label}`}
              type="button"
              className="rm-dot"
              data-done={i < at || undefined}
              data-miss={miss === `${label}${at}` || undefined}
              disabled={i < at}
              style={{ "--x": `${spots[i].x}%`, "--y": `${spots[i].y}%` } as CSSProperties}
              onClick={() => press(label)}
            >
              {label}
            </button>
          ))
        ) : times.length ? (
          <dl className="rm-pair">
            {times.map((time, i) => (
              <div key={i}>
                <dt>{i ? "Hai luật xen kẽ" : "Một luật"}</dt>
                <dd>{seconds(time)} giây</dd>
              </div>
            ))}
          </dl>
        ) : (
          <strong className="rm-big">1 A 2 B</strong>
        )}
      </div>
      <div className="rm-say" aria-live="polite">
        {running ? (
          <p>{rule}</p>
        ) : round < 2 ? (
          <>
            <p>{round ? `Vòng một xong. Vòng hai vẫn mười lần chạm, nhưng có hai luật. ${rule}` : rule}</p>
            <button type="button" className="ui-btn" data-kind="gold" onClick={() => setRunning(true)}>
              {round ? "Vòng hai" : "Bắt đầu"}
            </button>
          </>
        ) : (
          <p>
            {times[1] > times[0]
              ? `Cùng mười lần chạm, vòng hai lâu hơn ${seconds(times[1] - times[0])} giây.`
              : "Lần này em không bị chậm đi. Thử lại với tốc độ nhanh hơn xem sao."}
          </p>
        )}
      </div>
    </div>
  );
}
