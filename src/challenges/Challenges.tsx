import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Lightbulb,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { CHALLENGES, type FocusChallenge } from "./challenges";
import { CampaignFigureCard } from "../foundation/CampaignShowcase";
import "./challenges.css";

const STORAGE_KEY = "focus-buddy-golden-challenge-v1";
const SCORES_KEY = "focus-buddy-golden-scores-v1";
const DURATION_MS = 20 * 60 * 1000;
type ChallengeRun = {
  id: string;
  startedAt: number;
  pausedAt?: number | null;
  pausedMs?: number;
  phase: "writing" | "review";
  answers: string[];
  marks: number[];
  focusRating: number;
  /** Thời gian làm bài (ms) lúc chuyển sang tự đánh giá. */
  usedMs?: number;
  /** Câu trả lời cho tình huống nâng cao sau bài. */
  followUpAnswer?: string;
  /** Em có bị phân tâm khi làm bài không (tự trả lời). */
  distracted?: boolean | null;
};
type ScoreMap = Record<string, { best: number; attempts: number }>;

function loadScores(): ScoreMap {
  try {
    const raw = JSON.parse(localStorage.getItem(SCORES_KEY) || "{}");
    if (!raw || typeof raw !== "object") return {};
    const out: ScoreMap = {};
    for (const [k, v] of Object.entries(raw)) {
      if (
        CHALLENGES.some((c) => c.id === k) &&
        v &&
        typeof v === "object" &&
        typeof (v as { best?: unknown }).best === "number"
      ) {
        const entry = v as { best: number; attempts?: number };
        out[k] = {
          best: Math.max(0, Math.min(10, Math.round(entry.best))),
          attempts: Math.max(1, Math.round(entry.attempts ?? 1)),
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveScore(id: string, score: number): ScoreMap {
  const scores = loadScores();
  const prev = scores[id];
  scores[id] = {
    best: prev ? Math.max(prev.best, score) : score,
    attempts: (prev?.attempts ?? 0) + 1,
  };
  try {
    localStorage.setItem(SCORES_KEY, JSON.stringify(scores));
  } catch {
    /* Lưu cục bộ có thể bị tắt. */
  }
  return scores;
}

function loadRun(): ChallengeRun | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const stored: unknown = JSON.parse(raw);
    if (!stored || typeof stored !== "object") return null;
    const data = stored as Partial<ChallengeRun>;
    if (
      !CHALLENGES.some((challenge) => challenge.id === data.id) ||
      typeof data.startedAt !== "number" ||
      !Number.isFinite(data.startedAt) ||
      !Array.isArray(data.answers) ||
      !Array.isArray(data.marks) ||
      !["writing", "review"].includes(data.phase || "")
    )
      return null;
    return {
      id: data.id!,
      startedAt: data.startedAt!,
      pausedAt:
        typeof data.pausedAt === "number" && Number.isFinite(data.pausedAt)
          ? data.pausedAt
          : null,
      pausedMs:
        typeof data.pausedMs === "number" && data.pausedMs >= 0
          ? data.pausedMs
          : 0,
      phase: data.phase!,
      answers: data.answers
        .slice(0, 5)
        .map((answer) => (typeof answer === "string" ? answer.slice(0, 1800) : "")),
      marks: data.marks
        .slice(0, 5)
        .map((mark) => (mark === 1 || mark === 2 ? mark : 0)),
      focusRating:
        typeof data.focusRating === "number" &&
        data.focusRating >= 1 &&
        data.focusRating <= 5
          ? data.focusRating
          : 0,
      usedMs:
        typeof data.usedMs === "number" && data.usedMs >= 0
          ? Math.min(data.usedMs, DURATION_MS)
          : undefined,
      followUpAnswer:
        typeof data.followUpAnswer === "string" ? data.followUpAnswer.slice(0, 1800) : "",
      distracted: typeof data.distracted === "boolean" ? data.distracted : null,
    };
  } catch {
    return null;
  }
}

const timerText = (ms: number) => {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};

const wordCount = (text: string) =>
  text.trim() ? text.trim().split(/\s+/).length : 0;

/** The five parts of the document's time plan, and the question each part covers. */
const PLAN_PARTS = ["Đọc tình huống", "Câu 1–2", "Câu 3", "Câu 4", "Câu 5"] as const;
const QUESTION_PART = [1, 1, 2, 3, 4] as const;

/** Which part of the time plan the elapsed time falls in (the last part once time is up). */
function currentPart(plan: readonly number[], elapsedMs: number): number {
  let end = 0;
  for (let i = 0; i < plan.length; i++) {
    end += plan[i] * 60_000;
    if (elapsedMs < end) return i;
  }
  return plan.length - 1;
}

/** The student's work as plain text, for copying or for asking the AI tutor for feedback. */
function summaryText(challenge: FocusChallenge, run: ChallengeRun, forTutor: boolean): string {
  const number = CHALLENGES.indexOf(challenge) + 1;
  const total = run.marks.reduce((sum, value) => sum + value, 0);
  const limit = forTutor ? 500 : 1800;
  const answer = (text: string | undefined) => {
    const clean = text?.trim() || "";
    if (!clean) return "(chưa viết)";
    return clean.length > limit ? `${clean.slice(0, limit)}…` : clean;
  };
  return [
    forTutor
      ? `Mình vừa làm Thử thách 20 phút số ${number}: ${challenge.title}. Hãy nhận xét ngắn từng câu theo tiêu chí (mỗi câu tối đa 2 điểm) và gợi ý một điều cần rèn thêm.`
      : `20 PHÚT THỬ THÁCH SỐ ${number}: ${challenge.title}`,
    `Chủ đề: ${challenge.topic}`,
    ...(forTutor ? [] : [`Tự đánh giá: ${total}/10 điểm`]),
    "",
    ...challenge.questions.map(
      (q, i) =>
        `Câu ${i + 1} (${challenge.skills[i]}): ${q.prompt}\nTrả lời: ${answer(run.answers[i])}` +
        (forTutor ? "" : `\nĐiểm tự chấm: ${run.marks[i] || 0}/2`),
    ),
    ...(challenge.followUp && run.followUpAnswer?.trim()
      ? [`Tình huống nâng cao: ${challenge.followUp.prompt}\nTrả lời: ${answer(run.followUpAnswer)}`]
      : []),
  ].join("\n\n");
}

function ChallengeForm({
  challenge,
  run,
  now,
  update,
  togglePause,
  finish,
  leave,
  openChat,
}: {
  challenge: FocusChallenge;
  run: ChallengeRun;
  now: number;
  update: (patch: Partial<ChallengeRun>) => void;
  togglePause: () => void;
  finish: () => void;
  leave: () => void;
  openChat?: () => void;
}) {
  const [copied, setCopied] = useState<"" | "summary" | "tutor">("");
  const paused = Boolean(run.pausedAt);
  const effectiveNow = run.pausedAt ?? now;
  const elapsed = Math.max(0, effectiveNow - run.startedAt - (run.pausedMs ?? 0));
  const left = Math.max(0, DURATION_MS - elapsed);
  const reviewing = run.phase === "review";
  const total = run.marks.reduce((sum, value) => sum + value, 0);
  const answeredCount = run.answers.filter((a) => a.trim().length > 0).length;

  const number = CHALLENGES.indexOf(challenge) + 1;
  const plan = challenge.plan;
  const part = plan && !reviewing ? currentPart(plan, elapsed) : -1;
  const usedMs = run.usedMs ?? elapsed;
  const copy = (kind: "summary" | "tutor") =>
    navigator.clipboard
      ?.writeText(summaryText(challenge, run, kind === "tutor"))
      .then(() => {
        setCopied(kind);
        window.setTimeout(() => setCopied(""), 2400);
        return true;
      })
      .catch(() => false) ?? Promise.resolve(false);
  const askTutor = () => {
    void copy("tutor").then(() => openChat?.());
  };

  return (
    <div className="golden-challenge">
      <button className="golden-back" type="button" onClick={leave}>
        <ArrowLeft size={17} /> Chọn thử thách khác
      </button>
      <header className="golden-header">
        <span className="golden-kicker">20 PHÚT THỬ THÁCH · SỐ {number}</span>
        <h1>{challenge.title}</h1>
        <p>{challenge.topic}</p>
        <div className="golden-clock-bar">
          <div
            className="golden-clock"
            role="timer"
            aria-label={`Thời gian còn lại ${timerText(left)}`}
          >
            <Clock3 size={20} />{" "}
            {reviewing
              ? `Đã hoàn thành · ${timerText(usedMs)}`
              : paused
                ? `${timerText(left)} · Tạm dừng`
                : timerText(left)}
          </div>
          {!reviewing && left > 0 && (
            <button
              type="button"
              className="button secondary"
              onClick={togglePause}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
              {paused ? "Tiếp tục" : "Tạm dừng"}
            </button>
          )}
          <span className="golden-progress-meta">
            Đã viết {answeredCount}/5 câu
          </span>
        </div>
      </header>
      {plan && !reviewing && (
        <ol className="golden-plan" aria-label="Phân bổ thời gian 20 phút">
          {plan.map((minutes, index) => (
            <li
              key={PLAN_PARTS[index]}
              className={index === part ? "is-now" : index < part ? "is-done" : ""}
              aria-current={index === part ? "step" : undefined}
              style={{ flexGrow: minutes }}
            >
              <span>{PLAN_PARTS[index]}</span>
              <small>{minutes} phút</small>
            </li>
          ))}
        </ol>
      )}
      <section className={`golden-scenario${part === 0 ? " is-now" : ""}`}>
        <h2>
          <BookOpen size={20} /> Tình huống
        </h2>
        <p>{challenge.scenario}</p>
        {challenge.safety && (
          <p className="golden-safety">
            <ShieldAlert size={16} aria-hidden="true" /> {challenge.safety}
          </p>
        )}
      </section>
      {reviewing && (
        <section className="golden-result" aria-live="polite">
          <Sparkles size={25} />
          <div>
            <h2>Tự đánh giá theo tiêu chí: {total}/10 điểm</h2>
            <p>
              Đọc từng tiêu chí bên dưới rồi tự chọn 0, 1 hoặc 2 điểm. Đây là điểm
              tự đánh giá, không phải điểm do AI chấm.
            </p>
          </div>
        </section>
      )}
      <div className="golden-question-list">
        {challenge.questions.map((question, index) => {
          const text = run.answers[index] || "";
          return (
            <section
              className={`golden-question${part === QUESTION_PART[index] ? " is-now" : ""}`}
              key={index}
            >
              <div className="golden-question-heading">
                <span>
                  Câu {index + 1} · {challenge.skills[index]}
                </span>
                <small>
                  {wordCount(text)} từ · Tối đa 2 điểm
                </small>
              </div>
              <h3>{question.prompt}</h3>
              <label
                className="golden-answer-label"
                htmlFor={`golden-answer-${index}`}
              >
                Câu trả lời của em
              </label>
              <textarea
                id={`golden-answer-${index}`}
                rows={3}
                maxLength={1800}
                value={text}
                readOnly={reviewing}
                onChange={(event) => {
                  const answers = [...run.answers];
                  answers[index] = event.target.value;
                  update({ answers });
                }}
                placeholder="Viết câu trả lời bằng lời của em..."
              />
              {reviewing && (
                <div className="golden-rubric">
                  <p>
                    <CheckCircle2 size={17} />{" "}
                    <strong>Tiêu chí tham khảo:</strong> {question.rubric}
                  </p>
                  <div
                    className="golden-marks"
                    role="group"
                    aria-label={`Tự chấm câu ${index + 1}`}
                  >
                    {[0, 1, 2].map((mark) => (
                      <button
                        type="button"
                        aria-pressed={(run.marks[index] || 0) === mark}
                        key={mark}
                        onClick={() => {
                          const marks = [...run.marks];
                          marks[index] = mark;
                          update({ marks });
                        }}
                      >
                        {mark} điểm
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
      {!reviewing ? (
        <div className="golden-actions">
          <p>
            {left === 0
              ? "Đã hết 20 phút. Em có thể xem tiêu chí đánh giá."
              : "Hãy làm độc lập. Tiến độ và đồng hồ vẫn được lưu nếu tải lại trang."}
          </p>
          <button className="button primary" type="button" onClick={finish}>
            <CheckCircle2 size={17} />{" "}
            {left === 0
              ? "Xem tiêu chí và tự đánh giá"
              : "Nộp bài sớm và tự đánh giá"}
          </button>
        </div>
      ) : (
        <>
          {challenge.followUp && (
            <section className="golden-question golden-followup">
              <div className="golden-question-heading">
                <span>
                  <Lightbulb size={15} aria-hidden="true" /> Thử thêm · Tình huống nâng cao
                </span>
                <small>Không tính điểm</small>
              </div>
              <h3>{challenge.followUp.prompt}</h3>
              <label className="golden-answer-label" htmlFor="golden-followup-answer">
                Câu trả lời của em
              </label>
              <textarea
                id="golden-followup-answer"
                rows={3}
                maxLength={1800}
                value={run.followUpAnswer || ""}
                onChange={(event) => update({ followUpAnswer: event.target.value })}
                placeholder="Viết cách em sẽ xử lí..."
              />
              {challenge.followUp.principles && (
                <details className="golden-principles">
                  <summary>Viết xong rồi? Xem các nguyên tắc để tự đối chiếu</summary>
                  <ol>
                    {challenge.followUp.principles.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ol>
                </details>
              )}
            </section>
          )}
          {challenge.motto && (
            <p className="golden-motto">
              <span>Thông điệp ghi nhớ</span>
              {challenge.motto}
            </p>
          )}
        <div className="golden-reflection">
          <h2>Nhìn lại cách em tập trung</h2>
          <p>
            {`Em đã viết ${answeredCount}/5 câu trong ${timerText(usedMs)} phút${
              answeredCount === 5 && usedMs <= DURATION_MS ? ", đủ cả 5 nhiệm vụ trong 20 phút." : "."
            }`}
          </p>
          <p>Em có bị phân tâm trong lúc làm bài không?</p>
          <div className="golden-marks" role="group" aria-label="Em có bị phân tâm không">
            {[
              [false, "Không, em tập trung suốt"],
              [true, "Có, đôi lúc"],
            ].map(([value, label]) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={run.distracted === value}
                onClick={() => update({ distracted: value as boolean })}
              >
                {label}
              </button>
            ))}
          </div>
          {run.distracted && (
            <p className="golden-small">
              Lần sau, thử để điện thoại ở phòng khác và tắt thông báo trước khi bấm bắt đầu.
            </p>
          )}
          <p>Em tự đánh giá mức độ tập trung của mình trong thử thách này:</p>
          <div
            className="golden-marks"
            role="group"
            aria-label="Tự đánh giá mức tập trung"
          >
            {[1, 2, 3, 4, 5].map((rating) => (
              <button
                key={rating}
                type="button"
                aria-pressed={run.focusRating === rating}
                onClick={() => update({ focusRating: rating })}
              >
                {rating}/5
              </button>
            ))}
          </div>
          <p className="golden-small">
            Không cần trả lời giống hệt mẫu. Điều quan trọng là hiểu vấn đề và
            biết ứng dụng vào thực tế.
          </p>
          <div className="golden-reflection-actions">
            {openChat && (
              <button className="button secondary" type="button" onClick={askTutor}>
                {copied === "tutor" ? <Check size={16} /> : <MessageCircle size={16} />}
                Nhờ Trợ lý AI nhận xét
              </button>
            )}
            <button
              className="button secondary"
              type="button"
              onClick={() => void copy("summary")}
            >
              {copied === "summary" ? <Check size={16} /> : <Copy size={16} />}
              {copied === "summary" ? "Đã sao chép bài làm" : "Sao chép bài làm"}
            </button>
            <button className="button primary" type="button" onClick={leave}>
              <RotateCcw size={16} /> Chọn thử thách mới
            </button>
          </div>
          {copied === "tutor" && (
            <p className="golden-small" role="status">
              Đã sao chép bài làm. Dán vào ô chat của Trợ lý AI để nhận nhận xét. Nhận xét của AI có thể sai; hãy
              đối chiếu với tiêu chí.
            </p>
          )}
        </div>
        </>
      )}
    </div>
  );
}

export default function Challenges({ openChat }: { openChat?: () => void } = {}) {
  const [run, setRun] = useState<ChallengeRun | null>(loadRun);
  const [scores, setScores] = useState<ScoreMap>(loadScores);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    try {
      if (run) localStorage.setItem(STORAGE_KEY, JSON.stringify(run));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Lưu cục bộ có thể bị tắt. */
    }
  }, [run]);
  useEffect(() => {
    if (!run || run.phase !== "writing" || run.pausedAt) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [run?.id, run?.phase, run?.pausedAt]);
  const challenge = useMemo(
    () => CHALLENGES.find((item) => item.id === run?.id),
    [run?.id],
  );
  const leaveRun = () => {
    if (run && run.phase === "review") {
      const total = run.marks.reduce((sum, v) => sum + v, 0);
      setScores(saveScore(run.id, total));
    }
    setRun(null);
  };
  if (run && challenge) {
    return (
      <ChallengeForm
        challenge={challenge}
        run={run}
        now={now}
        update={(patch) =>
          setRun((current) => (current ? { ...current, ...patch } : current))
        }
        togglePause={() => {
          const ts = Date.now();
          setNow(ts);
          setRun((current) => {
            if (!current || current.phase !== "writing") return current;
            if (current.pausedAt) {
              return {
                ...current,
                pausedMs:
                  (current.pausedMs ?? 0) + Math.max(0, ts - current.pausedAt),
                pausedAt: null,
              };
            }
            return { ...current, pausedAt: ts };
          });
        }}
        finish={() => {
          const ts = Date.now();
          setRun((current) => {
            if (!current) return current;
            const end = current.pausedAt ?? ts;
            const used = Math.max(0, end - current.startedAt - (current.pausedMs ?? 0));
            return { ...current, phase: "review", pausedAt: null, usedMs: Math.min(used, DURATION_MS) };
          });
        }}
        leave={leaveRun}
        openChat={openChat}
      />
    );
  }
  const completedCount = Object.keys(scores).length;
  return (
    <div className="golden-challenge">
      <div className="golden-hero-split">
        <div className="golden-hero-copy">
          <header className="golden-header">
            <span className="golden-kicker">CHINH PHỤC TỪNG BƯỚC · THCS ĐỒNG GIAO</span>
            <h1>20 phút thử thách</h1>
            <p>
              {CHALLENGES.length} thử thách liên môn cho học sinh lớp 6–9, dựa trên
              bộ câu hỏi của chiến dịch Popcorn Brain Reset.
            </p>
          </header>
          <div className="golden-intro">
            <Clock3 size={22} />
            <span>
              Chọn một tình huống, trả lời 5 câu trong 20 phút theo gợi ý phân bổ
              thời gian, rồi tự đánh giá theo thang 10 điểm. Không cần AI hoặc tài khoản.
              {completedCount > 0 && ` · Đã hoàn thành ${completedCount}/${CHALLENGES.length} thử thách.`}
            </span>
          </div>
        </div>
        <CampaignFigureCard
          assetId="card-reset-guide"
          eyebrow="MỘT PHIÊN 20 PHÚT"
          compact
          imageSizes="(max-width: 640px) 92vw, 420px"
        />
      </div>
      <div className="golden-cards">
        {CHALLENGES.map((item, index) => {
          const record = scores[item.id];
          return (
            <article className="golden-card" key={item.id}>
              <div className="golden-card-top">
                <span className="golden-index">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {record && (
                  <span className="golden-best-badge">
                    <Award size={14} /> {record.best}/10 điểm
                  </span>
                )}
              </div>
              <small>{item.topic}</small>
              <h2>{item.title}</h2>
              <p>{item.scenario}</p>
              <button
                className="button primary"
                onClick={() => {
                  const ts = Date.now();
                  setNow(ts);
                  setRun({
                    id: item.id,
                    startedAt: ts,
                    pausedAt: null,
                    pausedMs: 0,
                    phase: "writing",
                    answers: ["", "", "", "", ""],
                    marks: [0, 0, 0, 0, 0],
                    focusRating: 0,
                    followUpAnswer: "",
                    distracted: null,
                  });
                }}
                type="button"
              >
                {record ? "Luyện lại thử thách" : "Bắt đầu thử thách"}
              </button>
            </article>
          );
        })}
      </div>
      <p className="golden-small">
        Các câu trả lời lưu trong trình duyệt đang sử dụng; không đồng bộ lên
        máy chủ. Hãy lưu ý khi dùng thiết bị chung.
      </p>
    </div>
  );
}
