import { createContext, useCallback, useSyncExternalStore } from "react";
import { elapsedMs } from "../focus3/model";
import { FOCUS_DURATION_MS, type FocusSession } from "../state";

/*
 * Seven doors are hidden in the pictures of the site. Behind each is a test of one minute that a
 * student does on their own eyes and attention. A keyhole is found by looking around; the key to it
 * is one whole 20-minute session on paper. So what makes a class curious leads away from the screen
 * and back to the desk, and it comes to an end: seven doors, and one more for whoever has them all.
 */
export const DOORS_PATH = "/cua-bi-mat";
export const DOORS_KEY = "focus-buddy-doors-v1";

export type DoorId = "thuyen" | "dong-ho" | "hai-viec" | "mau-chu" | "cua-so" | "diem-mu" | "nhin-lau";
export type Door = {
  id: DoorId;
  /** The page the keyhole is on, and what that page is called. */
  page: string;
  where: string;
  clue: string;
  title: string;
  about: string;
  /** The colour of the leaf is the colour of its page: a clue for whoever notices. */
  leaf: string;
};

export const DOORS: readonly Door[] = [
  {
    id: "thuyen",
    page: "/",
    where: "Trang chủ",
    clue: "Ở Trang chủ, trên gáy một quyển sách.",
    title: "Đếm cho đúng",
    about: "Đếm những đốm vàng trong 20 giây",
    leaf: "#2f66d8",
  },
  {
    id: "dong-ho",
    page: "/tap-trung-vang",
    where: "20 phút tập trung vàng",
    clue: "Ở trang có chiếc đồng hồ 20 phút. Nhìn kỹ mặt trăng.",
    title: "Đồng hồ trong đầu",
    about: "Đoán 15 giây mà không nhìn giờ",
    leaf: "#d99a1c",
  },
  {
    id: "hai-viec",
    page: "/popcorn-detox",
    where: "Popcorn Brain Detox",
    clue: "Ở trang có chiếc vòng 24 giờ, trên tường ngôi nhà nhỏ.",
    title: "Một việc, hai việc",
    about: "Mười lần chạm, hai luật khác nhau",
    leaf: "#12835f",
  },
  {
    id: "mau-chu",
    page: "/thu-thach",
    where: "20 phút thử thách",
    clue: "Ở trang có bộ bài mười một lá, trên lá ngoài cùng.",
    title: "Màu hay chữ",
    about: "Mắt bảo một đằng, miệng nói một nẻo",
    leaf: "#c8621b",
  },
  {
    id: "cua-so",
    page: "/ba-nha-dong-hanh",
    where: "Ba nhà đồng hành",
    clue: "Ở con phố lúc hoàng hôn, trên cửa tòa nhà cuối phố.",
    title: "Cửa sổ nào vừa đổi",
    about: "Tìm một ô đèn trong cả dãy phố",
    leaf: "#b8402a",
  },
  {
    id: "diem-mu",
    page: "/thao-luan",
    where: "Phòng thảo luận",
    clue: "Ở ngôi trường ban đêm, trên mái ngói.",
    title: "Chỗ mắt em không thấy",
    about: "Làm một mặt trăng biến mất",
    leaf: "#4a4fc4",
  },
  {
    id: "nhin-lau",
    page: "/hanh-trinh",
    where: "Tiến trình của em",
    clue: "Ở trang có dòng sông thả đèn, lẫn giữa những ánh đèn trên bờ.",
    title: "Nhìn thật lâu",
    about: "Đứng yên mắt trong 20 giây",
    leaf: "#6a45b8",
  },
];
export const doorOf = (id: string | undefined): Door | undefined => DOORS.find((door) => door.id === id);

type Saved = {
  /** When a keyhole was found, a door opened, and what came out behind it, by door. */
  seen: Partial<Record<DoorId, string>>;
  open: Partial<Record<DoorId, string>>;
  marks: Partial<Record<DoorId, string>>;
};
const EMPTY: Saved = { seen: {}, open: {}, marks: {} };
const CHANGED = "focus-buddy-doors-change";

function parse(raw: string | null): Saved {
  try {
    const data = JSON.parse(raw ?? "null") as Partial<Saved> | null;
    const texts = (part: unknown) =>
      Object.fromEntries(DOORS.flatMap(({ id }) => {
        const value = (part as Record<string, unknown> | undefined)?.[id];
        return typeof value === "string" ? [[id, value.slice(0, 200)]] : [];
      }));
    return data && typeof data === "object" ? { seen: texts(data.seen), open: texts(data.open), marks: texts(data.marks) } : EMPTY;
  } catch {
    return EMPTY;
  }
}
let keptRaw: string | null = null;
let kept = EMPTY;
/** For a browser that saves nothing: the doors then stay open until the page is closed. */
let unsaved: string | null = null;
function read(): Saved {
  let raw = unsaved;
  try {
    raw = localStorage.getItem(DOORS_KEY) ?? unsaved;
  } catch {
    // The page keeps its own copy.
  }
  if (raw !== keptRaw) {
    keptRaw = raw;
    kept = parse(raw);
  }
  return kept;
}
function write(change: (old: Saved) => Saved): void {
  const next = JSON.stringify(change(read()));
  try {
    localStorage.setItem(DOORS_KEY, next);
    unsaved = null;
  } catch {
    unsaved = next;
  }
  window.dispatchEvent(new Event(CHANGED));
}
function listen(tell: () => void) {
  window.addEventListener(CHANGED, tell);
  window.addEventListener("storage", tell);
  return () => {
    window.removeEventListener(CHANGED, tell);
    window.removeEventListener("storage", tell);
  };
}

const stamp = () => new Date().toISOString();
export const findDoor = (id: DoorId): void => write((old) => (old.seen[id] ? old : { ...old, seen: { ...old.seen, [id]: stamp() } }));
export const keepMark = (id: DoorId, mark: string): void => write((old) => ({ ...old, marks: { ...old.marks, [id]: mark } }));

/** Sessions that ran for all of their 20 minutes, with the clock or without it: when each of them ended, oldest first. */
export const wholeEnds = (sessions: readonly FocusSession[]): number[] =>
  sessions
    .filter((s) => s.status === "completed" && elapsedMs(s) >= FOCUS_DURATION_MS - 1000)
    .map((s) => Date.parse(s.completed_at ?? s.ends_at))
    .sort((a, b) => a - b);
export const wholeSessions = (sessions: readonly FocusSession[]): number => wholeEnds(sessions).length;
/** How many whole sessions the reader has behind them. */
export const SessionsContext = createContext(0);

export type Hall = {
  seen: (id: DoorId) => boolean;
  open: (id: DoorId) => boolean;
  mark: (id: DoorId) => string | undefined;
  opened: number;
  /** Keys in hand. The first one is a present, so that everybody gets to see what is behind a door. */
  keys: number;
  /** The first door whose keyhole is still to be found. */
  next: Door | undefined;
  all: boolean;
  unlock: (id: DoorId) => boolean;
};

/** `free`: a teacher, who looks behind every door without a key. */
export function hallOf(saved: Saved, sessions: number, free: boolean): Omit<Hall, "unlock"> {
  const opened = Object.keys(saved.open).length;
  return {
    seen: (id) => free || Boolean(saved.seen[id] ?? saved.open[id]),
    open: (id) => free || Boolean(saved.open[id]),
    mark: (id) => saved.marks[id],
    opened: free ? DOORS.length : opened,
    keys: Math.max(0, 1 + sessions - opened),
    next: DOORS.find(({ id }) => !saved.seen[id] && !saved.open[id]),
    all: free || opened === DOORS.length,
  };
}

export function useHall(sessions: number, free: boolean): Hall {
  const saved = useSyncExternalStore(listen, read, () => EMPTY);
  const hall = hallOf(saved, sessions, free);
  const unlock = useCallback(
    (id: DoorId) => {
      const now = hallOf(read(), sessions, free);
      if (now.open(id)) return true;
      if (now.keys < 1) return false;
      write((old) => ({ ...old, seen: { ...old.seen, [id]: old.seen[id] ?? stamp() }, open: { ...old.open, [id]: stamp() } }));
      return true;
    },
    [sessions, free],
  );
  return { ...hall, unlock };
}
