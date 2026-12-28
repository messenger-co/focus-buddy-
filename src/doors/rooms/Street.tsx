import { useEffect, useRef, useState } from "react";
import { seconds, type Play } from "./play";

const COLS = 7;
const ROWS = 6;
const ALL = COLS * ROWS;
/** The picture, a short dark, the picture with one window changed, the dark again: about one and a half changes of light a second, slow enough for every eye. */
const VEILED = [620, 140, 620, 140];
const PLAIN = [760, 0, 760, 0];
const HELP_AFTER_MS = 40_000;

type Scene = { lit: boolean[]; odd: number };
const scene = (): Scene => ({ lit: Array.from({ length: ALL }, () => Math.random() < 0.48), odd: Math.floor(Math.random() * ALL) });

/** One window in a street goes on and off: hard to find while something blinks over the picture, easy without it. */
export default function Street({ done }: Play) {
  const [round, setRound] = useState(0);
  const [picture, setPicture] = useState<Scene | null>(null);
  const [beat, setBeat] = useState(0);
  const [miss, setMiss] = useState<number | null>(null);
  const [help, setHelp] = useState(false);
  const [times, setTimes] = useState<(number | null)[]>([]);
  const began = useRef(0);
  const running = picture !== null;
  useEffect(() => {
    if (!running) return;
    const turn = round === 0 ? VEILED : PLAIN;
    let at = 0;
    let timer = 0;
    const next = () => {
      at = (at + 1) % 4;
      if (!turn[at]) at = (at + 1) % 4;
      setBeat(at);
      timer = window.setTimeout(next, turn[at]);
    };
    timer = window.setTimeout(next, turn[0]);
    const late = window.setTimeout(() => setHelp(true), HELP_AFTER_MS);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(late);
    };
  }, [running, round]);
  const start = () => {
    setBeat(0);
    setMiss(null);
    setHelp(false);
    setPicture(scene());
    began.current = performance.now();
  };
  const end = (time: number | null) => {
    const all = [...times, time];
    setTimes(all);
    setPicture(null);
    setRound(round + 1);
    const say = (one: number | null) => (one === null ? "chưa tìm ra" : `${seconds(one)} giây`);
    if (all.length === 2) done(`Có lớp nháy: ${say(all[0])}. Không có lớp nháy: ${say(all[1])}.`);
  };
  return (
    <div className="rm-play">
      <div className="rm-box rm-street" data-veil={(running && beat % 2 === 1) || undefined}>
        {picture ? (
          <div className="rm-windows">
            {picture.lit.map((lit, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Cửa sổ hàng ${Math.floor(i / COLS) + 1}, cột ${(i % COLS) + 1}`}
                data-lit={(i === picture.odd && beat >= 2 ? !lit : lit) || undefined}
                data-miss={miss === i || undefined}
                onClick={() => (i === picture.odd ? end((performance.now() - began.current) / 1000) : setMiss(i))}
              />
            ))}
          </div>
        ) : times.length ? (
          <dl className="rm-pair">
            {times.map((time, i) => (
              <div key={i}>
                <dt>{i ? "Không có lớp nháy" : "Có lớp nháy"}</dt>
                <dd>{time === null ? "Chưa tìm ra" : `${seconds(time)} giây`}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="rm-windows" aria-hidden="true">
            {Array.from({ length: ALL }, (_, i) => (
              <i key={i} data-lit={(i * 7) % 5 < 2 || undefined} />
            ))}
          </div>
        )}
      </div>
      <div className="rm-say" aria-live="polite">
        {running ? (
          <>
            <p>{round ? "Vẫn một ô đổi, nhưng không còn lớp nháy." : "Có đúng một ô cửa cứ sáng rồi lại tối. Chạm vào nó."}</p>
            {help && (
              <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => end(null)}>
                Em chịu, qua vòng sau
              </button>
            )}
          </>
        ) : round < 2 ? (
          <>
            <p>
              {round
                ? "Giờ bỏ lớp nháy đi. Dãy phố khác, vẫn một ô đổi."
                : "Dãy phố sẽ nháy liên tục. Mỗi lần nháy, đúng một ô cửa đổi từ sáng sang tối rồi ngược lại. Tìm xem ô nào."}
            </p>
            <button type="button" className="ui-btn" data-kind="gold" onClick={start}>
              {round ? "Vòng hai" : "Bắt đầu"}
            </button>
          </>
        ) : (
          <p>
            {times[0] === null
              ? "Vòng đầu rất khó, nhiều người cũng phải dò cả phút."
              : times[1] !== null && times[0] > times[1]
                ? `Bỏ lớp nháy đi, em tìm nhanh hơn ${seconds(times[0] - times[1])} giây.`
                : "Vòng đầu em gặp may, ô đổi nằm đúng chỗ mắt đang nhìn. Thử lại xem."}
          </p>
        )}
      </div>
    </div>
  );
}
