/**
 * Explainable task selection for "20 phút tập trung vàng".
 *
 * Deterministic, offline rules. Every point added to or removed from a
 * task's score is returned as a reason, so the student (and the research
 * team) can see exactly why a task was suggested. The score is the sum of
 * the reasons' points; ties keep task-bank order.
 *
 * Inputs are self-reported (energy, the 1–5 Popcorn Brain self-assessment)
 * or measured by the app (past sessions). No hidden weighting.
 */
import {
  CRITERIA,
  type Completion,
  type CriterionId,
  type Scores,
  type UsageEntry,
} from "../research/store";
import { TASK_BANK, type FocusTask } from "./taskBank";

export type Energy = "low" | "medium" | "high";
export type Level = 1 | 2 | 3;
export type PastSession = {
  taskId: string;
  taskType: string;
  completion: Completion;
  focusRating: number;
  endedEarly: boolean;
};

/** Factual summary extracted from the student's approved 7-day Digital Footprint journal. */
export type JournalSummary = {
  entries: number;
  totalMinutes: number;
  entertainmentMinutes: number;
  entertainmentShare: number;
  distractedStudyLogs: number;
  avgDayRating: number | null;
  /** Criteria directly evidenced by journal logs (no invented weights). */
  signals: CriterionId[];
};

export type SelectInput = {
  /** School grade 6–9, or null when the student did not say. */
  grade: number | null;
  energy: Energy;
  /** Latest self-assessment; missing criteria are ignored. */
  scores: Partial<Scores> | null;
  /** Past golden sessions, oldest first. */
  history: readonly PastSession[];
  /** Optional approved 7-day Digital Footprint journal summary. */
  journal?: JournalSummary | null;
};
export type Reason = { code: string; vi: string; en: string; points: number };
export type Ranked = { task: FocusTask; score: number; reasons: Reason[] };

/** Points used by the rules (shown on the project page). */
export const WEIGHTS = {
  weakest: 3,
  secondWeakest: 2,
  journalSignal: 1.5,
  levelMatch: 2,
  levelFar: -2,
  repeatTask: -3,
  repeatType: -1,
  reviewed: 0.5,
} as const;

export const ENERGY_LEVEL: Record<Energy, Level> = { low: 1, medium: 2, high: 3 };
export const ENERGY_NAMES: Record<Energy, { vi: string; en: string }> = {
  low: { vi: "Thấp", en: "Low" },
  medium: { vi: "Vừa", en: "Medium" },
  high: { vi: "Cao", en: "High" },
};

const criterion = (id: CriterionId) => CRITERIA.find((c) => c.id === id)!;

/**
 * Summarises the approved 7-day "Nhật ký Dấu chân số" into explainable signals.
 * Uses only documented journal fields: purpose minutes, study distraction notes,
 * incomplete study tasks, and 1–5 daily self-ratings.
 */
export function summarizeJournal(
  usage: readonly UsageEntry[],
  dayRatings: Record<string, number>,
): JournalSummary | null {
  const ratings = Object.values(dayRatings).filter(
    (v) => typeof v === "number" && v >= 1 && v <= 5,
  );
  if (!usage.length && !ratings.length) return null;

  let totalMinutes = 0;
  let entertainmentMinutes = 0;
  let distractedStudyLogs = 0;
  let incompleteStudyLogs = 0;

  for (const u of usage) {
    totalMinutes += u.minutes;
    if (u.purpose === "entertainment") entertainmentMinutes += u.minutes;
    if (u.purpose === "study") {
      if (u.distractions.trim().length > 0) distractedStudyLogs += 1;
      if (u.completion !== "done") incompleteStudyLogs += 1;
    }
  }

  const entertainmentShare = totalMinutes
    ? Math.round((entertainmentMinutes / totalMinutes) * 100)
    : 0;
  const avgDayRating = ratings.length
    ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
    : null;

  const signals: CriterionId[] = [];
  if (entertainmentMinutes >= 120 || (totalMinutes >= 60 && entertainmentShare >= 40)) {
    signals.push("device");
  }
  if (distractedStudyLogs >= 1) {
    signals.push("distraction");
  }
  if (incompleteStudyLogs >= 2 || (avgDayRating !== null && avgDayRating <= 2.5)) {
    signals.push("persistence");
  }

  return {
    entries: usage.length,
    totalMinutes,
    entertainmentMinutes,
    entertainmentShare,
    distractedStudyLogs,
    avgDayRating,
    signals,
  };
}

/**
 * The (up to) two lowest self-rated criteria. Returns [] when there are no
 * scores or every rated criterion has the same score (no clear weak spot).
 */
export function weakest(scores: Partial<Scores> | null): CriterionId[] {
  if (!scores) return [];
  const rated = CRITERIA.flatMap((c) => {
    const value = scores[c.id];
    return typeof value === "number" && value >= 1 && value <= 5 ? [{ id: c.id, value }] : [];
  });
  if (!rated.length || rated.every((r) => r.value === rated[0].value)) return [];
  const max = Math.max(...rated.map((r) => r.value));
  return [...rated]
    .sort((a, b) => a.value - b.value) // stable: ties keep criteria order
    .filter((r) => r.value < max)
    .slice(0, 2)
    .map((r) => r.id);
}

/** Suggested difficulty for today, with the reasons for any adjustment. */
export function targetLevel(
  energy: Energy,
  history: readonly PastSession[],
): { level: Level; reasons: Reason[] } {
  let level: number = ENERGY_LEVEL[energy];
  const reasons: Reason[] = [
    {
      code: "energy",
      vi: `Năng lượng em chọn: ${ENERGY_NAMES[energy].vi} → độ khó ${level}/3`,
      en: `Energy you chose: ${ENERGY_NAMES[energy].en} → difficulty ${level}/3`,
      points: 0,
    },
  ];
  const last = history.at(-1);
  const previous = history.at(-2);
  if (last && (last.endedEarly || last.completion === "not")) {
    if (level > 1) {
      level -= 1;
      reasons.push({
        code: "eased",
        vi: `Phiên trước chưa xong → giảm còn ${level}/3`,
        en: `Last session was not finished → eased to ${level}/3`,
        points: 0,
      });
    }
  } else if (
    last &&
    previous &&
    [last, previous].every((s) => s.completion === "done" && !s.endedEarly && s.focusRating >= 4)
  ) {
    if (level < 3) {
      level += 1;
      reasons.push({
        code: "stretched",
        vi: `Hai phiên gần nhất hoàn thành tốt → tăng lên ${level}/3`,
        en: `Last two sessions went well → raised to ${level}/3`,
        points: 0,
      });
    }
  }
  return { level: level as Level, reasons };
}

/** Ranks every task that fits the student's grade. Highest score first. */
export function rankTasks(input: SelectInput, bank: readonly FocusTask[] = TASK_BANK): Ranked[] {
  const weak = weakest(input.scores);
  const journal = input.journal ?? null;
  const { level } = targetLevel(input.energy, input.history);
  const recent = input.history.slice(-3).map((h) => h.taskId);
  const lastType = input.history.at(-1)?.taskType;
  const fits = bank.filter((task) => input.grade === null || task.grades.includes(input.grade));
  return fits
    .map((task, order) => {
      const reasons: Reason[] = [];
      weak.forEach((id, rank) => {
        if (!task.trains.includes(id)) return;
        const c = criterion(id);
        reasons.push({
          code: rank === 0 ? "weakest" : "second-weakest",
          vi: `Rèn “${c.vi}”, tiêu chí em tự chấm thấp ${rank === 0 ? "nhất" : "thứ hai"}`,
          en: `Practises “${c.en}”, your ${rank === 0 ? "lowest" : "second-lowest"} self-rating`,
          points: rank === 0 ? WEIGHTS.weakest : WEIGHTS.secondWeakest,
        });
      });
      if (journal && journal.signals.length > 0) {
        const matched = journal.signals.find((id) => task.trains.includes(id));
        if (matched === "device") {
          reasons.push({
            code: "journal-device",
            vi: `Nhật ký 7 ngày ghi nhận ${journal.entertainmentShare}% thời gian giải trí (${journal.entertainmentMinutes} phút) → rèn tự kiểm soát thiết bị`,
            en: `Your 7-day journal shows ${journal.entertainmentShare}% entertainment time (${journal.entertainmentMinutes} min) → trains device self-control`,
            points: WEIGHTS.journalSignal,
          });
        } else if (matched === "distraction") {
          reasons.push({
            code: "journal-distraction",
            vi: `Nhật ký 7 ngày có ${journal.distractedStudyLogs} lượt học bị xao nhãng → rèn kiểm soát sao nhãng`,
            en: `Your 7-day journal notes ${journal.distractedStudyLogs} distracted study log(s) → trains distraction control`,
            points: WEIGHTS.journalSignal,
          });
        } else if (matched === "persistence") {
          reasons.push({
            code: "journal-persistence",
            vi: `Nhật ký 7 ngày ghi nhận nhiệm vụ chưa trọn vẹn hoặc điểm ngày thấp → rèn tính kiên trì`,
            en: `Your 7-day journal shows unfinished study tasks or low day ratings → trains persistence`,
            points: WEIGHTS.journalSignal,
          });
        }
      }
      const gap = Math.abs(task.difficulty - level);
      if (gap === 0)
        reasons.push({
          code: "level-match",
          vi: `Độ khó ${task.difficulty}/3 vừa với hôm nay`,
          en: `Difficulty ${task.difficulty}/3 suits today`,
          points: WEIGHTS.levelMatch,
        });
      else if (gap === 2)
        reasons.push({
          code: "level-far",
          vi: `Độ khó ${task.difficulty}/3 chênh nhiều so với mức ${level}/3`,
          en: `Difficulty ${task.difficulty}/3 is far from level ${level}/3`,
          points: WEIGHTS.levelFar,
        });
      if (recent.includes(task.id))
        reasons.push({
          code: "repeat-task",
          vi: "Em vừa làm nhiệm vụ này gần đây",
          en: "You did this task recently",
          points: WEIGHTS.repeatTask,
        });
      else if (lastType === task.type)
        reasons.push({
          code: "repeat-type",
          vi: "Cùng dạng với phiên trước",
          en: "Same type as your last session",
          points: WEIGHTS.repeatType,
        });
      if (task.reviewed)
        reasons.push({
          code: "reviewed",
          vi: "Thuộc bộ câu hỏi nghiên cứu đã duyệt",
          en: "From the approved research-team set",
          points: WEIGHTS.reviewed,
        });
      const score = reasons.reduce((sum, r) => sum + r.points, 0);
      return { task, score, reasons, order };
    })
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ task, score, reasons }) => ({ task, score, reasons }));
}
