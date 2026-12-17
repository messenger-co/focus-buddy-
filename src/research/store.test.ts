import { beforeEach, describe, expect, it } from "vitest";
import {
  addAssessment,
  addGolden,
  addUsage,
  csvCell,
  deleteResearch,
  durationMinutes,
  emptyResearch,
  exportResearchCSV,
  exportResearchJSON,
  grantConsent,
  indexOf,
  journalDays,
  newParticipantCode,
  readDraftScores,
  readResearch,
  redactContacts,
  RESEARCH_KEY,
  setDayRating,
  writeResearch,
  type Scores,
} from "./store";

const scores: Scores = { attention: 2, distraction: 3, reading: 3, persistence: 2, device: 3 };
beforeEach(() => localStorage.clear());

describe("research records stay opt-in, local and pseudonymous", () => {
  it("refuses to store anything before consent", () => {
    expect(() => addAssessment(emptyResearch(), scores)).toThrow(/đồng ý/);
    expect(() => setDayRating(emptyResearch(), "2026-12-01", 3)).toThrow();
  });

  it("creates a random participant code without any name", () => {
    const data = grantConsent(emptyResearch(), Date.parse("2026-12-01T03:00:00Z"));
    expect(data.participant).toMatch(/^FB-[A-Z2-9]{6}$/);
    expect(data.consent).toEqual({ granted: true, at: "2026-12-01T03:00:00.000Z", guardianFormAt: null });
    expect(newParticipantCode(() => new Uint8Array(6))).toBe("FB-AAAAAA");
  });

  it("averages the five criteria without diagnostic cut-offs", () => {
    expect(indexOf(scores)).toBe(2.6);
    expect(indexOf({ attention: 4, distraction: 4, reading: 4, persistence: 4, device: 3 })).toBe(3.8);
    let data = grantConsent(emptyResearch());
    data = addAssessment(data, scores, Date.parse("2026-12-01T20:00:00Z"));
    // 20:00 UTC is already the next day in Vietnam.
    expect(data.assessments[0]).toMatchObject({ date: "2026-12-02", version: "popcorn-index-5c-1to5" });
    expect(() => addAssessment(data, { ...scores, device: 6 })).toThrow();
  });

  it("records the 7-day journal fields and computes durations across midnight", () => {
    expect(durationMinutes("21:30", "22:15")).toBe(45);
    expect(durationMinutes("23:40", "00:10")).toBe(30);
    expect(journalDays("2026-12-30")).toEqual([
      "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04", "2027-01-05",
    ]);
    let data = grantConsent(emptyResearch());
    data = addUsage(data, {
      date: "2026-12-01", device: "Điện thoại · YouTube", start: "19:00", end: "19:40",
      purpose: "entertainment", tasks: "", distractions: "Thông báo", coping: "Tắt thông báo", completion: "partial",
    });
    data = setDayRating(data, "2026-12-01", 3);
    expect(data.usage[0]).toMatchObject({ minutes: 40, purpose: "entertainment" });
    expect(data.journalStart).toBe("2026-12-01");
    expect(() => addUsage(data, { ...data.usage[0], start: "7pm" })).toThrow();
  });

  it("survives corrupted storage and drops invalid rows", () => {
    localStorage.setItem(RESEARCH_KEY, JSON.stringify({
      consent: { granted: true, at: "2026-12-01T00:00:00Z" },
      participant: "Nguyễn Văn A",
      assessments: [{ id: "abcd1234", date: "2026-12-01", createdAt: "2026-12-01T00:00:00Z", scores }, { id: "bad" }],
      golden: [{ id: "x" }],
      dayRatings: { "2026-12-01": 9, "2026-12-02": 4 },
    }));
    const data = readResearch();
    expect(data.participant).toBeNull();
    expect(data.assessments).toHaveLength(1);
    expect(data.golden).toEqual([]);
    expect(data.dayRatings).toEqual({ "2026-12-02": 4 });
    localStorage.setItem(RESEARCH_KEY, "{broken");
    expect(readResearch().consent.granted).toBe(false);
  });

  it("exports CSV and JSON with versions, baseline flag and hidden contact details", () => {
    let data = grantConsent(emptyResearch());
    data = addAssessment(data, scores);
    data = addAssessment(data, { ...scores, attention: 4 });
    data = addUsage(data, {
      date: "2026-12-01", device: "Máy tính", start: "08:00", end: "08:30", purpose: "study",
      tasks: "=SUM(A1) gọi 0912345678", distractions: "", coping: "", completion: "done",
    });
    data = addGolden(data, {
      date: "2026-12-01", startedAt: new Date().toISOString(), taskId: "doc-tom-tat", taskType: "doc-hieu",
      selectedBy: "recommended", aiPersonalized: true, plannedMinutes: 20, focusedMinutes: 20, pausedMinutes: 0,
      endedEarly: false, completion: "done", distractions: 2, focusRating: 4, feedbackSource: "ai",
    });
    const csv = exportResearchCSV(data);
    expect(csv.startsWith("﻿participant_code,record_type")).toBe(true);
    expect(csv).toContain("assessment");
    expect(csv).toContain(",2.6,1,");
    expect(csv).toContain("golden_session");
    expect(csv).not.toContain("0912345678");
    expect(csv).toContain("'=SUM(A1)");
    const json = JSON.parse(exportResearchJSON(data));
    expect(json.versions.intervention).toBe("fb-golden-1.4");
    expect(json.assessments[0]).toMatchObject({ baseline: true, index: 2.6 });
    expect(json.assessments[1].baseline).toBe(false);
    expect(JSON.stringify(json)).not.toMatch(/0912345678/);
  });

  it("keeps phone urges within the distractions and reads 1.0 records as not asked", () => {
    const base = {
      date: "2026-12-01", startedAt: "2026-12-01T08:00:00.000Z", taskId: "t", taskType: "reading",
      selectedBy: "recommended", aiPersonalized: false, plannedMinutes: 20, focusedMinutes: 20, pausedMinutes: 0,
      endedEarly: false, completion: "done", distractions: 2, focusRating: 4, feedbackSource: "rules",
    } as const;
    let data = grantConsent(emptyResearch());
    data = addGolden(data, { ...base, phoneUrges: 7 });
    expect(data.golden[0]).toMatchObject({
      distractions: 2,
      phoneUrges: 2,
      feltMinutes: null,
      supportWeek: null,
      supportsOn: null,
      version: "fb-golden-1.4",
    });
    writeResearch(data);
    const raw = JSON.parse(localStorage.getItem(RESEARCH_KEY)!);
    raw.golden.push({ ...raw.golden[0], id: "old-1", version: "fb-golden-1.0", phoneUrges: undefined });
    raw.golden.push({ ...raw.golden[0], id: "bad-1", phoneUrges: 40, feltMinutes: 14 });
    raw.golden.push({ ...raw.golden[0], id: "bad-2", feltMinutes: 0 });
    localStorage.setItem(RESEARCH_KEY, JSON.stringify(raw));
    const read = readResearch();
    expect(read.golden.map((g) => g.phoneUrges)).toEqual([2, null, 2, 2]);
    expect(read.golden.map((g) => g.feltMinutes)).toEqual([null, null, 14, null]);
    const [header, ...rows] = exportResearchCSV(read).split("\r\n");
    const col = header.split(",").indexOf("phone_urge_count");
    expect(col).toBeGreaterThan(header.split(",").indexOf("distraction_count"));
    const golden = rows.filter((r) => r.includes("golden_session")).map((r) => r.split(",")[col]);
    expect(golden).toEqual(["2", "", "2", "2"]);
    const felt = header.split(",").indexOf("felt_min");
    expect(rows.filter((r) => r.includes("golden_session")).map((r) => r.split(",")[felt])).toEqual(["", "", "14", ""]);
  });

  it("keeps the support week and the supports that were on", () => {
    const base = {
      date: "2026-12-01", startedAt: "2026-12-01T08:00:00.000Z", taskId: "t", taskType: "reading",
      selectedBy: "student", aiPersonalized: false, plannedMinutes: 20, focusedMinutes: 21, pausedMinutes: 0,
      endedEarly: false, completion: "done", distractions: 0, focusRating: 4, feedbackSource: "rules",
    } as const;
    let data = grantConsent(emptyResearch());
    data = addGolden(data, { ...base, supportWeek: 5, supportsOn: ["suggestion", "reminder", "bogus" as never] });
    expect(data.golden[0]).toMatchObject({ supportWeek: 5, supportsOn: ["reminder", "suggestion"] });
    writeResearch(data);
    const raw = JSON.parse(localStorage.getItem(RESEARCH_KEY)!);
    raw.golden.push({ ...raw.golden[0], id: "bad-1", supportWeek: 0, supportsOn: "clock" });
    localStorage.setItem(RESEARCH_KEY, JSON.stringify(raw));
    const read = readResearch();
    expect(read.golden.map((g) => [g.supportWeek, g.supportsOn])).toEqual([
      [5, ["reminder", "suggestion"]],
      [null, null],
    ]);
    const [header, ...rows] = exportResearchCSV(read).split("\r\n");
    const cols = header.split(",");
    const golden = rows.filter((r) => r.includes("golden_session")).map((r) => r.split(","));
    expect(golden.map((r) => [r[cols.indexOf("support_week")], r[cols.indexOf("supports_on")]])).toEqual([
      ["5", "reminder|suggestion"],
      ["", ""],
    ]);
  });

  it("keeps the family session outcome and nothing else about the parent", () => {
    const base = {
      date: "2026-12-01", startedAt: "2026-12-01T08:00:00.000Z", taskId: "t", taskType: "reading",
      selectedBy: "student", aiPersonalized: false, plannedMinutes: 20, focusedMinutes: 20, pausedMinutes: 0,
      endedEarly: false, completion: "done", distractions: 0, focusRating: 4, feedbackSource: "rules",
    } as const;
    let data = grantConsent(emptyResearch());
    data = addGolden(data, { ...base, family: "both-done" });
    data = addGolden(data, base);
    expect(data.golden.map((g) => g.family)).toEqual(["both-done", null]);
    writeResearch(data);
    const raw = JSON.parse(localStorage.getItem(RESEARCH_KEY)!);
    raw.golden.push({ ...raw.golden[0], id: "bad-1", family: "mom" });
    localStorage.setItem(RESEARCH_KEY, JSON.stringify(raw));
    const read = readResearch();
    expect(read.golden.map((g) => g.family)).toEqual(["both-done", null, null]);
    const [header, ...rows] = exportResearchCSV(read).split("\r\n");
    const col = header.split(",").indexOf("family_session");
    expect(rows.filter((r) => r.includes("golden_session")).map((r) => r.split(",")[col])).toEqual(["both-done", "", ""]);
  });

  it("quotes CSV cells and removes every record on request", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(redactContacts("mail a.b@example.com")).toBe("mail [đã ẩn]");
    writeResearch(grantConsent(emptyResearch()));
    expect(localStorage.getItem(RESEARCH_KEY)).not.toBeNull();
    deleteResearch();
    expect(localStorage.getItem(RESEARCH_KEY)).toBeNull();
  });

  it("keeps old single-sheet scores readable as the draft", () => {
    localStorage.setItem("focus-buddy-footprint-v1", JSON.stringify({ attention: 4, reading: 9 }));
    expect(readDraftScores()).toEqual({ attention: 4 });
  });
});
