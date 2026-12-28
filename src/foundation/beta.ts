import { cloudConfigured } from "../cloudConfig";
import { useSyncExternalStore } from "react";

/**
 * Features that are not part of the Popcorn Brain research requirements.
 * They stay in the code but are off by default; a student or teacher can turn
 * them on under Settings › "BETA FEATURES, NOT FOR DEPLOYMENT". The choice is
 * kept on this device only, and turning a feature off never deletes its data.
 */
export const BETA_KEY = "focus-buddy-beta-v1";
export const BETA_EVENT = "focus-buddy-beta-changed";

export const BETA_IDS = [
  "gamifiedHome",
  "focusTimer",
  "missions",
  "games",
  "music",
  "companion",
  "world3d",
  "themeStudio",
  "tutorModes",
] as const;
export type BetaId = (typeof BETA_IDS)[number];
export type BetaFlags = Record<BetaId, boolean>;

export type BetaFeature = {
  id: BetaId;
  /** Route served only while the feature is on. */
  route?: string;
  vi: string;
  hintVi: string;
};

export const BETA_FEATURES: readonly BetaFeature[] = [
  {
    id: "gamifiedHome",
    vi: "Trang chủ trò chơi hóa",
    hintVi: "Điểm thưởng, chuỗi ngày, mục tiêu phút học, thói quen, tâm trạng, thử thách hôm nay và bạn đồng hành trên trang chủ.",
  },
  {
    id: "focusTimer",
    route: "/tap-trung",
    vi: "Giờ tập trung tự do",
    hintVi: "Đồng hồ Pomodoro, bấm giờ và âm thanh nền, ngoài phiên 20 phút tập trung vàng.",
  },
  {
    id: "missions",
    route: "/nhiem-vu",
    vi: "Nhiệm vụ học tập",
    hintVi: "Nhiệm vụ và bài luyện hằng ngày có tính điểm.",
  },
  {
    id: "games",
    route: "/tro-choi",
    vi: "Trò chơi tập trung",
    hintVi: "Các trò chơi ngắn rèn chú ý.",
  },
  {
    id: "music",
    route: "/am-nhac",
    vi: "Góc âm nhạc",
    hintVi: "Nhạc nền và danh sách phát cho giờ học.",
  },
  {
    id: "companion",
    route: "/ban-dong-hanh",
    vi: "Xưởng bạn đồng hành",
    hintVi: "Chăm sóc và trang trí người bạn nhỏ.",
  },
  {
    id: "world3d",
    route: "/the-gioi-3d",
    vi: "Phòng học 3D",
    hintVi: "Không gian học tập 3D.",
  },
  {
    id: "themeStudio",
    route: "/giao-dien",
    vi: "Xưởng giao diện",
    hintVi: "Màu sắc, hình nền và bố cục tùy chỉnh. Nút sáng/tối vẫn luôn có.",
  },
  {
    id: "tutorModes",
    vi: "Các chế độ gia sư AI",
    hintVi: "11 chế độ trò chuyện của trợ lý (gia sư, luyện đề, viết…). Khi tắt, Chatbot chỉ giữ việc lập kế hoạch và chia nhỏ nhiệm vụ.",
  },
];

export function noBeta(): BetaFlags {
  return Object.fromEntries(BETA_IDS.map((id) => [id, false])) as BetaFlags;
}

/**
 * On a site with accounts only a teacher has these switches. Behind them are the games and the music
 * page, and in a class somebody finds everything that Settings lets them switch on.
 */
let allowed = !cloudConfigured;
export const betaAllowed = (): boolean => allowed;
export function allowBeta(next: boolean): void {
  if (allowed === next) return;
  allowed = next;
  window.dispatchEvent(new Event(BETA_EVENT));
}

export function readBeta(): BetaFlags {
  const flags = noBeta();
  if (!allowed) return flags;
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(BETA_KEY) ?? "null");
    if (raw && typeof raw === "object")
      for (const id of BETA_IDS) flags[id] = (raw as Record<string, unknown>)[id] === true;
  } catch {
    // Unreadable or blocked storage: every beta feature stays off.
  }
  return flags;
}

export function writeBeta(flags: BetaFlags): boolean {
  const clean = noBeta();
  for (const id of BETA_IDS) clean[id] = flags[id] === true;
  try {
    localStorage.setItem(BETA_KEY, JSON.stringify(clean));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(BETA_EVENT));
  return true;
}

export const setBeta = (id: BetaId, on: boolean) => writeBeta({ ...readBeta(), [id]: on });

/** The beta feature that owns a route, e.g. "/tro-choi/dao-xanh" belongs to "games". */
export function betaForPath(pathname: string): BetaFeature | null {
  return (
    BETA_FEATURES.find(
      (f) => f.route && (pathname === f.route || pathname.startsWith(`${f.route}/`)),
    ) ?? null
  );
}

let cachedRaw: string | null | undefined;
let cached: BetaFlags = noBeta();
const serverFlags = noBeta();
function snapshot(): BetaFlags {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(BETA_KEY);
  } catch {
    return cached;
  }
  if (!allowed) raw = null;
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = readBeta();
  }
  return cached;
}
function subscribe(notify: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === BETA_KEY || e.key === null) notify();
  };
  window.addEventListener(BETA_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(BETA_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}

/** Current beta switches, shared by every component in this tab and kept in sync across tabs. */
export function useBeta(): BetaFlags {
  return useSyncExternalStore(subscribe, snapshot, () => serverFlags);
}

/** The name of the section in Settings, and what the pages behind it are called. */
export const BETA_TITLE = "BETA FEATURES, NOT FOR DEPLOYMENT";
