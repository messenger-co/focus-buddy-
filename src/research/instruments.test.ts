import { beforeEach, describe, expect, it } from "vitest";
import { goldenWeekly, journalVsTool, readingStats } from "./analysis";
import {
  addDetoxNote,
  addGolden,
  addReading,
  addUsage,
  cancelDetox,
  confirmGuardianForm,
  detoxEnd,
  detoxStatus,
  emptyResearch,
  exportResearchCSV,
  exportResearchJSON,
  finishDetox,
  grantConsent,
  openDetox,
  readResearch,
  registerDetox,
  RESEARCH_KEY,
  saveSurvey,
  setFamilyRules,
  setPledge,
  setScreenTime,
  setScreenTools,
  startJournal,
  SURVEY_ITEMS,
  writeResearch,
  type GoldenRecord,
  type ResearchData,
} from "./store";

const T0 = Date.parse("2026-12-01T01:00:00Z"); // 08:00 in Vietnam
const HOUR = 3_600_000;
const joined = (): ResearchData => grantConsent(emptyResearch(), T0, { guardianForm: true });
const answers = { awareness: "B", entertainment: "C", focus: "C", measures: "D" } as const;
const csvRows = (data: ResearchData) => {
  const [head, ...rows] = exportResearchCSV(data).replace(/^﻿/, "").trim().split("\r\n");
  const columns = head.split(",");
  return rows.map((row) => {
    const cells = row.match(/("([^"]|"")*"|[^,]*)(,|$)/g)!.map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"'));
    return Object.fromEntries(columns.map((c, i) => [c, cells[i]]));
  });
};

beforeEach(() => localStorage.clear());

describe("consent with the parent form (Phiếu IVd)", () => {
  it("records when the signed parent form was confirmed", () => {
    const data = joined();
    expect(data.consent).toEqual({
      granted: true,
      at: "2026-12-01T01:00:00.000Z",
      guardianFormAt: "2026-12-01T01:00:00.000Z",
    });
    const later = confirmGuardianForm(grantConsent(emptyResearch(), T0), T0 + HOUR);
    expect(later.consent.guardianFormAt).toBe("2026-12-01T02:00:00.000Z");
    expect(() => confirmGuardianForm(emptyResearch())).toThrow();
  });
});

describe("pre/post survey", () => {
  it("keeps the report's four items with options A–D", () => {
    expect(SURVEY_ITEMS.map((q) => q.id)).toEqual(["awareness", "entertainment", "focus", "measures"]);
    for (const q of SURVEY_ITEMS) expect(q.options).toHaveLength(4);
    expect(SURVEY_ITEMS[1].options[3][0]).toBe("Từ 3 giờ trở lên");
  });

  it("needs all four answers, keeps one record per round and the chatbot item only after", () => {
    expect(() => saveSurvey(emptyResearch(), "pre", { answers, quizScore: null, chatbotHelpful: null })).toThrow();
    let data = joined();
    expect(() =>
      saveSurvey(data, "pre", { answers: { awareness: "A" }, quizScore: null, chatbotHelpful: null }),
    ).toThrow(/4 câu/);
    expect(() => saveSurvey(data, "pre", { answers, quizScore: 10.5, chatbotHelpful: null })).toThrow(/0 đến 10/);
    data = saveSurvey(data, "pre", { answers, quizScore: 4.625, chatbotHelpful: "yes" }, T0);
    expect(data.surveys[0]).toMatchObject({ round: "pre", quizScore: 4.63, chatbotHelpful: null, date: "2026-12-01" });
    data = saveSurvey(data, "post", { answers: { ...answers, focus: "A" }, quizScore: 8.75, chatbotHelpful: "yes" }, T0 + 50 * 24 * HOUR);
    data = saveSurvey(data, "pre", { answers: { ...answers, awareness: "C" }, quizScore: 5, chatbotHelpful: null }, T0 + HOUR);
    expect(data.surveys.map((s) => [s.round, s.answers.awareness, s.quizScore, s.chatbotHelpful])).toEqual([
      ["pre", "C", 5, null],
      ["post", "B", 8.75, "yes"],
    ]);
    // Survives a reload, and a broken stored round is dropped.
    writeResearch(data);
    expect(readResearch().surveys).toHaveLength(2);
    const raw = JSON.parse(localStorage.getItem(RESEARCH_KEY)!);
    raw.surveys[1].answers.focus = "E";
    localStorage.setItem(RESEARCH_KEY, JSON.stringify(raw));
    expect(readResearch().surveys.map((s) => s.round)).toEqual(["pre"]);
  });
});

describe("24-hour challenge", () => {
  it("moves from upcoming to active to ended and only allows one open challenge", () => {
    let data = joined();
    expect(() => registerDetox(data, T0 - HOUR, T0)).toThrow(/14 ngày/);
    expect(() => registerDetox(data, T0 + 15 * 24 * HOUR, T0)).toThrow(/14 ngày/);
    data = registerDetox(data, T0 + 2 * HOUR, T0);
    const c = openDetox(data)!;
    expect(detoxEnd(c) - Date.parse(c.startAt)).toBe(24 * HOUR);
    expect(detoxStatus(c, T0)).toBe("upcoming");
    expect(detoxStatus(c, T0 + 3 * HOUR)).toBe("active");
    expect(detoxStatus(c, T0 + 27 * HOUR)).toBe("ended");
    expect(() => registerDetox(data, T0, T0)).toThrow(/chưa ghi kết quả/);
    expect(cancelDetox(data, c.id).detox).toHaveLength(0);
  });

  it("keeps a short experience journal and only records a full completion after 24 hours", () => {
    let data = registerDetox(joined(), T0, T0);
    const id = data.detox[0].id;
    expect(() => addDetoxNote(data, id, "   ")).toThrow();
    data = addDetoxNote(data, id, "Đọc truyện với em gái, gọi 0912 345 678", T0 + HOUR);
    expect(() => finishDetox(data, id, { result: "done", reasons: [], reflection: "" }, T0 + 10 * HOUR)).toThrow(/24 giờ/);
    const early = finishDetox(
      data,
      id,
      { result: "not", reasons: ["notifications", "homework", "notifications"], reflection: "Quên tắt thông báo" },
      T0 + 10 * HOUR,
    );
    expect(early.detox[0].outcome).toMatchObject({ result: "not", reasons: ["homework", "notifications"] });
    data = finishDetox(data, id, { result: "done", reasons: ["homework"], reflection: "Nhẹ đầu hơn" }, T0 + 25 * HOUR);
    expect(data.detox[0].outcome).toMatchObject({ result: "done", reasons: [] });
    expect(() => addDetoxNote(data, id, "thêm")).toThrow(/đã ghi kết quả/);
    expect(cancelDetox(data, id).detox).toHaveLength(1);

    const rows = csvRows(data);
    const challenge = rows.find((r) => r.record_type === "detox_24h")!;
    expect(challenge).toMatchObject({ detox_result: "done", detox_start_at: "2026-12-01T01:00:00.000Z", detox_end_at: "2026-12-02T01:00:00.000Z" });
    const note = rows.find((r) => r.record_type === "detox_note")!;
    expect(note.note_text).not.toContain("0912");
  });
});

describe("Deep Reading Journal", () => {
  it("validates entries and summarises the 20–30 minute target", () => {
    let data = joined();
    const entry = { date: "2026-12-02", book: "Dế Mèn phiêu lưu ký", start: "15:00", end: "15:25", content: "", ideas: "", lesson: "", shared: true };
    expect(() => addReading(data, { ...entry, book: " " })).toThrow(/tên cuốn sách/);
    expect(() => addReading(data, { ...entry, end: "15:00" })).toThrow(/1 đến 240/);
    data = addReading(data, entry);
    data = addReading(data, { ...entry, date: "2026-12-09", end: "15:40", shared: false });
    data = addReading(data, { ...entry, date: "2026-12-16", end: "15:20" });
    expect(readingStats(data)).toEqual({ sessions: 3, totalMinutes: 85, avgMinutes: 28.3, inTarget: 2, longest: 40, shared: 2 });
    const row = csvRows(data).find((r) => r.record_type === "deep_reading")!;
    expect(row).toMatchObject({ book_title: "Dế Mèn phiêu lưu ký", minutes: "25", shared_with_friends: "1" });
  });
});

describe("Ba nhà đồng hành", () => {
  it("stores only dates and choices for the paper forms and the tools used", () => {
    let data = joined();
    expect(() => setPledge(data, true, null)).toThrow(/thời gian/);
    data = setPledge(data, true, "semester1", T0);
    data = setPledge(data, true, "schoolYear", T0 + HOUR);
    expect(data.family).toMatchObject({ pledgeSignedAt: "2026-12-01T01:00:00.000Z", pledgePeriod: "schoolYear" });
    data = setFamilyRules(data, true, T0);
    data = setScreenTools(data, ["qustodio", "digitalWellbeing", "qustodio"]);
    expect(data.family.tools).toEqual(["digitalWellbeing", "qustodio"]);
    const row = csvRows(data).find((r) => r.record_type === "family")!;
    expect(row).toMatchObject({ pledge_period: "schoolYear", screen_tools: "digitalWellbeing|qustodio", date: "2026-12-01" });
    data = setPledge(data, false, null);
    expect(data.family.pledgeSignedAt).toBeNull();
    expect(() => setFamilyRules(emptyResearch(), true)).toThrow();
  });
});

describe("journal against screen-time tools", () => {
  it("compares logged minutes with the tool's minutes per journal day", () => {
    let data = startJournal(joined(), "2026-12-01");
    data = addUsage(data, { date: "2026-12-01", device: "Điện thoại", start: "19:00", end: "19:40", purpose: "entertainment", tasks: "", distractions: "", coping: "", completion: "done" });
    expect(() => setScreenTime(data, "2026-12-01", 1441)).toThrow(/1440/);
    data = setScreenTime(data, "2026-12-01", 95);
    data = setScreenTime(data, "2026-12-02", 30);
    data = setScreenTime(data, "2026-12-02", null);
    expect(journalVsTool(data).slice(0, 2)).toEqual([
      { day: "2026-12-01", logged: 40, tool: 95 },
      { day: "2026-12-02", logged: 0, tool: null },
    ]);
    expect(csvRows(data).filter((r) => r.record_type === "screen_time").map((r) => r.tool_minutes)).toEqual(["95"]);
  });
});

describe("golden sessions per week (Bảng 2 indicators)", () => {
  const golden = (date: string, over: Partial<GoldenRecord> = {}): Omit<GoldenRecord, "id" | "version"> => ({
    date,
    startedAt: `${date}T08:00:00.000Z`,
    taskId: "t",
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

  it("counts full and distracted sessions from the first session's week", () => {
    let data = joined();
    data = addGolden(data, golden("2026-12-01"));
    data = addGolden(data, golden("2026-12-03", { distractions: 2, focusedMinutes: 14, endedEarly: true }));
    data = addGolden(data, golden("2026-12-16", { focusedMinutes: 19 }));
    const weeks = goldenWeekly(data);
    expect(weeks.map((w) => [w.week, w.sessions, w.full, w.distracted, w.distractionRate, w.avgFocusedMinutes])).toEqual([
      [1, 2, 1, 1, 50, 17],
      [2, 0, 0, 0, null, null],
      [3, 1, 0, 0, 0, 19],
    ]);
    expect(weeks[0]).toMatchObject({ from: "2026-12-01", to: "2026-12-07" });
  });
});

describe("exports", () => {
  it("adds the new instruments and versions to the JSON export without contact details", () => {
    let data = joined();
    data = saveSurvey(data, "pre", { answers, quizScore: 6, chatbotHelpful: null }, T0);
    data = addReading(data, { date: "2026-12-02", book: "Sách", start: "15:00", end: "15:25", content: "email an@example.com", ideas: "", lesson: "", shared: false });
    const json = JSON.parse(exportResearchJSON(data, T0));
    expect(json.guardianFormConfirmedAt).toBe("2026-12-01T01:00:00.000Z");
    expect(json.surveys[0].answers).toEqual(answers);
    expect(json.surveyItems[0]).toMatchObject({ id: "awareness", options: { A: "Chưa từng nghe" } });
    expect(JSON.stringify(json)).not.toContain("an@example.com");
    const first = csvRows(data)[0];
    expect(first).toMatchObject({ record_type: "consent", guardian_form_at: "2026-12-01T01:00:00.000Z" });
    expect(csvRows(data).find((r) => r.record_type === "survey")).toMatchObject({
      survey_round: "pre",
      q_awareness: "B",
      q_measures: "D",
      awareness_test_score: "6",
    });
  });
});
