import { useMemo, useState } from "react";
import { FlaskConical } from "lucide-react";
import { english, tr } from "../foundation/language";
import { recommendationPrompt } from "../golden/aiCoach";
import {
  ENERGY_NAMES,
  rankTasks,
  targetLevel,
  weakest,
  type Energy,
  type JournalSummary,
  type PastSession,
} from "../golden/select";
import { TASK_TYPES, textOf } from "../golden/taskBank";
import { CRITERIA, type Scores } from "../research/store";

type History = "none" | "early" | "good";
type JournalPreset = "none" | "entertainment" | "distracted";
type Profile = {
  id: string;
  vi: string;
  en: string;
  grade: number;
  energy: Energy;
  scores: Scores;
  history: History;
  journal?: JournalPreset;
};

/** Simulated students for the demonstration only. Not real people or data. */
export const DEMO_PROFILES: Profile[] = [
  {
    id: "a",
    vi: "Hồ sơ mô phỏng A",
    en: "Simulated profile A",
    grade: 6,
    energy: "low",
    scores: { attention: 2, distraction: 1, reading: 3, persistence: 3, device: 2 },
    history: "none",
  },
  {
    id: "b",
    vi: "Hồ sơ mô phỏng B",
    en: "Simulated profile B",
    grade: 8,
    energy: "medium",
    scores: { attention: 3, distraction: 3, reading: 2, persistence: 2, device: 4 },
    history: "early",
  },
  {
    id: "c",
    vi: "Hồ sơ mô phỏng C",
    en: "Simulated profile C",
    grade: 9,
    energy: "high",
    scores: { attention: 4, distraction: 4, reading: 3, persistence: 4, device: 2 },
    history: "good",
  },
];
const HISTORY: Record<History, { vi: string; en: string; rows: PastSession[] }> = {
  none: { vi: "Chưa có phiên nào", en: "No sessions yet", rows: [] },
  early: {
    vi: "Phiên trước dừng sớm",
    en: "Last session ended early",
    rows: [{ taskId: "doc-tom-tat", taskType: "doc-hieu", completion: "partial", focusRating: 2, endedEarly: true }],
  },
  good: {
    vi: "Hai phiên gần nhất tốt",
    en: "Last two sessions went well",
    rows: [
      { taskId: "quan-sat-15", taskType: "quan-sat", completion: "done", focusRating: 4, endedEarly: false },
      { taskId: "nho-the-giay", taskType: "tri-nho", completion: "done", focusRating: 5, endedEarly: false },
    ],
  },
};

const JOURNAL_PRESETS: Record<JournalPreset, { vi: string; en: string; summary: JournalSummary | null }> = {
  none: { vi: "Chưa ghi Nhật ký 7 ngày", en: "No 7-day journal yet", summary: null },
  entertainment: {
    vi: "Nhật ký: 55% giải trí (165 phút)",
    en: "Journal: 55% entertainment (165 min)",
    summary: {
      entries: 6,
      totalMinutes: 300,
      entertainmentMinutes: 165,
      entertainmentShare: 55,
      distractedStudyLogs: 1,
      avgDayRating: 3.0,
      signals: ["device", "distraction"],
    },
  },
  distracted: {
    vi: "Nhật ký: 3 lượt học bị sao nhãng",
    en: "Journal: 3 distracted study logs",
    summary: {
      entries: 5,
      totalMinutes: 180,
      entertainmentMinutes: 40,
      entertainmentShare: 22,
      distractedStudyLogs: 3,
      avgDayRating: 2.3,
      signals: ["distraction", "persistence"],
    },
  },
};

/** Interactive, offline demonstration of the real task-selection rules. */
export default function SelectionDemo() {
  const [profile, setProfile] = useState<Profile>(DEMO_PROFILES[0]);
  const history = HISTORY[profile.history].rows;
  const journal = JOURNAL_PRESETS[profile.journal ?? "none"].summary;
  const ranked = useMemo(
    () => rankTasks({ grade: profile.grade, energy: profile.energy, scores: profile.scores, history, journal }),
    [profile, history, journal],
  );
  const level = targetLevel(profile.energy, history);
  const weak = weakest(profile.scores);
  const prompt = recommendationPrompt(
    {
      grade: profile.grade,
      energy: profile.energy,
      weakest: weak,
      subject: "",
      recentTypes: history.slice(-3).map((h) => h.taskType),
      journalSummary: journal
        ? {
            entertainmentShare: journal.entertainmentShare,
            distractedStudyLogs: journal.distractedStudyLogs,
            avgDayRating: journal.avgDayRating,
          }
        : null,
      candidates: ranked.slice(0, 6),
    },
    english,
  );
  const set = (patch: Partial<Profile>) => setProfile((p) => ({ ...p, ...patch, id: "custom" }));

  return (
    <div className="pj-demo">
      <p className="pj-sim-badge" role="note">
        <FlaskConical size={14} aria-hidden="true" />
        {tr(
          "DỮ LIỆU MÔ PHỎNG · không phải học sinh thật. Chạy hoàn toàn trên trình duyệt: không cần mạng, không gọi AI, không lưu gì.",
          "SIMULATED DATA · not real students. Runs entirely in the browser: no network, no AI call, nothing saved.",
        )}
      </p>
      <div className="pj-demo-grid">
        <div className="pj-demo-inputs">
          <div className="pj-presets" role="group" aria-label={tr("Hồ sơ mô phỏng", "Simulated profiles")}>
            {DEMO_PROFILES.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`pj-chip${profile.id === p.id ? " active" : ""}`}
                aria-pressed={profile.id === p.id}
                onClick={() => setProfile(p)}
              >
                {tr(p.vi, p.en)}
              </button>
            ))}
          </div>
          <label>
            {tr("Lớp", "Grade")}
            <select value={profile.grade} onChange={(e) => set({ grade: Number(e.target.value) })}>
              {[6, 7, 8, 9].map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </label>
          <label>
            {tr("Năng lượng", "Energy")}
            <select value={profile.energy} onChange={(e) => set({ energy: e.target.value as Energy })}>
              {(Object.keys(ENERGY_NAMES) as Energy[]).map((e) => (
                <option key={e} value={e}>{tr(ENERGY_NAMES[e].vi, ENERGY_NAMES[e].en)}</option>
              ))}
            </select>
          </label>
          <label>
            {tr("Các phiên trước", "Past sessions")}
            <select value={profile.history} onChange={(e) => set({ history: e.target.value as History })}>
              {(Object.keys(HISTORY) as History[]).map((h) => (
                <option key={h} value={h}>{tr(HISTORY[h].vi, HISTORY[h].en)}</option>
              ))}
            </select>
          </label>
          <label>
            {tr("Nhật ký 7 ngày (mô phỏng)", "7-day journal (simulated)")}
            <select
              value={profile.journal ?? "none"}
              onChange={(e) => set({ journal: e.target.value as JournalPreset })}
            >
              {(Object.keys(JOURNAL_PRESETS) as JournalPreset[]).map((j) => (
                <option key={j} value={j}>{tr(JOURNAL_PRESETS[j].vi, JOURNAL_PRESETS[j].en)}</option>
              ))}
            </select>
          </label>
          <fieldset className="pj-sliders">
            <legend>{tr("Tự đánh giá Popcorn Brain (mô phỏng, 1–5)", "Popcorn Brain self-assessment (simulated, 1–5)")}</legend>
            {CRITERIA.map((c) => (
              <label key={c.id}>
                <span>{tr(c.vi, c.en)}</span>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={profile.scores[c.id]}
                  onChange={(e) => set({ scores: { ...profile.scores, [c.id]: Number(e.target.value) } })}
                />
                <output>{profile.scores[c.id]}</output>
              </label>
            ))}
          </fieldset>
        </div>
        <div className="pj-demo-output" aria-live="polite">
          <h4>{tr("Kết quả của bộ quy tắc", "What the rules return")}</h4>
          <ul className="pj-level">
            {level.reasons.map((r) => (
              <li key={r.code}>{tr(r.vi, r.en)}</li>
            ))}
            <li>
              {weak.length
                ? tr(
                    `Tiêu chí thấp nhất: ${weak.map((id) => CRITERIA.find((c) => c.id === id)!.vi).join(", ")}`,
                    `Lowest criteria: ${weak.map((id) => CRITERIA.find((c) => c.id === id)!.en).join(", ")}`,
                  )
                : tr("Các tiêu chí bằng nhau: không ưu tiên tiêu chí nào", "All criteria equal: none prioritised")}
            </li>
          </ul>
          <ol className="pj-ranked">
            {ranked.slice(0, 3).map((r, i) => (
              <li key={r.task.id} className={i === 0 ? "top" : ""}>
                <div className="pj-ranked-head">
                  <strong>{textOf(r.task.title)}</strong>
                  <span className="pj-score">{tr("điểm", "score")} {r.score}</span>
                </div>
                <small>
                  {textOf(TASK_TYPES[r.task.type])} · {tr("độ khó", "difficulty")} {r.task.difficulty}/3
                </small>
                <ul>
                  {r.reasons.map((x) => (
                    <li key={x.code}>
                      <span className={`pj-points${x.points < 0 ? " minus" : ""}`}>{x.points > 0 ? `+${x.points}` : x.points}</span>
                      {tr(x.vi, x.en)}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <details className="pj-prompt">
            <summary>{tr("Xem yêu cầu sẽ gửi tới AI (chỉ xem trước, không gửi)", "Preview the request the AI would receive (not sent)")}</summary>
            <pre>{prompt}</pre>
          </details>
        </div>
      </div>
    </div>
  );
}
