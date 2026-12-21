import { describe, expect, it } from "vitest";
import { encode } from "uqr";
import {
  addScan,
  classCSV,
  classTotals,
  CLASS_KEY,
  decodeSummary,
  encodeSummary,
  readClass,
  removeScan,
  saveClass,
  summarize,
  SUMMARY_FORMAT,
  summaryLink,
  summaryText,
  type ScannedStudent,
} from "./classSummary";
import { decodePixels } from "./qrScan";
import {
  addAssessment,
  addGolden,
  addReading,
  addUsage,
  emptyResearch,
  finishDetox,
  grantConsent,
  INSTRUMENT_VERSION,
  INTERVENTION_VERSION,
  registerDetox,
  saveSurvey,
  setPledge,
  setScreenTools,
  startJournal,
  SURVEY_VERSION,
  type GoldenRecord,
  type NewGolden,
} from "./store";

const NOW = Date.parse("2026-12-17T09:00:00.000Z");
const golden = (over: Partial<GoldenRecord>): NewGolden => ({
  date: "2026-12-01",
  startedAt: "2026-12-01T08:00:00.000Z",
  taskId: "doc-tom-tat",
  taskType: "doc-hieu",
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

function student() {
  let data = grantConsent(emptyResearch(), NOW - 40 * 86_400_000, { guardianForm: true });
  data = addAssessment(data, { attention: 2, distraction: 2, reading: 3, persistence: 3, device: 2 }, NOW - 30 * 86_400_000);
  data = addAssessment(data, { attention: 4, distraction: 3, reading: 3, persistence: 4, device: 3 }, NOW);
  data = saveSurvey(data, "pre", { answers: { awareness: "B", entertainment: "D", focus: "C", measures: "D" }, quizScore: 6.5, chatbotHelpful: null }, NOW - 30 * 86_400_000);
  data = saveSurvey(data, "post", { answers: { awareness: "D", entertainment: "B", focus: "B", measures: "B" }, quizScore: 9, chatbotHelpful: "yes" }, NOW);
  data = addGolden(data, golden({ date: "2026-12-01", startedAt: "2026-12-01T08:00:00.000Z", distractions: 3, phoneUrges: 2, focusRating: 3 }));
  data = addGolden(data, golden({ date: "2026-12-02", startedAt: "2026-12-02T08:00:00.000Z", focusedMinutes: 12.5, endedEarly: true, completion: "partial", distractions: 1, phoneUrges: 1 }));
  data = addGolden(data, golden({ date: "2026-12-09", startedAt: "2026-12-09T08:00:00.000Z", phoneUrges: 0, focusRating: 5, family: "both-done" }));
  data = startJournal(data, "2026-11-20");
  data = addUsage(data, { date: "2026-11-20", device: "Điện thoại", start: "19:00", end: "19:45", purpose: "entertainment", tasks: "", distractions: "", coping: "", completion: "done" });
  data = addUsage(data, { date: "2026-11-21", device: "Máy tính", start: "20:00", end: "20:30", purpose: "study", tasks: "", distractions: "", coping: "", completion: "done" });
  data = addReading(data, { date: "2026-12-05", book: "Một cuốn sách", start: "20:00", end: "20:40", content: "x", ideas: "y", lesson: "z", shared: true });
  data = registerDetox(data, NOW - 5 * 86_400_000, NOW - 5 * 86_400_000);
  data = finishDetox(data, data.detox[0].id, { result: "done", reasons: [], reflection: "" }, NOW - 3 * 86_400_000);
  data = setPledge(data, true, "semester1", NOW);
  data = setScreenTools(data, ["digitalWellbeing"]);
  return data;
}

/** Draws the code the way the student's screen shows it, then reads it back. */
function readBack(text: string): string | null {
  const { data: rows } = encode(text, { ecc: "M", border: 0 });
  const scale = 4;
  const quiet = 4;
  const side = (rows.length + quiet * 2) * scale;
  const pixels = new Uint8ClampedArray(side * side * 4).fill(255);
  rows.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (!dark) return;
      for (let dy = 0; dy < scale; dy++)
        for (let dx = 0; dx < scale; dx++) {
          const i = (((y + quiet) * scale + dy) * side + (x + quiet) * scale + dx) * 4;
          pixels[i] = pixels[i + 1] = pixels[i + 2] = 0;
        }
    }),
  );
  return decodePixels(pixels, side, side);
}

const memory = () => {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
};

describe("anonymous summary for the QR hand-in", () => {
  it("opens only after consent and the confirmed Phiếu IVd", () => {
    expect(summarize(emptyResearch())).toBeNull();
    expect(summarize(grantConsent(emptyResearch(), NOW))).toBeNull();
    expect(summarize(grantConsent(emptyResearch(), NOW, { guardianForm: true }))).not.toBeNull();
  });

  it("holds counts, sums, scores and answers, but no names or notes", () => {
    const data = student();
    const s = summarize(data)!;
    expect(s.participant).toBe(data.participant);
    expect(s.version).toBe(INTERVENTION_VERSION);
    expect(s.index).toEqual({
      assessments: 2,
      baseline: { attention: 2, distraction: 2, reading: 3, persistence: 3, device: 2 },
      latest: { attention: 4, distraction: 3, reading: 3, persistence: 4, device: 3 },
    });
    expect(s.survey).toEqual({
      pre: { awareness: "B", entertainment: "D", focus: "C", measures: "D" },
      preQuiz: 6.5,
      post: { awareness: "D", entertainment: "B", focus: "B", measures: "B" },
      postQuiz: 9,
      chatbotHelpful: "yes",
    });
    expect(s.golden).toEqual({
      sessions: 3,
      full: 1,
      completed: 2,
      endedEarly: 1,
      focusedMinutes: 52.5,
      distractions: 4,
      ratingSum: 12,
      urgeSessions: 3,
      urges: 3,
      familyBothDone: 1,
    });
    expect(s.weeks).toEqual([
      { sessions: 2, full: 0, distracted: 2, urgeSessions: 2, urges: 3 },
      { sessions: 1, full: 1, distracted: 0, urgeSessions: 1, urges: 0 },
    ]);
    expect(s.journal).toEqual({ days: 2, study: 30, contact: 0, entertainment: 45 });
    expect(s.detox).toEqual({ recorded: 1, done: 1 });
    expect(s.reading).toEqual({ entries: 1, minutes: 40 });
    expect(s.family).toEqual({ pledge: true, rules: false, tools: 1 });

    const text = encodeSummary(s);
    expect(text.startsWith(`${SUMMARY_FORMAT};p=${data.participant};`)).toBe(true);
    expect(text).toMatch(/^[\x20-\x7e]+$/);
    expect(text).not.toMatch(/Điện thoại|Máy tính|cuốn sách|2026-/);
    expect(text.length).toBeLessThan(200);
  });

  it("decodes exactly what was encoded, also through a drawn QR code", () => {
    const s = summarize(student())!;
    const text = encodeSummary(s);
    expect(decodeSummary(text)).toEqual(s);
    expect(readBack(text)).toBe(text);
    const fresh = summarize(grantConsent(emptyResearch(), NOW, { guardianForm: true }))!;
    expect(decodeSummary(encodeSummary(fresh))).toEqual(fresh);
  });

  it("travels as a link that any phone camera opens, and reads back from it", () => {
    const s = summarize(student())!;
    const text = encodeSummary(s);
    const link = summaryLink(text, "https://example.org/focus-buddy-/");
    expect(link).toBe(`https://example.org/focus-buddy-/#/nghien-cuu/gop-ma-qr?m=${text}`);
    expect(readBack(link)).toBe(link);
    expect(summaryText(link)).toBe(text);
    expect(summaryText(` ${text} `)).toBe(text);
    expect(decodeSummary(summaryText(readBack(link)!))).toEqual(s);
    expect(addScan([], link, NOW).outcome).toBe("added");
  });

  it("rejects anything that is not a whole, consistent summary", () => {
    const text = encodeSummary(summarize(student())!);
    const swap = (from: RegExp, to: string) => text.replace(from, to);
    for (const bad of [
      "",
      "https://example.com",
      swap(/^FBS1/, "FBS9"),
      swap(/;f=[^;]*/, ""),
      `${text};f=0,0,0`,
      `${text};x=1`,
      swap(/p=FB-[A-Z2-9]{6}/, "p=Nguyen Van A"),
      swap(/;g=3,/, ";g=4,"),
      swap(/;w=2,0,2,2,3/, ";w=2,3,2,2,3"),
      swap(/,12,3,3,1;w=/, ",16,3,3,1;w="),
      swap(/;s=BDCD,6.5,/, ";s=,6.5,"),
      swap(/;i=2,/, ";i=1,"),
      swap(/;j=2,/, ";j=8,"),
      swap(/;f=1,0,1/, ";f=1,0,9"),
      `${text}${"0".repeat(700)}`,
    ])
      expect(decodeSummary(bad), bad).toBeNull();
  });

  it("names its instrument versions; change SUMMARY_FORMAT with them", () => {
    expect([SUMMARY_FORMAT, INSTRUMENT_VERSION, SURVEY_VERSION]).toEqual([
      "FBS1",
      "popcorn-index-5c-1to5",
      "pb-survey-4q-1.0",
    ]);
  });
});

describe("class totals on the teacher's device", () => {
  const a = encodeSummary(summarize(student())!);
  const other = (() => {
    let data = grantConsent(emptyResearch(), NOW, { guardianForm: true });
    data = addAssessment(data, { attention: 3, distraction: 3, reading: 3, persistence: 3, device: 3 }, NOW - 9 * 86_400_000);
    data = saveSurvey(data, "pre", { answers: { awareness: "A", entertainment: "D", focus: "C", measures: "C" }, quizScore: null, chatbotHelpful: null }, NOW);
    data = addGolden(data, golden({ date: "2026-12-03", startedAt: "2026-12-03T08:00:00.000Z", distractions: 2, phoneUrges: 2, completion: "not", focusRating: 2 }));
    return encodeSummary(summarize(data)!);
  })();

  it("adds, keeps the same code once, replaces a newer one and refuses others", () => {
    let list: ScannedStudent[] = [];
    let r = addScan(list, a, NOW);
    expect(r.outcome).toBe("added");
    if (r.outcome === "invalid") throw new Error();
    list = r.list;
    expect(addScan(list, a, NOW + 1000).outcome).toBe("same");
    const newer = a.replace(/;r=1,40;/, ";r=2,80;");
    r = addScan(list, newer, NOW + 2000);
    expect(r.outcome).toBe("updated");
    if (r.outcome === "invalid") throw new Error();
    expect(r.list).toHaveLength(1);
    expect(r.list[0].summary.reading).toEqual({ entries: 2, minutes: 80 });
    expect(addScan(list, "WIFI:S:lop;;", NOW).outcome).toBe("invalid");
  });

  it("adds sums across students and counts survey answers per round", () => {
    let list: ScannedStudent[] = [];
    for (const text of [a, other]) {
      const r = addScan(list, text, NOW);
      if (r.outcome !== "added") throw new Error(r.outcome);
      list = r.list;
    }
    const t = classTotals(list);
    expect(t.students).toBe(2);
    expect(t.index).toMatchObject({ baselineStudents: 2, pairedStudents: 1, pairedBaselineMean: 2.4, pairedLatestMean: 3.4 });
    expect(t.survey.pre.students).toBe(2);
    expect(t.survey.pre.counts.awareness).toEqual({ A: 1, B: 1, C: 0, D: 0 });
    expect(t.survey.post.counts.focus).toEqual({ A: 0, B: 1, C: 0, D: 0 });
    expect(t.survey.pre).toMatchObject({ quizStudents: 1, quizMean: 6.5 });
    expect(t.survey.helpful).toEqual({ yes: 1, no: 0, unused: 0 });
    // 4 sessions: 52.5 + 20 minutes, 4 + 2 distractions, ratings 12 + 2, urges 3 + 2 over 4 counted sessions.
    expect(t.golden).toMatchObject({
      students: 2,
      sessions: 4,
      full: 1,
      completed: 2,
      completionRate: 50,
      avgFocusedMinutes: 18.1,
      avgDistractions: 1.5,
      avgRating: 3.5,
      urgeSessions: 4,
      avgUrges: 1.3,
      familyBothDone: 1,
    });
    expect(t.weeks.map((w) => [w.week, w.students, w.sessions, w.distractionRate, w.avgUrges])).toEqual([
      [1, 2, 3, 100, 1.7],
      [2, 1, 1, 0, 0],
    ]);
    expect(t.journal).toMatchObject({ students: 1, total: 75, share: { study: 40, contact: 0, entertainment: 60 } });
    expect(t.family).toEqual({ pledge: 1, rules: 0, tools: 1 });

    const csv = classCSV(list).trim().split("\r\n");
    expect(csv).toHaveLength(3);
    expect(csv[0].split(",")[0]).toBe("participant_code");
    expect(csv[1]).toContain('"2,0,2,2,3/1,1,0,1,0"');
    expect(classTotals(removeScan(list, list[0].summary.participant)).students).toBe(1);
  });

  it("keeps the class in this browser and drops rows that do not read back", () => {
    const storage = memory();
    const r = addScan([], a, NOW);
    if (r.outcome === "invalid") throw new Error();
    expect(saveClass(r.list, storage)).toBe(true);
    expect(readClass(storage)).toEqual(r.list);
    const stored = JSON.parse(storage.getItem(CLASS_KEY)!);
    storage.setItem(CLASS_KEY, JSON.stringify([...stored, stored[0], { text: "FBS1;p=x", scannedAt: "2026-12-17" }, null]));
    expect(readClass(storage)).toHaveLength(1);
    storage.setItem(CLASS_KEY, "{oops");
    expect(readClass(storage)).toEqual([]);
  });
});
