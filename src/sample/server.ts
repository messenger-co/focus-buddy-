import { AccountError } from "../account/server";
import type { Board, ClassLights, ClassLive, ClassWorks, CodedClass, Day, JoinedClass, Letter, Listing, SentLetter, SentWork } from "../streak/server";
import { CLASS_CODE, FULL_CLASS, MEMBERS, NEW_CLASS, NEW_CLASS_CODE, PAGES, pictureUrl, titleOf } from "./classroom";
import { dice } from "./dice";
import { SAMPLE_IDS, SAMPLE_SERVER, STUDENT_NAME, TEACHER_NAME } from "./role";

/*
 * Answers what the pages ask of the database while somebody looks round with made-up data. What is
 * done here, such as a letter written by the teacher, is there for the student a moment later, and
 * is gone with the tab.
 */
const HOUR = 3_600_000;
type Written = { id: string; to: string | null; body: string; at: string; opened: string[] };
type Sent = { id: string; title: string; at: string; seen: boolean; image: string; thumb: string };
type State = { lights: number; target: number; sat: boolean; since: number; letters: Written[]; seen: string[]; gone: string[]; left: string[]; sent: Sent[]; board: Listing | null; inClass: boolean };

const fresh = (now: number): State => ({
  lights: 0,
  target: 100,
  sat: false,
  since: now,
  letters: [
    { id: "mau-thu-1", to: null, body: "Tuần này cả lớp mình cùng thử “24 giờ không Bỏng ngô” nhé. Ai làm được thì thứ Hai kể cho cô nghe một chuyện vui.", at: new Date(now - 52 * HOUR).toISOString(), opened: MEMBERS.slice(1, 15).map((one) => one.id) },
    { id: "mau-thu-2", to: MEMBERS[5].id, body: "Cô đọc bài “Đoán rồi đo” của em rồi. Em nhận ra mình hay đoán ngắn hơn thật, nhận xét ấy rất hay.", at: new Date(now - 20 * HOUR).toISOString(), opened: [MEMBERS[5].id] },
  ],
  seen: PAGES.filter((page) => page.seen).map((page) => page.id),
  gone: [],
  left: [],
  sent: [],
  board: { name: STUDENT_NAME, class: FULL_CLASS.name },
  inClass: true,
});
let kept: State | null = null;
function state(): State {
  if (kept) return kept;
  try {
    kept = JSON.parse(sessionStorage.getItem(SAMPLE_SERVER) ?? "null") as State | null;
  } catch {
    kept = null;
  }
  return (kept ??= fresh(Date.now()));
}
function save(change: Partial<State>): void {
  kept = { ...state(), ...change };
  try {
    sessionStorage.setItem(SAMPLE_SERVER, JSON.stringify(kept));
  } catch {
    // A photo may be too big to be kept; this page still knows it.
  }
}

const asText = async (url: string): Promise<string> => {
  const picture = await fetch(url).then(
    (answer) => (answer.ok ? answer.blob() : null),
    () => null,
  );
  if (!picture) throw new AccountError("Chưa mở được ảnh mẫu. Kiểm tra mạng rồi thử lại.", undefined, "offline");
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(picture);
  });
};
const members = () => MEMBERS.filter((one) => !state().left.includes(one.id) && (state().inClass || one.id !== SAMPLE_IDS.student));

type Work = { id: string; student: string; title: string; at: string; seen: boolean; thumb: () => Promise<string>; image: () => Promise<string> };
function works(): Work[] {
  const { since, seen, gone, sent } = state();
  return [
    ...sent.map((one) => ({ ...one, student: SAMPLE_IDS.student, thumb: async () => one.thumb, image: async () => one.image })),
    ...PAGES.map((page) => ({
      id: page.id,
      student: page.student,
      title: titleOf(page.task),
      at: new Date(since - page.hoursAgo * HOUR).toISOString(),
      seen: seen.includes(page.id),
      thumb: () => asText(pictureUrl(page.file, true)),
      image: () => asText(pictureUrl(page.file)),
    })),
  ]
    .filter((one) => !gone.includes(one.id))
    .sort((a, b) => b.at.localeCompare(a.at));
}
const nameOf = (id: string) => MEMBERS.find((one) => one.id === id)?.name ?? "";
const joined: JoinedClass = { id: FULL_CLASS.id, name: FULL_CLASS.name, teacher: TEACHER_NAME };
const lettersFor = (id: string): Letter[] =>
  state()
    .letters.filter((one) => (one.to === null || one.to === id) && !one.opened.includes(id))
    .map((one) => ({ id: one.id, from: TEACHER_NAME, class: FULL_CLASS.name, body: one.body, at: one.at, mine: one.to !== null }));

/** Days in a row, by name: made up once, the same in every showing. */
const DAYS_IN_A_ROW = 12;
function board(only: string | null): Board {
  const luck = dice(77);
  const list = [
    ...MEMBERS.slice(1).map((one) => ({ name: one.name, class: FULL_CLASS.name, days: luck.int(1, 21), me: false })),
    ...["Cao Tuấn Kiệt", "Hồ Phương Thảo", "Nguyễn Đức Thịnh", "Trương Mỹ Duyên"].map((name) => ({ name, class: NEW_CLASS.name, days: luck.int(2, 16), me: false })),
    ...(state().board ? [{ ...state().board!, days: DAYS_IN_A_ROW, me: true }] : []),
  ]
    .filter((one) => !only || one.class === only)
    .sort((a, b) => b.days - a.days || a.name.localeCompare(b.name, "vi"));
  const rows = list.map((one) => ({ ...one, place: 1 + list.filter((other) => other.days > one.days).length }));
  const mine = rows.find((row) => row.me);
  return { total: rows.length, rows, mine: mine ? { place: mine.place, days: mine.days } : null };
}

/** What the class has lit before the visitor came, and who is sitting just now. */
const LIT = 63;
const SITTING = [3, 5, 9, 12, 16];
type Asked = Record<string, unknown>;
const ANSWERS: Record<string, (asked: Asked) => unknown> = {
  fb_student_day: (): Day => ({ days: DAYS_IN_A_ROW, best: 17, fresh: false, board: state().board, classes: state().inClass ? [joined] : [], letters: state().inClass ? lettersFor(SAMPLE_IDS.student) : [] }),
  fb_board: ({ p_class }) => board((p_class as string | null) || null),
  fb_board_join: ({ p_name, p_class }) => save({ board: { name: String(p_name), class: String(p_class) } }),
  fb_board_leave: () => save({ board: null }),
  fb_class_join: () => {
    save({ inClass: true });
    return joined;
  },
  fb_class_leave: () => save({ inClass: false }),
  fb_letters_mine: () => lettersFor(SAMPLE_IDS.student),
  fb_letter_open: ({ p_letter }) => save({ letters: state().letters.map((one) => (one.id === p_letter ? { ...one, opened: [...one.opened, SAMPLE_IDS.student] } : one)) }),
  fb_work_send: ({ p_title, p_image, p_thumb }) => {
    const id = `mau-bai-${Date.now().toString(36)}`;
    save({ sent: [{ id, title: String(p_title), at: new Date().toISOString(), seen: false, image: String(p_image), thumb: String(p_thumb) }, ...state().sent] });
    return id;
  },
  fb_works_mine: async ({ p_have }): Promise<SentWork[]> =>
    Promise.all(
      works()
        .filter((one) => one.student === SAMPLE_IDS.student)
        .map(async (one) => ({ id: one.id, class: FULL_CLASS.id, name: FULL_CLASS.name, teacher: TEACHER_NAME, title: one.title, at: one.at, seen: one.seen, thumb: (p_have as string[]).includes(one.id) ? null : await one.thumb() })),
    ),
  fb_work_open: async ({ p_work }) => {
    const one = works().find((work) => work.id === p_work);
    if (!one) throw new AccountError("Ảnh này không còn nữa.");
    const image = await one.image();
    save({ seen: [...state().seen, one.id], sent: state().sent.map((sent) => (sent.id === one.id ? { ...sent, seen: true } : sent)) });
    return image;
  },
  fb_work_remove: ({ p_work }) => save({ gone: [...state().gone, String(p_work)] }),
  fb_sit: () => save({ sat: true }),
  fb_sit_end: ({ p_whole }) => {
    const whole = p_whole === true && state().sat && state().inClass;
    save({ sat: false, lights: state().lights + (whole ? 1 : 0) });
    return whole ? 1 : 0;
  },
  fb_lights_mine: (): ClassLights[] => (state().inClass ? [{ id: FULL_CLASS.id, name: FULL_CLASS.name, target: state().target, lit: LIT + state().lights, mine: 5 + state().lights, sitting: SITTING.length }] : []),
  fb_class_live: ({ p_class }): ClassLive =>
    p_class === FULL_CLASS.id
      ? { target: state().target, lit: LIT + state().lights, today: 6 + state().lights, students: members().length, sitting: SITTING.map((i, n) => ({ name: MEMBERS[i].name, since: new Date(Date.now() - (4 + n) * 60_000).toISOString() })) }
      : { target: 100, lit: 0, today: 0, students: 0, sitting: [] },
  fb_goal_set: ({ p_target }) => save({ target: Number(p_target) }),
  fb_my_classes: (): CodedClass[] => {
    const all = works();
    return [
      {
        id: FULL_CLASS.id,
        key: FULL_CLASS.id,
        name: FULL_CLASS.name,
        code: CLASS_CODE,
        students: members().map((one) => ({ ...one, works: all.filter((work) => work.student === one.id).length })),
        works: all.length,
        fresh: all.filter((work) => !work.seen).length,
      },
      { id: NEW_CLASS.id, key: NEW_CLASS.id, name: NEW_CLASS.name, code: NEW_CLASS_CODE, students: [], works: 0, fresh: 0 },
    ];
  },
  fb_class_remove: ({ p_student }) => save({ left: [...state().left, String(p_student)] }),
  fb_letter_send: ({ p_student, p_body }) => {
    const id = `mau-thu-${Date.now().toString(36)}`;
    save({ letters: [{ id, to: (p_student as string | null) ?? null, body: String(p_body), at: new Date().toISOString(), opened: [] }, ...state().letters] });
    return id;
  },
  fb_letters_sent: (): SentLetter[] =>
    state().letters.map((one) => ({ id: one.id, class: FULL_CLASS.name, to: one.to ? nameOf(one.to) : null, body: one.body, at: one.at, opened: one.opened.length, readers: one.to ? 1 : members().length })),
  fb_letter_take_back: ({ p_letter }) => save({ letters: state().letters.filter((one) => one.id !== p_letter) }),
  fb_class_works: async ({ p_class, p_student, p_before }): Promise<ClassWorks> => {
    if (p_class !== FULL_CLASS.id) return { total: 0, rows: [] };
    const all = works().filter((one) => !p_student || one.student === p_student);
    const rows = all.filter((one) => !p_before || one.at < String(p_before)).slice(0, 24);
    return { total: all.length, rows: await Promise.all(rows.map(async (one) => ({ id: one.id, student: one.student, name: nameOf(one.student), title: one.title, at: one.at, seen: one.seen, thumb: await one.thumb() }))) };
  },
};

export async function sampleAnswer(name: string, asked: Asked): Promise<unknown> {
  const answer = ANSWERS[name];
  if (!answer) throw new AccountError("Phần này không có trong bản xem thử.", undefined, "closed");
  return (await answer(asked)) ?? null;
}
