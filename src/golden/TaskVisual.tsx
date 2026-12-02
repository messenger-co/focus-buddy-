import type { TaskType } from "./taskBank";

export type TaskIdentity = {
  type: TaskType;
  accent: string;
  tint: string;
  ink: string;
  tagVi: string;
  tagEn: string;
  focusVi: string;
  focusEn: string;
};

export const TASK_IDENTITIES: Record<TaskType, TaskIdentity> = {
  "doc-hieu": {
    type: "doc-hieu",
    accent: "#1f6f54",
    tint: "rgba(31, 111, 84, 0.11)",
    ink: "#134e3a",
    tagVi: "Đọc sâu văn bản",
    tagEn: "Deep reading",
    focusVi: "Giảm đọc lướt, nắm cấu trúc ý chính trên giấy",
    focusEn: "Slow down skimming and map core ideas on paper",
  },
  "quan-sat": {
    type: "quan-sat",
    accent: "#1d5f8a",
    tint: "rgba(29, 95, 138, 0.11)",
    ink: "#154363",
    tagVi: "Quan sát chi tiết",
    tagEn: "Close observation",
    focusVi: "Giữ ánh nhìn bền bỉ vào sự vật, hình ảnh thực tế",
    focusEn: "Sustain attention on real objects, figures and patterns",
  },
  "tri-nho": {
    type: "tri-nho",
    accent: "#6b46a3",
    tint: "rgba(107, 70, 163, 0.11)",
    ink: "#4a2e75",
    tagVi: "Ghi nhớ chủ động",
    tagEn: "Active recall",
    focusVi: "Tự kiểm tra trí nhớ bằng thẻ giấy không phụ thuộc màn hình",
    focusEn: "Retrieve knowledge on paper without screen prompts",
  },
  "tu-duy": {
    type: "tu-duy",
    accent: "#b46914",
    tint: "rgba(180, 105, 20, 0.12)",
    ink: "#7c4509",
    tagVi: "Tư duy & lập luận",
    tagEn: "Structured reasoning",
    focusVi: "Giải từng bước có lý do, kiên trì với bài khó",
    focusEn: "Work step by step and persist through harder problems",
  },
  "hoc-thuat": {
    type: "hoc-thuat",
    accent: "#9f4d20",
    tint: "rgba(159, 77, 32, 0.12)",
    ink: "#6d3110",
    tagVi: "Học thuật · Tình huống",
    tagEn: "Academic scenario",
    focusVi: "Tình huống nghiên cứu có phiếu tiêu chí tự đối chiếu",
    focusEn: "Research-team scenario paired with a self-check rubric",
  },
};

/**
 * Editorial SVG illustration giving each of the 5 task categories a distinct,
 * calm, age-appropriate visual identity (no cartoons, respects light/dark tokens).
 */
export function TaskCategoryIllustration({
  type,
  compact = false,
}: {
  type: TaskType;
  compact?: boolean;
}) {
  const id = TASK_IDENTITIES[type];
  const size = compact ? 44 : 88;
  return (
    <span
      className={`gf-task-art gf-type-${type}${compact ? " compact" : ""}`}
      aria-hidden="true"
      style={{ "--task-accent": id.accent, "--task-tint": id.tint } as React.CSSProperties}
    >
      <svg viewBox="0 0 96 96" width={size} height={size} fill="none">
        <rect x="6" y="6" width="84" height="84" rx="20" fill="var(--task-tint)" />
        {type === "doc-hieu" && (
          <>
            <path
              d="M22 30c0-3 2.5-5 5.5-5H46c2.5 0 4.5 1.5 5 3.5V69c-1-1.5-3-2.5-5.5-2.5H27.5c-3 0-5.5-2-5.5-5V30Z"
              fill="var(--study-card, #fff)"
              stroke="var(--task-accent)"
              strokeWidth="2.4"
            />
            <path
              d="M74 30c0-3-2.5-5-5.5-5H50c-2.5 0-4.5 1.5-5 3.5V69c1-1.5 3-2.5 5.5-2.5h18c3 0 5.5-2 5.5-5V30Z"
              fill="var(--study-card, #fff)"
              stroke="var(--task-accent)"
              strokeWidth="2.4"
            />
            <path d="M29 36h13M29 44h11M29 52h13M54 36h13M54 44h13M54 52h9" stroke="var(--task-accent)" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M62 25v14l3.5-2.6L69 39V25" fill="var(--task-accent)" />
          </>
        )}
        {type === "quan-sat" && (
          <>
            <rect x="20" y="24" width="44" height="44" rx="8" fill="var(--study-card, #fff)" stroke="var(--task-accent)" strokeWidth="2.2" strokeDasharray="4 4" />
            <circle cx="46" cy="46" r="17" fill="var(--study-card, #fff)" stroke="var(--task-accent)" strokeWidth="2.8" />
            <circle cx="46" cy="46" r="7" fill="var(--task-tint)" stroke="var(--task-accent)" strokeWidth="2" />
            <path d="M59 59l14 14" stroke="var(--task-accent)" strokeWidth="4" strokeLinecap="round" />
            <path d="M38 35l4-3M27 57h8" stroke="var(--task-accent)" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          </>
        )}
        {type === "tri-nho" && (
          <>
            <rect x="28" y="20" width="44" height="30" rx="7" fill="var(--task-tint)" stroke="var(--task-accent)" strokeWidth="2" />
            <rect x="22" y="30" width="48" height="32" rx="8" fill="var(--study-card, #fff)" stroke="var(--task-accent)" strokeWidth="2.5" />
            <path d="M31 41h24M31 49h16" stroke="var(--task-accent)" strokeWidth="2.3" strokeLinecap="round" />
            <circle cx="62" cy="49" r="5" fill="var(--task-accent)" />
            <path d="M26 70c8 5 22 6 34 1" stroke="var(--task-accent)" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 4" />
            <path d="M57 67l5 4-4 5" stroke="var(--task-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {type === "tu-duy" && (
          <>
            <circle cx="30" cy="32" r="9" fill="var(--study-card, #fff)" stroke="var(--task-accent)" strokeWidth="2.5" />
            <circle cx="66" cy="32" r="9" fill="var(--study-card, #fff)" stroke="var(--task-accent)" strokeWidth="2.5" />
            <circle cx="48" cy="64" r="11" fill="var(--task-accent)" />
            <path d="M39 32h18M35 40l8 15M61 40l-8 15" stroke="var(--task-accent)" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M44 64l3 3 6-6" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {type === "hoc-thuat" && (
          <>
            <rect x="25" y="20" width="46" height="56" rx="9" fill="var(--study-card, #fff)" stroke="var(--task-accent)" strokeWidth="2.5" />
            <rect x="36" y="15" width="24" height="10" rx="4" fill="var(--task-accent)" />
            <path d="M34 38l3 3 6-6M48 38h14" stroke="var(--task-accent)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M34 51l3 3 6-6M48 51h14" stroke="var(--task-accent)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M34 64h28" stroke="var(--task-accent)" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
          </>
        )}
      </svg>
    </span>
  );
}

export type DevicePlatform = "ios" | "android" | "windows" | "macos";

export type DeviceDndGuide = {
  id: DevicePlatform;
  label: string;
  shortLabel: string;
  stepsVi: readonly string[];
  stepsEn: readonly string[];
  tipVi: string;
  tipEn: string;
};

export const DEVICE_DND_GUIDES: readonly DeviceDndGuide[] = [
  {
    id: "ios",
    label: "iPhone / iPad",
    shortLabel: "iOS",
    stepsVi: [
      "Vuốt từ góc trên bên phải màn hình xuống để mở Trung tâm điều khiển.",
      "Chạm vào Tập trung (Focus) → chọn Không làm phiền.",
      "Úp màn hình xuống bàn hoặc để máy sang bàn khác trong 20 phút.",
    ],
    stepsEn: [
      "Swipe down from the top-right corner to open Control Centre.",
      "Tap Focus → select Do Not Disturb.",
      "Place the screen face down or move the device out of reach for 20 minutes.",
    ],
    tipVi: "Nếu cần nghe chuông báo hết giờ, hãy đặt hẹn giờ bằng đồng hồ ngoài hoặc bật chế độ Im lặng thay vì chặn toàn bộ âm thanh.",
    tipEn: "If you want to hear the time-up chime, use a desk clock or leave alarms allowed.",
  },
  {
    id: "android",
    label: "Android",
    shortLabel: "Android",
    stepsVi: [
      "Vuốt từ cạnh trên màn hình xuống hai lần để mở Cài đặt nhanh.",
      "Chạm biểu tượng Không làm phiền (Do Not Disturb) để bật.",
      "Để điện thoại úp xuống hoặc đặt ngoài tầm mắt trước khi bấm bắt đầu.",
    ],
    stepsEn: [
      "Swipe down twice from the top of the screen to open Quick Settings.",
      "Tap Do Not Disturb (exact wording varies slightly by phone brand).",
      "Put your phone face down or out of sight before pressing start.",
    ],
    tipVi: "Một số máy Android có thêm Chế độ Tập trung (Digital Wellbeing) giúp tạm ẩn thông báo ứng dụng giải trí.",
    tipEn: "Most Android phones also offer Focus Mode in Digital Wellbeing to pause distracting apps.",
  },
  {
    id: "windows",
    label: "Windows",
    shortLabel: "Windows",
    stepsVi: [
      "Nhấn tổ hợp Win + N để mở Trung tâm thông báo ở góc phải dưới.",
      "Bật biểu tượng Không làm phiền (hình chuông gạch chéo) ở góc trên khung thông báo.",
      "Thu nhỏ các thẻ mạng xã hội và đặt vở, bút ngay trước mặt.",
    ],
    stepsEn: [
      "Press Win + N to open the Notification Centre in the bottom-right corner.",
      "Toggle Do not disturb (crossed bell icon) at the top of the panel.",
      "Close social-media tabs and place your notebook and pen in front of you.",
    ],
    tipVi: "Em có thể gập nhẹ màn hình hoặc quay máy sang bên khi đang làm bài trên giấy.",
    tipEn: "You can dim or angle the laptop screen away while working on paper.",
  },
  {
    id: "macos",
    label: "macOS",
    shortLabel: "macOS",
    stepsVi: [
      "Nhấp biểu tượng Trung tâm điều khiển ở góc trên bên phải thanh menu.",
      "Chọn Tập trung (Focus) → Không làm phiền trong 1 giờ hoặc đến khi tắt.",
      "Đặt điện thoại ở xa bàn học và tập trung hoàn toàn trên giấy.",
    ],
    stepsEn: [
      "Click Control Centre in the top-right corner of the menu bar.",
      "Choose Focus → Do Not Disturb.",
      "Keep your phone away from the desk and work strictly on paper.",
    ],
    tipVi: "Nếu dùng chung Apple ID với iPhone, bật Tập trung trên Mac có thể tự đồng bộ sang điện thoại.",
    tipEn: "If Focus sharing is enabled on your Apple ID, turning it on syncs to iPhone too.",
  },
];

/** Best-effort detection of the student's current device for DND instructions. */
export function detectDevicePlatform(userAgent?: string): DevicePlatform {
  const ua =
    userAgent ??
    (typeof navigator !== "undefined" ? navigator.userAgent : "");
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Macintosh|Mac OS X/i.test(ua)) return "macos";
  return "windows";
}
