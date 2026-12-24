import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  AtSign,
  Bell,
  Gamepad2,
  Heart,
  MessageCircle,
  PlayCircle,
  RotateCcw,
  Timer,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { drawKernel } from "../ui/gather/sprite";
import ParkScene from "./ParkScene";
import { useSay } from "../foundation/reader";
import "./popcorn-demo.css";

/**
 * A 20-second illustration of "não bỏng ngô": a book lies open on a desk and
 * the visitor reads a short passage while made-up notifications jump out of
 * the phone beside it, then answers one question about it. The only figures
 * shown are what happened on this page (notifications shown, notifications
 * clicked, the answer). Nothing is stored or sent, and it is not a test or a
 * diagnosis.
 */

const SECONDS = 20;
const DURATION_MS = SECONDS * 1_000;
const NOTE_LIFE_MS = 3_200;
const POP_MS = 220;
/** When each made-up notification appears, in ms from the start. */
const SCHEDULE = [1_200, 3_500, 5_900, 8_200, 10_600, 12_900, 15_300, 17_400] as const;

type Note = { app: string; text: string; icon: LucideIcon };
const NOTES: readonly Note[] = [
  { app: "Nhóm lớp 8A", text: "12 tin nhắn mới", icon: MessageCircle },
  { app: "Video ngắn", text: "Mẹo học thuộc bài trong 1 phút", icon: PlayCircle },
  { app: "Mạng xã hội", text: "Có người vừa thích ảnh của em", icon: Heart },
  { app: "Trò chơi", text: "Phần thưởng đăng nhập đang chờ em", icon: Gamepad2 },
  { app: "Bình luận", text: "Em được nhắc đến trong một bình luận", icon: AtSign },
  { app: "Xu hướng", text: "Một thử thách mới đang lan truyền", icon: TrendingUp },
  { app: "Nhắc nhở", text: "Đến lượt em trong trò chơi", icon: Bell },
];

/** Places over the book; consecutive notifications never share one. */
const SLOTS = ["tl", "mr", "bl", "tr", "ml", "br"] as const;

/** The two pages of the passage. */
export const PASSAGE = [
  "Sáng thứ Bảy, Minh mang một cuốn sổ nhỏ ra công viên gần nhà. Em ngồi dưới gốc cây bàng và đếm được bảy chú chim sẻ đang nhặt hạt trên bãi cỏ.",
  "Bên lối đi, một bác làm vườn tưới hàng hoa cúc vàng. Minh vẽ lại khung cảnh ấy, ghi thêm giờ là 7 giờ 15 phút, rồi gấp sổ đi về khi nắng bắt đầu gắt.",
] as const;
const QUESTION = "Minh đếm được bao nhiêu chú chim sẻ?";
const OPTIONS = ["5", "7", "9"] as const;
const ANSWER = "7";

/** Where the kernels land, two for each notification: across and down the stage in %, size in px, turn in degrees. */
const KERNELS = [
  [17, 13, 30, -20],
  [47, 66, 24, 40],
  [70, 24, 34, 12],
  [30, 78, 22, -60],
  [8, 47, 26, 70],
  [56, 12, 20, -35],
  [62, 82, 30, 25],
  [36, 32, 24, -10],
  [77, 52, 26, 55],
  [22, 60, 34, -45],
  [51, 42, 22, 15],
  [12, 84, 28, -75],
  [66, 64, 22, 30],
  [28, 8, 24, -15],
  [42, 88, 26, 65],
  [58, 28, 32, -50],
] as const;

type Phase = "idle" | "running" | "question" | "done";
type Live = { id: number; note: number; slot: (typeof SLOTS)[number]; popping: boolean };

function shuffled(count: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** One kernel that jumped out of the phone and stays where it fell until the book is shut. */
function Kernel({ n }: { n: number }) {
  const [x, y, size, turn] = KERNELS[n];
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const drawn = drawKernel(n % 7, 72);
    if (drawn) box.current?.replaceChildren(drawn);
  }, [n]);
  return (
    <span
      ref={box}
      className="pd-kernel"
      style={{ "--x": x, "--y": y, "--size": `${size}px`, "--turn": `${turn}deg`, "--n": n } as CSSProperties}
    />
  );
}

export default function PopcornDemo() {
  const say = useSay();
  const [phase, setPhase] = useState<Phase>("idle");
  const [live, setLive] = useState<Live[]>([]);
  const [shown, setShown] = useState(0);
  const [clicked, setClicked] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [answer, setAnswer] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const ran = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const stopRef = useRef<HTMLButtonElement>(null);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  // Keep keyboard focus on the control that replaced the one just used.
  useEffect(() => {
    const target =
      phase === "running"
        ? stopRef.current
        : phase === "question"
          ? questionRef.current
          : phase === "done"
            ? resultRef.current
            : ran.current
              ? startRef.current
              : null;
    target?.focus({ preventScroll: true });
    // Whatever comes next has to be in sight: the open book before the first
    // notification jumps, then the question, then the picture.
    if (!ran.current) return;
    const small = window.matchMedia?.("(max-width: 899px)").matches;
    const part = small && phase === "running" ? box.current?.querySelector(".pd-say") : box.current;
    part?.scrollIntoView?.({ block: small ? "start" : "nearest", behavior: prefersLessMotion() ? "auto" : "smooth" });
  }, [phase]);

  const later = (run: () => void, ms: number) => {
    timers.current.push(window.setTimeout(run, ms));
  };

  const start = () => {
    clearTimers();
    ran.current = true;
    setLive([]);
    setShown(0);
    setClicked(0);
    setAnswer(null);
    setLeft(SECONDS);
    setPhase("running");
    const order = shuffled(NOTES.length);
    SCHEDULE.forEach((at, i) => {
      later(() => {
        const id = i + 1;
        setLive((list) => [...list, { id, note: order[i % order.length], slot: SLOTS[i % SLOTS.length], popping: false }]);
        setShown((n) => n + 1);
        later(() => setLive((list) => list.filter((x) => x.id !== id)), NOTE_LIFE_MS);
      }, at);
    });
    for (let s = 1; s < SECONDS; s++) later(() => setLeft(SECONDS - s), s * 1_000);
    later(() => {
      clearTimers();
      setLive([]);
      setPhase("question");
    }, DURATION_MS);
  };

  const stop = () => {
    clearTimers();
    setLive([]);
    setShown(0);
    setPhase("idle");
  };

  const dismiss = (id: number) => {
    if (live.find((x) => x.id === id)?.popping !== false) return;
    setLive((list) => list.map((x) => (x.id === id ? { ...x, popping: true } : x)));
    setClicked((n) => n + 1);
    later(() => setLive((list) => list.filter((x) => x.id !== id)), POP_MS);
  };

  const choose = (option: string) => {
    setAnswer(option);
    setPhase("done");
  };

  const correct = answer === ANSWER;
  const reading = phase === "running";

  return (
    <div ref={box} className="pd" data-ground="wood" data-phase={phase} data-reveal="">
      <div className="pd-head">
        <h2 id="pd-title" className={phase === "done" ? "ui-sr" : "ui-h2"}>
          Thử cảm nhận trong 20 giây
        </h2>
        {(phase === "idle" || reading) && (
          <p className="ui-lead">
            Đọc đoạn văn ngắn trong lúc các thông báo giả lần lượt hiện lên. Hết giờ sẽ có một câu hỏi về đoạn văn.
          </p>
        )}
      </div>

      <div className="pd-stage">
        <div className="pd-book" data-open={reading || phase === "done" || undefined}>
          <div className={reading ? "pd-spread pd-passage" : "pd-spread"} aria-hidden={!reading || undefined}>
            <div className="pd-half pd-first">
              <div className="pd-page">
                <p>{PASSAGE[0]}</p>
              </div>
              <div className="pd-cover">
                <svg viewBox="0 0 80 64" aria-hidden="true">
                  <path d="M36 34h6v9l9-7 2 3-11 10v11h-6V47l-8-6 2-3 6 4Z" />
                  <circle cx="26" cy="24" r="13" />
                  <circle cx="52" cy="24" r="13" />
                  <circle cx="39" cy="16" r="15" />
                  <path d="M6 60h68" />
                </svg>
                <strong>Buổi sáng ở công viên</strong>
              </div>
            </div>
            <div className="pd-half pd-second">
              <div className="pd-page">
                <p>{PASSAGE[1]}</p>
              </div>
            </div>
            {phase === "done" && (
              <div className="pd-picture">
                <ParkScene />
              </div>
            )}
          </div>
        </div>

        {/* The phone lies face up while it calls, face down once the time is over, and is pushed aside at the end. */}
        <div className="pd-phone" data-down={phase === "question" || phase === "done" || undefined} aria-hidden="true">
          <div className="pd-phone-in" data-beat={reading && shown ? shown % 2 : undefined}>
            <span className="pd-screen">
              <Bell size={22} />
              <b>{reading ? shown : 0}</b>
              <small>thông báo</small>
            </span>
            <span className="pd-back">
              <i />
            </span>
          </div>
        </div>

        {(reading || phase === "question") && (
          <div className="pd-kernels" aria-hidden="true">
            {KERNELS.slice(0, shown * 2).map((_, n) => (
              <Kernel key={n} n={n} />
            ))}
          </div>
        )}

        {reading && (
          <div className="pd-notes" aria-hidden="true">
            {live.map((x) => {
              const note = NOTES[x.note];
              const Icon = note.icon;
              return (
                <button
                  key={x.id}
                  type="button"
                  tabIndex={-1}
                  className={`pd-note pd-${x.slot}${x.popping ? " is-popping" : ""}`}
                  onClick={() => dismiss(x.id)}
                >
                  <span className="pd-note-icon">
                    <Icon size={18} />
                  </span>
                  <span className="pd-note-body">
                    <strong>{note.app}</strong>
                    <span>{say(note.text)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="pd-say" key={phase}>
        {phase === "idle" && (
          <>
            <button ref={startRef} type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={start}>
              <Timer size={20} aria-hidden="true" />
              Bắt đầu 20 giây
            </button>
            <p className="ui-small">
              Chỉ là trải nghiệm minh họa, không phải bài kiểm tra hay chẩn đoán. Kết quả không được lưu.
            </p>
          </>
        )}

        {reading && (
          <div className="pd-run">
            <span className="pd-clock" style={{ "--left": left / SECONDS } as CSSProperties} aria-hidden="true">
              <svg viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="43" />
                <circle className="pd-clock-run" cx="50" cy="50" r="43" pathLength={1} />
              </svg>
              <b>{left}</b>
            </span>
            <p>Cứ đọc tiếp nhé.</p>
            <button ref={stopRef} type="button" className="ui-link" onClick={stop}>
              Dừng
            </button>
          </div>
        )}

        {phase === "question" && (
          <div className="pd-question" role="group" aria-labelledby="pd-question">
            <p id="pd-question" ref={questionRef} tabIndex={-1}>
              Hết giờ. {QUESTION}
            </p>
            <div className="pd-options">
              {OPTIONS.map((option) => (
                <button key={option} type="button" className="ui-btn" data-kind="soft" onClick={() => choose(option)}>
                  {option} chú chim sẻ
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === "done" && (
          <div className="pd-result">
            <h3 ref={resultRef} tabIndex={-1} className="ui-h2">
              {say("Kết quả của em")}
            </h3>
            <p className="pd-summary">
              <strong>{shown}</strong> {say("thông báo đã hiện lên, em bấm vào")} <strong>{clicked}</strong>.{" "}
              {correct ? say("Em nhớ đúng: Minh đếm được 7 chú chim sẻ.") : "Đáp án: Minh đếm được 7 chú chim sẻ."}
            </p>
            <p className="ui-p">
              {say("Em có thấy mắt mình liếc theo các thông báo, kể cả khi không bấm? Dự án gọi đó là “não bỏng ngô”. 20 phút tập trung vàng luyện điều ngược lại: cất điện thoại đi và giữ chú ý vào một việc.")}
            </p>
            <div className="ui-actions">
              <Link className="ui-btn" data-kind="gold" to="/tap-trung-vang">
                Thử 20 phút tập trung vàng
              </Link>
              <button type="button" className="ui-btn" data-kind="line" onClick={start}>
                <RotateCcw size={18} aria-hidden="true" />
                Thử lại
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="ui-sr" role="status">
        {reading ? "Đã bắt đầu. Đọc đoạn văn trong 20 giây." : phase === "question" ? "Hết giờ." : ""}
      </p>
    </div>
  );
}
