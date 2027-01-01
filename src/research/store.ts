/**
 * Local, opt-in research records for the Popcorn Brain study.
 *
 * Nothing here leaves the device unless the student exports a file or shows
 * the anonymous summary QR code to a teacher's device (classSummary.ts).
 * Records carry a pseudonymous participant code (never a name) and the
 * intervention/instrument versions, so data from different app versions
 * can be told apart. The Popcorn Brain index uses only the five criteria
 * scored 1–5; no diagnostic cut-offs or level descriptions are defined here.
 *
 * Besides the index, the 7-day journal and the Golden 20 sessions, the record
 * holds the other instruments named in the research report: the four-item
 * pre/post survey (with the school's awareness-test score, if the student
 * has one), the "24 giờ không Bỏng ngô" challenge, the Deep Reading Journal,
 * the signed paper pledges of "Ba nhà đồng hành" and screen-time tool minutes.
 */
import { vietnamDay } from "../state";
import { SUPPORT_IDS, type SupportId } from "../golden/supports";
import { SAMPLE_CODE } from "../sample/role";

export const RESEARCH_KEY = "focus-buddy-research-v1";
/** Earlier single-sheet index (latest scores only). Kept as the live draft. */
export const FOOTPRINT_DRAFT_KEY = "focus-buddy-footprint-v1";
export const RESEARCH_SCHEMA = 1;
/**
 * Bump when the Golden Focus procedure on the website changes.
 * 1.1: the printed sheet gets a tally margin and the self-assessment asks how
 * many of the distractions were urges to pick up the phone.
 * 1.2: no countdown during the session; before seeing the measured time the
 * student estimates how long the session felt.
 * 1.3: the app's supports switch off week by week (Buddy reminders from week
 * 3, the app's clock from week 5, the task suggestion from week 7); each
 * record says which supports were on.
 * 1.4: a parent can join the session from their own device with a 4-digit
 * code; a family session counts only when both finished.
 * 1.5: the Golden page shows the student's minutes on paper next to their
 * minutes on the Focus Buddy screen (measured on the device, not recorded).
 * 2.2: a story in seven parts for the countdown, each a puzzle solved on paper
 * in one session; the next part opens after a whole one. A class with an account
 * also lights a picture together, one light for every whole session.
 */
export const INTERVENTION_VERSION = "fb-golden-2.4";
/** Five criteria, each self-scored 1–5 (research team's index). */
export const INSTRUMENT_VERSION = "popcorn-index-5c-1to5";
/** 7-day "Dấu chân số" journal fields as listed by the research team. */
export const JOURNAL_VERSION = "dau-chan-so-7d-1.0";
/** The four multiple-choice items of the report's pre/post survey (Biểu đồ 1–4, 6–8). */
export const SURVEY_VERSION = "pb-survey-4q-1.0";
/** Solution 1: the 24-hour challenge and the Deep Reading Journal. */
export const DETOX_VERSION = "pb-detox-24h-1.0";
export const READING_VERSION = "deep-reading-journal-1.0";
/** Solution 4: "Ba nhà đồng hành" paper pledges and screen-time tools. */
export const FAMILY_VERSION = "ba-nha-dong-hanh-1.0";

export const CRITERIA = [
  { id: "attention", vi: "Duy trì chú ý" },
  { id: "distraction", vi: "Kiểm soát sao nhãng" },
  { id: "reading", vi: "Đọc sâu và ghi nhớ" },
  {
    id: "persistence",
    vi: "Kiên trì hoàn thành nhiệm vụ",
  },
  {
    id: "device",
    vi: "Tự kiểm soát việc sử dụng thiết bị số",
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
  /**
   * How many minutes the session felt like, estimated before the measured time
   * is shown (fb-golden-1.2 and later). null when skipped or not asked.
   */
  feltMinutes: number | null;
  completion: Completion;
  distractions: number;
  /**
   * Of those distractions, how many were urges to pick up the phone, counted as
   * tally marks in the margin of the task sheet (fb-golden-1.1 and later).
   * null when the question was not asked, as in records saved under 1.0.
   */
  phoneUrges: number | null;
  focusRating: number;
  feedbackSource: "rules" | "ai";
  /** Week of the support schedule when the session started (fb-golden-1.3 and later), else null. */
  supportWeek: number | null;
  /** Supports that were on for this session (fb-golden-1.3 and later), else null. */
  supportsOn: SupportId[] | null;
  /**
   * Family session (fb-golden-1.4 and later): "both-done" when the student did
   * the full session and a parent finished without the phone, "not-both" when
   * a parent was in the room but they did not both finish, null otherwise.
   */
  family: "both-done" | "not-both" | null;
};

/**
 * The report's survey items with their answer options, in the same A–D order
 * as the charts (Biểu đồ 1–4 before the intervention, 6–8 after it).
 */
export const SURVEY_ITEMS = [
  {
    id: "awareness",
    vi: "Mức độ nhận biết của em về hiện tượng Não bỏng ngô (Popcorn Brain)",
    options: [
      "Chưa từng nghe",
      "Đã nghe nhưng chưa hiểu rõ",
      "Đã nghe và hiểu sơ bộ",
      "Đã tìm hiểu và hiểu khá rõ",
    ],
  },
  {
    id: "entertainment",
    vi: "Thời gian em sử dụng thiết bị số để giải trí mỗi ngày",
    options: [
      "Dưới 1 giờ",
      "Từ 1 đến dưới 2 giờ",
      "Từ 2 đến dưới 3 giờ",
      "Từ 3 giờ trở lên",
    ],
  },
  {
    id: "focus",
    vi: "Em tự đánh giá khả năng tập trung trong học tập của mình",
    options: [
      "Rất tốt",
      "Tốt",
      "Bình thường",
      "Chưa tốt",
    ],
  },
  {
    id: "measures",
    vi: "Mức độ em chủ động thực hiện các biện pháp hạn chế ảnh hưởng của Não bỏng ngô",
    options: [
      "Đã thực hiện thường xuyên",
      "Đã thực hiện nhưng chưa thường xuyên",
      "Đã thử nhưng chưa duy trì được",
      "Chưa thực hiện biện pháp nào",
    ],
  },
] as const;
export type SurveyItemId = (typeof SURVEY_ITEMS)[number]["id"];
export const SURVEY_ITEM_IDS = SURVEY_ITEMS.map((q) => q.id) as SurveyItemId[];
export const SURVEY_ANSWERS = ["A", "B", "C", "D"] as const;
export type SurveyAnswer = (typeof SURVEY_ANSWERS)[number];
/** "pre" = Lần 1 (before the intervention), "post" = Lần 2 (after it). */
export type SurveyRound = "pre" | "post";
/** Post-survey indicator from the report's Table 2: was the chatbot useful for breaking tasks down? */
export type ChatbotHelpful = "yes" | "no" | "unused";
export type SurveyRecord = {
  id: string;
  round: SurveyRound;
  date: string;
  createdAt: string;
  version: string;
  answers: Record<SurveyItemId, SurveyAnswer>;
  /** Score (0–10) of the school's awareness test, typed in by the student; null if none. */
  quizScore: number | null;
  /** Asked in the post round only. */
  chatbotHelpful: ChatbotHelpful | null;
};

/** Why a 24-hour challenge was not completed; the first two are the reasons the report names. */
export const DETOX_REASONS = ["homework", "notifications", "other"] as const;
export type DetoxReason = (typeof DETOX_REASONS)[number];
export const DETOX_HOURS = 24;
export type DetoxNote = { id: string; at: string; text: string };
export type DetoxChallenge = {
  id: string;
  registeredAt: string;
  /** Start of the 24-hour window; it ends DETOX_HOURS later. */
  startAt: string;
  version: string;
  notes: DetoxNote[];
  outcome: {
    result: "done" | "not";
    reasons: DetoxReason[];
    reflection: string;
    recordedAt: string;
  } | null;
};
export type ReadingEntry = {
  id: string;
  date: string;
  book: string;
  start: string;
  end: string;
  minutes: number;
  content: string;
  ideas: string;
  lesson: string;
  /** The student retold the book to friends, as the activity asks. */
  shared: boolean;
  version: string;
};
export const PLEDGE_PERIODS = ["daily", "semester1", "schoolYear"] as const;
export type PledgePeriod = (typeof PLEDGE_PERIODS)[number];
export const SCREEN_TOOLS = ["digitalWellbeing", "screenTime", "familyLink", "qustodio"] as const;
export type ScreenTool = (typeof SCREEN_TOOLS)[number];
/** Only dates and choices: the signatures stay on the paper forms. */
export type FamilyRecord = {
  pledgeSignedAt: string | null;
  pledgePeriod: PledgePeriod | null;
  rulesSignedAt: string | null;
  tools: ScreenTool[];
  version: string;
};

export type ResearchData = {
  schema: number;
  /** guardianFormAt: when the student confirmed a parent signed the written consent (Phiếu IVd). */
  consent: { granted: boolean; at: string | null; guardianFormAt: string | null };
  participant: string | null;
  journalStart: string | null;
  assessments: Assessment[];
  usage: UsageEntry[];
  dayRatings: Record<string, number>;
  /** Minutes reported by a screen-time tool (Digital Wellbeing, Screen Time…) per journal day. */
  screenTime: Record<string, number>;
  golden: GoldenRecord[];
  surveys: SurveyRecord[];
  detox: DetoxChallenge[];
  reading: ReadingEntry[];
  family: FamilyRecord;
};

const emptyFamily = (): FamilyRecord => ({
  pledgeSignedAt: null,
  pledgePeriod: null,
  rulesSignedAt: null,
  tools: [],
  version: FAMILY_VERSION,
});

export const emptyResearch = (): ResearchData => ({
  schema: RESEARCH_SCHEMA,
  consent: { granted: false, at: null, guardianFormAt: null },
  participant: null,
  journalStart: null,
  assessments: [],
  usage: [],
  dayRatings: {},
  screenTime: {},
  golden: [],
  surveys: [],
  detox: [],
  reading: [],
  family: emptyFamily(),
});

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const ID = /^[A-Za-z0-9_-]{4,80}$/;
/** Pseudonymous participant code, e.g. FB-7QK2MX. */
export const PARTICIPANT_CODE = /^FB-[A-Z2-9]{6}$/;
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
  const guardian = (consent as { guardianFormAt?: unknown } | undefined)?.guardianFormAt;
  base.consent = {
    granted: consent?.granted === true,
    at: validIso(consent?.at) ? consent.at : null,
    guardianFormAt: validIso(guardian) ? guardian : null,
  };
  base.participant =
    typeof d.participant === "string" && PARTICIPANT_CODE.test(d.participant)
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
    const distractions = Math.min(99, Math.floor(num(r.distractions, 99)));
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
        feltMinutes:
          typeof r.feltMinutes === "number" && Number.isInteger(r.feltMinutes) && r.feltMinutes >= 1 && r.feltMinutes <= 180
            ? r.feltMinutes
            : null,
        completion: r.completion as Completion,
        distractions,
        phoneUrges:
          typeof r.phoneUrges === "number" && Number.isFinite(r.phoneUrges) && r.phoneUrges >= 0
            ? Math.min(distractions, Math.floor(r.phoneUrges))
            : null,
        focusRating: r.focusRating,
        feedbackSource: r.feedbackSource === "ai" ? "ai" : "rules",
        supportWeek:
          typeof r.supportWeek === "number" && Number.isInteger(r.supportWeek) && r.supportWeek >= 1 && r.supportWeek <= 520
            ? r.supportWeek
            : null,
        supportsOn: Array.isArray(r.supportsOn)
          ? SUPPORT_IDS.filter((id) => (r.supportsOn as unknown[]).includes(id))
          : null,
        family: r.family === "both-done" || r.family === "not-both" ? r.family : null,
      },
    ];
  });
  const screen = d.screenTime;
  if (screen && typeof screen === "object" && !Array.isArray(screen))
    for (const [day, value] of Object.entries(screen))
      if (DAY.test(day) && isMinutes(value)) base.screenTime[day] = value;
  const seenRounds = new Set<SurveyRound>();
  base.surveys = list(d.surveys)
    .reverse()
    .flatMap((s): SurveyRecord[] => {
      const r = s as Record<string, unknown>;
      const round: SurveyRound | null =
        r?.round === "pre" || r?.round === "post" ? r.round : null;
      if (
        !r ||
        typeof r.id !== "string" ||
        !ID.test(r.id) ||
        !round ||
        seenRounds.has(round) ||
        typeof r.date !== "string" ||
        !DAY.test(r.date) ||
        !validIso(r.createdAt) ||
        !validAnswers(r.answers)
      )
        return [];
      seenRounds.add(round);
      return [
        {
          id: r.id,
          round,
          date: r.date,
          createdAt: r.createdAt,
          version: text(r.version, 40) || SURVEY_VERSION,
          answers: { ...(r.answers as Record<SurveyItemId, SurveyAnswer>) },
          quizScore: isQuizScore(r.quizScore) ? round2(r.quizScore) : null,
          chatbotHelpful:
            round === "post" && isHelpful(r.chatbotHelpful) ? r.chatbotHelpful : null,
        },
      ];
    })
    .sort((a, b) => (a.round === b.round ? 0 : a.round === "pre" ? -1 : 1));
  base.detox = list(d.detox).flatMap((c): DetoxChallenge[] => {
    const r = c as Record<string, unknown>;
    if (
      !r ||
      typeof r.id !== "string" ||
      !ID.test(r.id) ||
      !validIso(r.registeredAt) ||
      !validIso(r.startAt)
    )
      return [];
    const notes = (Array.isArray(r.notes) ? r.notes : [])
      .slice(-MAX_DETOX_NOTES)
      .flatMap((n): DetoxNote[] => {
        const note = n as Record<string, unknown>;
        return note &&
          typeof note.id === "string" &&
          ID.test(note.id) &&
          validIso(note.at) &&
          text(note.text, 300)
          ? [{ id: note.id, at: note.at, text: text(note.text, 300) }]
          : [];
      });
    const o = r.outcome as Record<string, unknown> | null | undefined;
    const result: "done" | "not" | null =
      o?.result === "done" || o?.result === "not" ? o.result : null;
    const outcome: DetoxChallenge["outcome"] =
      o && result && validIso(o.recordedAt)
        ? {
            result,
            reasons:
              o.result === "not" && Array.isArray(o.reasons)
                ? DETOX_REASONS.filter((reason) => (o.reasons as unknown[]).includes(reason))
                : [],
            reflection: text(o.reflection, 500),
            recordedAt: o.recordedAt,
          }
        : null;
    return [
      {
        id: r.id,
        registeredAt: r.registeredAt,
        startAt: r.startAt,
        version: text(r.version, 40) || DETOX_VERSION,
        notes,
        outcome,
      },
    ];
  });
  base.reading = list(d.reading).flatMap((e): ReadingEntry[] => {
    const r = e as Record<string, unknown>;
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
      !text(r.book, 120)
    )
      return [];
    return [
      {
        id: r.id,
        date: r.date,
        book: text(r.book, 120),
        start: r.start,
        end: r.end,
        minutes: durationMinutes(r.start, r.end),
        content: text(r.content, 500),
        ideas: text(r.ideas, 500),
        lesson: text(r.lesson, 500),
        shared: r.shared === true,
        version: text(r.version, 40) || READING_VERSION,
      },
    ];
  });
  const f = d.family as Record<string, unknown> | undefined;
  if (f && typeof f === "object") {
    base.family = {
      pledgeSignedAt: validIso(f.pledgeSignedAt) ? f.pledgeSignedAt : null,
      pledgePeriod: PLEDGE_PERIODS.includes(f.pledgePeriod as PledgePeriod)
        ? (f.pledgePeriod as PledgePeriod)
        : null,
      rulesSignedAt: validIso(f.rulesSignedAt) ? f.rulesSignedAt : null,
      tools: Array.isArray(f.tools)
        ? SCREEN_TOOLS.filter((tool) => (f.tools as unknown[]).includes(tool))
        : [],
      version: text(f.version, 40) || FAMILY_VERSION,
    };
  }
  return base;
}

const MAX_DETOX_NOTES = 30;
const isMinutes = (n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 1440;
const isQuizScore = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 10;
const round2 = (n: number) => Math.round(n * 100) / 100;
const isHelpful = (v: unknown): v is ChatbotHelpful =>
  v === "yes" || v === "no" || v === "unused";
function validAnswers(value: unknown): value is Record<SurveyItemId, SurveyAnswer> {
  if (!value || typeof value !== "object") return false;
  return SURVEY_ITEM_IDS.every((id) =>
    SURVEY_ANSWERS.includes((value as Record<string, unknown>)[id] as SurveyAnswer),
  );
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
export function newParticipantCode(random: (n: number) => Uint8Array = randomBytes): string {
  const bytes = random(6);
  const code = "FB-" + Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
  // Those of the look round with made-up data belong to nobody.
  return code.startsWith(SAMPLE_CODE) ? newParticipantCode(random) : code;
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

export function grantConsent(
  data: ResearchData,
  now = Date.now(),
  { guardianForm = false }: { guardianForm?: boolean } = {},
): ResearchData {
  const at = new Date(now).toISOString();
  return {
    ...data,
    consent: {
      granted: true,
      at,
      guardianFormAt: guardianForm ? at : data.consent.guardianFormAt,
    },
    participant: data.participant ?? newParticipantCode(),
  };
}
/**
 * The student confirms that a parent or guardian signed the written consent
 * form (Phiếu IVd). Only the date is kept; the signed form stays at school.
 */
export function confirmGuardianForm(data: ResearchData, now = Date.now()): ResearchData {
  requireConsent(data);
  return {
    ...data,
    consent: { ...data.consent, guardianFormAt: new Date(now).toISOString() },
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
/** A Golden session to save; questions that were not asked (phoneUrges, feltMinutes) may be left out. */
export type NewGolden = Omit<
  GoldenRecord,
  "id" | "version" | "phoneUrges" | "feltMinutes" | "supportWeek" | "supportsOn" | "family"
> & {
  phoneUrges?: number | null;
  feltMinutes?: number | null;
  supportWeek?: number | null;
  supportsOn?: SupportId[] | null;
  family?: GoldenRecord["family"];
};

export function addGolden(data: ResearchData, record: NewGolden): ResearchData {
  requireConsent(data);
  // Phone urges are a subset of the reported distractions, never more than them.
  const phoneUrges =
    record.phoneUrges == null || !Number.isFinite(record.phoneUrges)
      ? null
      : Math.min(record.distractions, Math.max(0, Math.floor(record.phoneUrges)));
  const felt = record.feltMinutes;
  const feltMinutes =
    felt == null || !Number.isFinite(felt) ? null : Math.min(180, Math.max(1, Math.round(felt)));
  return {
    ...data,
    golden: [
      ...data.golden,
      {
        ...record,
        phoneUrges,
        feltMinutes,
        supportWeek: record.supportWeek ?? null,
        supportsOn: record.supportsOn ? SUPPORT_IDS.filter((id) => record.supportsOn!.includes(id)) : null,
        family: record.family === "both-done" || record.family === "not-both" ? record.family : null,
        id: newId(),
        version: INTERVENTION_VERSION,
      },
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

/** Minutes a screen-time tool reported for one journal day; null clears it. */
export function setScreenTime(
  data: ResearchData,
  day: string,
  minutes: number | null,
): ResearchData {
  requireConsent(data);
  if (!DAY.test(day)) throw new Error("Ngày chưa hợp lệ.");
  const next = { ...data.screenTime };
  if (minutes === null) delete next[day];
  else if (!isMinutes(minutes))
    throw new Error("Thời gian màn hình cần là số phút từ 0 đến 1440.");
  else next[day] = minutes;
  return { ...data, screenTime: next };
}

export type SurveyInput = {
  answers: Partial<Record<SurveyItemId, SurveyAnswer>>;
  quizScore: number | null;
  chatbotHelpful: ChatbotHelpful | null;
};
/** Saves one survey round; answering a round again replaces the earlier answers. */
export function saveSurvey(
  data: ResearchData,
  round: SurveyRound,
  input: SurveyInput,
  now = Date.now(),
): ResearchData {
  requireConsent(data);
  if (!validAnswers(input.answers))
    throw new Error("Hãy trả lời đủ 4 câu hỏi.");
  if (input.quizScore !== null && !isQuizScore(input.quizScore))
    throw new Error("Điểm bài kiểm tra cần từ 0 đến 10.");
  if (input.chatbotHelpful !== null && !isHelpful(input.chatbotHelpful))
    throw new Error("Lựa chọn về Chatbot chưa hợp lệ.");
  const record: SurveyRecord = {
    id: newId(),
    round,
    date: vietnamDay(now),
    createdAt: new Date(now).toISOString(),
    version: SURVEY_VERSION,
    answers: { ...input.answers },
    quizScore: input.quizScore === null ? null : round2(input.quizScore),
    chatbotHelpful: round === "post" ? input.chatbotHelpful : null,
  };
  const surveys = [...data.surveys.filter((s) => s.round !== round), record].sort(
    (a, b) => (a.round === b.round ? 0 : a.round === "pre" ? -1 : 1),
  );
  return { ...data, surveys };
}

const HOUR = 3_600_000;
export const detoxEnd = (c: Pick<DetoxChallenge, "startAt">) =>
  Date.parse(c.startAt) + DETOX_HOURS * HOUR;
export type DetoxStatus = "upcoming" | "active" | "ended" | "recorded";
export function detoxStatus(c: DetoxChallenge, now = Date.now()): DetoxStatus {
  if (c.outcome) return "recorded";
  if (now < Date.parse(c.startAt)) return "upcoming";
  return now < detoxEnd(c) ? "active" : "ended";
}
/** The challenge that has no recorded outcome yet, if any (at most one). */
export const openDetox = (data: ResearchData) => data.detox.find((c) => !c.outcome) ?? null;

/** Registers for "24 giờ không Bỏng ngô"; the window starts now or at a later time. */
export function registerDetox(
  data: ResearchData,
  startAt: number,
  now = Date.now(),
): ResearchData {
  requireConsent(data);
  if (openDetox(data)) throw new Error("Em đang có một thử thách chưa ghi kết quả.");
  if (!Number.isFinite(startAt) || startAt < now - 5 * 60_000 || startAt > now + 14 * 24 * HOUR)
    throw new Error("Hãy chọn thời điểm bắt đầu từ bây giờ đến 14 ngày tới.");
  const challenge: DetoxChallenge = {
    id: newId(),
    registeredAt: new Date(now).toISOString(),
    startAt: new Date(Math.max(startAt, now)).toISOString(),
    version: DETOX_VERSION,
    notes: [],
    outcome: null,
  };
  return { ...data, detox: [...data.detox, challenge] };
}
export function cancelDetox(data: ResearchData, id: string): ResearchData {
  requireConsent(data);
  return { ...data, detox: data.detox.filter((c) => c.id !== id || c.outcome) };
}
/** A line of the 24-hour experience journal. */
export function addDetoxNote(
  data: ResearchData,
  id: string,
  note: string,
  now = Date.now(),
): ResearchData {
  requireConsent(data);
  const clean = text(note, 300);
  if (!clean) throw new Error("Hãy viết vài chữ về trải nghiệm của em.");
  return {
    ...data,
    detox: data.detox.map((c) => {
      if (c.id !== id) return c;
      if (c.outcome) throw new Error("Thử thách này đã ghi kết quả.");
      if (c.notes.length >= MAX_DETOX_NOTES) throw new Error("Nhật ký đã đủ 30 dòng.");
      return {
        ...c,
        notes: [...c.notes, { id: newId(), at: new Date(now).toISOString(), text: clean }],
      };
    }),
  };
}
export function finishDetox(
  data: ResearchData,
  id: string,
  input: { result: "done" | "not"; reasons: DetoxReason[]; reflection: string },
  now = Date.now(),
): ResearchData {
  requireConsent(data);
  const challenge = data.detox.find((c) => c.id === id);
  if (!challenge) throw new Error("Không tìm thấy thử thách.");
  if (input.result === "done" && now < detoxEnd(challenge))
    throw new Error("Chỉ ghi “hoàn thành trọn vẹn” khi đã qua đủ 24 giờ.");
  const outcome = {
    result: input.result,
    reasons:
      input.result === "not" ? DETOX_REASONS.filter((r) => input.reasons.includes(r)) : [],
    reflection: text(input.reflection, 500),
    recordedAt: new Date(now).toISOString(),
  };
  return {
    ...data,
    detox: data.detox.map((c) => (c.id === id ? { ...c, outcome } : c)),
  };
}

export type ReadingInput = Omit<ReadingEntry, "id" | "minutes" | "version">;
/** One weekly deep-reading session (Deep Reading Journal). */
export function addReading(data: ResearchData, input: ReadingInput): ResearchData {
  requireConsent(data);
  if (!DAY.test(input.date)) throw new Error("Ngày chưa hợp lệ.");
  if (!TIME.test(input.start) || !TIME.test(input.end))
    throw new Error("Giờ bắt đầu và kết thúc cần theo dạng HH:MM.");
  if (!text(input.book, 120)) throw new Error("Hãy ghi tên cuốn sách em đọc.");
  const minutes = durationMinutes(input.start, input.end);
  if (minutes < 1 || minutes > 240)
    throw new Error("Thời gian đọc cần từ 1 đến 240 phút.");
  const entry: ReadingEntry = {
    id: newId(),
    date: input.date,
    book: text(input.book, 120),
    start: input.start,
    end: input.end,
    minutes,
    content: text(input.content, 500),
    ideas: text(input.ideas, 500),
    lesson: text(input.lesson, 500),
    shared: input.shared === true,
    version: READING_VERSION,
  };
  return {
    ...data,
    reading: [...data.reading, entry].sort(
      (a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start),
    ),
  };
}
export function removeReading(data: ResearchData, id: string): ResearchData {
  return { ...data, reading: data.reading.filter((r) => r.id !== id) };
}

/** "Cam kết học tập tập trung": signed on paper; the app keeps the date and the period chosen. */
export function setPledge(
  data: ResearchData,
  signed: boolean,
  period: PledgePeriod | null,
  now = Date.now(),
): ResearchData {
  requireConsent(data);
  if (signed && (!period || !PLEDGE_PERIODS.includes(period)))
    throw new Error("Hãy chọn thời gian em sẽ thực hiện cam kết.");
  return {
    ...data,
    family: {
      ...data.family,
      pledgeSignedAt: signed ? data.family.pledgeSignedAt ?? new Date(now).toISOString() : null,
      pledgePeriod: signed ? period : null,
      version: FAMILY_VERSION,
    },
  };
}
/** "Quy tắc gia đình số": signed on paper by the student and a parent. */
export function setFamilyRules(data: ResearchData, signed: boolean, now = Date.now()): ResearchData {
  requireConsent(data);
  return {
    ...data,
    family: {
      ...data.family,
      rulesSignedAt: signed ? data.family.rulesSignedAt ?? new Date(now).toISOString() : null,
      version: FAMILY_VERSION,
    },
  };
}
export function setScreenTools(data: ResearchData, tools: ScreenTool[]): ResearchData {
  requireConsent(data);
  return {
    ...data,
    family: {
      ...data.family,
      tools: SCREEN_TOOLS.filter((tool) => tools.includes(tool)),
      version: FAMILY_VERSION,
    },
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
      guardianFormConfirmedAt: data.consent.guardianFormAt,
      versions: {
        intervention: INTERVENTION_VERSION,
        instrument: INSTRUMENT_VERSION,
        journal: JOURNAL_VERSION,
        survey: SURVEY_VERSION,
        detox: DETOX_VERSION,
        reading: READING_VERSION,
        family: FAMILY_VERSION,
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
      screenTime: data.screenTime,
      golden: data.golden,
      surveyItems: SURVEY_ITEMS.map((q) => ({
        id: q.id,
        question: q.vi,
        options: Object.fromEntries(q.options.map((o, i) => [SURVEY_ANSWERS[i], o])),
      })),
      surveys: data.surveys,
      detox: data.detox.map((c) => ({
        ...c,
        endAt: new Date(detoxEnd(c)).toISOString(),
        notes: c.notes.map((n) => ({ ...n, text: clean(n.text) })),
        outcome: c.outcome && { ...c.outcome, reflection: clean(c.outcome.reflection) },
      })),
      reading: data.reading.map((r) => ({
        ...r,
        book: clean(r.book),
        content: clean(r.content),
        ideas: clean(r.ideas),
        lesson: clean(r.lesson),
      })),
      family: data.family,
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
  "felt_min",
  "distraction_count",
  "phone_urge_count",
  "focus_rating",
  "feedback_source",
  "support_week",
  "supports_on",
  "family_session",
  "consent_at",
  "guardian_form_at",
  "survey_round",
  "q_awareness",
  "q_entertainment_time",
  "q_self_focus",
  "q_measures",
  "awareness_test_score",
  "chatbot_helpful_chunking",
  "detox_start_at",
  "detox_end_at",
  "detox_result",
  "detox_reasons",
  "note_text",
  "book_title",
  "reading_content",
  "reading_ideas",
  "reading_lesson",
  "shared_with_friends",
  "pledge_signed_at",
  "pledge_period",
  "family_rules_signed_at",
  "screen_tools",
  "tool_minutes",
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
  rows.push({
    ...base,
    record_type: "consent",
    record_id: data.participant ?? "",
    date: data.consent.at ? vietnamDay(Date.parse(data.consent.at)) : "",
    consent_at: data.consent.at ?? "",
    guardian_form_at: data.consent.guardianFormAt ?? "",
  });
  for (const s of data.surveys)
    rows.push({
      ...base,
      record_type: "survey",
      record_id: s.id,
      date: s.date,
      version: s.version,
      survey_round: s.round,
      q_awareness: s.answers.awareness,
      q_entertainment_time: s.answers.entertainment,
      q_self_focus: s.answers.focus,
      q_measures: s.answers.measures,
      awareness_test_score: s.quizScore ?? "",
      chatbot_helpful_chunking: s.chatbotHelpful ?? "",
    });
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
      felt_min: g.feltMinutes,
      completion: g.completion,
      distraction_count: g.distractions,
      phone_urge_count: g.phoneUrges,
      focus_rating: g.focusRating,
      feedback_source: g.feedbackSource,
      support_week: g.supportWeek,
      supports_on: g.supportsOn?.join("|"),
      family_session: g.family,
    });
  for (const [day, minutes] of Object.entries(data.screenTime).sort())
    rows.push({
      ...base,
      record_type: "screen_time",
      record_id: day,
      date: day,
      version: JOURNAL_VERSION,
      tool_minutes: minutes,
    });
  for (const c of data.detox) {
    rows.push({
      ...base,
      record_type: "detox_24h",
      record_id: c.id,
      date: vietnamDay(Date.parse(c.startAt)),
      version: c.version,
      detox_start_at: c.startAt,
      detox_end_at: new Date(detoxEnd(c)).toISOString(),
      detox_result: c.outcome?.result ?? "",
      detox_reasons: c.outcome?.reasons.join("|") ?? "",
      note_text: redactContacts(c.outcome?.reflection ?? ""),
    });
    for (const n of c.notes)
      rows.push({
        ...base,
        record_type: "detox_note",
        record_id: n.id,
        date: vietnamDay(Date.parse(n.at)),
        version: c.version,
        detox_start_at: c.startAt,
        note_text: redactContacts(n.text),
      });
  }
  for (const r of data.reading)
    rows.push({
      ...base,
      record_type: "deep_reading",
      record_id: r.id,
      date: r.date,
      version: r.version,
      start: r.start,
      end: r.end,
      minutes: r.minutes,
      book_title: redactContacts(r.book),
      reading_content: redactContacts(r.content),
      reading_ideas: redactContacts(r.ideas),
      reading_lesson: redactContacts(r.lesson),
      shared_with_friends: r.shared ? 1 : 0,
    });
  const f = data.family;
  if (f.pledgeSignedAt || f.rulesSignedAt || f.tools.length)
    rows.push({
      ...base,
      record_type: "family",
      record_id: "family",
      date: f.pledgeSignedAt || f.rulesSignedAt ? vietnamDay(Date.parse((f.pledgeSignedAt ?? f.rulesSignedAt)!)) : "",
      version: f.version,
      pledge_signed_at: f.pledgeSignedAt ?? "",
      pledge_period: f.pledgePeriod ?? "",
      family_rules_signed_at: f.rulesSignedAt ?? "",
      screen_tools: f.tools.join("|"),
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
