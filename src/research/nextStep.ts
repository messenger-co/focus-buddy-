import { journalDays, type ResearchData, type SurveyRound } from "./store";

/**
 * The one next step shown on the progress page. It is picked from what the
 * student has (or has not) recorded, in the order the study runs: join, answer
 * the first survey, set an index baseline, keep the 7-day journal, then a
 * Golden 20 session today, then a deep-reading entry. Seven weeks after the
 * first survey it asks for the second one and a second self-rating. Tips only
 * restate the intervention's own instructions; nothing here is a finding or a
 * threshold.
 */
export type NextStep = {
  id:
    | "join"
    | "survey"
    | "assess"
    | "journal-start"
    | "journal-today"
    | "survey-again"
    | "assess-again"
    | "golden"
    | "reading"
    | "rest";
  title: string;
  why: string;
  to: string;
  action: string;
};

/** The study lasts seven weeks from the first survey. */
const STUDY_DAYS = 49;

const vnDay = (ms: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(
    new Date(ms),
  );
export const daysBetween = (a: string, b: string) =>
  Math.round(
    (Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86_400_000,
  );

/** How many days ago the first survey was, while it is too early for the second: the same questions a few days later say nothing about seven weeks. */
export function daysTooEarly(data: ResearchData, now: number): number | null {
  const pre = data.surveys.find((s) => s.round === "pre");
  if (!pre || data.surveys.some((s) => s.round === "post")) return null;
  const days = daysBetween(pre.date, vnDay(now));
  return days < STUDY_DAYS - 7 ? days : null;
}

/** The survey round to open: the second one once it is saved, or once seven weeks have passed since the first. */
export function surveyRoundNow(data: ResearchData, now: number): SurveyRound {
  const pre = data.surveys.find((s) => s.round === "pre");
  if (!pre) return "pre";
  const again = data.surveys.some((s) => s.round === "post") || daysBetween(pre.date, vnDay(now)) >= STUDY_DAYS;
  return again ? "post" : "pre";
}

export function nextStep(data: ResearchData, now: number): NextStep {
  const today = vnDay(now);
  if (!data.consent.granted) {
    return {
      id: "join",
      title: "Tham gia hồ sơ nghiên cứu",
      why: "Hồ sơ cho em thấy mình thay đổi ra sao qua 7 tuần. Em tự nguyện tham gia, cha mẹ ký Phiếu đồng ý (Phiếu IVd).",
      to: "/nghien-cuu",
      action: "Tìm hiểu và tham gia",
    };
  }
  const pre = data.surveys.find((s) => s.round === "pre");
  if (!pre) {
    return {
      id: "survey",
      title: "Làm phiếu khảo sát lần 1",
      why: "Bốn câu hỏi ngắn. Cuối đợt em trả lời lại để thấy mình đã thay đổi ra sao.",
      to: "/nghien-cuu#khao-sat",
      action: "Mở phiếu khảo sát",
    };
  }
  if (!data.assessments.length) {
    return {
      id: "assess",
      title: "Tự chấm 5 tiêu chí lần đầu",
      why: "Mỗi tiêu chí từ 1 đến 5 sao. Lần đầu là mốc để sau này em so với chính mình.",
      to: "/nghien-cuu#bo-chi-so",
      action: "Bắt đầu chấm",
    };
  }
  if (!data.journalStart) {
    return {
      id: "journal-start",
      title: "Ghi nhật ký Dấu chân số 7 ngày",
      why: "Mỗi lần dùng máy, em ghi một dòng: dùng gì, bao lâu, để làm gì.",
      to: "/nghien-cuu#nhat-ky",
      action: "Mở nhật ký",
    };
  }
  const days = journalDays(data.journalStart);
  const dayNo = daysBetween(data.journalStart, today) + 1;
  const loggedToday =
    data.usage.some((u) => u.date === today) || Boolean(data.dayRatings[today]);
  if (days.includes(today) && !loggedToday) {
    return {
      id: "journal-today",
      title: "Ghi nhật ký hôm nay",
      why: `Hôm nay là ngày ${dayNo}/7 của nhật ký và em chưa ghi.`,
      to: "/nghien-cuu#nhat-ky",
      action: "Ghi hôm nay",
    };
  }
  if (daysBetween(pre.date, today) >= STUDY_DAYS) {
    if (!data.surveys.some((s) => s.round === "post")) {
      return {
        id: "survey-again",
        title: "Làm phiếu khảo sát lần 2",
        why: "Đã 7 tuần kể từ lần 1. Vẫn bốn câu hỏi ấy, để em so với chính mình.",
        to: "/nghien-cuu#khao-sat",
        action: "Mở phiếu khảo sát",
      };
    }
    if (daysBetween(pre.date, data.assessments.at(-1)!.date) < STUDY_DAYS) {
      return {
        id: "assess-again",
        title: "Tự chấm 5 tiêu chí lần nữa",
        why: "Đã 7 tuần rồi. Em chấm lại để so với lần đầu.",
        to: "/nghien-cuu#bo-chi-so",
        action: "Bắt đầu chấm",
      };
    }
  }
  const sessions = [...data.golden].sort(
    (a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt),
  );
  const last = sessions.at(-1);
  if (!sessions.some((g) => g.date === today)) {
    let why: string;
    if (!last) {
      why = "Em chưa có phiên nào. Phiên đầu chỉ cần một nhiệm vụ vừa sức trên giấy và 20 phút không thiết bị.";
    } else if (last.endedEarly) {
      why = `Lần trước em dừng sau ${last.focusedMinutes} phút. Lần này thử chọn mức năng lượng thấp hơn để nhiệm vụ vừa sức hơn.`;
    } else if (last.distractions >= 2) {
      why = `Lần trước em ghi ${last.distractions} lần xao nhãng. Trước khi bắt đầu, bật Không làm phiền và để thiết bị ngoài tầm mắt.`;
    } else {
      why = `Em đã làm ${sessions.length} phiên; hôm nay chưa có phiên nào.`;
    }
    return {
      id: "golden",
      title: "Làm một phiên 20 phút hôm nay",
      why,
      to: "/tap-trung-vang/nhiem-vu",
      action: "Bắt đầu 20 phút",
    };
  }
  const weekAgo = vnDay(now - 6 * 86_400_000);
  if (!data.reading.some((r) => r.date >= weekAgo)) {
    return {
      id: "reading",
      title: "Ghi một buổi đọc sâu",
      why: "Hôm nay em đã có phiên 20 phút. Tuần này em chưa ghi buổi đọc sâu nào.",
      to: "/popcorn-detox#doc-sau",
      action: "Ghi buổi đọc",
    };
  }
  return {
    id: "rest",
    title: "Hôm nay em đã làm đủ",
    why: "Em đã có phiên 20 phút hôm nay và đã ghi đọc sâu trong tuần. Hẹn em ngày mai.",
    to: "/tap-trung-vang/nhiem-vu",
    action: "Xem lại phản hồi",
  };
}

export const dayInVietnam = vnDay;
