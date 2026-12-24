import { forEveryGrade, TASK_BANK, textOf, type FocusTask, type TaskType } from "../golden/taskBank";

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

const nth = <T>(list: readonly T[], n: number): T => list[((n % list.length) + list.length) % list.length];

/**
 * Six missions to start from: one of each kind, and a second one of the kind whose turn it is.
 * They change every day (`day` counts days) and are the same six for everybody, so nobody has to
 * read through the whole bank. The hardest ones and those for older grades wait in their own tabs.
 */
export function curatedStarterMissions(tasks: readonly FocusTask[] = TASK_BANK, day = 0): FocusTask[] {
  const easy = tasks.filter((t) => t.difficulty < 3 && forEveryGrade(t));
  const kinds = [...new Set(easy.map((t) => t.type))];
  if (!kinds.length) return [];
  const own = (type: TaskType) => easy.filter((t) => t.type === type);
  const inTurn = kinds.map((_, i) => nth(kinds, day + i));
  const second = own(inTurn[0]);
  return [...new Set([...inTurn.map((type) => nth(own(type), day)), nth(second, day + Math.ceil(second.length / 2))])];
}

/** The missions of one tab: today's six, or every mission of a kind with the gentle ones first. */
export function filterMissions(
  category: MissionCategory,
  tasks: readonly FocusTask[] = TASK_BANK,
  day = 0,
): FocusTask[] {
  if (category === "custom") return [];
  if (category === "recommended") return curatedStarterMissions(tasks, day);
  return tasks.filter((t) => t.type === category).sort((a, b) => a.difficulty - b.difficulty);
}

const NONE: ReadonlySet<string> = new Set();

/** Picks a different mission from the pool so indecisive students can roll a fresh quest, first of all one they have not done. */
export function pickNextMission(
  pool: readonly FocusTask[],
  currentId: string | null,
  randomValue = Math.random(),
  done: ReadonlySet<string> = NONE,
): FocusTask | null {
  if (pool.length === 0) return null;
  const others = pool.filter((t) => t.id !== currentId);
  const fresh = others.filter((t) => !done.has(t.id));
  const list = fresh.length > 0 ? fresh : others.length > 0 ? others : pool;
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
