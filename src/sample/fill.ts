import { OWNER_KEY } from "../account/shelf";
import { CARE_KEY, type Care, type Need } from "../care/care";
import { CASE_KEY } from "../case/useCase";
import { DOORS_KEY, wholeSessions } from "../doors/doors";
import { LETTER_KEY, sealLetter } from "../feed/letter";
import { GOLDEN_PREFIX, MISSION_PREFIX } from "../golden/prefix";
import { findTask, textOf } from "../golden/taskBank";
import { saveClass } from "../research/classSummary";
import { emptyResearch, RESEARCH_KEY, type ResearchData } from "../research/store";
import { createDemoProgress, DEMO_STORAGE_KEY, vietnamDay, type FocusSession } from "../state";
import { TEACHES_KEY } from "../teacher/trusted";
import { FULL_CLASS, handedIn, ownWeeks } from "./classroom";
import { roomTalk, ROOM_KEY, ROOM_PROFILE_KEY } from "./room";
import { SAMPLE_IDS, type SampleRole } from "./role";
import { sampleStore } from "./store";
import { STUDY_DAYS, TASKS } from "./weeks";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Days of the study on which the student also timed something without the guide. */
const TIMED = [4, 9, 15, 19, 25, 30, 36, 40, 44, 47];
/** On two of them it was a part of the story: the third waits for the visitor. */
const STORY: Record<number, string> = { 44: "vu-an-1", 47: "vu-an-2" };

const CARED: readonly (readonly [daysAgo: number, need: Need])[] = [[2.6, "doc"], [1.4, "dao"]];

/** The clock's own list: every session of the record, and some that were only timed. The newest comes first. */
function sessions(data: ResearchData, now: number): FocusSession[] {
  const one = (at: string, minutes: number, task: string, prefix: string): FocusSession => {
    const start = Date.parse(at);
    const whole = minutes >= 20;
    const end = new Date(start + minutes * MINUTE).toISOString();
    return {
      id: `mau-phien-${start.toString(36)}`,
      started_at: at,
      ends_at: new Date(start + 20 * MINUTE).toISOString(),
      status: whole ? "completed" : "cancelled",
      ...(whole ? { completed_at: end, break_ends_at: new Date(start + 25 * MINUTE).toISOString(), break_dismissed: true } : { cancelled_at: end }),
      mode: "classic",
      minutes: 20,
      break_minutes: 5,
      goal: textOf(findTask(task)!.title),
      task_id: prefix + task,
      paused_ms: 0,
    };
  };
  const guided = data.golden.map((g) => one(g.startedAt, g.focusedMinutes, g.taskId, GOLDEN_PREFIX));
  const timed = TIMED.map((day, i) =>
    one(new Date(`${vietnamDay(now - (STUDY_DAYS - 1 - day) * DAY)}T16:10:00+07:00`).toISOString(), 20, STORY[day] ?? TASKS[(i * 3 + 1) % TASKS.length], MISSION_PREFIX),
  );
  return [...guided, ...timed].filter((s) => Date.parse(s.ends_at) < now).sort((a, b) => b.started_at.localeCompare(a.started_at));
}

const LETTER = `Gửi mình của bảy tuần nữa,

Hôm nay mình xem điện thoại hơn ba tiếng, học bài thì cứ 5 phút lại mở máy ra. Mình muốn tới lúc đọc thư này, mình ngồi được trọn 20 phút mà không nghĩ tới nó.

Nếu chưa được thì cũng không sao, cứ làm tiếp nhé.

Minh Anh`;

/** Everything the pages would find in the browser of this student, or of this teacher. */
export function fillSample(role: SampleRole, now = Date.now(), tab: Storage = sessionStorage): void {
  const store = sampleStore(role, tab);
  store.clear();
  const keep = (key: string, value: unknown) => store.setItem(key, JSON.stringify(value));
  keep(OWNER_KEY, { id: SAMPLE_IDS[role], role });
  store.setItem("focus-buddy-visited-v1", "1");
  keep(ROOM_KEY, roomTalk(now));
  if (role === "teacher") {
    saveClass(handedIn(now), store, FULL_CLASS.id);
    store.setItem(TEACHES_KEY, SAMPLE_IDS.teacher);
    return;
  }
  const data = ownWeeks(now);
  keep(RESEARCH_KEY, data);
  const rows = sessions(data, now);
  keep(DEMO_STORAGE_KEY, { ...createDemoProgress(), focus_sessions: rows });
  keep(ROOM_PROFILE_KEY, { alias: "Minh Anh", className: "8A", buddy: "fox", status: "focusing", configured: true });
  // Buddy has been looked after, and two turns are left for the visitor.
  const given = CARED.map(([daysAgo, need]) => ({ at: now - daysAgo * DAY, need }));
  keep(CARE_KEY, { since: now - 3.4 * DAY, base: wholeSessions(rows) - given.length - 2, count: given.length, given } satisfies Care);
  keep(CASE_KEY, { "vu-an-1": new Date(now - 4 * DAY).toISOString() });
  // Three doors are open, and there are keys left for the others.
  const opened = (daysAgo: number) => new Date(now - daysAgo * DAY).toISOString();
  keep(DOORS_KEY, { seen: { thuyen: opened(40), "dong-ho": opened(33), "hai-viec": opened(20), "mau-chu": opened(6) }, open: { thuyen: opened(40), "dong-ho": opened(33), "hai-viec": opened(20) }, marks: {} });
  // The letter the student wrote to themselves on the first day opens today.
  keep(LETTER_KEY, sealLetter([], LETTER, now - STUDY_DAYS * DAY, { ...emptyResearch(), assessments: data.assessments.slice(0, 1) }));
}
