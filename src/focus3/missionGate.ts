import { TASK_BANK, textOf, type FocusTask, type TaskType } from "../golden/taskBank";

export type MissionCategory = "recommended" | TaskType | "custom";

export type LockedMission =
  | {
      kind: "curated";
      task: FocusTask;
      title: string;
    }
  | {
      kind: "custom";
      title: string;
      subject?: string;
    };

export const MIN_CUSTOM_MISSION_LENGTH = 3;

/** Validates whether a custom mission text is meaningful enough to start a 20-minute session. */
export function normalizeCustomMission(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, 140);
}

/** Checks whether the student has explicitly locked in a mission before starting 20-minute focus. */
export function isMissionLocked(mission: LockedMission | null): mission is LockedMission {
  if (!mission) return false;
  if (mission.kind === "curated") return Boolean(mission.task?.id && mission.title.trim());
  return normalizeCustomMission(mission.title).length >= MIN_CUSTOM_MISSION_LENGTH;
}

/** Curated starter selection showing one approachable mission from each skill category first. */
export function curatedStarterMissions(tasks: readonly FocusTask[] = TASK_BANK): FocusTask[] {
  const seen = new Set<TaskType>();
  const diverse: FocusTask[] = [];
  for (const task of tasks) {
    if (!seen.has(task.type)) {
      seen.add(task.type);
      diverse.push(task);
    }
  }
  const rest = tasks.filter((t) => !diverse.some((d) => d.id === t.id));
  return [...diverse, ...rest].slice(0, 6);
}

/** Filters the 20-minute paper mission bank by category for the Focus Mission Board. */
export function filterMissions(
  category: MissionCategory,
  tasks: readonly FocusTask[] = TASK_BANK,
): FocusTask[] {
  if (category === "custom") return [];
  if (category === "recommended") return curatedStarterMissions(tasks);
  return tasks.filter((t) => t.type === category);
}

/** Picks a different mission from the pool so indecisive students can roll a fresh quest. */
export function pickNextMission(
  pool: readonly FocusTask[],
  currentId: string | null,
  randomValue = Math.random(),
): FocusTask | null {
  if (pool.length === 0) return null;
  const candidates = currentId ? pool.filter((t) => t.id !== currentId) : pool;
  const list = candidates.length > 0 ? candidates : pool;
  const safeRand = Number.isFinite(randomValue) ? Math.min(0.999999, Math.max(0, randomValue)) : 0;
  return list[Math.floor(safeRand * list.length)] ?? list[0];
}

/** Builds a locked curated mission object from a task bank item. */
export function lockCuratedMission(task: FocusTask): LockedMission {
  return {
    kind: "curated",
    task,
    title: textOf(task.title),
  };
}

/** Builds a locked custom mission object if the text meets the minimum length. */
export function lockCustomMission(rawTitle: string, subject?: string): LockedMission | null {
  const title = normalizeCustomMission(rawTitle);
  if (title.length < MIN_CUSTOM_MISSION_LENGTH) return null;
  const cleanSubject = subject?.trim();
  return {
    kind: "custom",
    title,
    ...(cleanSubject ? { subject: cleanSubject } : {}),
  };
}
