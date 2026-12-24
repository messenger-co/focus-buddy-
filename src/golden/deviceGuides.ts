import { SUBJECTS, type FocusTask, type TaskType } from "./taskBank";

/** What each kind of task trains, in a few words. */
const TASK_AIMS: Record<TaskType, string> = {
  "doc-hieu": "Đọc sâu văn bản",
  "quan-sat": "Quan sát chi tiết",
  "tri-nho": "Ghi nhớ chủ động",
  "tu-duy": "Tư duy & lập luận",
  "hoc-thuat": "Học tập theo tình huống",
};
/** The words on a task's own sheet: the subject it is for, or what it trains. */
export const aimOf = (task: FocusTask) =>
  task.subject && task.subject !== "tinh-huong" ? `Học tập môn ${SUBJECTS[task.subject]}` : TASK_AIMS[task.type];

export type DevicePlatform = "ios" | "android" | "windows" | "macos";

export type DeviceDndGuide = {
  id: DevicePlatform;
  label: string;
  shortLabel: string;
  stepsVi: readonly string[];
  tipVi: string;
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
    tipVi: "Nếu cần nghe chuông báo hết giờ, hãy đặt hẹn giờ bằng đồng hồ ngoài hoặc bật chế độ Im lặng thay vì chặn toàn bộ âm thanh.",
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
    tipVi: "Một số máy Android có thêm Chế độ Tập trung (Digital Wellbeing) giúp tạm ẩn thông báo ứng dụng giải trí.",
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
    tipVi: "Em có thể gập nhẹ màn hình hoặc quay máy sang bên khi đang làm bài trên giấy.",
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
    tipVi: "Nếu dùng chung Apple ID với iPhone, bật Tập trung trên Mac có thể tự đồng bộ sang điện thoại.",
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
