import type { PledgePeriod, ScreenTool } from "../research/store";

/* Texts of the two forms in the report (Hình 4 and Hình 5), kept word for word; the rules are in familyText. */
export const FAMILY_PLEDGE: string[] = [
  "Sử dụng thiết bị số đúng mục đích, đúng thời gian.",
  "Ưu tiên học tập, đọc sách và trải nghiệm thực tế.",
  "Cùng nhau thực hiện Quy tắc gia đình số mỗi ngày.",
];
export const STUDENT_PLEDGE: string[] = [
  "Học tập với tinh thần tập trung, chủ động, nghiêm túc.",
  "Không sử dụng điện thoại, mạng xã hội khi học.",
  "Quản lí thời gian hợp lí, đảm bảo học – nghỉ ngơi – vận động.",
  "Duy trì thói quen đọc sách, khám phá tri thức mới.",
  "Tăng cường vận động, tham gia hoạt động tập thể.",
  "Sử dụng thiết bị số đúng mục đích, phục vụ học tập và rèn luyện kỹ năng.",
];
export const PLEDGE_GOALS: string[] = [
  "Tăng khả năng tập trung.",
  "Học hiệu quả, nhớ lâu hơn.",
  "Hình thành thói quen số lành mạnh.",
  "Cân bằng học tập – giải trí – sức khỏe.",
];
export const PLEDGE_PERIOD_LABELS: Record<PledgePeriod, string> = {
  daily: "Hằng ngày",
  semester1: "Trong học kì I",
  schoolYear: "Trong cả năm học 2026 – 2027",
};

/** General descriptions only: menu names differ between phone makers and system versions. */
export const SCREEN_TOOL_INFO: Record<ScreenTool, { name: string; on: string; text: string }> = {
  digitalWellbeing: {
    name: "Digital Wellbeing",
    on: "Có sẵn trên nhiều điện thoại Android",
    text: "Nằm trong Cài đặt của máy. Xem thời gian dùng từng ứng dụng mỗi ngày, đặt hẹn giờ cho ứng dụng và bật chế độ tập trung hoặc chế độ giờ đi ngủ.",
  },
  screenTime: {
    name: "Screen Time",
    on: "Có sẵn trên iPhone và iPad",
    text: "Mục “Thời gian sử dụng” trong Cài đặt. Xem báo cáo thời gian dùng, đặt giới hạn cho ứng dụng và thời gian tạm ngừng.",
  },
  familyLink: {
    name: "Google Family Link",
    on: "Ứng dụng của Google dành cho cha mẹ",
    text: "Xem con dùng thiết bị bao lâu, đặt giới hạn hằng ngày và giờ đi ngủ cho tài khoản Google và thiết bị Android của con.",
  },
  qustodio: {
    name: "Qustodio",
    on: "Ứng dụng của bên thứ ba dành cho cha mẹ",
    text: "Có bản miễn phí và bản trả phí; theo dõi và giới hạn thời gian dùng thiết bị trên nhiều hệ điều hành.",
  },
};
