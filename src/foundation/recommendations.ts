export type RecommendationCategory = "focus" | "practice" | "balance";

export type RecommendationAction =
  | { type: "focus"; minutes: number; goal: string }
  | { type: "route"; to: string }
  | { type: "chat" };

export interface StudyRecommendation {
  id: string;
  category: RecommendationCategory;
  priority: number;
  kicker: string;
  title: string;
  reason: string;
  duration: string;
  actionLabel: string;
  action: RecommendationAction;
}

export interface RecommendationContext {
  todayMinutes: number;
  dayGoal: number;
  weekMinutes: number;
  weekGoal: number;
  weekTrend: "up" | "down" | "flat";
  completedExercises: number;
  totalExercises: number;
  habitsDone: number;
  totalHabits: number;
  mood?: "great" | "okay" | "tired";
  hasActiveSession: boolean;
  hour: number;
}

export function buildStudyRecommendations(
  ctx: RecommendationContext,
): StudyRecommendation[] {
  const remainingToday = Math.max(0, ctx.dayGoal - ctx.todayMinutes);
  const items: StudyRecommendation[] = [];

  if (ctx.hasActiveSession) {
    items.push({
      id: "resume-focus",
      category: "focus",
      priority: 100,
      kicker: "Phiên đang diễn ra",
      title: "Quay lại phiên tập trung đang chạy",
      reason: "Hạn chế chuyển tab giúp giữ mạch tư duy liền mạch và hoàn tất trọn vẹn phiên học.",
      duration: "Đang chạy",
      actionLabel: "Về đồng hồ",
      action: { type: "route", to: "/tap-trung" },
    });
  } else if (ctx.todayMinutes === 0) {
    const startMins = ctx.mood === "tired" ? 15 : 20;
    items.push({
      id: "first-focus-block",
      category: "focus",
      priority: ctx.mood === "tired" ? 86 : 98,
      kicker: "Khởi động nhịp học",
      title: `Mở phiên tập trung ${startMins} phút không xao nhãng`,
      reason:
        ctx.mood === "tired"
          ? "Khung 15 phút vừa đủ nhẹ để bắt đầu mà không tạo áp lực khi bạn đang hơi mệt."
          : "Một khung 20 phút trọn vẹn giúp não thoát khỏi nhịp lướt ngắn và vào trạng thái đọc sâu.",
      duration: `${startMins} phút`,
      actionLabel: `Mở phiên ${startMins} phút`,
      action: {
        type: "focus",
        minutes: startMins,
        goal: "Tập trung học sâu",
      },
    });
  } else if (remainingToday > 0) {
    const sprint = remainingToday <= 15 ? 15 : remainingToday <= 25 ? 20 : 25;
    items.push({
      id: "finish-daily-goal",
      category: "focus",
      priority: 95,
      kicker: "Hoàn tất mục tiêu ngày",
      title: `Còn ${remainingToday} phút để chạm mốc hôm nay`,
      reason: `Bạn đã hoàn thành ${ctx.todayMinutes}/${ctx.dayGoal} phút hôm nay. Thêm một phiên gọn gàng là đạt chỉ tiêu.`,
      duration: `${sprint} phút`,
      actionLabel: `Học tiếp ${sprint} phút`,
      action: {
        type: "focus",
        minutes: sprint,
        goal: "Hoàn tất mục tiêu hôm nay",
      },
    });
  } else {
    items.push({
      id: "goal-met-reset",
      category: "balance",
      priority: 82,
      kicker: "Nghỉ ngơi có chủ đích",
      title: "Đã đạt mục tiêu ngày — giải lao ngắn 5 phút",
      reason: "Một ván rèn phản xạ ngắn giúp mắt và trí nhớ thư giãn mà không bị cuốn vào mạng xã hội.",
      duration: "5 phút",
      actionLabel: "Vào góc trò chơi",
      action: { type: "route", to: "/tro-choi" },
    });
  }

  items.push({
    id: "ambient-audio",
    category: "balance",
    priority: ctx.mood === "tired" ? 96 : ctx.hour >= 20 ? 84 : 74,
    kicker: "Không gian âm thanh",
    title: "Bật âm thanh thư viện để giảm tiếng ồn xung quanh",
    reason:
      ctx.mood === "tired"
        ? "Tiếng mưa dịu hoặc không gian thư viện giúp làm dịu đầu óc trước khi mở sách."
        : "Âm nền ổn định giúp che tiếng ồn đột ngột và giữ nhịp đọc bài đều đặn hơn.",
    duration: "Phát nền",
    actionLabel: "Mở góc âm nhạc",
    action: { type: "route", to: "/am-nhac" },
  });

  if (ctx.completedExercises < ctx.totalExercises) {
    const remainingEx = ctx.totalExercises - ctx.completedExercises;
    items.push({
      id: "active-recall-mission",
      category: "practice",
      priority: ctx.todayMinutes >= 15 ? 92 : 85,
      kicker: "Ôn luyện chủ động",
      title: `Giải 1 bài luyện tập (${remainingEx} bài chưa làm)`,
      reason: "Tự kiểm tra bằng câu hỏi ngắn giúp nhớ kiến thức sâu hơn nhiều so với chỉ đọc lướt lại vở.",
      duration: "5–8 phút",
      actionLabel: "Mở bài luyện tập",
      action: { type: "route", to: "/nhiem-vu" },
    });
  }

  items.push({
    id: "golden-20min-challenge",
    category: "focus",
    priority: ctx.weekTrend === "down" ? 94 : 79,
    kicker: "Thử thách tập trung",
    title:
      ctx.weekTrend === "down"
        ? "Lấy lại nhịp tuần với Thử thách 20 phút vàng"
        : "Tham gia bài tập 20 phút tập trung vàng",
    reason:
      ctx.weekTrend === "down"
        ? `Thời gian tuần này (${ctx.weekMinutes}/${ctx.weekGoal} phút) đang chậm hơn tuần trước. Một phiên thử thách giúp kéo lại nhịp học.`
        : "Kết hợp đọc hiểu, quan sát và phản hồi có hệ thống trong đúng 20 phút không thông báo.",
    duration: "20 phút",
    actionLabel: "Vào thử thách 20p",
    action: { type: "route", to: "/thu-thach" },
  });

  items.push({
    id: "ai-study-outline",
    category: "practice",
    priority: 81,
    kicker: "Hỗ trợ tư duy",
    title: "Nhờ Trợ lý AI tóm tắt dàn ý hoặc gợi ý bài khó",
    reason: "Nhận gợi ý từng bước và dàn ý mạch lạc thay vì tìm kiếm lan man dễ bị phân tâm.",
    duration: "3–5 phút",
    actionLabel: "Mở Trợ lý AI",
    action: { type: "chat" },
  });

  items.push({
    id: "digital-footprint-audit",
    category: "balance",
    priority: ctx.habitsDone < 2 ? 83 : 72,
    kicker: "Chỉ số dấu chân số",
    title: "Tự đánh giá 5 tiêu chí Dấu chân số tuần này",
    reason: "Theo dõi khả năng duy trì chú ý, kiểm soát xao nhãng, đọc sâu và mức độ tự chủ thiết bị.",
    duration: "2 phút",
    actionLabel: "Mở bộ chỉ số",
    action: { type: "route", to: "/hanh-trinh" },
  });

  return items.sort((a, b) => b.priority - a.priority);
}
