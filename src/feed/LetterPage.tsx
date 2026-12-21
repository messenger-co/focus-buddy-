import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { locale } from "../foundation/language";
import { useResearch } from "../research/useResearch";
import { vnDay } from "./feed";
import {
  addDays,
  daysBetween,
  LETTER_DAYS,
  LETTER_MAX_CHARS,
  LETTER_PROMPTS,
  letterSnapshot,
  openLetter,
  readLetters,
  removeLetter,
  saveLetters,
  sealedLetter,
  sealLetter,
  type Letter,
  type LetterSnapshot,
} from "./letter";
import "./letter.css";

const longDay = (day: string) =>
  new Date(day + "T12:00:00+07:00").toLocaleDateString(locale, {
    weekday: "long",
    day: "numeric",
    month: "numeric",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  });
const index = (n: number | null) =>
  n === null ? "chưa có" : n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

function Envelope({ sealing }: { sealing: boolean }) {
  return (
    <div className={`lt-envelope${sealing ? " is-sealing" : ""}`} aria-hidden="true">
      <span className="lt-paper" />
      <span className="lt-front" />
      <span className="lt-flap" />
      <span className="lt-seal">7</span>
    </div>
  );
}

/** The 49 days of a sealed letter: one row per week, one cell per day. */
function DayGrid({ from, today, sessionDays }: { from: string; today: string; sessionDays: ReadonlySet<string> }) {
  const days = Array.from({ length: LETTER_DAYS }, (_, i) => addDays(from, i));
  const passed = days.filter((d) => d < today).length;
  const withSession = days.filter((d) => sessionDays.has(d)).length;
  return (
    <figure className="lt-weeks">
      <figcaption>7 tuần đến ngày mở thư: mỗi hàng là một tuần, mỗi ô là một ngày.</figcaption>
      <ol className="lt-days" aria-hidden="true">
        {days.map((d) => (
          <li
            key={d}
            className={[
              d < today ? "is-past" : "",
              d === today ? "is-today" : "",
              sessionDays.has(d) ? "has-session" : "",
            ]
              .filter(Boolean)
              .join(" ") || undefined}
          />
        ))}
      </ol>
      <ul className="lt-legend" aria-hidden="true">
        <li>
          <span className="lt-swatch is-past" /> Ngày đã qua
        </li>
        <li>
          <span className="lt-swatch is-today" /> Hôm nay
        </li>
        <li>
          <span className="lt-swatch has-session" /> Có phiên 20 phút trong hồ sơ
        </li>
      </ul>
      <p className="lt-weeks-sum">
        Đã qua {passed} trên {LETTER_DAYS} ngày. Có {withSession} ngày em làm phiên 20 phút tập trung vàng.
      </p>
    </figure>
  );
}

function Compare({ then, now }: { then: LetterSnapshot; now: LetterSnapshot }) {
  return (
    <table className="lt-compare">
      <caption>Số liệu trong hồ sơ của em trên máy này</caption>
      <thead>
        <tr>
          <th scope="col">
            <span className="lt-sr">Mục</span>
          </th>
          <th scope="col">Khi viết thư</th>
          <th scope="col">Hôm nay</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Chỉ số Popcorn Brain em tự đánh giá (thang 1 đến 5)</th>
          <td>{index(then.index)}</td>
          <td>{index(now.index)}</td>
        </tr>
        <tr>
          <th scope="row">Phiên 20 phút tập trung vàng đã lưu</th>
          <td>{then.sessions}</td>
          <td>{now.sessions}</td>
        </tr>
        <tr>
          <th scope="row">Phút tập trung trong các phiên</th>
          <td>{then.minutes}</td>
          <td>{now.minutes}</td>
        </tr>
      </tbody>
    </table>
  );
}

/** A letter to the student's own self, sealed for the 7 weeks of the intervention. */
export default function LetterPage() {
  const [data] = useResearch();
  const [list, setList] = useState<Letter[]>(readLetters);
  const [text, setText] = useState("");
  const [composing, setComposing] = useState(false);
  const [confirm, setConfirm] = useState<null | "early" | "drop">(null);
  const [justSealed, setJustSealed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // After the student seals, opens or drops a letter, focus follows to the new step's heading.
  const stageHeading = useRef<HTMLHeadingElement>(null);
  const acted = useRef(false);

  const today = vnDay(Date.now());
  const sealed = sealedLetter(list);
  const opened = list.filter((l) => l.openedAt !== null);
  const reading = !sealed && !composing ? (opened[opened.length - 1] ?? null) : null;
  const earlier = opened.filter((l) => l !== reading).reverse();
  const nowSnap = letterSnapshot(data);
  const sessionDays = new Set(data.golden.map((g) => g.date));
  const view = sealed ? `sealed-${sealed.id}` : reading ? `open-${reading.id}` : "write";

  useEffect(() => {
    if (acted.current) stageHeading.current?.focus();
  }, [view]);

  const commit = (next: Letter[]) => {
    if (!saveLetters(next)) {
      setError("Trình duyệt không cho lưu thư. Hãy kiểm tra bộ nhớ hoặc tắt chế độ riêng tư rồi thử lại.");
      return false;
    }
    setError(null);
    acted.current = true;
    setList(next);
    return true;
  };

  const seal = () => {
    if (!commit(sealLetter(list, text, Date.now(), data))) return;
    setText("");
    setComposing(false);
    setJustSealed(true);
  };
  const open = () => {
    if (!sealed) return;
    if (commit(openLetter(list, sealed.id, Date.now()))) {
      setConfirm(null);
      setJustSealed(false);
    }
  };
  const drop = () => {
    if (!sealed) return;
    if (commit(removeLetter(list, sealed.id))) {
      setConfirm(null);
      setJustSealed(false);
    }
  };
  const addPrompt = (prompt: string) =>
    setText((old) => (old.trim() ? `${old.replace(/\s+$/, "")}\n\n${prompt} ` : `${prompt} `).slice(0, LETTER_MAX_CHARS));

  const left = sealed ? daysBetween(today, sealed.openOn) : 0;
  const due = sealed !== null && left <= 0;

  return (
    <div className="research-page lt-page">
      <header className="lt-head">
        <h1>Thư gửi em của 7 tuần sau</h1>
        <p>
          Đề tài tác động trong 7 tuần. Hãy viết vài dòng cho chính em của ngày cuối: em mong điều gì sẽ khác, em đang hay mở ứng dụng nào, em muốn nhắc mình điều gì. Thư được niêm phong và mở sau {LETTER_DAYS} ngày.
        </p>
        <p className="lt-privacy">
          Thư chỉ lưu trong trình duyệt trên máy này, không nằm trong hồ sơ nghiên cứu, tệp xuất hay mã QR. Người dùng chung máy vẫn có thể mở được, nên đừng viết điều quá riêng tư.
        </p>
      </header>

      {error && (
        <p className="inline-notice error" role="alert">
          {error}
        </p>
      )}

      {sealed ? (
        <section className="lt-stage lt-sealed" aria-labelledby="lt-sealed-title">
          <Envelope sealing={justSealed} />
          <div className="lt-sealed-copy">
            <h2 id="lt-sealed-title" ref={stageHeading} tabIndex={-1}>{due ? "Đã đến ngày mở thư" : "Thư đã niêm phong"}</h2>
            <p>
              Em viết thư vào {longDay(sealed.writtenOn)}. Thư mở vào {longDay(sealed.openOn)}
              {due ? "." : `, còn ${left} ngày.`}
            </p>
            {confirm === "early" ? (
              <div className="lt-confirm" role="group" aria-label="Xác nhận mở sớm">
                <p>Mở thư trước ngày hẹn? Sau khi mở, thư không niêm phong lại được.</p>
                <button type="button" className="button primary" onClick={open}>
                  Mở bây giờ
                </button>
                <button type="button" className="text-link" onClick={() => setConfirm(null)}>
                  Đợi đến ngày hẹn
                </button>
              </div>
            ) : confirm === "drop" ? (
              <div className="lt-confirm" role="group" aria-label="Xác nhận bỏ thư">
                <p>Bỏ thư này? Thư bị xoá khỏi máy và không khôi phục được.</p>
                <button type="button" className="button secondary" onClick={drop}>
                  Bỏ thư
                </button>
                <button type="button" className="text-link" onClick={() => setConfirm(null)}>
                  Giữ thư
                </button>
              </div>
            ) : (
              <div className="lt-actions">
                {due ? (
                  <button type="button" className="button primary" onClick={open}>
                    Mở thư
                  </button>
                ) : (
                  <button type="button" className="button secondary" onClick={() => setConfirm("early")}>
                    Mở sớm
                  </button>
                )}
                <button type="button" className="text-link" onClick={() => setConfirm("drop")}>
                  Bỏ thư này
                </button>
              </div>
            )}
          </div>
          <DayGrid from={sealed.writtenOn} today={today} sessionDays={sessionDays} />
        </section>
      ) : reading ? (
        <section className="lt-stage" aria-labelledby="lt-open-title">
          <h2 id="lt-open-title" ref={stageHeading} tabIndex={-1}>Thư em viết ngày {longDay(reading.writtenOn)}</h2>
          <div className="lt-letter">{reading.text}</div>
          <Compare then={reading.then} now={nowSnap} />
          <p className="lt-note">Chỉ số do em tự đánh giá. Hai cột chỉ đặt cạnh nhau để em tự nhìn lại, không phải điểm số hay chẩn đoán.</p>
          <div className="lt-actions">
            <button
              type="button"
              className="button primary"
              onClick={() => {
                acted.current = true;
                setComposing(true);
              }}
            >
              Viết thư mới cho 7 tuần tới
            </button>
            <Link className="text-link" to="/hanh-trinh">
              Xem tiến trình của em
            </Link>
          </div>
        </section>
      ) : (
        <section className="lt-stage" aria-labelledby="lt-write-title">
          <h2 id="lt-write-title" ref={stageHeading} tabIndex={-1}>Viết thư</h2>
          <div className="lt-prompts" role="group" aria-label="Câu gợi ý">
            {LETTER_PROMPTS.map((prompt) => (
              <button key={prompt} type="button" onClick={() => addPrompt(prompt)}>
                {prompt}
              </button>
            ))}
          </div>
          <label className="lt-label" htmlFor="lt-text">
            Thư của em
          </label>
          <textarea
            id="lt-text"
            className="lt-text"
            value={text}
            maxLength={LETTER_MAX_CHARS}
            rows={9}
            onChange={(event) => setText(event.target.value)}
            aria-describedby="lt-count lt-attach"
          />
          <p id="lt-count" className="lt-count">
            {text.length}/{LETTER_MAX_CHARS} ký tự
          </p>
          <p id="lt-attach" className="lt-attach">
            {nowSnap.index === null && nowSnap.sessions === 0
              ? "Kèm theo thư: hồ sơ của em chưa có số liệu. Khi mở thư, em sẽ thấy số liệu của ngày đó."
              : `Kèm theo thư: chỉ số Popcorn Brain lần gần nhất (${index(nowSnap.index)}) và ${nowSnap.sessions} phiên 20 phút đã lưu, để so với ngày mở thư.`}
          </p>
          <p className="lt-attach">Thư sẽ mở vào {longDay(addDays(today, LETTER_DAYS))}.</p>
          <div className="lt-actions">
            <button type="button" className="button primary" onClick={seal} disabled={!text.trim()}>
              Niêm phong thư
            </button>
            {composing && opened.length > 0 && (
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  acted.current = true;
                  setComposing(false);
                }}
              >
                Đọc lại thư vừa mở
              </button>
            )}
          </div>
        </section>
      )}

      {earlier.length > 0 && (
        <section className="lt-archive" aria-labelledby="lt-archive-title">
          <h2 id="lt-archive-title">Thư đã mở trước đây</h2>
          {earlier.map((l) => (
            <details key={l.id}>
              <summary>Thư viết ngày {longDay(l.writtenOn)}</summary>
              <div className="lt-letter">{l.text}</div>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
