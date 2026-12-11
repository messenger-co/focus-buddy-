import type { FocusSession } from "../state";
import { elapsedMs, MINUTE } from "../focus3/model";

export type DayPeriod = "morning" | "afternoon" | "evening" | "late";

export interface TimeContext {
  period: DayPeriod;
  subtitle: string;
  buddyLine: string;
}

const DAY_MS = 86_400_000;
const VN_OFFSET_MS = 7 * 60 * MINUTE;

export function vietnamHour(nowMs: number): number {
  return new Date(nowMs + VN_OFFSET_MS).getUTCHours();
}

export function vietnamDayKey(nowMs: number): string {
  return new Date(nowMs + VN_OFFSET_MS).toISOString().slice(0, 10);
}

export function timeOfDayContext(nowMs: number): TimeContext {
  const hour = vietnamHour(nowMs);
  if (hour >= 5 && hour < 12) {
    return {
          period: "morning",
          subtitle: "Khởi động ngày mới bằng một phiên tập trung gọn gàng trước khi bận rộn.",
          buddyLine: "Sáng nay mình cùng giải quyết việc quan trọng nhất nhé!",
        };
  }
  if (hour >= 12 && hour < 18) {
    return {
          period: "afternoon",
          subtitle: "Giữ nhịp độ đều đặn — từng khối thời gian nhỏ sẽ tạo ra khác biệt lớn.",
          buddyLine: "Buổi chiều giữ nhịp đều là tuyệt nhất, mình ở ngay đây!",
        };
  }
  if (hour >= 18 && hour < 22) {
    return {
          period: "evening",
          subtitle: "Hoàn tất nốt mục tiêu hôm nay rồi nghỉ ngơi thật trọn vẹn.",
          buddyLine: "Còn một chặng nhỏ tối nay thôi, cùng về đích nhé!",
        };
  }
  return {
        period: "late",
        subtitle: "Hoàn thành một phiên ngắn yên tĩnh rồi nhớ nghỉ ngơi sớm giữ sức nhé.",
        buddyLine: "Đêm yên tĩnh lắm, xong phiên ngắn này mình cùng nghỉ nhé.",
      };
}

export interface HeatmapCell {
  day: string;
  shortLabel: string;
  minutes: number;
  checkedIn: boolean;
  intensity: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
}

export interface StudyHeatmap {
  cells: HeatmapCell[];
  activeDays: number;
  totalDays: number;
}

export function studyHeatmap(
  sessions: FocusSession[],
  checkIns: ReadonlyArray<{ day: string }>,
  nowMs: number,
  totalDays = 21,
): StudyHeatmap {
  const minutesByDay = new Map<string, number>();
  for (const s of sessions) {
    if (s.status !== "completed") continue;
    const stamp = Date.parse(s.completed_at ?? s.ends_at);
    if (!Number.isFinite(stamp)) continue;
    const key = vietnamDayKey(stamp);
    minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + elapsedMs(s));
  }
  const checkedDays = new Set(checkIns.map((c) => c.day));
  const todayKey = vietnamDayKey(nowMs);
  const cells: HeatmapCell[] = [];
  let activeDays = 0;

  for (let i = totalDays - 1; i >= 0; i--) {
    const key = vietnamDayKey(nowMs - i * DAY_MS);
    const mins = Math.floor((minutesByDay.get(key) ?? 0) / MINUTE);
    const checkedIn = checkedDays.has(key);
    let intensity: 0 | 1 | 2 | 3 | 4 = 0;
    if (mins >= 60) intensity = 4;
    else if (mins >= 30) intensity = 3;
    else if (mins >= 15) intensity = 2;
    else if (mins > 0 || checkedIn) intensity = 1;
    if (intensity > 0) activeDays++;
    const [, m, d] = key.split("-");
    cells.push({
      day: key,
      shortLabel: `${Number(d)}/${Number(m)}`,
      minutes: mins,
      checkedIn,
      intensity,
      isToday: key === todayKey,
    });
  }

  return { cells, activeDays, totalDays };
}

export interface DailySpotlight {
  id: string;
  title: string;
  summary: string;
  current: number;
  target: number;
  unit: string;
  pct: number;
  completed: boolean;
  actionLabel: string;
  actionType: "focus" | "missions" | "habits" | "mood";
}

function dayHash(dayKey: string): number {
  let h = 0;
  for (let i = 0; i < dayKey.length; i++) {
    h = (h * 31 + dayKey.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function dailySpotlight({
  dayKey,
  todayMinutes,
  dayGoal,
  habitsDone,
  exercisesDone,
  hasMoodToday,
}: {
  dayKey: string;
  todayMinutes: number;
  dayGoal: number;
  habitsDone: number;
  exercisesDone: number;
  hasMoodToday: boolean;
}): DailySpotlight {
  const safeGoal = Math.max(15, dayGoal);
  const pool: Omit<DailySpotlight, "pct" | "completed">[] = [
    {
      id: "sprint-15",
      title: "Bứt phá 15 phút đầu ngày",
      summary: "Hoàn thành 15 phút tập trung trọn vẹn để bật nhịp học tập hôm nay.",
      current: Math.min(15, todayMinutes),
      target: 15,
      unit: "phút",
      actionLabel: "Bắt đầu 15p",
      actionType: "focus",
    },
    {
      id: "self-care-3",
      title: "Chăm sóc bản thân (3 thói quen)",
      summary: "Đánh dấu 3 thói quen tốt hôm nay để giữ năng lượng và cộng thêm điểm XP.",
      current: Math.min(3, habitsDone),
      target: 3,
      unit: "thói quen",
      actionLabel: "Xem thói quen",
      actionType: "habits",
    },
    {
      id: "deep-25",
      title: "Chinh phục 1 phiên Pomodoro 25 phút",
      summary: "Đạt 25 phút tập trung trong hôm nay để vào trạng thái học sâu.",
      current: Math.min(25, todayMinutes),
      target: 25,
      unit: "phút",
      actionLabel: "Học ngay 25p",
      actionType: "focus",
    },
    {
      id: "daily-goal",
      title: "Chạm mốc mục tiêu ngày",
      summary: `Hoàn thành đủ ${safeGoal} phút tập trung để thắp sáng ô hoạt động hôm nay.`,
      current: Math.min(safeGoal, todayMinutes),
      target: safeGoal,
      unit: "phút",
      actionLabel: "Vào giờ học",
      actionType: "focus",
    },
    {
      id: "exercise-spark",
      title: "Luyện trí với bài tập nhanh",
      summary: "Thử sức một câu hỏi tư duy trong Nhiệm vụ học tập để nhận +30 điểm.",
      current: Math.min(1, exercisesDone),
      target: 1,
      unit: "bài",
      actionLabel: "Mở bài tập",
      actionType: "missions",
    },
    {
      id: "mindful-combo",
      title: "Combo lắng nghe & tập trung",
      summary: "Điểm danh cảm xúc hôm nay và hoàn thành tối thiểu 20 phút tập trung.",
      current: (hasMoodToday ? 1 : 0) + (todayMinutes >= 20 ? 1 : 0),
      target: 2,
      unit: "bước",
      actionLabel: hasMoodToday
        ? "Tập trung 20p"
        : "Điểm danh ngay",
      actionType: hasMoodToday ? "focus" : "mood",
    },
  ];

  const chosen = pool[dayHash(dayKey) % pool.length];
  const pct = Math.min(100, Math.round((chosen.current / Math.max(1, chosen.target)) * 100));
  return {
    ...chosen,
    pct,
    completed: chosen.current >= chosen.target,
  };
}

export function firstStepHint({
  todayMinutes,
  dayGoal,
  streak,
  habitsDone,
}: {
  todayMinutes: number;
  dayGoal: number;
  streak: number;
  habitsDone: number;
}): string {
  if (todayMinutes >= dayGoal && dayGoal > 0) {
    return "Bạn đã hoàn thành mục tiêu hôm nay — phong độ rất ấn tượng!";
  }
  if (todayMinutes > 0) {
    const left = Math.max(1, dayGoal - todayMinutes);
    return `Còn ${left} phút nữa là chạm mục tiêu hôm nay${streak > 1 ? ` · chuỗi ${streak} ngày` : ""}.`;
  }
  if (habitsDone > 0) {
    return "Khởi động rất tốt! Thêm 1 phiên 15 phút để thắp sáng ô học hôm nay.";
  }
  return "Chỉ cần 1 phiên 15 phút đầu tiên để thắp sáng chuỗi ngày học.";
}
