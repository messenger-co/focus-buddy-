/**
 * Local, opt-in research records for the "20 phút tập trung vàng" study.
 *
 * Nothing here leaves the device unless the student exports a file.
 * Records carry a pseudonymous participant code (never a name) and the
 * intervention/instrument versions, so data from different app versions
 * can be told apart. The Popcorn Brain index uses only the five criteria
 * scored 1–5; no diagnostic cut-offs or level descriptions are defined here.
 */
import { vietnamDay } from "../state";

export const RESEARCH_KEY = "focus-buddy-research-v1";
/** Earlier single-sheet index (latest scores only). Kept as the live draft. */
export const FOOTPRINT_DRAFT_KEY = "focus-buddy-footprint-v1";
export const RESEARCH_SCHEMA = 1;
/** Bump when the Golden Focus procedure on the website changes. */
export const INTERVENTION_VERSION = "fb-golden-1.0";
/** Five criteria, each self-scored 1–5 (research team's index). */
export const INSTRUMENT_VERSION = "popcorn-index-5c-1to5";
/** 7-day "Dấu chân số" journal fields as listed by the research team. */
export const JOURNAL_VERSION = "dau-chan-so-7d-1.0";

export const CRITERIA = [
  { id: "attention", vi: "Duy trì chú ý", en: "Sustained attention" },
  { id: "distraction", vi: "Kiểm soát sao nhãng", en: "Managing distractions" },
  { id: "reading", vi: "Đọc sâu và ghi nhớ", en: "Deep reading and recall" },
  {
    id: "persistence",
    vi: "Kiên trì hoàn thành nhiệm vụ",
    en: "Persistence in completing tasks",
  },
  {
    id: "device",
    vi: "Tự kiểm soát việc sử dụng thiết bị số",
    en: "Self-regulated digital device use",
  },
] as const;
export type CriterionId = (typeof CRITERIA)[number]["id"];
export type Scores = Record<CriterionId, number>;
export const CRITERION_IDS = CRITERIA.map((c) => c.id) as CriterionId[];

export type Assessment = {
  id: string;
  date: string;
  createdAt: string;
  scores: Scores;
  version: string;
};
export type Purpose = "study" | "contact" | "entertainment";
export type Completion = "done" | "partial" | "not";
export type UsageEntry = {
  id: string;
  date: string;
  device: string;
  start: string;
  end: string;
  minutes: number;
  purpose: Purpose;
  tasks: string;
  distractions: string;
  coping: string;
  completion: Completion;
  version: string;
};
export type GoldenRecord = {
  id: string;
  date: string;
  startedAt: string;
  version: string;
  taskId: string;
  taskType: string;
  /** "recommended" = kept the top suggestion, "student" = picked another. */
  selectedBy: "recommended" | "student";
  /** The top suggestion came from the optional AI step, not the rules alone. */
  aiPersonalized: boolean;
  plannedMinutes: number;
  focusedMinutes: number;
  pausedMinutes: number;
  endedEarly: boolean;
  completion: Completion;
  distractions: number;
  focusRating: number;
  feedbackSource: "rules" | "ai";
};
export type ResearchData = {
  schema: number;
  consent: { granted: boolean; at: string | null };
  participant: string | null;
  journalStart: string | null;
  assessments: Assessment[];
  usage: UsageEntry[];
  dayRatings: Record<string, number>;
  golden: GoldenRecord[];
};

export const emptyResearch = (): ResearchData => ({
  schema: RESEARCH_SCHEMA,
  consent: { granted: false, at: null },
  participant: null,
  journalStart: null,
  assessments: [],
  usage: [],
  dayRatings: {},
  golden: [],
});

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const ID = /^[A-Za-z0-9_-]{4,80}$/;
const CODE = /^FB-[A-Z2-9]{6}$/;
const isScore = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 5;
const text = (v: unknown, max: number) =>
  typeof v === "string"
    ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max)
    : "";
const validIso = (v: unknown): v is string =>
  typeof v === "string" && v.length < 40 && Number.isFinite(Date.parse(v));

export function validScores(value: unknown): value is Scores {
  if (!value || typeof value !== "object") return false;
  return CRITERION_IDS.every((id) => isScore((value as Record<string, unknown>)[id]));
}

/** Average of the five criteria, as used for the research index (1–5). */
export function indexOf(scores: Scores): number {
  const sum = CRITERION_IDS.reduce((total, id) => total + scores[id], 0);
  return Math.round((sum / CRITERION_IDS.length) * 100) / 100;
}

/** Minutes between two HH:MM times; an end before the start crosses midnight. */
export function durationMinutes(start: string, end: string): number {
  if (!TIME.test(start) || !TIME.test(end)) return 0;
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const diff = toMin(end) - toMin(start);
  return diff >= 0 ? diff : diff + 24 * 60;
}

function sanitize(raw: unknown): ResearchData {
  const base = emptyResearch();
  if (!raw || typeof raw !== "object") return base;
  const d = raw as Record<string, unknown>;
  const consent = d.consent as { granted?: unknown; at?: unknown } | undefined;
  base.consent = {
    granted: consent?.granted === true,
    at: validIso(consent?.at) ? consent.at : null,
  };
  base.participant =
    typeof d.participant === "string" && CODE.test(d.participant)
      ? d.participant
      : null;
  base.journalStart =
    typeof d.journalStart === "string" && DAY.test(d.journalStart)
      ? d.journalStart
      : null;
  const list = (v: unknown) => (Array.isArray(v) ? v.slice(-500) : []);
  base.assessments = list(d.assessments).flatMap((a): Assessment[] => {
    const r = a as Record<string, unknown>;
    return r &&
      typeof r.id === "string" &&
      ID.test(r.id) &&
      typeof r.date === "string" &&
      DAY.test(r.date) &&
      validIso(r.createdAt) &&
      validScores(r.scores)
      ? [
          {
            id: r.id,
            date: r.date,
            createdAt: r.createdAt,
            scores: { ...(r.scores as Scores) },
            version: text(r.version, 40) || INSTRUMENT_VERSION,
          },
        ]
      : [];
  });
  base.usage = list(d.usage).flatMap((u): UsageEntry[] => {
    const r = u as Record<string, unknown>;
    if (
      !r ||
      typeof r.id !== "string" ||
      !ID.test(r.id) ||
      typeof r.date !== "string" ||
      !DAY.test(r.date) ||
      typeof r.start !== "string" ||
      !TIME.test(r.start) ||
      typeof r.end !== "string" ||
      !TIME.test(r.end) ||
      !["study", "contact", "entertainment"].includes(r.purpose as string) ||
      !["done", "partial", "not"].includes(r.completion as string)
    )
      return [];
    return [
      {
        id: r.id,
        date: r.date,
        device: text(r.device, 60),
        start: r.start,
        end: r.end,
        minutes: durationMinutes(r.start, r.end),
        purpose: r.purpose as Purpose,
        tasks: text(r.tasks, 300),
        distractions: text(r.distractions, 300),
        coping: text(r.coping, 300),
        completion: r.completion as Completion,
        version: text(r.version, 40) || JOURNAL_VERSION,
      },
    ];
  });
  const ratings = d.dayRatings;
  if (ratings && typeof ratings === "object" && !Array.isArray(ratings))
    for (const [day, value] of Object.entries(ratings))
      if (DAY.test(day) && isScore(value)) base.dayRatings[day] = value;
  base.golden = list(d.golden).flatMap((g): GoldenRecord[] => {
    const r = g as Record<string, unknown>;
    const num = (v: unknown, max: number) =>
      typeof v === "number" && Number.isFinite(v) && v >= 0
        ? Math.min(max, Math.round(v * 10) / 10)
        : 0;
    if (
      !r ||
      typeof r.id !== "string" ||
      !ID.test(r.id) ||
      typeof r.date !== "string" ||
      !DAY.test(r.date) ||
      !validIso(r.startedAt) ||
      typeof r.taskId !== "string" ||
      !["done", "partial", "not"].includes(r.completion as string) ||
      !isScore(r.focusRating)
    )
      return [];
    return [
      {
        id: r.id,
        date: r.date,
        startedAt: r.startedAt,
        version: text(r.version, 40) || INTERVENTION_VERSION,
        taskId: text(r.taskId, 60),
        taskType: text(r.taskType, 30),
        selectedBy: r.selectedBy === "student" ? "student" : "recommended",
        aiPersonalized: r.aiPersonalized === true,
        plannedMinutes: num(r.plannedMinutes, 180) || 20,
        focusedMinutes: num(r.focusedMinutes, 180),
        pausedMinutes: num(r.pausedMinutes, 600),
        endedEarly: r.endedEarly === true,
        completion: r.completion as Completion,
        distractions: Math.min(99, Math.floor(num(r.distractions, 99))),
        focusRating: r.focusRating,
        feedbackSource: r.feedbackSource === "ai" ? "ai" : "rules",
      },
    ];
  });
  return base;
}

export function readResearch(
  storage: Pick<Storage, "getItem"> | null = safeStorage(),
): ResearchData {
  try {
    return sanitize(JSON.parse(storage?.getItem(RESEARCH_KEY) || "null"));
  } catch {
    return emptyResearch();
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function writeResearch(data: ResearchData): boolean {
  try {
    localStorage.setItem(RESEARCH_KEY, JSON.stringify(data));
    window.dispatchEvent(new Event(RESEARCH_EVENT));
    return true;
  } catch {
    return false;
  }
}
export const RESEARCH_EVENT = "focus-buddy-research-changed";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newParticipantCode(random: (n: number) => Uint8Array = randomBytes) {
  const bytes = random(6);
  return "FB-" + Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}
function randomBytes(n: number) {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return bytes;
}
export function newId(): string {
  return (
    Date.now().toString(36) +
    "-" +
    Array.from(randomBytes(6), (b) => b.toString(16).padStart(2, "0")).join("")
  );
}

export function grantConsent(data: ResearchData, now = Date.now()): ResearchData {
  return {
    ...data,
    consent: { granted: true, at: new Date(now).toISOString() },
    participant: data.participant ?? newParticipantCode(),
  };
}
function requireConsent(data: ResearchData) {
  if (!data.consent.granted)
    throw new Error("Hãy đồng ý tham gia trước khi lưu dữ liệu nghiên cứu.");
}

export function addAssessment(
  data: ResearchData,
  scores: Scores,
  now = Date.now(),
): ResearchData {
  requireConsent(data);
  if (!validScores(scores))
    throw new Error("Hãy chấm đủ 5 tiêu chí, mỗi tiêu chí từ 1 đến 5.");
  const entry: Assessment = {
    id: newId(),
    date: vietnamDay(now),
    createdAt: new Date(now).toISOString(),
    scores: { ...scores },
    version: INSTRUMENT_VERSION,
  };
  return { ...data, assessments: [...data.assessments, entry] };
}

export type UsageInput = Omit<UsageEntry, "id" | "minutes" | "version">;
export function addUsage(data: ResearchData, input: UsageInput): ResearchData {
  requireConsent(data);
  if (!DAY.test(input.date)) throw new Error("Ngày chưa hợp lệ.");
  if (!TIME.test(input.start) || !TIME.test(input.end))
    throw new Error("Giờ bắt đầu và kết thúc cần theo dạng HH:MM.");
  if (!text(input.device, 60)) throw new Error("Hãy ghi thiết bị hoặc ứng dụng.");
  const entry: UsageEntry = {
    id: newId(),
    date: input.date,
    device: text(input.device, 60),
    start: input.start,
    end: input.end,
    minutes: durationMinutes(input.start, input.end),
    purpose: input.purpose,
    tasks: text(input.tasks, 300),
    distractions: text(input.distractions, 300),
    coping: text(input.coping, 300),
    completion: input.completion,
    version: JOURNAL_VERSION,
  };
  return {
    ...data,
    journalStart: data.journalStart ?? input.date,
    usage: [...data.usage, entry].sort(
      (a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start),
    ),
  };
}
export function removeUsage(data: ResearchData, id: string): ResearchData {
  return { ...data, usage: data.usage.filter((u) => u.id !== id) };
}
export function setDayRating(
  data: ResearchData,
  day: string,
  rating: number,
): ResearchData {
  requireConsent(data);
  if (!DAY.test(day) || !isScore(rating))
    throw new Error("Tự đánh giá cần từ 1 đến 5.");
  return {
    ...data,
    journalStart: data.journalStart ?? day,
    dayRatings: { ...data.dayRatings, [day]: rating },
  };
}
export function startJournal(data: ResearchData, day: string): ResearchData {
  requireConsent(data);
  if (!DAY.test(day)) throw new Error("Ngày chưa hợp lệ.");
  return { ...data, journalStart: day };
}
/** The seven calendar days of the current journal period. */
export function journalDays(start: string): string[] {
  const first = Date.parse(start + "T00:00:00Z");
  return Array.from({ length: 7 }, (_, i) =>
    new Date(first + i * 86_400_000).toISOString().slice(0, 10),
  );
}
export function addGolden(
  data: ResearchData,
  record: Omit<GoldenRecord, "id" | "version">,
): ResearchData {
  requireConsent(data);
  return {
    ...data,
    golden: [
      ...data.golden,
      { ...record, id: newId(), version: INTERVENTION_VERSION },
    ],
  };
}

/** Marks which feedback the student saw after a saved session. */
export function setGoldenFeedback(
  data: ResearchData,
  id: string,
  source: GoldenRecord["feedbackSource"],
): ResearchData {
  requireConsent(data);
  return {
    ...data,
    golden: data.golden.map((g) => (g.id === id ? { ...g, feedbackSource: source } : g)),
  };
}

/** Removes every research record and the participant code from this device. */
export function deleteResearch(): boolean {
  try {
    localStorage.removeItem(RESEARCH_KEY);
    window.dispatchEvent(new Event(RESEARCH_EVENT));
    return true;
  } catch {
    return false;
  }
}

/** Contact details never leave the device, even inside exported notes. */
export function redactContacts(value: string): string {
  return value
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, "[đã ẩn]")
    .replace(/(?:\+?84|\b0)(?:[\s.-]?\d){9,10}\b/g, "[đã ẩn]");
}

export function exportResearchJSON(data: ResearchData, now = Date.now()): string {
  const clean = (s: string) => redactContacts(s);
  return JSON.stringify(
    {
      format: "focus-buddy-research",
      schema: RESEARCH_SCHEMA,
      exportedAt: new Date(now).toISOString(),
      participant: data.participant,
      consentAt: data.consent.at,
      versions: {
        intervention: INTERVENTION_VERSION,
        instrument: INSTRUMENT_VERSION,
        journal: JOURNAL_VERSION,
      },
      criteria: CRITERIA.map((c) => ({ id: c.id, name: c.vi })),
      journalStart: data.journalStart,
      assessments: data.assessments.map((a, i) => ({
        ...a,
        index: indexOf(a.scores),
        baseline: i === 0,
      })),
      usage: data.usage.map((u) => ({
        ...u,
        device: clean(u.device),
        tasks: clean(u.tasks),
        distractions: clean(u.distractions),
        coping: clean(u.coping),
      })),
      dayRatings: data.dayRatings,
      golden: data.golden,
    },
    null,
    2,
  );
}

const CSV_COLUMNS = [
  "participant_code",
  "record_type",
  "record_id",
  "date",
  "version",
  "c_attention",
  "c_distraction",
  "c_reading",
  "c_persistence",
  "c_device",
  "index_avg",
  "is_baseline",
  "device_app",
  "start",
  "end",
  "minutes",
  "purpose",
  "learning_tasks",
  "distractions_note",
  "coping_actions",
  "completion",
  "self_assessment",
  "task_id",
  "task_type",
  "selected_by",
  "ai_personalized",
  "planned_min",
  "focused_min",
  "paused_min",
  "ended_early",
  "distraction_count",
  "focus_rating",
  "feedback_source",
] as const;
type Column = (typeof CSV_COLUMNS)[number];

/** Quote for CSV and neutralise spreadsheet formulas (=, +, -, @). */
export function csvCell(value: unknown): string {
  let s = value === undefined || value === null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportResearchCSV(data: ResearchData): string {
  const rows: Partial<Record<Column, unknown>>[] = [];
  const base = { participant_code: data.participant ?? "" };
  data.assessments.forEach((a, i) =>
    rows.push({
      ...base,
      record_type: "assessment",
      record_id: a.id,
      date: a.date,
      version: a.version,
      c_attention: a.scores.attention,
      c_distraction: a.scores.distraction,
      c_reading: a.scores.reading,
      c_persistence: a.scores.persistence,
      c_device: a.scores.device,
      index_avg: indexOf(a.scores),
      is_baseline: i === 0 ? 1 : 0,
    }),
  );
  for (const u of data.usage)
    rows.push({
      ...base,
      record_type: "usage",
      record_id: u.id,
      date: u.date,
      version: u.version,
      device_app: redactContacts(u.device),
      start: u.start,
      end: u.end,
      minutes: u.minutes,
      purpose: u.purpose,
      learning_tasks: redactContacts(u.tasks),
      distractions_note: redactContacts(u.distractions),
      coping_actions: redactContacts(u.coping),
      completion: u.completion,
    });
  for (const [day, rating] of Object.entries(data.dayRatings).sort())
    rows.push({
      ...base,
      record_type: "day_rating",
      record_id: day,
      date: day,
      version: JOURNAL_VERSION,
      self_assessment: rating,
    });
  for (const g of data.golden)
    rows.push({
      ...base,
      record_type: "golden_session",
      record_id: g.id,
      date: g.date,
      version: g.version,
      task_id: g.taskId,
      task_type: g.taskType,
      selected_by: g.selectedBy,
      ai_personalized: g.aiPersonalized ? 1 : 0,
      planned_min: g.plannedMinutes,
      focused_min: g.focusedMinutes,
      paused_min: g.pausedMinutes,
      ended_early: g.endedEarly ? 1 : 0,
      completion: g.completion,
      distraction_count: g.distractions,
      focus_rating: g.focusRating,
      feedback_source: g.feedbackSource,
    });
  const lines = [CSV_COLUMNS.join(",")].concat(
    rows.map((row) => CSV_COLUMNS.map((c) => csvCell(row[c])).join(",")),
  );
  // BOM so spreadsheet apps read Vietnamese text as UTF-8.
  return "﻿" + lines.join("\r\n") + "\r\n";
}

/** Draft scores of the single-sheet index (kept for backward compatibility). */
export function readDraftScores(): Partial<Scores> {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(FOOTPRINT_DRAFT_KEY) || "{}",
    );
    const out: Partial<Scores> = {};
    if (parsed && typeof parsed === "object")
      for (const id of CRITERION_IDS) {
        const v = (parsed as Record<string, unknown>)[id];
        if (isScore(v)) out[id] = v;
      }
    return out;
  } catch {
    return {};
  }
}
export function writeDraftScores(scores: Partial<Scores>) {
  try {
    localStorage.setItem(FOOTPRINT_DRAFT_KEY, JSON.stringify(scores));
  } catch {
    /* Scores still apply for this visit. */
  }
}
