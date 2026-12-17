/**
 * Transparent, opt-in local context intelligence & preference persistence for Buddy 2.0.
 *
 * PRIVACY INVARIANTS:
 * - Strictly observes in-app events inside Focus Buddy only.
 * - Never monitors other websites, keystrokes, clipboard, camera, microphone or private messages.
 * - Never treats navigation or inactivity as proof of distraction.
 * - Full user control: opt-in context awareness toggle, pause/disable, and clear-history button.
 */

import type { DialogueSpeed } from "./blipAudio";
import type { BuddyExpression } from "./stateMachine";

export const BUDDY_PREFS_KEY = "focus-buddy-coach-v2";

export type LocalContextEventKind =
  | "route_visit"
  | "focus_started"
  | "focus_completed"
  | "focus_interrupted"
  | "golden_prepare"
  | "golden_completed"
  | "task_completed"
  | "journal_updated";

export interface LocalContextEvent {
  id: string;
  kind: LocalContextEventKind;
  route: string;
  label: string;
  at: number;
}

export interface BuddyPosition {
  x: number;
  y: number;
  snappedEdge: "left" | "right";
}

export interface BuddyPrefs {
  enabled: boolean;
  minimized: boolean;
  /** Transparent opt-in toggle for contextual tips based on in-app activity. */
  contextAware: boolean;
  muted: boolean;
  volume: number;
  speed: DialogueSpeed;
  position: BuddyPosition | null;
  history: LocalContextEvent[];
}

export const DEFAULT_BUDDY_PREFS: BuddyPrefs = {
  enabled: true,
  minimized: false,
  contextAware: true,
  muted: false,
  volume: 0.65,
  speed: "normal",
  position: null,
  history: [],
};

export function readBuddyPrefs(
  storage: Pick<Storage, "getItem"> | null = safeStorage(),
): BuddyPrefs {
  try {
    const raw = storage?.getItem(BUDDY_PREFS_KEY);
    if (!raw) return { ...DEFAULT_BUDDY_PREFS, history: [] };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") {
      return { ...DEFAULT_BUDDY_PREFS, history: [] };
    }

    const speed: DialogueSpeed =
      parsed.speed === "slow" ||
      parsed.speed === "normal" ||
      parsed.speed === "fast" ||
      parsed.speed === "instant"
        ? parsed.speed
        : "normal";

    const vol =
      typeof parsed.volume === "number" && Number.isFinite(parsed.volume)
        ? Math.max(0, Math.min(1, parsed.volume))
        : 0.65;

    let position: BuddyPosition | null = null;
    if (parsed.position && typeof parsed.position === "object") {
      const p = parsed.position as Record<string, unknown>;
      if (
        typeof p.x === "number" &&
        Number.isFinite(p.x) &&
        typeof p.y === "number" &&
        Number.isFinite(p.y)
      ) {
        position = {
          x: Math.round(p.x),
          y: Math.round(p.y),
          snappedEdge: p.snappedEdge === "left" ? "left" : "right",
        };
      }
    }

    const history: LocalContextEvent[] = Array.isArray(parsed.history)
      ? parsed.history
          .slice(-24)
          .filter(
            (e): e is LocalContextEvent =>
              !!e &&
              typeof e === "object" &&
              typeof (e as LocalContextEvent).id === "string" &&
              typeof (e as LocalContextEvent).kind === "string" &&
              typeof (e as LocalContextEvent).route === "string" &&
              typeof (e as LocalContextEvent).at === "number",
          )
      : [];

    return {
      enabled: parsed.enabled !== false,
      minimized: parsed.minimized === true,
      contextAware: parsed.contextAware !== false,
      muted: parsed.muted === true,
      volume: vol,
      speed,
      position,
      history,
    };
  } catch {
    return { ...DEFAULT_BUDDY_PREFS, history: [] };
  }
}

export function writeBuddyPrefs(
  prefs: BuddyPrefs,
  storage: Pick<Storage, "setItem"> | null = safeStorage(),
): boolean {
  try {
    storage?.setItem(
      BUDDY_PREFS_KEY,
      JSON.stringify({
        ...prefs,
        history: prefs.history.slice(-24),
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function appendContextEvent(
  history: LocalContextEvent[],
  event: Omit<LocalContextEvent, "id" | "at">,
  now = Date.now(),
): LocalContextEvent[] {
  const entry: LocalContextEvent = {
    ...event,
    id: `ev-${now}-${Math.random().toString(36).slice(2, 6)}`,
    at: now,
  };
  return [...history, entry].slice(-24);
}

export interface RouteMeta {
  route: string;
  labelVi: string;
}

export function describeRoute(pathname: string): RouteMeta {
  if (pathname === "/" || pathname === "") {
    return { route: "/", labelVi: "Góc của bạn" };
  }
  if (pathname.startsWith("/tap-trung-vang")) {
    return {
      route: "/tap-trung-vang",
      labelVi: "20 phút tập trung vàng",
    };
  }
  if (pathname.startsWith("/tap-trung")) {
    return { route: "/tap-trung", labelVi: "Giờ tập trung" };
  }
  if (pathname.startsWith("/nhiem-vu")) {
    return { route: "/nhiem-vu", labelVi: "Nhiệm vụ học tập" };
  }
  if (pathname.startsWith("/thu-thach")) {
    return {
      route: "/thu-thach",
      labelVi: "20 phút thử thách",
    };
  }
  if (pathname.startsWith("/tro-choi")) {
    return { route: "/tro-choi", labelVi: "Trò chơi tập trung" };
  }
  if (pathname.startsWith("/am-nhac")) {
    return { route: "/am-nhac", labelVi: "Góc âm nhạc" };
  }
  if (pathname.startsWith("/nghien-cuu")) {
    return { route: "/nghien-cuu", labelVi: "Hồ sơ nghiên cứu" };
  }
  if (pathname.startsWith("/gioi-thieu-du-an")) {
    return {
      route: "/gioi-thieu-du-an",
      labelVi: "Giới thiệu dự án",
    };
  }
  if (pathname.startsWith("/popcorn-detox")) {
    return {
      route: "/popcorn-detox",
      labelVi: "Chiến dịch Popcorn Brain Detox",
    };
  }
  if (pathname.startsWith("/ba-nha-dong-hanh")) {
    return {
      route: "/ba-nha-dong-hanh",
      labelVi: "Ba nhà đồng hành",
    };
  }
  if (pathname.startsWith("/thao-luan")) {
    return { route: "/thao-luan", labelVi: "Phòng thảo luận" };
  }
  if (pathname.startsWith("/ban-dong-hanh")) {
    return { route: "/ban-dong-hanh", labelVi: "Bạn đồng hành" };
  }
  if (pathname.startsWith("/hanh-trinh")) {
    return { route: "/hanh-trinh", labelVi: "Tiến trình" };
  }
  if (pathname.startsWith("/the-gioi-3d")) {
    return { route: "/the-gioi-3d", labelVi: "Phòng học 3D" };
  }
  if (pathname.startsWith("/giao-dien")) {
    return { route: "/giao-dien", labelVi: "Xưởng giao diện" };
  }
  return { route: pathname, labelVi: "Focus Buddy" };
}

export interface LocalCoachingAction {
  label: string;
  route?: string;
  kind?: "navigate" | "open-chat" | "start-golden" | "open-research";
}

export interface LocalCoachingSuggestion {
  id: string;
  expression: BuddyExpression;
  message: string;
  action?: LocalCoachingAction;
  /** Optional directional cue for Buddy pointing animation. */
  point?: "left" | "right" | "up" | "down";
}

export interface LocalContextInput {
  pathname: string;
  history: LocalContextEvent[];
  goldenStage?: string;
  /** False once the student's support schedule has switched Buddy's preparation reminder off. */
  goldenReminder?: boolean;
  completedSessionsCount?: number;
  interruptedSession?: boolean;
  justCompletedTask?: boolean;
  popcornIndexMean?: number | null;
  journalDistractionShare?: number | null;
  now?: number;
}

/**
 * Pure rule-based local coaching engine (ZERO API calls).
 * Handles routine contextual reactions cleanly and scientifically without shaming
 * or claiming navigation/inactivity proves distraction.
 */
export function evaluateLocalContext(
  input: LocalContextInput,
): LocalCoachingSuggestion | null {
  const now = input.now ?? Date.now();

  // 1. Task completed acknowledgement & reflection prompt
  if (input.justCompletedTask) {
    return {
      id: "task-completed",
      expression: "happy",
      message: "Làm tốt lắm! Dành 20 giây ghi lại điều giúp bạn hoàn thành trọn vẹn nhé.",
      action: {
        label: "Mở nhật ký",
        route: "/nghien-cuu",
        kind: "open-research",
      },
    };
  }

  // 2. Focus session interrupted -> gentle manageable next step
  if (input.interruptedSession) {
    return {
      id: "session-interrupted",
      expression: "curious",
      message: "Tạm dừng sớm không sao cả — thử chọn một bước nhỏ 5 phút trên giấy để bắt đầu lại nhé?",
      action: {
        label: "20 phút tập trung vàng",
        route: "/tap-trung-vang",
        kind: "start-golden",
      },
    };
  }

  // 3. Golden Focus preparation step -> paper + Do Not Disturb reminder
  if (
    input.pathname.startsWith("/tap-trung-vang") &&
    input.goldenStage === "prepare" &&
    input.goldenReminder !== false
  ) {
    return {
      id: "golden-prepare",
      expression: "curious",
      message: "Chuẩn bị sẵn giấy bút, bật Không làm phiền và đặt điện thoại ngoài tầm mắt trước khi bấm bắt đầu nhé.",
      point: "up",
    };
  }

  // 4. Frequent switching between sections (>= 4 route visits in last 90s)
  const recentVisits = input.history.filter(
    (e) => e.kind === "route_visit" && now - e.at <= 90_000,
  );
  const distinctRecent = new Set(recentVisits.map((e) => e.route));
  if (recentVisits.length >= 4 && distinctRecent.size >= 3) {
    return {
      id: "frequent-switching",
      expression: "curious",
      message: "Bạn đang xem qua nhiều mục — thử chọn gọn một nhiệm vụ ngắn làm xong trước nhé?",
      action: {
        label: "Thử 20 phút vàng",
        route: "/tap-trung-vang",
        kind: "start-golden",
      },
    };
  }

  // 5. Journal high distraction signal (when voluntarily logged)
  if (
    input.pathname.startsWith("/nghien-cuu") &&
    typeof input.journalDistractionShare === "number" &&
    input.journalDistractionShare >= 0.45
  ) {
    return {
      id: "journal-signal",
      expression: "curious",
      message: "Nhật ký 7 ngày cho thấy hay bị ngắt quãng — thử một phiên 20 phút đọc trên giấy nhé.",
      action: {
        label: "Chọn nhiệm vụ",
        route: "/tap-trung-vang",
        kind: "start-golden",
      },
    };
  }

  return null;
}

/** Both Buddy servers cut the context at this many characters. */
export const CONTEXT_SUMMARY_MAX = 420;

/**
 * Summarizes local context into a minimal, non-identifying payload for the AI coach.
 * Only fixed labels and counts: the task title and steps come from the app's task bank
 * and the weakest skill from its five criteria, never from anything the student typed.
 * Fields are listed by priority; one that would push the summary past
 * CONTEXT_SUMMARY_MAX is left out whole instead of being cut mid-value by the server.
 */
export function buildMinimalContextSummary(input: {
  pathname: string;
  completedSessionsCount: number;
  completedTasksCount?: number;
  cancelledSessionsCount?: number;
  goldenStage?: string | null;
  /** Title and type of the Golden Focus task in progress, from the task bank. */
  goldenTask?: string | null;
  /** That task's steps as the page shows them (task bank text), so Buddy explains the same method. */
  goldenTaskSteps?: string | null;
  popcornIndexMean?: number | null;
  /** Name of the lowest self-rated criterion in the latest self-assessment. */
  weakestSkill?: string | null;
  journalSummaryText?: string | null;
  recentRouteCount: number;
  includeLearningContext?: boolean;
}): string {
  const route = describeRoute(input.pathname);
  const parts = [
    `page=${route.route} (${route.labelVi})`,
  ];
  if (input.includeLearningContext === false) {
    return parts.join("; ");
  }
  if (input.goldenStage) {
    parts.push(`golden_stage=${input.goldenStage}`);
  }
  if (input.goldenTask) {
    parts.push(`task=${input.goldenTask.slice(0, 70)}`);
    if (input.goldenTaskSteps) {
      parts.push(`task_steps=${input.goldenTaskSteps.slice(0, 150)}`);
    }
  }
  parts.push(`sessions_done=${input.completedSessionsCount}`);
  if (typeof input.completedTasksCount === "number" && input.completedTasksCount > 0) {
    parts.push(`tasks_done=${input.completedTasksCount}`);
  }
  if (typeof input.cancelledSessionsCount === "number" && input.cancelledSessionsCount > 0) {
    parts.push(`interrupted_sessions=${input.cancelledSessionsCount}`);
  }
  if (input.recentRouteCount > 0) {
    parts.push(`recent_nav_90s=${input.recentRouteCount}`);
  }
  if (typeof input.popcornIndexMean === "number") {
    parts.push(`self_assessment_mean=${input.popcornIndexMean.toFixed(1)}/5`);
  }
  if (input.weakestSkill) {
    parts.push(`weakest_skill=${input.weakestSkill.slice(0, 48)}`);
  }
  if (input.journalSummaryText) {
    parts.push(`journal=${input.journalSummaryText.slice(0, 110)}`);
  }
  let summary = "";
  for (const part of parts) {
    const next = summary ? `${summary}; ${part}` : part;
    if (next.length <= CONTEXT_SUMMARY_MAX) summary = next;
  }
  return summary;
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}
