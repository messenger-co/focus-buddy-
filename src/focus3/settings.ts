import { useSyncExternalStore } from "react";
import { planFor, type FocusMode } from "./model";
export const soundscapes = {
  off: "Yên lặng",
  rain: "Mưa hiên nhà",
  brook: "Suối trong rừng",
  waves: "Sóng biển",
  fire: "Lửa tí tách",
  chimes: "Chuông gió tre",
  fan: "Quạt bàn",
  brown: "Nhiễu nâu êm dịu",
  night: "Đêm dế kêu",
  library: "Thư viện yên tĩnh",
} as const;
export type Soundscape = keyof typeof soundscapes;
export type ClockLook = "leaf" | "ocean" | "dusk" | "sunlit" | "lavender";
/** Ring colours, bright enough for the night field. "lavender" keeps its id from an older
 * palette: it is what everyone who never picked a colour has saved, now the lamp gold. */
export const CLOCK_LOOKS: Record<ClockLook, { name: string; color: string }> = {
  lavender: { name: "Ánh đèn", color: "#ffbf3c" },
  sunlit: { name: "Nắng mai", color: "#ffe6a6" },
  leaf: { name: "Lá non", color: "#5fd6a8" },
  ocean: { name: "Nước biển", color: "#8fb0ff" },
  dusk: { name: "Hoàng hôn", color: "#ff9d85" },
};
export interface FocusSettings {
  mode: FocusMode;
  custom: number;
  breakMinutes: number;
  goal: string;
  task: string;
  tasks: { id: string; title: string; done: boolean }[];
  dayGoal: number;
  weekGoal: number;
  look: ClockLook;
  sound: Soundscape;
  volume: number;
  chime: boolean;
  /** Show a system notification when a session or break ends. */
  notify: boolean;
}
const key = "focus-buddy-focus-studio-v1";
const defaults: FocusSettings = {
  mode: "classic",
  custom: 20,
  breakMinutes: 5,
  goal: "",
  task: "",
  tasks: [],
  dayGoal: 40,
  weekGoal: 200,
  look: "lavender",
  sound: "off",
  volume: 50,
  chime: true,
  notify: false,
};
function parse(raw: string | null): FocusSettings {
  try {
    const d = JSON.parse(raw ?? "null");
    if (!d) return defaults;
    const n = (x: unknown, min: number, max: number, f: number) =>
      typeof x === "number" && Number.isFinite(x)
        ? Math.min(max, Math.max(min, Math.round(x)))
        : f;
    const plan = planFor(
      d.mode,
      n(d.custom, 1, 180, 20),
      n(d.breakMinutes, 0, 60, 5),
      typeof d.goal === "string" ? d.goal : "",
      typeof d.task === "string" ? d.task : "",
    );
    return {
      mode: plan.mode,
      custom: n(d.custom, 1, 180, 20),
      breakMinutes: plan.breakMinutes,
      goal: plan.goal,
      task: plan.taskId,
      tasks: Array.isArray(d.tasks)
        ? d.tasks
            .filter(
              (t: { id: string; title: string; done: boolean }) =>
                t &&
                typeof t.id === "string" &&
                typeof t.title === "string" &&
                typeof t.done === "boolean",
            )
            .slice(0, 80)
        : [],
      dayGoal: n(d.dayGoal, 1, 480, 40),
      weekGoal: n(d.weekGoal, 1, 3360, 200),
      look:
        typeof d.look === "string" && Object.hasOwn(CLOCK_LOOKS, d.look)
          ? d.look
          : defaults.look,
      sound:
        typeof d.sound === "string" && Object.hasOwn(soundscapes, d.sound)
          ? d.sound
          : "off",
      volume: n(d.volume, 0, 100, defaults.volume),
      chime: typeof d.chime === "boolean" ? d.chime : true,
      notify: d.notify === true,
    };
  } catch {
    return defaults;
  }
}
export function selectedPlan(settings: FocusSettings) {
  const task = settings.tasks.find(
    (item) => item.id === settings.task && !item.done,
  );
  return planFor(
    settings.mode,
    settings.custom,
    settings.breakMinutes,
    settings.goal || task?.title || "",
    task?.id ?? "",
  );
}
// One shared copy for every component in this tab (the dashboard, the clock
// and the app shell all read it), kept in sync with other tabs via storage.
// The parsed value is cached per raw string so external writes still show up.
let cachedRaw: string | null | undefined;
let cached: FocusSettings = defaults;
let memory: FocusSettings | null = null; // used when storage is blocked
const listeners = new Set<() => void>();
function snapshot(): FocusSettings {
  if (memory) return memory;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return cached;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parse(raw);
  }
  return cached;
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const sync = (e: StorageEvent) => {
    if (e.key === key || e.key === null) listener();
  };
  window.addEventListener("storage", sync);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", sync);
  };
}
export function writeFocusSettings(patch: Partial<FocusSettings>) {
  const next = { ...snapshot(), ...patch };
  try {
    localStorage.setItem(key, JSON.stringify(next));
    memory = null;
  } catch {
    /* Giữ tùy chọn trong lần mở này. */
    memory = next;
  }
  for (const listener of listeners) listener();
}
export function readFocusSettings(): FocusSettings {
  return snapshot();
}
export function useFocusSettings() {
  const s = useSyncExternalStore(subscribe, snapshot, () => defaults);
  return [s, writeFocusSettings] as const;
}
