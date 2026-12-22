import { describe, expect, it } from "vitest";
import { indexTrend, nextStep, surveyRoundNow } from "./nextStep";
import {
  addAssessment,
  addGolden,
  emptyResearch,
  grantConsent,
  setDayRating,
  startJournal,
  SURVEY_VERSION,
  type GoldenRecord,
  type ResearchData,
  type Scores,
  type NewGolden,
} from "./store";

// 15:00 in Vietnam on 20 November 2026.
const NOW = Date.parse("2026-11-20T08:00:00Z");
const TODAY = "2026-11-20";
const scores: Scores = { attention: 2, distraction: 3, reading: 3, persistence: 2, device: 3 };

const withSurvey = (data: ResearchData): ResearchData => ({
  ...data,
  surveys: [
    {
      id: "s1",
      round: "pre",
      date: "2026-11-01",
      createdAt: "2026-11-01T02:00:00Z",
      version: SURVEY_VERSION,
      answers: { awareness: "B", entertainment: "C", focus: "B", measures: "A" } as never,
      quizScore: null,
      chatbotHelpful: null,
    },
  ],
});
const session = (over: Partial<GoldenRecord> = {}): NewGolden => ({
  date: "2026-11-19",
  startedAt: "2026-11-19T10:00:00Z",
  taskId: "read-1",
  taskType: "reading",
  selectedBy: "recommended",
  aiPersonalized: false,
  plannedMinutes: 20,
  focusedMinutes: 20,
  pausedMinutes: 0,
  endedEarly: false,
  completion: "done",
  distractions: 0,
  focusRating: 4,
  feedbackSource: "rules",
  ...over,
});
/** Joined, surveyed, rated once and finished a journal that ended last week. */
const settled = () =>
  startJournal(addAssessment(withSurvey(grantConsent(emptyResearch(), NOW)), scores, NOW - 20 * 86_400_000), "2026-11-01");

describe("next step on the progress page", () => {
  it("follows the study's order: join, survey, index, journal", () => {
    let data = emptyResearch();
    expect(nextStep(data, NOW).id).toBe("join");
    data = grantConsent(data, NOW);
    expect(nextStep(data, NOW)).toMatchObject({ id: "survey", to: "/nghien-cuu#khao-sat" });
    data = withSurvey(data);
    expect(nextStep(data, NOW)).toMatchObject({ id: "assess", to: "/nghien-cuu#bo-chi-so" });
    data = addAssessment(data, scores, NOW);
    expect(nextStep(data, NOW)).toMatchObject({ id: "journal-start", to: "/nghien-cuu#nhat-ky" });
  });

  it("asks for today's journal entry only during the seven days", () => {
    let data = startJournal(settled(), "2026-11-18");
    const step = nextStep(data, NOW);
    expect(step.id).toBe("journal-today");
    expect(step.why).toContain("ngày 3/7");
    data = setDayRating(data, TODAY, 3);
    expect(nextStep(data, NOW).id).toBe("golden");
    // A journal that ended last week no longer asks for entries.
    expect(nextStep(settled(), NOW).id).toBe("golden");
  });

  it("explains the Golden 20 suggestion from the last session", () => {
    const first = nextStep(settled(), NOW);
    expect(first.id).toBe("golden");
    expect(first.why).toContain("chưa có phiên nào");

    const early = addGolden(settled(), session({ endedEarly: true, focusedMinutes: 8, completion: "partial" }));
    expect(nextStep(early, NOW).why).toContain("dừng sau 8 phút");

    const distracted = addGolden(settled(), session({ distractions: 3 }));
    expect(nextStep(distracted, NOW).why).toContain("3 lần xao nhãng");

    const steady = addGolden(addGolden(settled(), session()), session({ startedAt: "2026-11-19T12:00:00Z" }));
    expect(nextStep(steady, NOW).why).toContain("đã làm 2 phiên");
  });

  it("moves to deep reading after today's session, then rests", () => {
    const done = addGolden(settled(), session({ date: TODAY, startedAt: "2026-11-20T03:00:00Z" }));
    expect(nextStep(done, NOW)).toMatchObject({ id: "reading", to: "/popcorn-detox#doc-sau" });
    const read: ResearchData = {
      ...done,
      reading: [
        {
          id: "r1",
          date: "2026-11-17",
          book: "Dế Mèn phiêu lưu ký",
          start: "19:00",
          end: "19:30",
          minutes: 30,
          content: "",
          ideas: "",
          lesson: "",
          shared: false,
          version: "deep-reading-journal-1.0",
        },
      ],
    };
    expect(nextStep(read, NOW).id).toBe("rest");
  });
});

describe("the second round, seven weeks after the first survey", () => {
  // The first survey was on 1 November 2026, so day 49 is 20 December.
  const before = Date.parse("2026-12-19T08:00:00Z");
  const after = Date.parse("2026-12-20T08:00:00Z");

  it("asks for the survey again, then for the criteria again, and not a day early", () => {
    let data = settled();
    expect(nextStep(data, before).id).toBe("golden");
    expect(surveyRoundNow(data, before)).toBe("pre");
    expect(nextStep(data, after)).toMatchObject({ id: "survey-again", to: "/nghien-cuu#khao-sat" });
    expect(surveyRoundNow(data, after)).toBe("post");
    data = { ...data, surveys: [...data.surveys, { ...data.surveys[0], id: "s2", round: "post", date: "2026-12-20" }] };
    expect(nextStep(data, after)).toMatchObject({ id: "assess-again", to: "/nghien-cuu#bo-chi-so" });
    data = addAssessment(data, scores, after);
    expect(nextStep(data, after).id).toBe("golden");
  });
});

describe("index trend", () => {
  it("reports the first and latest self-rated index", () => {
    expect(indexTrend(emptyResearch())).toBeNull();
    let data = addAssessment(grantConsent(emptyResearch(), NOW), scores, NOW - 7 * 86_400_000);
    data = addAssessment(data, { attention: 4, distraction: 4, reading: 4, persistence: 4, device: 4 }, NOW);
    expect(indexTrend(data)).toEqual({ first: 2.6, latest: 4, count: 2 });
  });
});
