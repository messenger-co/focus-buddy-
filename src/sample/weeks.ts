import { SUPPORT_IDS, supportsFor } from "../golden/supports";
import { findTask } from "../golden/taskBank";
import {
  addAssessment,
  addDetoxNote,
  addGolden,
  addReading,
  addUsage,
  CRITERION_IDS,
  emptyResearch,
  finishDetox,
  grantConsent,
  registerDetox,
  saveSurvey,
  setDayRating,
  setFamilyRules,
  setPledge,
  setScreenTime,
  setScreenTools,
  startJournal,
  type Completion,
  type ResearchData,
  type Scores,
  type SurveyAnswer,
} from "../research/store";
import { vietnamDay } from "../state";
import { dice, type Dice } from "./dice";
import { SAMPLE_CODE } from "./role";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
export const STUDY_DAYS = 49;
/** The day's tasks a made-up student has done, with what they train spread about. */
export const TASKS = [
  "doc-y-chinh", "quan-sat-am-thanh", "nho-goi-lai", "tu-duy-3-bai", "doc-bang-so-lieu", "nho-tu-vung", "van-ba-lan-sua", "toan-loi-van",
  "doc-dat-ten-doan", "quan-sat-doan-roi-do", "tu-duy-nguyen-nhan", "anh-nhat-ky", "doc-moi-trang-mot-cau", "nho-duong-den-truong",
  "khtn-giot-nuoc", "tu-duy-mot-tuan", "doc-khung-xuong", "quan-sat-ba-chiec-la", "nho-truc-thoi-gian", "toan-hai-cach",
];

/** What changes over seven weeks, as shares from the first day to the last. */
export type Course = {
  /** Sessions in a week. */
  pace: number;
  /** Stars out of five at the start and at the end. */
  from: number;
  to: number;
  /** Distractions in a session at the start and at the end. */
  slips: [number, number];
  seed: number;
};
const between = (from: number, to: number, share: number) => from + (to - from) * share;
/** A whole number near `value`, at most `off` away from it. */
const near = (value: number, luck: Dice, low: number, high: number, off = 0.7) => Math.min(high, Math.max(low, Math.round(value + (luck.next() * 2 - 1) * off)));
const stars = (value: number, luck: Dice): Scores => Object.fromEntries(CRITERION_IDS.map((id) => [id, near(value, luck, 1, 5)])) as Scores;

/** Seven weeks of one made-up student, built by the same functions that keep a real one's record. */
export function sevenWeeks(now: number, code: string, course: Course): ResearchData {
  const luck = dice(course.seed);
  const answer = (from: string) => luck.pick([...from]) as SurveyAnswer;
  const first = now - (STUDY_DAYS - 1) * DAY;
  /** A clock time in Vietnam on the day `day` of the study. */
  const at = (day: number, hour: number, minute = 0) => Date.parse(`${vietnamDay(first + day * DAY)}T00:00:00+07:00`) + (hour * 60 + minute) * MINUTE;
  let data = grantConsent({ ...emptyResearch(), participant: `${SAMPLE_CODE}${code}` }, at(0, 17), { guardianForm: true });
  data = saveSurvey(data, "pre", { answers: { awareness: answer("AB"), entertainment: answer("CCD"), focus: answer("CCD"), measures: answer("CD") }, quizScore: near(4, luck, 2, 6), chatbotHelpful: null }, at(0, 17, 10));
  data = addAssessment(data, stars(course.from, luck), at(0, 17, 20));

  // Seven days of the digital footprint, in the first week.
  data = startJournal(data, vietnamDay(at(1, 12)));
  for (let day = 1; day <= 7; day++) {
    const date = vietnamDay(at(day, 12));
    const late = luck.int(0, 3) * 10;
    data = addUsage(data, { date, device: "Điện thoại, video ngắn", start: "20:00", end: `21:${String(late + 10).padStart(2, "0")}`, purpose: "entertainment", tasks: "Xem video", distractions: "Cứ hết một video lại có video khác", coping: day > 4 ? "Để máy ở phòng khách" : "", completion: "partial" });
    if (luck.chance(0.6)) data = addUsage(data, { date, device: "Máy tính", start: "19:00", end: "19:35", purpose: "study", tasks: "Tìm tài liệu Địa lí", distractions: "", coping: "", completion: "done" });
    if (luck.chance(0.5)) data = addUsage(data, { date, device: "Điện thoại, nhắn tin", start: "12:10", end: "12:30", purpose: "contact", tasks: "Hỏi bài nhóm", distractions: "", coping: "", completion: "done" });
    data = setDayRating(data, date, near(between(2, 4, day / 7), luck, 1, 5));
    data = setScreenTime(data, date, Math.round(between(230, 165, day / 7) + luck.int(-15, 15)));
  }

  // The sessions: evenings, now and then a day without one.
  const wanted = Math.round(course.pace * 7);
  for (let i = 0; i < wanted; i++) {
    const day = Math.min(STUDY_DAYS - 1, 2 + Math.floor((i * (STUDY_DAYS - 2)) / wanted));
    const share = day / (STUDY_DAYS - 1);
    const started = at(day, 19, luck.int(0, 50));
    if (started > now - 40 * MINUTE) continue;
    const task = findTask(TASKS[(i + course.seed) % TASKS.length])!;
    const short = luck.chance(between(0.3, 0.04, share));
    const minutes = short ? luck.int(9, 17) : 20;
    const slips = near(between(...course.slips, share), luck, 0, 12, 1.9);
    const week = Math.floor(day / 7) + 1;
    const completion: Completion = short ? "partial" : luck.chance(0.85) ? "done" : "partial";
    data = addGolden(data, {
      date: vietnamDay(started),
      startedAt: new Date(started).toISOString(),
      taskId: task.id,
      taskType: task.type,
      selectedBy: luck.chance(0.7) ? "recommended" : "student",
      aiPersonalized: false,
      plannedMinutes: 20,
      focusedMinutes: minutes,
      pausedMinutes: 0,
      endedEarly: short,
      feltMinutes: Math.max(5, Math.round(minutes + between(11, 1, share) + luck.int(-2, 2))),
      completion,
      distractions: slips,
      phoneUrges: Math.min(slips, near(between(course.slips[0] * 0.7, 0.3, share), luck, 0, 12)),
      focusRating: near(between(2.2, 4.4, share), luck, 1, 5),
      feedbackSource: "rules",
      supportWeek: week,
      supportsOn: SUPPORT_IDS.filter((id) => supportsFor(week)[id]),
      family: luck.chance(0.15) ? "both-done" : null,
    });
  }

  data = addAssessment(data, stars(between(course.from, course.to, 0.55), luck), at(26, 18));
  const books = ["Dế Mèn phiêu lưu ký", "Đất rừng phương Nam", "Hoàng tử bé"];
  for (const [i, day] of [6, 13, 20, 28, 35, 42].entries())
    if (luck.chance(0.8))
      data = addReading(data, { date: vietnamDay(at(day, 12)), book: books[Math.floor(i / 2)], start: "20:30", end: i > 2 ? "21:00" : "20:52", content: "Đọc tiếp hai chương.", ideas: "Nhân vật chính đã khác lúc đầu truyện.", lesson: "Đọc chậm thì nhớ được nhiều chi tiết hơn.", shared: i % 2 === 0 });
  const detox = (day: number, done: boolean) => {
    data = registerDetox(data, at(day, 7), at(day, 6, 50));
    const id = data.detox.at(-1)!.id;
    data = addDetoxNote(data, id, "Rủ em đi đá cầu, không nhớ tới điện thoại.", at(day, 16));
    data = finishDetox(data, id, { result: done ? "done" : "not", reasons: done ? [] : ["notifications"], reflection: done ? "Buổi tối dài hơn em tưởng." : "Nhóm lớp nhắn liên tục nên em mở máy lúc 20 giờ." }, at(day + 1, 7, 30));
  };
  detox(10, false);
  detox(31, true);
  data = setFamilyRules(setPledge(setScreenTools(data, ["digitalWellbeing"]), true, "semester1", at(8, 20)), true, at(8, 20));

  data = addAssessment(data, stars(course.to, luck), at(STUDY_DAYS - 2, 18));
  return saveSurvey(data, "post", { answers: { awareness: answer("CDD"), entertainment: answer("AAB"), focus: answer("ABB"), measures: answer("AB") }, quizScore: near(8, luck, 6, 10), chatbotHelpful: luck.chance(0.8) ? "yes" : "unused" }, at(STUDY_DAYS - 2, 18, 10));
}
