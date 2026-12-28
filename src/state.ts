import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  EXERCISES,
  COMPANIONS,
  COLORS,
  ACCESSORIES,
  SCENES,
  THEMES,
  DAILY_HABITS,
} from "./data";
import type {
  CompanionKind,
  CompanionColor,
  Mood,
  BuddyAccessory,
  BuddyScene,
  StudyTheme,
} from "./data";
import {
  apiConfigured,
  authRedirectUrl,
  cloudConfigured,
  friendlyError,
  SESSION_KEY,
} from "./cloudConfig";
import { checkSupabaseConnection } from "./cloudHealth";
import { forgetSession, realUser, startAnew, storedUser } from "./account/session";
import { GUEST, layOut, readOwner } from "./account/shelf";
import { sampleRole, sampleUser } from "./sample/role";
import { studentOf } from "./account/student";
import { teacherOf } from "./teacher/teacher";
import { writeOpenClass } from "./teacher/openClass";

import {
  elapsedMs,
  planFor,
  studyReward,
  MINUTE,
  type FocusPlan,
  type FocusMode,
} from "./focus3/model";

/** The server's library, as large as the rest of the app: it comes after the first page, which does not wait for it. */
const cloud = () => import("./cloud");

export const DEMO_STORAGE_KEY = "focus-buddy-demo-v2";
/**
 * Set once saved progress has been checked after the Focus Buddy robot stopped
 * being the default. For a short time the robot ("bot") was the default and
 * saved progress was switched from the fox to it automatically, so a stored
 * "bot" without this marker is that automatic switch and goes back to the fox.
 * A robot picked in Buddy Studio afterwards is saved with the marker and kept.
 */
export const MASCOT_STORAGE_KEY = "focus-buddy-mascot-v2";
export const FOCUS_DURATION_MS = 20 * 60 * 1000;
export type Profile = {
  display_name: string;
  companion: CompanionKind;
  color: CompanionColor;
  buddy_name: string;
  accessory: BuddyAccessory;
  scene: BuddyScene;
  theme: StudyTheme;
  total_xp: number;
  level: number;
};
export type Preferences = Pick<
  Profile,
  | "display_name"
  | "companion"
  | "color"
  | "buddy_name"
  | "accessory"
  | "scene"
  | "theme"
>;
export type FocusSession = {
  id: string;
  started_at: string;
  ends_at: string;
  status: "active" | "completed" | "cancelled";
  completed_at?: string | null;
  cancelled_at?: string | null;
  mode?: FocusMode;
  minutes?: number;
  break_minutes?: number;
  goal?: string;
  task_id?: string;
  /** Leaving full screen before the end means that the session does not count. */
  full?: boolean;
  note?: string;
  paused_at?: string | null;
  paused_ms?: number;
  break_ends_at?: string;
  break_dismissed?: boolean;
};
export type Achievement = {
  id: string;
  title: string;
  description: string;
  earned: boolean;
};
export type Mission = {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  reward_xp: number;
  completed: boolean;
};
export type Progress = {
  profile: Profile;
  focus_sessions: FocusSession[];
  completed_exercises: string[];
  check_ins: { day: string; mood: Mood; created_at: string }[];
  daily_habits?: Record<string, string[]>;
  daily_habit_rewards?: Record<string, string[]>;
  achievements: Achievement[];
  missions: Mission[];
  counts?: { focus: number; exercise: number; checkin: number };
};
export type RewardResult = {
  awarded_xp: number;
  total_xp: number;
  level: number;
};
export type AssessmentResult = {
  correct: boolean;
  awarded_xp: number;
  explanation: string;
};
export type DemoAction =
  | { type: "checkin"; mood: Mood }
  | { type: "habit"; id: string }
  | { type: "start"; id: string; plan?: FocusPlan }
  | { type: "pause" | "resume" | "endBreak"; id: string }
  | { type: "note"; id: string; text: string }
  | { type: "complete"; id: string }
  | { type: "cancel"; id: string }
  | { type: "retime"; id: string; ms: number }
  | { type: "exercise"; id: string; answer: number }
  | { type: "preferences"; preferences: Preferences };

function derived(progress: Progress): Progress {
  const focuses = progress.focus_sessions.filter(
    (item) => item.status === "completed",
  ).length;
  const fullSessions = progress.focus_sessions.filter(
    (s) => s.status === "completed" && elapsedMs(s) >= FOCUS_DURATION_MS,
  ).length;
  const exercises = progress.completed_exercises.length;
  const checkIns = progress.check_ins.length;
  const missionData = [
    {
      id: "focus-first",
      title: "Một khoảng trời tập trung",
      description: "Hoàn thành một phiên tập trung 20 phút.",
      target: 1,
      progress: Math.min(fullSessions, 1),
      reward_xp: 50,
    },
    {
      id: "exercise-first",
      title: "Khám phá một điều mới",
      description: "Trả lời đúng một bài luyện tập.",
      target: 1,
      progress: Math.min(exercises, 1),
      reward_xp: 30,
    },
    {
      id: "checkin-first",
      title: "Lắng nghe chính mình",
      description: "Chia sẻ cảm xúc của bạn hôm nay.",
      target: 1,
      progress: Math.min(checkIns, 1),
      reward_xp: 10,
    },
  ];
  return {
    ...progress,
    profile: {
      ...progress.profile,
      level: Math.floor(progress.profile.total_xp / 100) + 1,
    },
    missions: missionData.map((mission) => ({
      ...mission,
      completed: mission.progress >= mission.target,
    })),
    achievements: [
      {
        id: "first-step",
        title: "Bước đầu tiên",
        description: "Hoàn thành lần điểm danh đầu tiên.",
        earned: checkIns >= 1,
      },
      {
        id: "deep-focus",
        title: "Tập trung hết mình",
        description: "Hoàn thành một phiên tập trung 20 phút.",
        earned: fullSessions >= 1,
      },
      {
        id: "curious-mind",
        title: "Nhà khám phá",
        description: "Giải đúng cả ba bài luyện tập.",
        earned: exercises >= 3,
      },
      {
        id: "growing-star",
        title: "Ngôi sao đang lớn",
        description: "Tích lũy 100 điểm kinh nghiệm.",
        earned: progress.profile.total_xp >= 100,
      },
      {
        id: "steady-habit",
        title: "Thói quen vững vàng",
        description: "Hoàn thành ít nhất 3 phiên tập trung.",
        earned: focuses >= 3,
      },
      {
        id: "curious-scholar",
        title: "Học giả chăm chỉ",
        description: "Giải đúng ít nhất 6 bài luyện tập.",
        earned: exercises >= 6,
      },
    ],
    counts: { focus: focuses, exercise: exercises, checkin: checkIns },
  };
}

export function createDemoProgress(): Progress {
  return derived({
    profile: {
      display_name: "Học sinh",
      companion: "fox",
      color: "mint",
      buddy_name: "",
      accessory: "none",
      scene: "garden",
      theme: "meadow",
      total_xp: 0,
      level: 1,
    },
    focus_sessions: [],
    completed_exercises: [],
    check_ins: [],
    daily_habits: {},
    daily_habit_rewards: {},
    achievements: [],
    missions: [],
  });
}

function sanitizeHabitMap(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const validIds = new Set(DAILY_HABITS.map((h) => h.id));
  const out: Record<string, string[]> = {};
  const keys = Object.keys(raw as Record<string, unknown>)
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
    .sort()
    .slice(-14);
  for (const day of keys) {
    const list = (raw as Record<string, unknown>)[day];
    if (!Array.isArray(list)) continue;
    const clean = [
      ...new Set(
        list.filter((id): id is string => typeof id === "string" && validIds.has(id)),
      ),
    ];
    if (clean.length) out[day] = clean;
  }
  return out;
}

export function readDemoProgress(storage?: Pick<Storage, "getItem">): Progress {
  try {
    const store = storage || localStorage;
    const stored = store.getItem(DEMO_STORAGE_KEY);
    if (!stored) return createDemoProgress();
    const data = JSON.parse(stored) as Progress;
    if (
      !data ||
      !data.profile ||
      !Array.isArray(data.focus_sessions) ||
      !Array.isArray(data.completed_exercises) ||
      !Array.isArray(data.check_ins)
    )
      return createDemoProgress();
    const profile = data.profile;
    if (
      !COMPANIONS.some((c) => c.id === profile.companion) ||
      !COLORS.some((c) => c.id === profile.color) ||
      typeof profile.display_name !== "string" ||
      !Number.isFinite(profile.total_xp) ||
      profile.total_xp < 0
    )
      return createDemoProgress();
    // Nâng cấp dữ liệu cũ tại chỗ; không mang theo tùy chọn bảng xếp hạng đã bỏ.
    data.profile = {
      display_name:
        profile.display_name.trim() === "Mầm Nhỏ" || !profile.display_name.trim()
          ? "Học sinh"
          : profile.display_name,
      companion:
        profile.companion === "bot" && store.getItem(MASCOT_STORAGE_KEY) !== "1"
          ? "fox"
          : profile.companion,
      color: profile.color,
      total_xp: Math.floor(profile.total_xp),
      level: Math.floor(profile.total_xp / 100) + 1,
      buddy_name:
        typeof profile.buddy_name === "string"
          ? profile.buddy_name
              .replace(/[\u0000-\u001f\u007f]/gu, "")
              .trim()
              .slice(0, 24)
          : "",
      theme: THEMES.some((t) => t.id === profile.theme)
        ? profile.theme
        : "meadow",
      accessory: ACCESSORIES.some((a) => a.id === profile.accessory)
        ? profile.accessory
        : "none",
      scene: SCENES.some((s) => s.id === profile.scene)
        ? profile.scene
        : "garden",
    };
    data.focus_sessions = data.focus_sessions.filter(
      (s) =>
        s &&
        typeof s.id === "string" &&
        ["active", "completed", "cancelled"].includes(s.status) &&
        Number.isFinite(Date.parse(s.started_at)) &&
        Number.isFinite(Date.parse(s.ends_at)),
    );
    for (const s of data.focus_sessions) {
      const plan = planFor(
        s.mode,
        s.minutes,
        s.break_minutes,
        typeof s.goal === "string" ? s.goal : "",
        typeof s.task_id === "string" ? s.task_id : "",
      );
      if (s.mode !== undefined)
        Object.assign(s, {
          mode: plan.mode,
          minutes: plan.minutes,
          goal: plan.goal,
          task_id: plan.taskId,
          break_minutes: plan.breakMinutes,
        });
      if (typeof s.note !== "string") delete s.note;
      if (s.paused_at && !Number.isFinite(Date.parse(s.paused_at)))
        delete s.paused_at;
      if (s.break_ends_at && !Number.isFinite(Date.parse(s.break_ends_at)))
        delete s.break_ends_at;
      if (
        typeof s.paused_ms !== "number" ||
        !Number.isFinite(s.paused_ms) ||
        s.paused_ms < 0
      )
        delete s.paused_ms;
    }
    data.completed_exercises = [
      ...new Set(
        data.completed_exercises.filter((id) =>
          EXERCISES.some((exercise) => exercise.id === id),
        ),
      ),
    ];
    data.check_ins = data.check_ins.filter(
      (c) =>
        c &&
        /^\d{4}-\d{2}-\d{2}$/.test(c.day) &&
        ["great", "okay", "tired"].includes(c.mood),
    );
    data.daily_habits = sanitizeHabitMap(data.daily_habits);
    data.daily_habit_rewards = sanitizeHabitMap(data.daily_habit_rewards);
    return derived(data);
  } catch {
    return createDemoProgress();
  }
}

export function demoReducer(
  previous: Progress,
  action: DemoAction,
  now = Date.now(),
): {
  progress: Progress;
  result:
    | RewardResult
    | AssessmentResult
    | FocusSession
    | { cancelled: boolean }
    | Profile;
} {
  const progress = structuredClone(previous);
  let xp = 0;
  let result:
    | RewardResult
    | AssessmentResult
    | FocusSession
    | { cancelled: boolean }
    | Profile
    | undefined;
  const nowISO = new Date(now).toISOString();
  if (action.type === "checkin") {
    const day = vietnamDay(now);
    if (!progress.check_ins.some((c) => c.day === day)) {
      progress.check_ins.unshift({
        day,
        mood: action.mood,
        created_at: nowISO,
      });
      xp = 10;
    }
  } else if (action.type === "habit") {
    const habit = DAILY_HABITS.find((h) => h.id === action.id);
    if (!habit) throw new Error("Thói quen không hợp lệ.");
    const day = vietnamDay(now);
    const habits = sanitizeHabitMap(progress.daily_habits);
    const rewarded = sanitizeHabitMap(progress.daily_habit_rewards);
    const todaySet = new Set(habits[day] ?? []);
    const rewardedSet = new Set(rewarded[day] ?? []);
    if (todaySet.has(habit.id)) {
      todaySet.delete(habit.id);
    } else {
      todaySet.add(habit.id);
      if (!rewardedSet.has(habit.id)) {
        rewardedSet.add(habit.id);
        xp = habit.reward;
      }
    }
    if (todaySet.size) habits[day] = [...todaySet];
    else delete habits[day];
    if (rewardedSet.size) rewarded[day] = [...rewardedSet];
    else delete rewarded[day];
    progress.daily_habits = sanitizeHabitMap(habits);
    progress.daily_habit_rewards = sanitizeHabitMap(rewarded);
  } else if (action.type === "start") {
    const active = progress.focus_sessions.find((s) => s.status === "active");
    if (active) result = active;
    else {
      const plan = planFor(
        action.plan?.mode,
        action.plan?.minutes,
        action.plan?.breakMinutes,
        action.plan?.goal,
        action.plan?.taskId,
      );
      const session: FocusSession = {
        mode: plan.mode,
        minutes: plan.minutes,
        break_minutes: plan.breakMinutes,
        goal: plan.goal,
        task_id: plan.taskId,
        id: action.id,
        started_at: nowISO,
        ends_at: new Date(now + plan.minutes * MINUTE).toISOString(),
        status: "active",
        ...(action.plan?.full ? { full: true } : {}),
      };
      progress.focus_sessions.unshift(session);
      result = session;
    }
  } else if (action.type === "complete") {
    const session = progress.focus_sessions.find((s) => s.id === action.id);
    if (!session) throw new Error("Không tìm thấy phiên tập trung này.");
    if (session.status === "cancelled")
      throw new Error("Phiên tập trung này đã kết thúc sớm.");
    if (session.status === "active") {
      if (
        session.mode !== "stopwatch" &&
        (session.paused_at || now < Date.parse(session.ends_at))
      )
        throw new Error(
          `Phiên tập trung chưa đủ ${session.minutes ?? 20} phút. Bạn cố gắng thêm một chút nhé.`,
        );
      session.status = "completed";
      const duration = elapsedMs(session, now);
      const finished =
        session.mode === "stopwatch" ? now : Date.parse(session.ends_at);
      if (session.paused_at)
        session.paused_ms =
          (session.paused_ms ?? 0) +
          Math.max(0, now - Date.parse(session.paused_at));
      session.paused_at = null;
      session.completed_at = new Date(finished).toISOString();
      if ((session.break_minutes ?? 5) > 0)
        session.break_ends_at = new Date(
          finished + (session.break_minutes ?? 5) * MINUTE,
        ).toISOString();
      xp = studyReward(duration);
    }
  } else if (
    action.type === "note" ||
    action.type === "pause" ||
    action.type === "resume" ||
    action.type === "endBreak"
  ) {
    const session = progress.focus_sessions.find((s) => s.id === action.id);
    if (session) {
      if (action.type === "note") session.note = action.text.slice(0, 1600);
      if (action.type === "endBreak") session.break_dismissed = true;
      if (
        action.type === "pause" &&
        session.status === "active" &&
        !session.paused_at &&
        (session.mode === "stopwatch" || Date.parse(session.ends_at) > now)
      )
        session.paused_at = nowISO;
      if (
        action.type === "resume" &&
        session.status === "active" &&
        session.paused_at
      ) {
        const delta = Math.max(0, now - Date.parse(session.paused_at));
        session.paused_ms = (session.paused_ms ?? 0) + delta;
        session.ends_at = new Date(
          Date.parse(session.ends_at) + delta,
        ).toISOString();
        session.paused_at = null;
      }
      result = session;
    }
  } else if (action.type === "cancel") {
    const session = progress.focus_sessions.find((s) => s.id === action.id);
    if (session?.status === "active") {
      session.status = "cancelled";
      session.cancelled_at = nowISO;
    }
    result = { cancelled: true };
  } else if (action.type === "retime") {
    // The device's clock was moved: the session keeps its length and ends when its time is really over.
    const session = progress.focus_sessions.find((s) => s.id === action.id);
    if (session?.status === "active") {
      const length = Date.parse(session.ends_at) - Date.parse(session.started_at);
      session.ends_at = new Date(now + action.ms).toISOString();
      session.started_at = new Date(now + action.ms - length).toISOString();
    }
    result = session;
  } else if (action.type === "exercise") {
    const exercise = EXERCISES.find((e) => e.id === action.id);
    if (
      !exercise ||
      !Number.isInteger(action.answer) ||
      action.answer < 0 ||
      action.answer >= exercise.options.length
    )
      throw new Error("Bài luyện tập hoặc câu trả lời chưa hợp lệ.");
    const correct = exercise.answer === action.answer;
    if (correct && !progress.completed_exercises.includes(action.id)) {
      progress.completed_exercises.push(action.id);
      xp = exercise.reward;
    }
    result = { correct, awarded_xp: xp, explanation: exercise.explanation };
  } else if (action.type === "preferences") {
    const name = action.preferences.display_name.trim();
    if (
      name.length < 3 ||
      name.length > 24 ||
      /[\u0000-\u001f\u007f]/u.test(name)
    )
      throw new Error(
        "Biệt danh cần có từ 3 đến 24 ký tự và không chứa ký tự điều khiển.",
      );
    const preferences = action.preferences;
    const buddyName = preferences.buddy_name.trim();
    if (buddyName.length > 24 || /[\u0000-\u001f\u007f]/u.test(buddyName))
      throw new Error(
        "Tên bạn đồng hành cần tối đa 24 ký tự và không chứa ký tự điều khiển.",
      );
    if (
      !COMPANIONS.some((c) => c.id === preferences.companion) ||
      !COLORS.some((c) => c.id === preferences.color) ||
      !ACCESSORIES.some((a) => a.id === preferences.accessory) ||
      !SCENES.some((s) => s.id === preferences.scene) ||
      !THEMES.some((t) => t.id === preferences.theme)
    )
      throw new Error(
        "Bạn chọn nhân vật, màu sắc và phụ kiện trong danh sách nhé.",
      );
    progress.profile = {
      ...progress.profile,
      display_name: name,
      companion: preferences.companion,
      color: preferences.color,
      buddy_name: buddyName,
      accessory: preferences.accessory,
      scene: preferences.scene,
      theme: preferences.theme,
    };
    result = progress.profile;
  }
  progress.profile.total_xp += xp;
  const updated = derived(progress);
  return {
    progress: updated,
    result: result || {
      awarded_xp: xp,
      total_xp: updated.profile.total_xp,
      level: updated.profile.level,
    },
  };
}

/** Ngày theo giờ Việt Nam, không phụ thuộc múi giờ của thiết bị. */
export function vietnamDay(now: number | Date = Date.now()): string {
  return new Date(Number(now) + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** Mọi tiến trình học tập ở thiết bị; tài khoản giữ tên, xác thực cuộc gọi AI và tách dữ liệu của từng người dùng chung máy. */
export function useBuddy() {
  const [progress, setProgress] = useState<Progress>(() => readDemoProgress());
  const progressRef = useRef(progress);
  const [session, setSession] = useState<Session | null>(null);
  /** A look round with made-up data has an account of its own, and asks no server who is there. */
  const [sample] = useState(sampleRole);
  /** Who is signed in here. The browser knows it at once, so nobody who is sees the start screen flash by. */
  const [user, setUser] = useState(() => {
    if (sample) return sampleUser(sample);
    const who = storedUser();
    const owner = readOwner();
    // The browser was closed before the things of the one before were put away: that comes first.
    return who && owner && owner.id !== who.id ? null : who;
  });
  const teacher = useMemo(() => teacherOf(user), [user]);
  const student = useMemo(() => studentOf(user), [user]);
  /** The account whose things this page has read. */
  const opened = useRef(readOwner()?.id ?? null);
  /** Whether it is clear by now if somebody is signed in on this device. */
  const [accountKnown, setAccountKnown] = useState(!cloudConfigured || user !== null);
  const [cloudConnected, setCloudConnected] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);
  const localOnly = useRef(false);
  const mode = session || cloudConnected ? ("online" as const) : ("demo" as const);

  const update = useCallback((next: Progress) => {
    progressRef.current = next;
    if (mounted.current) setProgress(next);
  }, []);
  const refresh = useCallback(async () => {
    update(readDemoProgress());
  }, [update]);

  useEffect(() => {
    mounted.current = true;
    let live = true;
    let unsubscribe: (() => void) | undefined;
    const connect = async () => {
      const before = storedUser();
      const { supabase } = await cloud();
      if (!live || !supabase) return;
      let heard = false;
      const hear = (next: Session | null) => {
        // A session that ran out while there was no network is still kept: that person has not signed out.
        const who = next ? realUser(next.user) : storedUser();
        if (who) {
          const laid = layOut({ id: who.id, role: studentOf(who) ? "student" : "teacher" });
          if (laid === "full") {
            setError(
              "Trình duyệt này đã hết chỗ lưu, nên chưa mở thêm được tài khoản khác. Bạn dùng máy khác, hoặc nhờ người phụ trách xóa bớt dữ liệu của trang nhé.",
            );
            // Not from inside this call: the library waits for it to end.
            window.setTimeout(() => void supabase.auth.signOut({ scope: "local" }), 0);
            return;
          }
          // What this page has read is this account's too when a guest has just made it to go on with their own work.
          const read = opened.current === null || opened.current === who.id || (laid === "kept" && opened.current === GUEST.id);
          if (laid === "changed" || !read) return startAnew();
          if (laid === "kept") void import("./work/photos").then(({ handOver }) => handOver(who.id)).catch(() => {});
          opened.current = who.id;
          setError(null);
        }
        setSession(next);
        setUser(who);
        setAccountKnown(true);
      };
      const { data } = supabase.auth.onAuthStateChange((_event, next) => {
        if (!live) return;
        heard = true;
        hear(next);
        if (next) setCloudConnected(true);
      });
      unsubscribe = () => data.subscription.unsubscribe();
      const saved = await supabase.auth.getSession();
      if (!live) return;
      if (!heard) hear(saved.data.session);
      // The server ended the session, for example because the password was reset elsewhere.
      if (before && !storedUser())
        setError(
          "Phiên đăng nhập đã hết. Bạn đăng nhập lại nhé, kết quả trên máy này vẫn còn nguyên.",
        );
    };
    if (cloudConfigured && !sample)
      connect().catch(() => {
        if (live) setAccountKnown(true);
        // Without a network the page already says so.
        if (live && navigator.onLine !== false)
          setError(
            "Chưa kết nối được máy chủ. Bạn kiểm tra mạng rồi tải lại trang nhé.",
          );
      });
    if (cloudConfigured) {
      // Non-blocking server health check so the header accurately shows live Supabase connectivity
      void checkSupabaseConnection({ timeoutMs: 6000 }).then(
        (res) => {
          if (live) setCloudConnected(res.serverReachable);
        },
        () => {
          if (live) setCloudConnected(false);
        },
      );
    }
    return () => {
      live = false;
      mounted.current = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === DEMO_STORAGE_KEY || event.key === null)
        update(readDemoProgress());
      // Signed in or out in another tab. The library tells of it too, but not without a network and not in every browser.
      if (!sample && event.key === SESSION_KEY) {
        const who = storedUser();
        if (!who) setUser(null);
        else if (opened.current !== who.id) startAnew();
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [update]);

  const mutate = useCallback(
    async (action: DemoAction) => {
      setError(null);
      try {
        const apply = () => {
          let current = progressRef.current;
          if (!localOnly.current) {
            try {
              if (localStorage.getItem(DEMO_STORAGE_KEY) !== null)
                current = readDemoProgress();
            } catch {
              /* Đã chặn lưu trữ. */
            }
          }
          const { progress: next, result } = demoReducer(current, action);
          try {
            localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
            localStorage.setItem(MASCOT_STORAGE_KEY, "1");
            localOnly.current = false;
          } catch {
            localOnly.current = true;
            setError(
              "Trình duyệt không cho lưu dữ liệu. Tiến trình chỉ được giữ trong lần mở này.",
            );
          }
          update(next);
          return result;
        };
        return navigator.locks
          ? await navigator.locks.request(DEMO_STORAGE_KEY, apply)
          : apply();
      } catch (reason) {
        const failure = friendlyError(
          reason,
          "Chưa lưu được thay đổi. Bạn thử lại nhé.",
        );
        if (mounted.current) setError(failure.message);
        throw failure;
      }
    },
    [update],
  );

  const checkIn = useCallback(
    (mood: Mood) => mutate({ type: "checkin", mood }) as Promise<RewardResult>,
    [mutate],
  );
  const toggleHabit = useCallback(
    (id: string) => mutate({ type: "habit", id }) as Promise<RewardResult>,
    [mutate],
  );
  const startFocus = useCallback(
    (plan?: FocusPlan) =>
      mutate({
        type: "start",
        plan,
        id: crypto.randomUUID(),
      }) as Promise<FocusSession>,
    [mutate],
  );
  const completeFocus = useCallback(() => {
    const active = progressRef.current.focus_sessions.find(
      (s) => s.status === "active",
    );
    if (!active)
      return Promise.resolve({
        awarded_xp: 0,
        total_xp: progressRef.current.profile.total_xp,
        level: progressRef.current.profile.level,
      });
    return mutate({ type: "complete", id: active.id }) as Promise<RewardResult>;
  }, [mutate]);
  const cancelFocus = useCallback(() => {
    const active = progressRef.current.focus_sessions.find(
      (s) => s.status === "active",
    );
    if (!active) return Promise.resolve({ cancelled: true });
    return mutate({ type: "cancel", id: active.id }) as Promise<{
      cancelled: boolean;
    }>;
  }, [mutate]);
  const submitExercise = useCallback(
    (id: string, answer: number) =>
      mutate({ type: "exercise", id, answer }) as Promise<AssessmentResult>,
    [mutate],
  );
  const savePreferences = useCallback(
    (preferences: Preferences) =>
      mutate({ type: "preferences", preferences }) as Promise<Profile>,
    [mutate],
  );
  const signIn = useCallback(async (email: string) => {
    const { supabase } = await cloud();
    if (!supabase)
      throw new Error(
        "Đăng nhập máy chủ chưa được cấu hình. Các hoạt động học tập vẫn dùng được trên thiết bị.",
      );
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      throw new Error("Bạn nhập một địa chỉ thư điện tử hợp lệ nhé.");
    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: authRedirectUrl() },
    });
    if (authError) {
      const msg = authError.message || "";
      if (/rate limit|over_email_send_rate_limit|email.*limit|smtp/i.test(msg)) {
        throw new Error(
          "Máy chủ chỉ gửi được vài thư mỗi giờ. Bạn đợi một lát rồi thử lại nhé.",
        );
      }
      throw friendlyError(
        authError,
        "Chưa gửi được liên kết đăng nhập. Bạn thử lại sau ít phút nhé.",
      );
    }
  }, []);
  const signOut = useCallback(async () => {
    if (sample) return (await import("./sample/moves")).leaveSample();
    const { supabase } = await cloud();
    if (!supabase) return;
    const { error: authError } = await supabase.auth.signOut({ scope: "local" });
    // Without a network the server cannot be told; this device forgets the account all the same.
    if (authError) forgetSession();
    // The next teacher on this computer starts with their own classes.
    writeOpenClass(null);
    setSession(null);
    setUser(null);
  }, []);

  return {
    progress,
    mode,
    /** Whether this site has accounts. */
    cloudConfigured: cloudConfigured || sample !== null,
    cloudConnected,
    setCloudConnected,
    apiConfigured,
    error,
    userEmail: user?.email ?? null,
    teacher,
    student,
    accountKnown,
    isAnonymous: session?.user.is_anonymous === true,
    refresh,
    checkIn,
    toggleHabit,
    startFocus,
    completeFocus,
    cancelFocus,
    retimeFocus: (id: string, ms: number) => mutate({ type: "retime", id, ms }),
    changeFocus: (id: string, type: "pause" | "resume" | "endBreak") =>
      mutate({ id, type }),
    saveSessionNote: (id: string, text: string) =>
      mutate({ type: "note", id, text }),
    submitExercise,
    savePreferences,
    signIn,
    signOut,
  };
}

/** Everything the pages may read and do: the saved progress and its actions. */
export type Buddy = ReturnType<typeof useBuddy>;
