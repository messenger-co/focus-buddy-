import { indexSeries } from "./analysis";
import { journalDays, type ResearchData } from "./store";

/**
 * The one next step shown on the progress page. It is picked from what the
 * student has (or has not) recorded, in the order the study runs: join, answer
 * the first survey, set an index baseline, keep the 7-day journal, then a
 * Golden 20 session today, then a deep-reading entry. Tips only restate the
 * intervention's own instructions; nothing here is a finding or a threshold.
 */
export type NextStep = {
  id:
    | "join"
    | "survey"
    | "assess"
    | "journal-start"
    | "journal-today"
    | "golden"
    | "reading"
    | "rest";
  title: [string, string];
  why: [string, string];
  to: string;
  action: [string, string];
};

const vnDay = (ms: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(
    new Date(ms),
  );
const daysBetween = (a: string, b: string) =>
  Math.round(
    (Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86_400_000,
  );

export function nextStep(data: ResearchData, now: number): NextStep {
  const today = vnDay(now);
  if (!data.consent.granted) {
    return {
      id: "join",
      title: ["Tham gia hồ sơ nghiên cứu", "Join the research record"],
      why: [
        "Tiến trình chỉ được ghi khi em tự nguyện tham gia và cha mẹ đã ký Phiếu đồng ý (Phiếu IVd).",
        "Progress is only recorded once you volunteer and a parent has signed the consent form (Phiếu IVd).",
      ],
      to: "/nghien-cuu",
      action: ["Tìm hiểu và tham gia", "Learn more and join"],
    };
  }
  if (!data.surveys.some((s) => s.round === "pre")) {
    return {
      id: "survey",
      title: ["Làm phiếu khảo sát lần 1", "Answer survey round 1"],
      why: [
        "Lần 1 là mốc trước tác động, để cuối đợt em so sánh với lần 2.",
        "Round 1 is the before-intervention baseline you compare with round 2 at the end.",
      ],
      to: "/nghien-cuu#khao-sat",
      action: ["Mở phiếu khảo sát", "Open the survey"],
    };
  }
  if (!data.assessments.length) {
    return {
      id: "assess",
      title: [
        "Tự đánh giá Bộ chỉ số lần đầu",
        "Rate the index for the first time",
      ],
      why: [
        "Năm tiêu chí, mỗi tiêu chí 1–5 điểm. Lần đầu là mốc để em theo dõi tiến bộ của chính mình.",
        "Five criteria, 1–5 each. The first rating is the baseline for your own progress.",
      ],
      to: "/nghien-cuu#bo-chi-so",
      action: ["Tự đánh giá", "Rate yourself"],
    };
  }
  if (!data.journalStart) {
    return {
      id: "journal-start",
      title: [
        "Bắt đầu Nhật ký Dấu chân số 7 ngày",
        "Start the 7-day Digital Footprint journal",
      ],
      why: [
        "Mỗi ngày ghi thời gian dùng thiết bị theo mục đích: học tập, liên lạc, giải trí.",
        "Each day, log device time by purpose: study, contact, entertainment.",
      ],
      to: "/nghien-cuu#nhat-ky",
      action: ["Mở nhật ký", "Open the journal"],
    };
  }
  const days = journalDays(data.journalStart);
  const dayNo = daysBetween(data.journalStart, today) + 1;
  const loggedToday =
    data.usage.some((u) => u.date === today) || Boolean(data.dayRatings[today]);
  if (days.includes(today) && !loggedToday) {
    return {
      id: "journal-today",
      title: ["Ghi nhật ký hôm nay", "Log today in your journal"],
      why: [
        `Hôm nay là ngày ${dayNo}/7 của nhật ký và em chưa ghi.`,
        `Today is day ${dayNo}/7 of your journal and it is still empty.`,
      ],
      to: "/nghien-cuu#nhat-ky",
      action: ["Ghi hôm nay", "Log today"],
    };
  }
  const sessions = [...data.golden].sort(
    (a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt),
  );
  const last = sessions.at(-1);
  if (!sessions.some((g) => g.date === today)) {
    let why: [string, string];
    if (!last) {
      why = [
        "Em chưa có phiên nào. Phiên đầu chỉ cần một nhiệm vụ vừa sức trên giấy và 20 phút không thiết bị.",
        "No sessions yet. The first one only needs a right-sized task on paper and 20 minutes without devices.",
      ];
    } else if (last.endedEarly) {
      why = [
        `Lần trước em dừng sau ${last.focusedMinutes} phút. Lần này thử chọn mức năng lượng thấp hơn để nhiệm vụ vừa sức hơn.`,
        `Last time you stopped after ${last.focusedMinutes} minutes. Try a lower energy level so the task fits better.`,
      ];
    } else if (last.distractions >= 2) {
      why = [
        `Lần trước em ghi ${last.distractions} lần xao nhãng. Trước khi bắt đầu, bật Không làm phiền và để thiết bị ngoài tầm mắt.`,
        `Last time you noted ${last.distractions} distractions. Before you start, turn on Do Not Disturb and put devices out of sight.`,
      ];
    } else {
      why = [
        `Em đã làm ${sessions.length} phiên; hôm nay chưa có phiên nào.`,
        `You have done ${sessions.length} sessions; none yet today.`,
      ];
    }
    return {
      id: "golden",
      title: ["Làm một phiên 20 phút hôm nay", "Do one Golden 20 today"],
      why,
      to: "/tap-trung-vang/nhiem-vu",
      action: ["Bắt đầu 20 phút", "Start 20 minutes"],
    };
  }
  const weekAgo = vnDay(now - 6 * 86_400_000);
  if (!data.reading.some((r) => r.date >= weekAgo)) {
    return {
      id: "reading",
      title: ["Ghi một buổi đọc sâu", "Log a deep-reading session"],
      why: [
        "Hôm nay em đã có phiên 20 phút. Tuần này em chưa ghi Deep Reading Journal nào.",
        "You have done today's session. You have not logged a Deep Reading Journal this week.",
      ],
      to: "/popcorn-detox",
      action: ["Mở Deep Reading Journal", "Open the Deep Reading Journal"],
    };
  }
  return {
    id: "rest",
    title: ["Hôm nay em đã làm đủ", "You are done for today"],
    why: [
      "Em đã có phiên 20 phút hôm nay và đã ghi đọc sâu trong tuần. Hẹn em ngày mai.",
      "You have today's session and a deep-reading entry this week. See you tomorrow.",
    ],
    to: "/tap-trung-vang/nhiem-vu",
    action: ["Xem lại phản hồi", "Review feedback"],
  };
}

/** First and latest self-rated index, or null before any assessment. */
export function indexTrend(
  data: ResearchData,
): { first: number; latest: number; count: number } | null {
  const points = indexSeries(data);
  if (!points.length) return null;
  return {
    first: points[0].index,
    latest: points[points.length - 1].index,
    count: points.length,
  };
}

export const dayInVietnam = vnDay;
