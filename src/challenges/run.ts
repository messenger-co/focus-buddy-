import { CHALLENGES, type FocusChallenge } from "./challenges";

const STORAGE_KEY = "focus-buddy-golden-challenge-v1";
const SCORES_KEY = "focus-buddy-golden-scores-v1";
export const DURATION_MS = 20 * 60 * 1000;

export type ChallengeRun = {
  id: string;
  startedAt: number;
  pausedAt?: number | null;
  pausedMs?: number;
  phase: "writing" | "review";
  answers: string[];
  marks: number[];
  /** Which questions the student has marked; a mark of 0 is not the same as no mark. */
  marked?: boolean[];
  /** Where the student is: 0 is the scenario, then questions 1 to 5. In review, 0 to 4 are the questions and 5 the result. */
  step?: number;
  focusRating: number;
  /** Thời gian làm bài (ms) lúc chuyển sang tự đánh giá. */
  usedMs?: number;
  /** Câu trả lời cho tình huống nâng cao sau bài. */
  followUpAnswer?: string;
  /** Em có bị phân tâm khi làm bài không (tự trả lời). */
  distracted?: boolean | null;
};
export type ScoreMap = Record<string, { best: number; attempts: number }>;

export const newRun = (id: string, now: number): ChallengeRun => ({
  id,
  startedAt: now,
  pausedAt: null,
  pausedMs: 0,
  phase: "writing",
  answers: ["", "", "", "", ""],
  marks: [0, 0, 0, 0, 0],
  marked: [false, false, false, false, false],
  step: 0,
  focusRating: 0,
  followUpAnswer: "",
  distracted: null,
});

export function loadScores(): ScoreMap {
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

export function saveScore(id: string, score: number): ScoreMap {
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

export function saveRun(run: ChallengeRun | null) {
  try {
    if (run) localStorage.setItem(STORAGE_KEY, JSON.stringify(run));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* Lưu cục bộ có thể bị tắt. */
  }
}

export function loadRun(): ChallengeRun | null {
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
    const marks = [0, 1, 2, 3, 4].map((i) => {
      const mark = data.marks![i];
      return mark === 1 || mark === 2 ? mark : 0;
    });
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
      answers: [0, 1, 2, 3, 4].map((i) => {
        const answer = data.answers![i];
        return typeof answer === "string" ? answer.slice(0, 1800) : "";
      }),
      marks,
      // Runs saved before questions were marked one at a time only tell a mark above 0 apart.
      marked: marks.map((mark, i) => (Array.isArray(data.marked) ? data.marked[i] === true : mark > 0)),
      step: Number.isInteger(data.step) && data.step! >= 0 && data.step! <= 5 ? data.step : 0,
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

/** Working time so far, without the pauses. */
export const elapsedMs = (run: ChallengeRun, now: number) =>
  Math.max(0, (run.pausedAt ?? now) - run.startedAt - (run.pausedMs ?? 0));

export const totalOf = (run: ChallengeRun) => run.marks.reduce((sum, mark) => sum + mark, 0);
export const answeredCount = (run: ChallengeRun) => run.answers.filter((a) => a.trim().length > 0).length;

export const timerText = (ms: number) => {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};

/** Time spent, the way one would say it. */
export function spentText(ms: number) {
  const minutes = Math.round(ms / 60_000);
  return minutes < 1 ? "chưa đầy 1 phút" : `${minutes} phút`;
}

export const wordCount = (text: string) =>
  text.trim() ? text.trim().split(/\s+/).length : 0;

/** "Khoa học · Trách nhiệm cộng đồng" as one phrase: "Khoa học, trách nhiệm cộng đồng". */
export const topicText = (topic: string) =>
  topic
    .split(" · ")
    .map((part, i) => (i ? part.charAt(0).toLowerCase() + part.slice(1) : part))
    .join(", ");

/** The five parts of the document's time plan, and the question each part covers. */
export const PLAN_PARTS = ["Đọc tình huống", "Câu 1–2", "Câu 3", "Câu 4", "Câu 5"] as const;
export const PLAN_SHORT = ["Đọc", "1–2", "3", "4", "5"] as const;
export const QUESTION_PART = [1, 1, 2, 3, 4] as const;
/** The first question of each part, 1 to 5; 0 is the scenario. */
export const PART_STEP = [0, 1, 3, 4, 5] as const;

/** Which part of the time plan the elapsed time falls in (the last part once time is up). */
export function currentPart(plan: readonly number[], elapsed: number): number {
  let end = 0;
  for (let i = 0; i < plan.length; i++) {
    end += plan[i] * 60_000;
    if (elapsed < end) return i;
  }
  return plan.length - 1;
}

/** The student's work as plain text, for copying or for asking the AI tutor for feedback. */
export function summaryText(challenge: FocusChallenge, run: ChallengeRun, forTutor: boolean): string {
  const number = CHALLENGES.indexOf(challenge) + 1;
  const limit = forTutor ? 500 : 1800;
  const answer = (text: string | undefined) => {
    const clean = text?.trim() || "";
    if (!clean) return "(chưa viết)";
    return clean.length > limit ? `${clean.slice(0, limit)}…` : clean;
  };
  return [
    forTutor
      ? `Mình vừa làm Thử thách 20 phút số ${number}: ${challenge.title}. Hãy nhận xét ngắn từng câu theo tiêu chí (mỗi câu tối đa 2 điểm) và gợi ý một điều cần rèn thêm.`
      : `20 phút thử thách số ${number}: ${challenge.title}`,
    `Chủ đề: ${challenge.topic}`,
    ...(forTutor ? [] : [`Tự đánh giá: ${totalOf(run)}/10 điểm`]),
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
