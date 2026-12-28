import { findTask, textOf } from "../golden/taskBank";
import { summarize, type ScannedStudent } from "../research/classSummary";
import { vietnamDay } from "../state";
import type { ClassMember } from "../streak/server";
import { dice } from "./dice";
import { CLASSES, SAMPLE_IDS, STUDENT_NAME } from "./role";
import { sevenWeeks } from "./weeks";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** A class of made-up names. */
const NAMES = [
  "Bùi Gia Bảo", "Đặng Khánh Chi", "Đỗ Đức Dũng", "Hoàng Hải Đăng", "Lê Thu Giang", "Lương Quốc Huy", "Mai Ngọc Khuê", "Ngô Bảo Lâm", "Phan Tường Linh",
  "Phạm Nhật Minh", "Tạ Hà My", "Trần Bảo Nam", "Trịnh Yến Nhi", "Vũ Hoàng Phúc", "Vương Anh Thư", "Đinh Quang Tùng", "Lý Hải Yến",
];
export const CLASS_CODE = "K7M4PX";
export const NEW_CLASS_CODE = "R2W8TD";
const idOf = (i: number) => `mau-ban-${i + 1}`;
const loginOf = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().split(" ").slice(-2).join("") + "8a";

export const MEMBERS: readonly ClassMember[] = [
  { id: SAMPLE_IDS.student, name: STUDENT_NAME, username: "minhanh8a" },
  ...NAMES.map((name, i) => ({ id: idOf(i), name, username: loginOf(name) })),
];

/** Pages that lie in public/assets/sample, each a small picture and a large one. */
export type SamplePage = { id: string; file: string; task: string; student: string; hoursAgo: number; seen: boolean };
export const PAGES: readonly SamplePage[] = [
  { id: "mau-bai-1", file: "nhat-ky-tieng-anh", task: "anh-nhat-ky", student: SAMPLE_IDS.student, hoursAgo: 26, seen: false },
  { id: "mau-bai-2", file: "cay-nguyen-nhan", task: "tu-duy-nguyen-nhan", student: idOf(8), hoursAgo: 28, seen: false },
  { id: "mau-bai-3", file: "doan-roi-do", task: "quan-sat-doan-roi-do", student: idOf(5), hoursAgo: 47, seen: true },
  { id: "mau-bai-4", file: "sua-ba-lan", task: "van-ba-lan-sua", student: SAMPLE_IDS.student, hoursAgo: 75, seen: true },
  { id: "mau-bai-5", file: "ba-y-chinh", task: "doc-y-chinh", student: idOf(14), hoursAgo: 98, seen: true },
  { id: "mau-bai-6", file: "duong-den-truong", task: "nho-duong-den-truong", student: SAMPLE_IDS.student, hoursAgo: 170, seen: true },
  { id: "mau-bai-7", file: "bang-so-lieu", task: "doc-bang-so-lieu", student: SAMPLE_IDS.student, hoursAgo: 290, seen: true },
];
export const titleOf = (task: string): string => textOf(findTask(task)!.title);
export const pictureUrl = (file: string, small = false): string => `${import.meta.env.BASE_URL}assets/sample/${file}${small ? "-nho" : ""}.jpg`;

/** The student's own seven weeks: they get better, with bad days in between. */
export const ownWeeks = (now: number) => sevenWeeks(now, "HS2", { pace: 4.6, from: 2.2, to: 4, slips: [6, 1.2], seed: 11 });

/** What the class has handed in by code: not all of them, and not all with the same result. */
export function handedIn(now: number): ScannedStudent[] {
  const luck = dice(808);
  // Collected in class, in the third lesson of the last school day.
  let day = now - DAY;
  while ([0, 6].includes(new Date(day + 7 * HOUR).getUTCDay())) day -= DAY;
  const lesson = Date.parse(`${vietnamDay(day)}T09:20:00+07:00`);
  return Array.from({ length: 14 }, (_, i) => {
    const from = 1.8 + luck.next() * 1.2;
    const data =
      i === 0
        ? ownWeeks(now)
        : sevenWeeks(now, `L${"ABCDEFGHJKMNP"[i - 1]}${2 + (i % 8)}`, {
            pace: 2 + luck.next() * 3.2,
            from,
            // Two of them stay where they were: a class is never all alike.
            to: i % 6 === 5 ? from : Math.min(4.7, from + 0.7 + luck.next() * 1.1),
            slips: [4 + luck.next() * 4, i % 6 === 5 ? 4 : 0.8 + luck.next() * 1.6],
            seed: 100 + i * 17,
          });
    return { summary: summarize(data)!, scannedAt: new Date(lesson + i * 25_000).toISOString() };
  });
}
export const FULL_CLASS = CLASSES[0];
export const NEW_CLASS = CLASSES[1];
