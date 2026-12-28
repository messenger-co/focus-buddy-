/**
 * Hand-in by QR code: no network, no account, no file.
 *
 * At the end of the study period a student who has confirmed the parents'
 * consent form (Phiếu IVd) can show a QR code that holds an anonymous summary
 * of their own research record: counts, sums, 1–5 scores and multiple-choice
 * answers, plus the pseudonymous participant code so that scanning the same
 * student twice replaces the earlier summary instead of counting them twice.
 * It holds no name, no free text and no date or time of any single record.
 *
 * The teacher's device reads the code with its camera and adds it to class
 * totals kept in that browser only. Sums travel instead of averages, so class
 * means are exact.
 *
 * SUMMARY_FORMAT names this layout. Bump it when a field is added, removed or
 * changes meaning, including when INSTRUMENT_VERSION or SURVEY_VERSION
 * changes, because the summary carries those scores and answers.
 */
import { SAMPLE_CODE, sampleRole } from "../sample/role";
import { CLASS_SCAN_PATH } from "./paths";
import { goldenWeekly, isFullSession, PURPOSE_ORDER, usageByDay, usageTotals } from "./analysis";
import {
  CRITERIA,
  CRITERION_IDS,
  INTERVENTION_VERSION,
  indexOf,
  PARTICIPANT_CODE,
  SCREEN_TOOLS,
  SURVEY_ITEM_IDS,
  type ChatbotHelpful,
  type CriterionId,
  type GoldenRecord,
  type Purpose,
  type ResearchData,
  type Scores,
  type SurveyAnswer,
  type SurveyItemId,
} from "./store";

export const SUMMARY_FORMAT = "FBS1";
/**
 * Longest summary offered as a QR code. Past this the code gets too dense to
 * read from a phone screen, and the student hands in the exported file instead.
 */
export const MAX_SUMMARY_CHARS = 600;
/** Teacher's device: the scanned summaries, kept in this browser only. */
export const CLASS_KEY = "focus-buddy-class-summaries-v1";

export type Answers = Record<SurveyItemId, SurveyAnswer>;
export type WeekTotals = {
  sessions: number;
  full: number;
  /** Sessions with at least one self-reported distraction. */
  distracted: number;
  urgeSessions: number;
  urges: number;
};
export type StudentSummary = {
  participant: string;
  /** Intervention version of the app that made the summary. */
  version: string;
  index: { assessments: number; baseline: Scores | null; latest: Scores | null };
  survey: {
    pre: Answers | null;
    preQuiz: number | null;
    post: Answers | null;
    postQuiz: number | null;
    chatbotHelpful: ChatbotHelpful | null;
  };
  golden: {
    sessions: number;
    full: number;
    completed: number;
    endedEarly: number;
    /** Sum of focused minutes, one decimal. */
    focusedMinutes: number;
    distractions: number;
    /** Sum of the 1–5 focus ratings. */
    ratingSum: number;
    urgeSessions: number;
    urges: number;
    familyBothDone: number;
  };
  /** Week 1 starts on the day of the student's first session, as on the progress page. */
  weeks: WeekTotals[];
  /** 7-day journal: days with entries and whole minutes per purpose. */
  journal: { days: number } & Record<Purpose, number>;
  detox: { recorded: number; done: number };
  reading: { entries: number; minutes: number };
  family: { pledge: boolean; rules: boolean; tools: number };
};

const round1 = (n: number) => Math.round(n * 10) / 10;

/** The QR hand-in opens only after consent and the confirmed Phiếu IVd. */
export const summaryReady = (data: ResearchData) =>
  data.consent.granted && Boolean(data.consent.guardianFormAt) && Boolean(data.participant);

export function summarize(data: ResearchData): StudentSummary | null {
  const participant = data.participant;
  if (!participant || !summaryReady(data)) return null;
  const a = data.assessments;
  const pre = data.surveys.find((s) => s.round === "pre") ?? null;
  const post = data.surveys.find((s) => s.round === "post") ?? null;
  const g = data.golden;
  const count = (pick: (r: GoldenRecord) => boolean) => g.filter(pick).length;
  const sum = (pick: (r: GoldenRecord) => number) => g.reduce((s, r) => s + pick(r), 0);
  const journal = usageTotals(usageByDay(data));
  return {
    participant,
    version: INTERVENTION_VERSION,
    index: {
      assessments: a.length,
      baseline: a.length ? { ...a[0].scores } : null,
      latest: a.length > 1 ? { ...a[a.length - 1].scores } : null,
    },
    survey: {
      pre: pre ? { ...pre.answers } : null,
      preQuiz: pre?.quizScore ?? null,
      post: post ? { ...post.answers } : null,
      postQuiz: post?.quizScore ?? null,
      chatbotHelpful: post?.chatbotHelpful ?? null,
    },
    golden: {
      sessions: g.length,
      full: count(isFullSession),
      completed: count((r) => r.completion === "done"),
      endedEarly: count((r) => r.endedEarly),
      focusedMinutes: round1(sum((r) => r.focusedMinutes)),
      distractions: sum((r) => r.distractions),
      ratingSum: sum((r) => r.focusRating),
      urgeSessions: count((r) => r.phoneUrges !== null),
      urges: sum((r) => r.phoneUrges ?? 0),
      familyBothDone: count((r) => r.family === "both-done"),
    },
    weeks: goldenWeekly(data).map((w) => ({
      sessions: w.sessions,
      full: w.full,
      distracted: w.distracted,
      urgeSessions: w.urgeSessions,
      urges: w.urges,
    })),
    journal: {
      days: journal.loggedDays,
      study: Math.round(journal.minutes.study),
      contact: Math.round(journal.minutes.contact),
      entertainment: Math.round(journal.minutes.entertainment),
    },
    detox: {
      recorded: data.detox.filter((c) => c.outcome).length,
      done: data.detox.filter((c) => c.outcome?.result === "done").length,
    },
    reading: {
      entries: data.reading.length,
      minutes: Math.round(data.reading.reduce((s, r) => s + r.minutes, 0)),
    },
    family: {
      pledge: Boolean(data.family.pledgeSignedAt),
      rules: Boolean(data.family.rulesSignedAt),
      tools: data.family.tools.length,
    },
  };
}

const HELPFUL_CODE: Record<ChatbotHelpful, string> = { yes: "y", no: "n", unused: "u" };
const scoreDigits = (s: Scores | null) => (s ? CRITERION_IDS.map((id) => s[id]).join("") : "");
const answerLetters = (a: Answers | null) => (a ? SURVEY_ITEM_IDS.map((id) => a[id]).join("") : "");
const optional = (n: number | null) => (n === null ? "" : String(n));

/** One line of ASCII, e.g. "FBS1;p=FB-7QK2MX;v=fb-golden-1.5;i=2,34232,45343;…". */
export function encodeSummary(s: StudentSummary): string {
  const g = s.golden;
  const survey = s.survey;
  return [
    SUMMARY_FORMAT,
    `p=${s.participant}`,
    `v=${s.version}`,
    `i=${s.index.assessments},${scoreDigits(s.index.baseline)},${scoreDigits(s.index.latest)}`,
    `s=${answerLetters(survey.pre)},${optional(survey.preQuiz)},${answerLetters(survey.post)},${optional(survey.postQuiz)},${survey.chatbotHelpful ? HELPFUL_CODE[survey.chatbotHelpful] : ""}`,
    `g=${[g.sessions, g.full, g.completed, g.endedEarly, g.focusedMinutes, g.distractions, g.ratingSum, g.urgeSessions, g.urges, g.familyBothDone].join(",")}`,
    `w=${s.weeks.map((w) => [w.sessions, w.full, w.distracted, w.urgeSessions, w.urges].join(",")).join("/")}`,
    `j=${[s.journal.days, s.journal.study, s.journal.contact, s.journal.entertainment].join(",")}`,
    `d=${s.detox.recorded},${s.detox.done}`,
    `r=${s.reading.entries},${s.reading.minutes}`,
    `f=${s.family.pledge ? 1 : 0},${s.family.rules ? 1 : 0},${s.family.tools}`,
  ].join(";");
}

const KEYS = ["p", "v", "i", "s", "g", "w", "j", "d", "r", "f"] as const;
type Key = (typeof KEYS)[number];
const VERSION = /^[a-z0-9][a-z0-9.-]{0,31}$/;
const MAX_WEEKS = 60;

/** Any malformed or inconsistent field rejects the whole code. */
class NotASummary extends Error {}
const reject = (): never => {
  throw new NotASummary();
};
const parts = (v: string, n: number) => {
  const out = v.split(",");
  return out.length === n ? out : reject();
};
const whole = (v: string, max = 99_999) => {
  if (!/^(0|[1-9]\d{0,5})$/.test(v)) reject();
  const n = Number(v);
  return n <= max ? n : reject();
};
const decimal = (v: string, max: number) => {
  if (!/^(0|[1-9]\d{0,6})(\.\d{1,2})?$/.test(v)) reject();
  const n = Number(v);
  return n <= max ? n : reject();
};
const flag = (v: string) => (v === "1" ? true : v === "0" ? false : reject());
const scores = (v: string): Scores | null =>
  v === ""
    ? null
    : /^[1-5]{5}$/.test(v)
      ? (Object.fromEntries(CRITERION_IDS.map((id, i) => [id, Number(v[i])])) as Scores)
      : reject();
const answers = (v: string): Answers | null =>
  v === ""
    ? null
    : /^[A-D]{4}$/.test(v)
      ? (Object.fromEntries(SURVEY_ITEM_IDS.map((id, i) => [id, v[i]])) as Answers)
      : reject();
const helpful = (v: string): ChatbotHelpful | null => {
  if (v === "") return null;
  const found = (Object.keys(HELPFUL_CODE) as ChatbotHelpful[]).find((k) => HELPFUL_CODE[k] === v);
  return found ?? reject();
};
const atMost = (part: number, total: number) => (part <= total ? part : reject());

function parse(f: Record<Key, string>): StudentSummary {
  if (!PARTICIPANT_CODE.test(f.p) || !VERSION.test(f.v)) reject();

  const [n, first, last] = parts(f.i, 3);
  const assessments = whole(n, 999);
  const baseline = scores(first);
  const latest = scores(last);
  if ((assessments > 0) !== (baseline !== null) || (assessments > 1) !== (latest !== null)) reject();

  const [preA, preQ, postA, postQ, help] = parts(f.s, 5);
  const pre = answers(preA);
  const post = answers(postA);
  const preQuiz = preQ === "" ? null : decimal(preQ, 10);
  const postQuiz = postQ === "" ? null : decimal(postQ, 10);
  const chatbotHelpful = helpful(help);
  if ((!pre && preQuiz !== null) || (!post && (postQuiz !== null || chatbotHelpful))) reject();

  const gv = parts(f.g, 10);
  const sessions = whole(gv[0]);
  const golden = {
    sessions,
    full: atMost(whole(gv[1]), sessions),
    completed: atMost(whole(gv[2]), sessions),
    endedEarly: atMost(whole(gv[3]), sessions),
    focusedMinutes: decimal(gv[4], 9_999_999),
    distractions: whole(gv[5], 999_999),
    ratingSum: whole(gv[6], 5 * sessions),
    urgeSessions: atMost(whole(gv[7]), sessions),
    urges: whole(gv[8], 999_999),
    familyBothDone: atMost(whole(gv[9]), sessions),
  };
  if (golden.ratingSum < sessions || (golden.urgeSessions === 0 && golden.urges > 0)) reject();

  const weeks = f.w === "" ? [] : f.w.split("/");
  if (weeks.length > MAX_WEEKS || (sessions === 0) !== (weeks.length === 0)) reject();
  const weekRows = weeks.map((w): WeekTotals => {
    const [s, full, distracted, urgeSessions, urges] = parts(w, 5).map((v) => whole(v));
    return { sessions: s, full: atMost(full, s), distracted: atMost(distracted, s), urgeSessions: atMost(urgeSessions, s), urges };
  });
  const total = (pick: (w: WeekTotals) => number) => weekRows.reduce((t, w) => t + pick(w), 0);
  if (
    total((w) => w.sessions) !== sessions ||
    total((w) => w.full) !== golden.full ||
    total((w) => w.urgeSessions) !== golden.urgeSessions ||
    total((w) => w.urges) !== golden.urges
  )
    reject();

  const [days, study, contact, entertainment] = parts(f.j, 4);
  const [recorded, done] = parts(f.d, 2).map((v) => whole(v, 999));
  const [entries, minutes] = parts(f.r, 2);
  const [pledge, rules, tools] = parts(f.f, 3);
  return {
    participant: f.p,
    version: f.v,
    index: { assessments, baseline, latest },
    survey: { pre, preQuiz, post, postQuiz, chatbotHelpful },
    golden,
    weeks: weekRows,
    journal: { days: whole(days, 7), study: whole(study), contact: whole(contact), entertainment: whole(entertainment) },
    detox: { recorded, done: atMost(done, recorded) },
    reading: { entries: whole(entries, 9_999), minutes: whole(minutes, 999_999) },
    family: { pledge: flag(pledge), rules: flag(rules), tools: whole(tools, SCREEN_TOOLS.length) },
  };
}

/** The summary in a scanned code, or null for anything that is not a valid summary. */
export function decodeSummary(text: string): StudentSummary | null {
  if (typeof text !== "string" || text.length > MAX_SUMMARY_CHARS) return null;
  const [head, ...rest] = text.split(";");
  if (head !== SUMMARY_FORMAT || rest.length !== KEYS.length) return null;
  const fields: Partial<Record<Key, string>> = {};
  for (const part of rest) {
    const eq = part.indexOf("=");
    const key = part.slice(0, eq) as Key;
    if (eq < 1 || !KEYS.includes(key) || key in fields) return null;
    fields[key] = part.slice(eq + 1);
  }
  try {
    return parse(fields as Record<Key, string>);
  } catch (error) {
    if (error instanceof NotASummary) return null;
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Teacher's device

export type ScannedStudent = { summary: StudentSummary; scannedAt: string };
type Stored = { text: string; scannedAt: string };

/** Results that were read before a teacher had an account, or outside any of their classes. */
export const UNFILED = "";
/** A teacher with an account keeps every class apart, by the id of the class. */
const classKey = (id: string) => (id === UNFILED ? CLASS_KEY : `${CLASS_KEY}/${id}`);

export function readClass(storage: Pick<Storage, "getItem"> = localStorage, id = UNFILED): ScannedStudent[] {
  try {
    const raw: unknown = JSON.parse(storage.getItem(classKey(id)) ?? "[]");
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    return raw.flatMap((row: Partial<Stored>) => {
      const summary = typeof row?.text === "string" ? decodeSummary(row.text) : null;
      const at = typeof row?.scannedAt === "string" ? row.scannedAt : "";
      if (!summary || Number.isNaN(Date.parse(at)) || seen.has(summary.participant)) return [];
      seen.add(summary.participant);
      return [{ summary, scannedAt: at }];
    });
  } catch {
    return [];
  }
}

export function saveClass(list: ScannedStudent[], storage: Pick<Storage, "setItem"> = localStorage, id = UNFILED): boolean {
  try {
    const rows: Stored[] = list.map((s) => ({ text: encodeSummary(s.summary), scannedAt: s.scannedAt }));
    storage.setItem(classKey(id), JSON.stringify(rows));
    return true;
  } catch {
    return false;
  }
}

/** Puts all results of one class into another; a student who is in both keeps the newer summary. False: nothing was moved. */
export function moveClass(from: string, to: string, storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> = localStorage): boolean {
  const moving = readClass(storage, from);
  if (from === to || !moving.length) return true;
  const list = readClass(storage, to);
  for (const one of moving) {
    const at = list.findIndex((s) => s.summary.participant === one.summary.participant);
    if (at < 0) list.push(one);
    else if (Date.parse(one.scannedAt) > Date.parse(list[at].scannedAt)) list[at] = one;
  }
  if (!saveClass(list, storage, to)) return false;
  storage.removeItem(classKey(from));
  return true;
}

export type ScanResult =
  | { outcome: "invalid" }
  /** The code of a look round with made-up data (src/sample): nobody's result. */
  | { outcome: "sample" }
  | { outcome: "added" | "updated" | "same"; list: ScannedStudent[]; participant: string };

/** Query key that carries the summary in the teacher-page link inside the QR code. */
export const SUMMARY_PARAM = "m";

/**
 * What the QR code holds: a link to the teacher page with the summary after the #, so a
 * teacher can scan it with any camera app and the page opens. Browsers never send the part
 * after # to the web server; the summary uses only characters that are safe there as they are.
 */
export const summaryLink = (text: string, appUrl: string) =>
  `${appUrl}#${CLASS_SCAN_PATH}?${SUMMARY_PARAM}=${text}`;

/** The summary text in a scanned code: the code itself, or the summary inside a summary link. */
export function summaryText(scanned: string): string {
  const t = scanned.trim();
  if (t.startsWith(SUMMARY_FORMAT + ";")) return t;
  const marker = `${CLASS_SCAN_PATH}?${SUMMARY_PARAM}=`;
  const at = t.indexOf(marker);
  return at >= 0 ? t.slice(at + marker.length).split("&")[0] : t;
}

/** Adds a scanned code; a newer summary from the same participant replaces the older one. */
export function addScan(list: ScannedStudent[], text: string, now = Date.now()): ScanResult {
  const summary = decodeSummary(summaryText(text));
  if (!summary) return { outcome: "invalid" };
  const { participant } = summary;
  if (participant.startsWith(SAMPLE_CODE) && !sampleRole()) return { outcome: "sample" };
  const old = list.find((s) => s.summary.participant === participant);
  if (old && encodeSummary(old.summary) === encodeSummary(summary)) return { outcome: "same", list, participant };
  const entry = { summary, scannedAt: new Date(now).toISOString() };
  return old
    ? { outcome: "updated", list: list.map((s) => (s === old ? entry : s)), participant }
    : { outcome: "added", list: [...list, entry], participant };
}

export const removeScan = (list: ScannedStudent[], participant: string) =>
  list.filter((s) => s.summary.participant !== participant);

type Tally = Record<SurveyAnswer, number>;
const emptyTally = (): Tally => ({ A: 0, B: 0, C: 0, D: 0 });
const mean = (values: number[], digits = 1) =>
  values.length ? Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 10 ** digits) / 10 ** digits : null;
const ratio = (part: number, whole: number, digits = 1) =>
  whole ? Math.round((part / whole) * 10 ** digits) / 10 ** digits : null;

export type ClassWeek = {
  week: number;
  students: number;
  sessions: number;
  full: number;
  distracted: number;
  /** distracted ÷ sessions × 100, one decimal. */
  distractionRate: number | null;
  urgeSessions: number;
  avgUrges: number | null;
};

/** Class-level descriptive totals; every mean says what it is taken over. */
export function classTotals(list: ScannedStudent[]) {
  const all = list.map((s) => s.summary);
  const paired = all.filter((s) => s.index.baseline && s.index.latest);
  const baselines = all.flatMap((s) => (s.index.baseline ? [s.index.baseline] : []));
  const survey = (round: "pre" | "post") => {
    const rows = all.flatMap((s) => {
      const a = s.survey[round];
      return a ? [a] : [];
    });
    const counts = Object.fromEntries(
      SURVEY_ITEM_IDS.map((id) => {
        const tally = emptyTally();
        for (const r of rows) tally[r[id]] += 1;
        return [id, tally];
      }),
    ) as Record<SurveyItemId, Tally>;
    const quiz = all.flatMap((s) => {
      const q = round === "pre" ? s.survey.preQuiz : s.survey.postQuiz;
      return q === null ? [] : [q];
    });
    return { students: rows.length, counts, quizStudents: quiz.length, quizMean: mean(quiz, 2) };
  };
  const g = all.map((s) => s.golden);
  const gsum = (pick: (x: StudentSummary["golden"]) => number) => g.reduce((t, x) => t + pick(x), 0);
  const sessions = gsum((x) => x.sessions);
  const urgeSessions = gsum((x) => x.urgeSessions);
  const weekCount = Math.max(0, ...all.map((s) => s.weeks.length));
  const weeks: ClassWeek[] = Array.from({ length: weekCount }, (_, i) => {
    const rows = all.flatMap((s) => (s.weeks[i] ? [s.weeks[i]] : []));
    const wsum = (pick: (w: WeekTotals) => number) => rows.reduce((t, w) => t + pick(w), 0);
    const n = wsum((w) => w.sessions);
    const us = wsum((w) => w.urgeSessions);
    return {
      week: i + 1,
      students: rows.filter((w) => w.sessions > 0).length,
      sessions: n,
      full: wsum((w) => w.full),
      distracted: wsum((w) => w.distracted),
      distractionRate: ratio(wsum((w) => w.distracted) * 100, n),
      urgeSessions: us,
      avgUrges: ratio(wsum((w) => w.urges), us),
    };
  });
  const journalRows = all.filter((s) => s.journal.days > 0);
  const minutes = Object.fromEntries(
    PURPOSE_ORDER.map((p) => [p, journalRows.reduce((t, s) => t + s.journal[p], 0)]),
  ) as Record<Purpose, number>;
  const journalTotal = PURPOSE_ORDER.reduce((t, p) => t + minutes[p], 0);
  const helpful = { yes: 0, no: 0, unused: 0 } satisfies Record<ChatbotHelpful, number>;
  for (const s of all) if (s.survey.chatbotHelpful) helpful[s.survey.chatbotHelpful] += 1;
  return {
    students: all.length,
    versions: [...new Set(all.map((s) => s.version))].sort(),
    index: {
      baselineStudents: baselines.length,
      baselineMean: mean(baselines.map(indexOf), 2),
      pairedStudents: paired.length,
      pairedBaselineMean: mean(paired.map((s) => indexOf(s.index.baseline as Scores)), 2),
      pairedLatestMean: mean(paired.map((s) => indexOf(s.index.latest as Scores)), 2),
      criteria: CRITERIA.map((c) => ({
        id: c.id as CriterionId,
        name: c.vi,
        baseline: mean(paired.map((s) => (s.index.baseline as Scores)[c.id]), 2),
        latest: mean(paired.map((s) => (s.index.latest as Scores)[c.id]), 2),
      })),
    },
    survey: { pre: survey("pre"), post: survey("post"), helpful },
    golden: {
      students: g.filter((x) => x.sessions > 0).length,
      sessions,
      full: gsum((x) => x.full),
      completed: gsum((x) => x.completed),
      endedEarly: gsum((x) => x.endedEarly),
      completionRate: ratio(gsum((x) => x.completed) * 100, sessions, 0),
      avgFocusedMinutes: ratio(gsum((x) => x.focusedMinutes), sessions),
      avgDistractions: ratio(gsum((x) => x.distractions), sessions),
      avgRating: ratio(gsum((x) => x.ratingSum), sessions),
      urgeSessions,
      avgUrges: ratio(gsum((x) => x.urges), urgeSessions),
      familyBothDone: gsum((x) => x.familyBothDone),
    },
    weeks,
    journal: {
      students: journalRows.length,
      minutes,
      total: journalTotal,
      share: Object.fromEntries(
        PURPOSE_ORDER.map((p) => [p, journalTotal ? Math.round((minutes[p] / journalTotal) * 100) : 0]),
      ) as Record<Purpose, number>,
    },
    detox: {
      students: all.filter((s) => s.detox.recorded > 0).length,
      recorded: all.reduce((t, s) => t + s.detox.recorded, 0),
      done: all.reduce((t, s) => t + s.detox.done, 0),
    },
    reading: {
      students: all.filter((s) => s.reading.entries > 0).length,
      entries: all.reduce((t, s) => t + s.reading.entries, 0),
      minutes: all.reduce((t, s) => t + s.reading.minutes, 0),
    },
    family: {
      pledge: all.filter((s) => s.family.pledge).length,
      rules: all.filter((s) => s.family.rules).length,
      tools: all.filter((s) => s.family.tools > 0).length,
    },
  };
}
export type ClassTotals = ReturnType<typeof classTotals>;

const CSV_HEAD = [
  "participant_code",
  "scanned_at",
  "intervention_version",
  "summary_format",
  "assessments",
  ...CRITERION_IDS.map((id) => `baseline_${id}`),
  ...CRITERION_IDS.map((id) => `latest_${id}`),
  ...SURVEY_ITEM_IDS.map((id) => `pre_${id}`),
  "pre_quiz",
  ...SURVEY_ITEM_IDS.map((id) => `post_${id}`),
  "post_quiz",
  "chatbot_helpful",
  "golden_sessions",
  "golden_full",
  "golden_completed",
  "golden_ended_early",
  "golden_focused_min_sum",
  "golden_distractions_sum",
  "golden_rating_sum",
  "golden_urge_sessions",
  "golden_phone_urges_sum",
  "golden_family_both_done",
  "golden_weeks",
  "journal_days",
  ...PURPOSE_ORDER.map((p) => `journal_${p}_min`),
  "detox_recorded",
  "detox_done",
  "reading_entries",
  "reading_min",
  "pledge_signed",
  "rules_signed",
  "screen_tools",
];

const cell = (v: string | number | boolean | null) => {
  const s = v === null ? "" : typeof v === "boolean" ? (v ? "1" : "0") : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** One row per scanned student, for the research team; the week column is "sessions,full,distracted,urge sessions,urges" per week, weeks joined by "/". */
export function classCSV(list: ScannedStudent[]): string {
  const rows = list.map(({ summary: s, scannedAt }) => [
    s.participant,
    scannedAt,
    s.version,
    SUMMARY_FORMAT,
    s.index.assessments,
    ...CRITERION_IDS.map((id) => s.index.baseline?.[id] ?? null),
    ...CRITERION_IDS.map((id) => s.index.latest?.[id] ?? null),
    ...SURVEY_ITEM_IDS.map((id) => s.survey.pre?.[id] ?? null),
    s.survey.preQuiz,
    ...SURVEY_ITEM_IDS.map((id) => s.survey.post?.[id] ?? null),
    s.survey.postQuiz,
    s.survey.chatbotHelpful,
    s.golden.sessions,
    s.golden.full,
    s.golden.completed,
    s.golden.endedEarly,
    s.golden.focusedMinutes,
    s.golden.distractions,
    s.golden.ratingSum,
    s.golden.urgeSessions,
    s.golden.urges,
    s.golden.familyBothDone,
    s.weeks.map((w) => [w.sessions, w.full, w.distracted, w.urgeSessions, w.urges].join(",")).join("/"),
    s.journal.days,
    ...PURPOSE_ORDER.map((p) => s.journal[p]),
    s.detox.recorded,
    s.detox.done,
    s.reading.entries,
    s.reading.minutes,
    s.family.pledge,
    s.family.rules,
    s.family.tools,
  ]);
  return [CSV_HEAD, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
