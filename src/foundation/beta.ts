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
  "discussion",
  "journey",
  "world3d",
  "themeStudio",
  "tutorModes",
  "easterEggs",
] as const;
export type BetaId = (typeof BETA_IDS)[number];
export type BetaFlags = Record<BetaId, boolean>;

export type BetaFeature = {
  id: BetaId;
  /** Route served only while the feature is on. */
  route?: string;
  vi: string;
  en: string;
  hintVi: string;
  hintEn: string;
};

export const BETA_FEATURES: readonly BetaFeature[] = [
  {
    id: "gamifiedHome",
    vi: "Trang chủ trò chơi hóa",
    en: "Gamified home page",
    hintVi: "Điểm thưởng, chuỗi ngày, mục tiêu phút học, thói quen, tâm trạng, thử thách hôm nay và bạn đồng hành trên trang chủ.",
    hintEn: "Points, streaks, minute goals, habits, mood, today's spotlight and the companion on the home page.",
  },
  {
    id: "focusTimer",
    route: "/tap-trung",
    vi: "Giờ tập trung tự do",
    en: "Free focus timer",
    hintVi: "Đồng hồ Pomodoro, bấm giờ và âm thanh nền, ngoài phiên 20 phút tập trung vàng.",
    hintEn: "Pomodoro, stopwatch and ambient sound, outside the Golden 20-minute session.",
  },
  {
    id: "missions",
    route: "/nhiem-vu",
    vi: "Nhiệm vụ học tập",
    en: "Study missions",
    hintVi: "Nhiệm vụ và bài luyện hằng ngày có tính điểm.",
    hintEn: "Daily missions and exercises that earn points.",
  },
  {
    id: "games",
    route: "/tro-choi",
    vi: "Trò chơi tập trung",
    en: "Focus games",
    hintVi: "Các trò chơi ngắn rèn chú ý.",
    hintEn: "Short attention games.",
  },
  {
    id: "music",
    route: "/am-nhac",
    vi: "Góc âm nhạc",
    en: "Music corner",
    hintVi: "Nhạc nền và danh sách phát cho giờ học.",
    hintEn: "Background music and playlists for study time.",
  },
  {
    id: "companion",
    route: "/ban-dong-hanh",
    vi: "Xưởng bạn đồng hành",
    en: "Companion studio",
    hintVi: "Chăm sóc và trang trí người bạn nhỏ.",
    hintEn: "Look after and dress up your companion.",
  },
  {
    id: "discussion",
    route: "/thao-luan",
    vi: "Phòng thảo luận",
    en: "Discussion room",
    hintVi: "Diễn đàn trực tuyến có kiểm duyệt; cần tài khoản đám mây.",
    hintEn: "Moderated online forum; needs a cloud account.",
  },
  {
    id: "journey",
    route: "/hanh-trinh",
    vi: "Hành trình của bạn",
    en: "Your journey",
    hintVi: "Thống kê phút học, chuỗi ngày và lịch sử tâm trạng.",
    hintEn: "Study minutes, streaks and mood history.",
  },
  {
    id: "world3d",
    route: "/the-gioi-3d",
    vi: "Phòng học 3D",
    en: "3D study room",
    hintVi: "Không gian học tập 3D.",
    hintEn: "A 3D study space.",
  },
  {
    id: "themeStudio",
    route: "/giao-dien",
    vi: "Xưởng giao diện",
    en: "Theme studio",
    hintVi: "Màu sắc, hình nền và bố cục tùy chỉnh. Nút sáng/tối vẫn luôn có.",
    hintEn: "Custom colours, backgrounds and layout. The light/dark switch is always available.",
  },
  {
    id: "tutorModes",
    vi: "Các chế độ gia sư AI",
    en: "AI tutor modes",
    hintVi: "11 chế độ trò chuyện của trợ lý (gia sư, luyện đề, viết…). Khi tắt, Chatbot chỉ giữ việc lập kế hoạch và chia nhỏ nhiệm vụ.",
    hintEn: "The assistant's 11 chat modes (tutor, practice, writing…). When off, the chatbot only plans and breaks tasks down.",
  },
  {
    id: "easterEggs",
    vi: "Trứng phục sinh",
    en: "Easter eggs",
    hintVi: "Chế độ bí mật và các hiệu ứng ẩn.",
    hintEn: "Secret modes and hidden effects.",
  },
];

export function noBeta(): BetaFlags {
  return Object.fromEntries(BETA_IDS.map((id) => [id, false])) as BetaFlags;
}

export function readBeta(): BetaFlags {
  const flags = noBeta();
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
