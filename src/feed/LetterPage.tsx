import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Fold } from "../ui/Fold";
import SmallArt from "../ui/scene/SmallArt";
import NightScene, { NightLand } from "../ui/scene/NightScene";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { dm, dmy, weekday } from "../research/labels";
import { useResearch } from "../research/useResearch";
import { OpenEnvelope, SealedEnvelope, SealKit } from "./Envelope";
import { vnDay } from "./feed";
import {
  addDays,
  beginWith,
  daysBetween,
  LETTER_DAYS,
  LETTER_MAX_CHARS,
  LETTER_STARTS,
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
import LetterRiver from "./LetterRiver";
import "./letter.css";

/** "thứ Ba, 09/02/2027", for the middle of a sentence; the weekday stays on one line. */
const longDay = (day: string) => `${weekday(day).replace(/^Thứ/, "thứ").replace(" ", "\u00a0")}, ${dmy(day)}`;
const index = (n: number | null) =>
  n === null ? "chưa có" : n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

/** The 49 days as the river below the envelope, with the letter on its way down. */
function Way({ from, to, passed, withSession }: { from: string; to: string; passed: number; withSession: number }) {
  return (
    <div className="lt-way">
      <div className="lt-river">
        <NightLand className="lt-land" boat={false} />
        <LetterRiver passed={passed} days={LETTER_DAYS} />
      </div>
      <div className="lt-ends">
        <p>
          <strong>{dm(from)}</strong> viết thư
        </p>
        <p>Mỗi ngọn đèn là một tuần</p>
        <p>
          <strong>{dm(to)}</strong> mở thư
        </p>
      </div>
      <p className="lt-sum">
        Đã qua {passed} trên {LETTER_DAYS} ngày.{" "}
        {withSession
          ? `Từ hôm viết thư, em đã làm 20 phút tập trung vàng vào ${withSession} ngày.`
          : passed > 0 && "Từ hôm viết thư, em chưa làm phiên 20 phút tập trung vàng nào."}
      </p>
    </div>
  );
}

/** The student's own figures on both days, side by side. */
function Compare({ then, now }: { then: LetterSnapshot; now: LetterSnapshot }) {
  const rows: [string, string, string][] = [
    ["Phiên 20 phút đã lưu", String(then.sessions), String(now.sessions)],
    ["Phút tập trung trong các phiên", String(then.minutes), String(now.minutes)],
    ["Chỉ số Popcorn Brain em tự đánh giá, từ 1 đến 5", index(then.index), index(now.index)],
  ];
  return (
    <div className="ui-table-wrap">
      <table className="ui-table lt-compare">
        <caption>Khi viết thư và hôm nay</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="ui-sr">Mục</span>
            </th>
            <th scope="col">Khi ấy</th>
            <th scope="col">Hôm nay</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, before, today]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{before}</td>
              <td>{today}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** What goes into the envelope with the words, so that the two days can be compared later. */
function enclosed(snap: LetterSnapshot) {
  const parts = [
    snap.sessions > 0 && `${snap.sessions} phiên 20 phút`,
    snap.index !== null && `chỉ số ${index(snap.index)} em tự đánh giá`,
  ].filter(Boolean);
  return parts.length
    ? `Kẹp theo thư: ${parts.join(" và ")}, để 7 tuần sau em so lại.`
    : "Kẹp theo thư: hôm nay em chưa có phiên 20 phút nào. 7 tuần sau em so lại nhé.";
}

/** A letter to the student's own self, sealed for the 7 weeks of the intervention. */
export default function LetterPage() {
  const [data] = useResearch();
  const [list, setList] = useState<Letter[]>(readLetters);
  const [text, setText] = useState("");
  const [begun, setBegun] = useState(0);
  const [composing, setComposing] = useState(false);
  const [confirm, setConfirm] = useState<null | "early" | "drop">(null);
  const [fresh, setFresh] = useState<{ height: number; text: string; kit: number } | null>(null);
  const [broken, setBroken] = useState(false);
  const [problem, setProblem] = useState("");
  // After the student seals, opens or drops a letter, focus follows to the new step's heading.
  const heading = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const acted = useRef(false);

  const today = vnDay(Date.now());
  const sealed = sealedLetter(list);
  const opened = list.filter((l) => l.openedAt !== null);
  const reading = !sealed && !composing ? (opened[opened.length - 1] ?? null) : null;
  const earlier = opened.filter((l) => l !== reading).reverse();
  const snap = letterSnapshot(data);
  const sessionDays = new Set(data.golden.map((g) => g.date));
  const days = sealed ? Array.from({ length: LETTER_DAYS }, (_, i) => addDays(sealed.writtenOn, i)) : [];
  const passed = days.filter((d) => d < today).length;
  const view = sealed ? `sealed-${sealed.id}` : reading ? `open-${reading.id}` : "write";

  useEffect(() => {
    if (!acted.current) return;
    heading.current?.focus({ preventScroll: true });
    // The whole scene plays from the top of the desk.
    stage.current?.scrollIntoView?.({ block: "start", behavior: prefersLessMotion() ? "auto" : "smooth" });
  }, [view]);

  // A beginning was put on the paper: write on from its last word.
  useEffect(() => {
    const node = field.current;
    if (!begun || !node) return;
    node.focus();
    node.setSelectionRange(node.value.length, node.value.length);
  }, [begun]);

  const commit = (next: Letter[]) => {
    if (!saveLetters(next)) {
      setProblem("Trình duyệt không cho lưu thư. Hãy kiểm tra bộ nhớ hoặc tắt chế độ riêng tư rồi thử lại.");
      return false;
    }
    setProblem("");
    acted.current = true;
    setConfirm(null);
    setList(next);
    return true;
  };
  const seal = () => {
    if (!text.trim()) {
      setProblem("Em viết vài dòng trước nhé.");
      field.current?.focus();
      return;
    }
    // The scene goes on from where things lie now: the height of the sheet, the place of the tools.
    const height = field.current?.closest<HTMLElement>(".lt-paper")?.offsetHeight ?? 0;
    const desk = stage.current;
    const kit = desk ? (desk.querySelector(".lt-kit")?.getBoundingClientRect().top ?? 0) - desk.getBoundingClientRect().top : 0;
    if (!commit(sealLetter(list, text, Date.now(), data))) return;
    setFresh({ height, text, kit });
    setText("");
    setComposing(false);
  };
  const open = () => {
    if (!sealed || !commit(openLetter(list, sealed.id, Date.now()))) return;
    setFresh(null);
    setBroken(true);
  };
  const drop = () => {
    if (!sealed || !commit(removeLetter(list, sealed.id))) return;
    setFresh(null);
    setBroken(false);
  };

  const left = sealed ? daysBetween(today, sealed.openOn) : 0;
  const due = sealed !== null && left <= 0;
  const openOn = addDays(today, LETTER_DAYS);
  const starts = LETTER_STARTS.filter((s) => !text.includes(s));

  return (
    <div className="ui-page lt" data-no-reveal="">
      <header className="ui-top">
        <h1 className="ui-h1">Thư gửi em của 7 tuần sau</h1>
      </header>

      <section
        key={view}
        ref={stage}
        className="lt-stage"
        data-still=""
        data-ground={sealed ? "night" : "wood"}
        data-panel=""
        data-view={sealed ? "sealed" : reading ? "read" : "write"}
        data-fresh={(sealed && fresh) || (reading && broken) ? "" : undefined}
        aria-labelledby="lt-title"
      >
        {sealed ? (
          <>
            <NightScene share={passed / LETTER_DAYS} land={false} />
            {fresh && (
              <div className="lt-desk" data-ground="wood" aria-hidden="true" style={{ "--kit": `${fresh.kit}px` } as CSSProperties}>
                <SealKit />
              </div>
            )}
            <div className="lt-words">
              <h2 id="lt-title" ref={heading} tabIndex={-1} className="ui-h2">
                {due ? "Đã đến ngày mở thư" : "Thư đã niêm phong"}
              </h2>
              {due ? (
                <p>Em viết thư này vào {longDay(sealed.writtenOn)}.</p>
              ) : (
                <p className="lt-count">
                  <span>
                    Còn <strong>{left}</strong> ngày
                  </span>{" "}
                  Mở vào {longDay(sealed.openOn)}.
                </p>
              )}
            </div>
            <SealedEnvelope writtenOn={sealed.writtenOn} openOn={sealed.openOn} due={due} fresh={fresh} onOpen={open} />
            <div className="lt-do">
              {confirm === "early" ? (
                <div className="lt-sure" role="group" aria-label="Xác nhận mở sớm">
                  <p>Mở thư trước ngày hẹn? Mở rồi thì không niêm phong lại được.</p>
                  <button type="button" className="ui-btn" data-kind="gold" onClick={open}>
                    Mở bây giờ
                  </button>
                  <button type="button" className="ui-btn" data-kind="line" onClick={() => setConfirm(null)}>
                    Đợi đến ngày hẹn
                  </button>
                </div>
              ) : confirm === "drop" ? (
                <div className="lt-sure" role="group" aria-label="Xác nhận bỏ thư">
                  <p>Bỏ thư này? Thư bị xoá khỏi máy và không lấy lại được.</p>
                  <button type="button" className="ui-btn ui-erase" onClick={drop}>
                    Bỏ thư
                  </button>
                  <button type="button" className="ui-btn" data-kind="line" onClick={() => setConfirm(null)}>
                    Giữ thư
                  </button>
                </div>
              ) : (
                <div className="ui-actions">
                  {due ? (
                    <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={open}>
                      Mở thư
                    </button>
                  ) : (
                    <button type="button" className="ui-btn" data-kind="line" onClick={() => setConfirm("early")}>
                      Mở sớm
                    </button>
                  )}
                  <button type="button" className="ui-link" onClick={() => setConfirm("drop")}>
                    Bỏ thư này
                  </button>
                </div>
              )}
              {problem && (
                <p className="lt-problem" role="alert">
                  {problem}
                </p>
              )}
            </div>
            <Way
              from={sealed.writtenOn}
              to={sealed.openOn}
              passed={passed}
              withSession={days.filter((d) => sessionDays.has(d)).length}
            />
          </>
        ) : reading ? (
          <>
            <div className="lt-words">
              <h2 id="lt-title" ref={heading} tabIndex={-1} className="ui-h2">
                Thư em viết {longDay(reading.writtenOn)}
              </h2>
            </div>
            <OpenEnvelope broken={broken}>
              <p className="lt-date">{dmy(reading.writtenOn)}</p>
              <div className="lt-text">{reading.text}</div>
            </OpenEnvelope>
            <div className="lt-do">
              <Compare then={reading.then} now={snap} />
              <p className="lt-aside">Hai cột đặt cạnh nhau để em tự nhìn lại, không phải điểm số hay chẩn đoán.</p>
              <div className="ui-actions">
                <button
                  type="button"
                  className="ui-btn"
                  data-kind="gold"
                  onClick={() => {
                    acted.current = true;
                    setComposing(true);
                  }}
                >
                  Viết thư mới cho 7 tuần tới
                </button>
                <Link className="ui-link" to="/hanh-trinh">
                  Xem tiến trình của em
                </Link>
              </div>
            </div>
            <SealKit />
          </>
        ) : (
          <>
            <div className="lt-words">
              <h2 id="lt-title" ref={heading} tabIndex={-1} className="ui-h2">
                Viết vài dòng cho chính mình
              </h2>
              <p>
                Thư nằm yên trong phong bì {LETTER_DAYS} ngày. Em mở lại vào {longDay(openOn)}.
              </p>
            </div>
            <OpenEnvelope>
              <p className="lt-date">{dmy(today)}</p>
              <label className="lt-dear" htmlFor="lt-text">
                Gửi mình của 7 tuần sau,
              </label>
              <textarea
                ref={field}
                id="lt-text"
                className="ui-lines lt-lines"
                value={text}
                maxLength={LETTER_MAX_CHARS}
                rows={3}
                placeholder="Viết ở đây…"
                onChange={(event) => {
                  setText(event.target.value);
                  setProblem("");
                }}
              />
              {text.length > LETTER_MAX_CHARS - 200 && (
                <p className="lt-room">Còn viết được {LETTER_MAX_CHARS - text.length} ký tự.</p>
              )}
              {starts.length > 0 && (
                <div className="lt-starts" role="group" aria-labelledby="lt-starts">
                  <p id="lt-starts">{text.trim() ? "Viết thêm nhé, chạm một dòng:" : "Chưa biết viết gì? Chạm một dòng:"}</p>
                  {starts.map((start) => (
                    <button
                      key={start}
                      type="button"
                      onClick={() => {
                        setText((old) => beginWith(old, start));
                        setBegun((n) => n + 1);
                        setProblem("");
                      }}
                    >
                      <Plus size={17} aria-hidden="true" />
                      {start}…
                    </button>
                  ))}
                </div>
              )}
            </OpenEnvelope>
            <div className="lt-do">
              <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={seal}>
                Niêm phong thư
              </button>
              {problem && (
                <p className="lt-problem" role="alert">
                  {problem}
                </p>
              )}
              <p className="lt-aside">{enclosed(snap)}</p>
              <p className="lt-aside">
                Thư chỉ nằm trên máy này. Ai dùng chung máy cũng mở được, nên đừng viết điều quá riêng tư.
              </p>
              {composing && opened.length > 0 && (
                <button
                  type="button"
                  className="ui-link"
                  onClick={() => {
                    acted.current = true;
                    setBroken(false);
                    setComposing(false);
                  }}
                >
                  Đọc lại thư vừa mở
                </button>
              )}
            </div>
            <SealKit />
          </>
        )}
      </section>

      <div className="ui-folds">
        {earlier.map((l) => (
          <Fold key={l.id} icon={<SmallArt id="envelope" />} title={`Thư viết ${longDay(l.writtenOn)}`} note="Đã mở trước đây">
            <div className="lt-text lt-old">{l.text}</div>
          </Fold>
        ))}
        <Fold icon={<SmallArt id="locked" />} title="Thư được giữ ở đâu?">
          <p className="ui-p">
            Trong trình duyệt trên máy này. Thư không nằm trong hồ sơ nghiên cứu, tệp xuất hay mã QR, và không gửi cho ai.
          </p>
          <p className="ui-p">Xoá dữ liệu trình duyệt thì thư cũng mất.</p>
        </Fold>
      </div>
    </div>
  );
}
