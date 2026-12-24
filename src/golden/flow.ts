/**
 * Saved progress through the five stages of "20 phút tập trung vàng", so a
 * reload or a closed tab never loses the student's place. Local only.
 */
import type { Completion } from "../research/store";
import type { Energy, PastSession } from "./select";
import { readOverrides, SUPPORT_IDS, type SupportId, type SupportOverrides } from "./supports";
import type { FamilyOutcome } from "./familyRoom";
import { findTask } from "./taskBank";
import { FLOW_KEY, GOLDEN_FLOW_EVENT } from "./stage";

export { FLOW_KEY, GOLDEN_FLOW_EVENT } from "./stage";
export { GOLDEN_PREFIX } from "./prefix";
export const STAGES = ["choose", "prepare", "work", "evaluate", "feedback"] as const;
export type Stage = (typeof STAGES)[number];
export const CHECKLIST = ["dnd", "away", "materials", "copied"] as const;
export type CheckId = (typeof CHECKLIST)[number];

/** Sessions kept for the task rules: enough to tell which of the 100 tasks a student has done least. */
export const HISTORY_KEPT = 100;

export type Flow = {
  stage: Stage;
  grade: number | null;
  energy: Energy;
  subject: string;
  taskId: string | null;
  /** "recommended": the student kept the top suggestion; "student": picked another. */
  selectedBy: "recommended" | "student";
  /** AI suggestion shown for this session (labelled as AI-generated). */
  ai: { taskId: string; reason: string; tip: string } | null;
  checks: CheckId[];
  sessionId: string | null;
  evaluation: {
    completion: Completion;
    distractions: number;
    /** Of the distractions, urges to pick up the phone (tally marks on the sheet). Never above distractions. */
    phoneUrges: number;
    /** Minutes the session felt like, asked before the measured time is shown; null = skipped. */
    feltMinutes: number | null;
    /** The measured time has been shown, so the felt-time answer can no longer change. */
    timeRevealed: boolean;
    focusRating: number;
    reflection: string;
  };
  recordId: string | null;
  aiFeedback: string | null;
  /** Recent evaluated sessions (oldest first), used by the task rules. */
  history: PastSession[];
  /** Day of the first Golden session on this device: week 1 of the support schedule. */
  since: string | null;
  /** Supports the student switched on or off by hand, overriding the weekly schedule. */
  supportOverrides: SupportOverrides;
  /** The student opened the app's suggestion although that support is off this week. */
  suggestionShown: boolean;
  /** Week and supports in force when the current session started, saved with its record. */
  sessionWeek: number | null;
  sessionSupports: SupportId[] | null;
  /** The family room round this session belongs to, when a parent was in the room before it started. */
  familyRound: number | null;
  /** Whether the family session counted, fixed when the evaluation is saved. */
  familyOutcome: FamilyOutcome | null;
};

export const newFlow = (
  keep?: Partial<Pick<Flow, "grade" | "energy" | "history" | "since" | "supportOverrides">>,
): Flow => ({
  stage: "choose",
  grade: keep?.grade ?? null,
  energy: keep?.energy ?? "medium",
  subject: "",
  taskId: null,
  selectedBy: "recommended",
  ai: null,
  checks: [],
  sessionId: null,
  evaluation: {
    completion: "done",
    distractions: 0,
    phoneUrges: 0,
    feltMinutes: null,
    timeRevealed: false,
    focusRating: 3,
    reflection: "",
  },
  recordId: null,
  aiFeedback: null,
  history: keep?.history ?? [],
  since: keep?.since ?? null,
  supportOverrides: keep?.supportOverrides ?? {},
  suggestionShown: false,
  sessionWeek: null,
  sessionSupports: null,
  familyRound: null,
  familyOutcome: null,
});

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const int = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max ? v : fallback;

export function readFlow(storage: Pick<Storage, "getItem"> | null = safe()): Flow {
  const base = newFlow();
  try {
    const raw = storage?.getItem(FLOW_KEY);
    if (!raw) return base;
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (!d || typeof d !== "object") return base;
    const task = findTask(str(d.taskId, 100));
    const ev = (d.evaluation ?? {}) as Record<string, unknown>;
    const ai = d.ai as Record<string, unknown> | null;
    const stage = STAGES.includes(d.stage as Stage) ? (d.stage as Stage) : "choose";
    return {
      // Later stages need a task; without one, start over.
      stage: task || stage === "choose" ? stage : "choose",
      grade: d.grade === null ? null : int(d.grade, 6, 9, 0) || null,
      energy: ["low", "medium", "high"].includes(d.energy as string) ? (d.energy as Energy) : "medium",
      subject: str(d.subject, 80),
      taskId: task?.id ?? null,
      selectedBy: d.selectedBy === "student" ? "student" : "recommended",
      ai:
        ai && typeof ai === "object" && findTask(str(ai.taskId, 100))
          ? { taskId: str(ai.taskId, 100), reason: str(ai.reason, 300), tip: str(ai.tip, 300) }
          : null,
      checks: Array.isArray(d.checks)
        ? CHECKLIST.filter((id) => (d.checks as unknown[]).includes(id))
        : [],
      sessionId: str(d.sessionId, 80) || null,
      evaluation: {
        completion: ["done", "partial", "not"].includes(ev.completion as string)
          ? (ev.completion as Completion)
          : "done",
        distractions: int(ev.distractions, 0, 99, 0),
        phoneUrges: Math.min(int(ev.distractions, 0, 99, 0), int(ev.phoneUrges, 0, 99, 0)),
        feltMinutes: int(ev.feltMinutes, 1, 180, 0) || null,
        timeRevealed: ev.timeRevealed === true,
        focusRating: int(ev.focusRating, 1, 5, 3),
        reflection: str(ev.reflection, 240),
      },
      recordId: str(d.recordId, 80) || null,
      aiFeedback: str(d.aiFeedback, 4000) || null,
      history: (Array.isArray(d.history) ? d.history : []).slice(-HISTORY_KEPT).flatMap((h): PastSession[] => {
        const r = h as Record<string, unknown>;
        const past = r && findTask(str(r.taskId, 100));
        return past && ["done", "partial", "not"].includes(r.completion as string)
          ? [
              {
                taskId: past.id,
                taskType: past.type,
                completion: r.completion as Completion,
                focusRating: int(r.focusRating, 1, 5, 3),
                endedEarly: r.endedEarly === true,
              },
            ]
          : [];
      }),
      since: typeof d.since === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.since) ? d.since : null,
      supportOverrides: readOverrides(d.supportOverrides),
      suggestionShown: d.suggestionShown === true,
      sessionWeek: int(d.sessionWeek, 1, 520, 0) || null,
      sessionSupports: Array.isArray(d.sessionSupports)
        ? SUPPORT_IDS.filter((id) => (d.sessionSupports as unknown[]).includes(id))
        : null,
      familyRound: int(d.familyRound, 1, 999, 0) || null,
      familyOutcome: d.familyOutcome === "both-done" || d.familyOutcome === "not-both" ? d.familyOutcome : null,
    };
  } catch {
    return base;
  }
}

export function writeFlow(flow: Flow): boolean {
  try {
    localStorage.setItem(FLOW_KEY, JSON.stringify(flow));
    if (typeof window !== "undefined") {
      const stage = flow.stage;
      queueMicrotask(() => {
        window.dispatchEvent(
          new CustomEvent(GOLDEN_FLOW_EVENT, { detail: { stage } }),
        );
      });
    }
    return true;
  } catch {
    return false;
  }
}

function safe(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * Id of the card for the step in progress (only one renders at a time), so a link to
 * `/tap-trung-vang/nhiem-vu#gf-current` lands on that step instead of the page hero.
 */
export const GOLDEN_CURRENT_STEP_ID = "gf-current";
