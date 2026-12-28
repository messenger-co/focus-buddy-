import { useRef, useState } from "react";
import { mean, seconds, type Play } from "./play";

const INKS = [
  { name: "ĐỎ", ink: "#d3262b" },
  { name: "XANH", ink: "#1d5fe0" },
  { name: "VÀNG", ink: "#d39200" },
  { name: "ĐEN", ink: "#181818" },
];
const WORDS = 8;
type Word = { word: number; ink: number };

/** Words that say the colour they are written in, or, in the second round, never do. No ink comes twice in a row. */
function list(match: boolean): Word[] {
  const out: Word[] = [];
  while (out.length < WORDS) {
    const ink = Math.floor(Math.random() * INKS.length);
    if (ink === out.at(-1)?.ink) continue;
    out.push({ ink, word: match ? ink : (ink + 1 + Math.floor(Math.random() * (INKS.length - 1))) % INKS.length });
  }
  return out;
}

/** Naming the ink while the word says something else. */
export default function Inks({ done }: Play) {
  const [round, setRound] = useState(0);
  const [words, setWords] = useState<Word[] | null>(null);
  const [at, setAt] = useState(0);
  const [miss, setMiss] = useState(0);
  const [times, setTimes] = useState<number[]>([]);
  const taken = useRef<number[]>([]);
  const shown = useRef(0);
  const start = () => {
    taken.current = [];
    shown.current = performance.now();
    setAt(0);
    setWords(list(round === 0));
  };
  const press = (ink: number) => {
    if (!words) return;
    if (ink !== words[at].ink) return setMiss(miss + 1);
    taken.current.push((performance.now() - shown.current) / 1000);
    shown.current = performance.now();
    if (at + 1 < WORDS) return setAt(at + 1);
    const all = [...times, mean(taken.current)];
    setTimes(all);
    setWords(null);
    setRound(round + 1);
    if (all.length === 2) done(`Chữ khớp màu: ${seconds(all[0])} giây một chữ. Chữ lệch màu: ${seconds(all[1])} giây.`);
  };
  const now = words?.[at];
  return (
    <div className="rm-play">
      <div className="rm-box rm-inks" data-ground="paper">
        {now ? (
          <strong key={`${at}.${miss}`} className="rm-word" data-miss={miss > 0 || undefined} style={{ color: INKS[now.ink].ink }}>
            {INKS[now.word].name}
          </strong>
        ) : times.length ? (
          <dl className="rm-pair">
            {times.map((time, i) => (
              <div key={i}>
                <dt>{i ? "Chữ lệch màu" : "Chữ khớp màu"}</dt>
                <dd>{seconds(time)} giây một chữ</dd>
              </div>
            ))}
          </dl>
        ) : (
          <strong className="rm-word" style={{ color: INKS[1].ink }}>
            ĐỎ
          </strong>
        )}
      </div>
      <div className="rm-say" aria-live="polite">
        {now ? (
          <span className="rm-pots" role="group" aria-label="Màu mực của chữ">
            {INKS.map((one, i) => (
              <button key={one.name} type="button" aria-label={`Mực ${one.name.toLowerCase()}`} style={{ background: one.ink }} onClick={() => press(i)} />
            ))}
          </span>
        ) : round < 2 ? (
          <>
            <p>
              {round
                ? "Vòng một xong. Vòng hai, chữ nói một đằng, mực một nẻo. Em vẫn chỉ chạm vào màu mực."
                : "Một chữ hiện lên. Em chạm vào ô cùng màu với mực của chữ, đừng đọc chữ. Mỗi vòng 8 chữ."}
            </p>
            <button type="button" className="ui-btn" data-kind="gold" onClick={start}>
              {round ? "Vòng hai" : "Bắt đầu"}
            </button>
          </>
        ) : (
          <p>
            {times[1] > times[0]
              ? `Chữ lệch màu bắt em nghĩ thêm ${seconds(times[1] - times[0])} giây cho mỗi chữ.`
              : "Lần này em không bị chữ kéo đi. Thử lại, và chạm nhanh hơn nữa xem."}
          </p>
        )}
      </div>
    </div>
  );
}
