import { useCallback, useEffect, useRef, useState } from "react";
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

/**
 * A 20-second illustration of "não bỏng ngô": the visitor reads a short
 * passage while made-up notifications appear, then answers one question about
 * it. The only figures shown are what happened on this page (notifications
 * shown, notifications clicked, the answer). Nothing is stored or sent, and it
 * is not a test or a diagnosis.
 */

const DURATION_MS = 20_000;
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

/** Places inside the reading frame; consecutive notifications never share one. */
const SLOTS = ["tl", "mr", "bl", "tr", "ml", "br"] as const;

export const PASSAGE =
  "Sáng thứ Bảy, Minh mang một cuốn sổ nhỏ ra công viên gần nhà. Em ngồi dưới gốc cây bàng và đếm được bảy chú chim sẻ đang nhặt hạt trên bãi cỏ. Bên lối đi, một bác làm vườn tưới hàng hoa cúc vàng. Minh vẽ lại khung cảnh ấy, ghi thêm giờ là 7 giờ 15 phút, rồi gấp sổ đi về khi nắng bắt đầu gắt.";
const QUESTION = "Minh đếm được bao nhiêu chú chim sẻ?";
const OPTIONS = ["5", "7", "9"] as const;
const ANSWER = "7";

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

export default function PopcornDemo() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [live, setLive] = useState<Live[]>([]);
  const [shown, setShown] = useState(0);
  const [clicked, setClicked] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const ran = useRef(false);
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
    later(() => {
      clearTimers();
      setLive([]);
      setPhase("question");
    }, DURATION_MS);
  };

  const stop = () => {
    clearTimers();
    setLive([]);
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

  return (
    <div className="pd" data-reveal="">
      <div className="pd-head">
        <h2 id="pd-title" className="ui-h2">
          Thử cảm nhận trong 20 giây
        </h2>
        <p className="ui-lead">
          Đọc đoạn văn ngắn trong lúc các thông báo giả lần lượt hiện lên. Hết giờ sẽ có một câu hỏi về đoạn văn.
        </p>
      </div>

      <div className={`pd-frame is-${phase}`}>
        {phase === "idle" && (
          <div className="pd-idle">
            <p className="pd-preview" aria-hidden="true">
              {PASSAGE}
            </p>
            <button ref={startRef} type="button" className="ui-btn pd-start" data-size="lg" onClick={start}>
              <Timer size={20} aria-hidden="true" />
              Bắt đầu 20 giây
            </button>
            <small>Chỉ là trải nghiệm minh họa, không phải bài kiểm tra hay chẩn đoán. Kết quả không được lưu.</small>
          </div>
        )}

        {phase === "running" && (
          <>
            <p className="pd-passage">{PASSAGE}</p>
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
                      <Icon size={16} />
                    </span>
                    <span className="pd-note-body">
                      <strong>{note.app}</strong>
                      <span>{note.text}</span>
                    </span>
                    <span className="pd-note-time">vừa xong</span>
                  </button>
                );
              })}
            </div>
            <div className="pd-run-bar">
              <span className="pd-progress" aria-hidden="true">
                <span />
              </span>
              <button ref={stopRef} type="button" className="ui-link" onClick={stop}>
                Dừng
              </button>
            </div>
          </>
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
            <h4 ref={resultRef} tabIndex={-1}>
              Kết quả của em
            </h4>
            <p className="pd-summary">
              <strong>{shown}</strong> thông báo đã hiện lên, em bấm vào <strong>{clicked}</strong>.{" "}
              {correct ? "Em nhớ đúng: Minh đếm được 7 chú chim sẻ." : "Đáp án: Minh đếm được 7 chú chim sẻ."}
            </p>
            <p>
              Em có thấy mắt mình liếc theo các thông báo, kể cả khi không bấm? Dự án gọi hiện tượng tâm trí liên tục
              nhảy giữa các kích thích số là “não bỏng ngô”. 20 phút tập trung vàng luyện điều ngược lại: cất thiết bị đi
              và giữ chú ý vào một việc.
            </p>
            <div className="pd-actions">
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
        {phase === "running" ? "Đã bắt đầu. Đọc đoạn văn trong 20 giây." : phase === "question" ? "Hết giờ." : ""}
      </p>
    </div>
  );
}
