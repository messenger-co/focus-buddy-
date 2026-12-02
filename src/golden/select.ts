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
import { CRITERIA, type Completion, type CriterionId, type Scores } from "../research/store";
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
export type SelectInput = {
  /** School grade 6–9, or null when the student did not say. */
  grade: number | null;
  energy: Energy;
  /** Latest self-assessment; missing criteria are ignored. */
  scores: Partial<Scores> | null;
  /** Past golden sessions, oldest first. */
  history: readonly PastSession[];
};
export type Reason = { code: string; vi: string; en: string; points: number };
export type Ranked = { task: FocusTask; score: number; reasons: Reason[] };

/** Points used by the rules (shown on the project page). */
export const WEIGHTS = {
  weakest: 3,
  secondWeakest: 2,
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
          vi: "Thuộc bộ câu hỏi của nhóm nghiên cứu",
          en: "From the research team's question set",
          points: WEIGHTS.reviewed,
        });
      const score = reasons.reduce((sum, r) => sum + r.points, 0);
      return { task, score, reasons, order };
    })
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ task, score, reasons }) => ({ task, score, reasons }));
}
