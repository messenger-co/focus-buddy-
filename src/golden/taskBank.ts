/**
 * Task bank for "20 phút tập trung vàng": 100 missions.
 *
 * Every task is done OFFLINE (paper, textbook, real objects) in 20 minutes.
 * - source "research-team": scenarios from the project's question set
 *   ("CÂU HỎI CHAT BOT (2)", see src/challenges/challenges.ts), reviewed.
 * - source "focus-buddy": study tasks written for the app, the first 15 here and
 *   74 more in missions.ts; marked reviewed: false until the research team
 *   approves them.
 * `trains` lists the Popcorn Brain criteria a task practises; the task
 * selector uses it to match the student's lowest self-rated criteria.
 */
import { CASE_TASKS } from "../case/episodes";
import { CHALLENGES } from "../challenges/challenges";
import type { CriterionId } from "../research/store";
import { MISSIONS } from "./missions";

export type TaskType = "doc-hieu" | "quan-sat" | "tri-nho" | "tu-duy" | "hoc-thuat";
/** The school subject of a study task; the team's scenarios are situations from life. */
export type Subject = "toan" | "van" | "anh" | "khtn" | "su-dia" | "tinh-huong";
export type Text2 = { vi: string } | string;
export type FocusTask = {
  id: string;
  type: TaskType;
  /** Set on every "hoc-thuat" task and on no other. */
  subject?: Subject;
  difficulty: 1 | 2 | 3;
  grades: readonly number[];
  trains: readonly CriterionId[];
  title: Text2;
  materials: Text2;
  steps: readonly Text2[];
  check: Text2;
  source: "research-team" | "focus-buddy";
  reviewed: boolean;
  /** Linked scenario on /thu-thach (answers and rubric live there). */
  challengeId?: string;
};

export const TASK_TYPES: Record<TaskType, { vi: string }> = {
  "doc-hieu": { vi: "Đọc hiểu" },
  "quan-sat": { vi: "Quan sát" },
  "tri-nho": { vi: "Ghi nhớ" },
  "tu-duy": { vi: "Tư duy" },
  "hoc-thuat": { vi: "Học tập" },
};

export const TASK_TYPE_ORDER: readonly TaskType[] = [
  "hoc-thuat",
  "doc-hieu",
  "quan-sat",
  "tri-nho",
  "tu-duy",
];

/** What a student calls each subject, in the order of the timetable. */
export const SUBJECTS: Record<Subject, string> = {
  toan: "Toán",
  van: "Ngữ văn",
  anh: "Tiếng Anh",
  khtn: "Khoa học tự nhiên",
  "su-dia": "Lịch sử & Địa lí",
  "tinh-huong": "Tình huống",
};
export const SUBJECT_ORDER: readonly Subject[] = ["toan", "van", "anh", "khtn", "su-dia", "tinh-huong"];

const ALL = [6, 7, 8, 9] as const;
const t = (vi: string) => ({ vi });

const APP_TASKS: FocusTask[] = [
  {
    id: "doc-y-chinh",
    type: "doc-hieu",
    difficulty: 1,
    grades: ALL,
    trains: ["reading", "attention"],
    title: t("Ba ý chính và một câu hỏi"),
    materials: t("Sách giáo khoa bài đang học, bút, giấy"),
    steps: [
      t("Đọc chậm 2–3 trang của bài đang học."),
      t("Gạch chân từ khóa quan trọng (tối đa 8 từ)."),
      t("Gấp sách, viết 3 ý chính bằng lời của em."),
      t("Viết 1 câu hỏi em vẫn còn thắc mắc."),
    ],
    check: t("Mở sách đối chiếu: mỗi ý chính có đúng với bài không?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "doc-cornell",
    type: "doc-hieu",
    difficulty: 2,
    grades: ALL,
    trains: ["reading", "persistence"],
    title: t("Ghi chép Cornell"),
    materials: t("Một mục trong sách giáo khoa, giấy kẻ, bút"),
    steps: [
      t("Chia trang giấy: cột trái hẹp (câu hỏi), cột phải rộng (ghi chép), dải dưới cùng (tóm tắt)."),
      t("Đọc từng đoạn, ghi ý chính vào cột phải."),
      t("Ở cột trái, viết câu hỏi cho mỗi ý."),
      t("Viết tóm tắt 3 dòng ở cuối trang."),
    ],
    check: t("Che cột phải, tự trả lời các câu hỏi ở cột trái."),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "doc-tom-tat",
    type: "doc-hieu",
    difficulty: 2,
    grades: ALL,
    trains: ["reading", "attention"],
    title: t("Tóm tắt trong 5 câu"),
    materials: t("Một truyện ngắn hoặc bài đọc trong sách, giấy, bút"),
    steps: [
      t("Đọc trọn bài một lần, không dừng giữa chừng."),
      t("Ghi: Ai? Ở đâu? Chuyện gì xảy ra? Khó khăn là gì? Kết thúc ra sao?"),
      t("Viết tóm tắt đúng 5 câu, mỗi câu trả lời một ý trên."),
    ],
    check: t("Đọc lại bài: tóm tắt có bỏ sót sự việc chính nào không?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "doc-so-do",
    type: "doc-hieu",
    difficulty: 3,
    grades: [7, 8, 9],
    trains: ["reading", "persistence"],
    title: t("Sơ đồ khái niệm"),
    materials: t("Một bài trong sách giáo khoa, giấy khổ lớn, bút màu"),
    steps: [
      t("Đọc bài và liệt kê ít nhất 8 khái niệm."),
      t("Đặt khái niệm lớn nhất ở giữa trang."),
      t("Nối các khái niệm bằng mũi tên kèm từ nối (gây ra, gồm, ví dụ…)."),
      t("Đánh dấu 2 chỗ em chưa chắc để hỏi thầy cô."),
    ],
    check: t("Dùng sơ đồ, giải thích lại bài cho chính mình trong 1 phút."),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "quan-sat-15",
    type: "quan-sat",
    difficulty: 1,
    grades: ALL,
    trains: ["attention", "distraction"],
    title: t("15 chi tiết quanh em"),
    materials: t("Một đồ vật, chậu cây hoặc khung cửa sổ; giấy, bút"),
    steps: [
      t("Chọn một thứ để quan sát trong 5 phút liền."),
      t("Ghi 15 chi tiết: màu, hình dạng, chất liệu, âm thanh, thay đổi…"),
      t("Xếp các chi tiết thành 3 nhóm và đặt tên mỗi nhóm."),
      t("Viết 2 câu miêu tả hay nhất từ những chi tiết đó."),
    ],
    check: t("Nhìn lại vật: em có bỏ qua chi tiết nổi bật nào không?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "quan-sat-hinh",
    type: "quan-sat",
    difficulty: 2,
    grades: ALL,
    trains: ["attention", "reading"],
    title: t("So sánh hai hình trong sách"),
    materials: t("Sách có hình, bản đồ hoặc sơ đồ; giấy, thước"),
    steps: [
      t("Chọn hai hình/bản đồ/sơ đồ cùng chủ đề."),
      t("Kẻ bảng hai cột: Giống nhau / Khác nhau."),
      t("Tìm ít nhất 6 điểm, mỗi điểm ghi rõ vị trí trên hình."),
      t("Viết 1 câu kết luận rút ra từ việc so sánh."),
    ],
    check: t("Mỗi điểm trong bảng có chỉ ra được trên hình không?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "quan-sat-khoa-hoc",
    type: "quan-sat",
    difficulty: 3,
    grades: [7, 8, 9],
    trains: ["attention", "persistence"],
    title: t("Nhật ký quan sát khoa học"),
    materials: t("Một hiện tượng an toàn (bóng nắng, cốc nước đá tan, lá cây); giấy, đồng hồ"),
    steps: [
      t("Chọn hiện tượng an toàn. Không dùng lửa, điện hay hóa chất."),
      t("Cứ 5 phút ghi một lần: thời điểm, điều em thấy, số đo nếu có."),
      t("Ghi đủ 4 lần quan sát vào bảng."),
      t("Viết một giải thích khoa học cho sự thay đổi."),
    ],
    check: t("Các số đo có cùng đơn vị và đúng thời điểm không?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "nho-tu-vung",
    type: "tri-nho",
    difficulty: 1,
    grades: ALL,
    trains: ["reading", "persistence"],
    title: t("Thuộc 10 từ mới"),
    materials: t("Sách tiếng Anh hoặc thuật ngữ môn học, giấy, bút"),
    steps: [
      t("Chọn 10 từ mới, viết từ ở cột trái và nghĩa ở cột phải."),
      t("Che cột nghĩa, tự đọc và nói nghĩa từng từ."),
      t("Lặp lại 3 vòng, đánh dấu từ còn nhầm."),
      t("Đặt một câu cho mỗi từ khó nhất."),
    ],
    check: t("Vòng cuối: em nhớ đúng bao nhiêu/10 từ?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "nho-the-giay",
    type: "tri-nho",
    difficulty: 2,
    grades: ALL,
    trains: ["reading", "attention"],
    title: t("Thẻ ghi nhớ bằng giấy"),
    materials: t("Giấy nhỏ hoặc giấy cắt đôi, bút, bài đang học"),
    steps: [
      t("Làm 8 thẻ: mặt trước là câu hỏi, mặt sau là câu trả lời ngắn."),
      t("Tự hỏi đáp hết 8 thẻ, thẻ trả lời đúng để sang một bên."),
      t("Hỏi lại những thẻ sai cho đến khi đúng hết."),
    ],
    check: t("Trộn thẻ và hỏi lần cuối: đúng bao nhiêu thẻ?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "nho-goi-lai",
    type: "tri-nho",
    difficulty: 3,
    grades: ALL,
    trains: ["reading", "persistence"],
    title: t("Gợi nhớ chủ động"),
    materials: t("Một mục trong sách giáo khoa, giấy, hai màu bút"),
    steps: [
      t("Đọc kỹ mục học trong 8 phút."),
      t("Gấp sách, viết lại mọi điều em nhớ trong 7 phút."),
      t("Mở sách, dùng bút màu khác bổ sung chỗ thiếu hoặc sai trong 5 phút."),
    ],
    check: t("Phần bút màu thứ hai cho biết em cần ôn lại điều gì."),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "tu-duy-3-bai",
    type: "tu-duy",
    difficulty: 1,
    grades: ALL,
    trains: ["persistence", "attention"],
    title: t("Ba bài tập, từng bước một"),
    materials: t("Sách bài tập Toán hoặc Khoa học tự nhiên, giấy nháp"),
    steps: [
      t("Chọn 3 bài vừa sức trong bài đang học."),
      t("Với mỗi bài, viết rõ: đã cho gì, cần tìm gì."),
      t("Giải từng bước, ghi lý do của mỗi bước."),
      t("Kiểm tra kết quả bằng cách thay số hoặc ước lượng."),
    ],
    check: t("Mỗi bước có lý do rõ ràng và kết quả hợp lý không?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "tu-duy-tim-loi",
    type: "tu-duy",
    difficulty: 2,
    grades: ALL,
    trains: ["persistence", "distraction"],
    title: t("Truy tìm lỗi sai"),
    materials: t("Một bài kiểm tra hoặc bài tập em từng làm sai, giấy"),
    steps: [
      t("Làm lại bài đó từ đầu, không nhìn lời giải cũ."),
      t("So sánh với bài cũ và khoanh chỗ bắt đầu sai."),
      t("Viết một quy tắc ngắn giúp em tránh lỗi đó."),
      t("Tự đặt một bài tương tự và giải đúng."),
    ],
    check: t("Quy tắc em viết có áp dụng được cho bài tương tự không?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "tu-duy-ra-de",
    type: "tu-duy",
    difficulty: 3,
    grades: [7, 8, 9],
    trains: ["persistence", "reading"],
    title: t("Tự ra đề và giải"),
    materials: t("Bài vừa học, giấy, bút"),
    steps: [
      t("Ôn nhanh bài học trong 5 phút."),
      t("Tự viết 2 câu hỏi: một câu hiểu bài, một câu vận dụng."),
      t("Viết lời giải đầy đủ cho cả hai câu."),
      t("Đối chiếu với sách để kiểm tra kiến thức."),
    ],
    check: t("Câu hỏi có rõ ràng và lời giải có đúng với sách không?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "ke-hoach-thiet-bi",
    type: "tu-duy",
    difficulty: 1,
    grades: ALL,
    trains: ["device", "distraction"],
    title: t("Kế hoạch dùng thiết bị tuần tới"),
    materials: t("Nhật ký Dấu chân số (nếu có), giấy, bút"),
    steps: [
      t("Liệt kê những lúc thiết bị giúp em học và những lúc làm em xao nhãng."),
      t("Với mỗi lúc xao nhãng, viết một hoạt động thay thế không cần màn hình."),
      t("Viết 3 quy tắc dùng thiết bị cho tuần tới (giờ, nơi để máy, mục đích)."),
      t("Dán quy tắc ở góc học tập."),
    ],
    check: t("Mỗi quy tắc có cụ thể: khi nào, ở đâu, làm gì?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "y-nghi-de-sau",
    type: "tu-duy",
    difficulty: 2,
    grades: ALL,
    trains: ["distraction", "device"],
    title: t("Danh sách “để sau”"),
    materials: t("Bài tập đang làm, một tờ giấy nhỏ ghi “Để sau”"),
    steps: [
      t("Làm bài tập như bình thường, điện thoại để ngoài tầm mắt."),
      t("Mỗi khi muốn kiểm tra máy hay nghĩ việc khác, ghi một dòng vào tờ “Để sau”."),
      t("Quay lại bài ngay sau khi ghi."),
      t("Hết giờ, đếm số dòng và xử lý chúng trong giờ nghỉ."),
    ],
    check: t("Số dòng “để sau” chính là số lần xao nhãng em cần báo cáo."),
    source: "focus-buddy",
    reviewed: false,
  },
];

/** The project's scenario challenges, done on paper with the rubric. */
const TEAM_TASKS: FocusTask[] = CHALLENGES.map((c) => ({
  id: "thu-thach-" + c.id,
  type: "hoc-thuat",
  subject: "tinh-huong",
  difficulty: 2,
  grades: ALL,
  trains: ["persistence", "attention"],
  title: c.title,
  materials: t("Giấy, bút; đọc đề trên giấy hoặc ghi lại trước khi bắt đầu"),
  steps: [c.scenario, ...c.questions.map((q) => q.prompt)],
  check: t("Sau phiên, tự chấm theo tiêu chí của từng câu (tối đa 2 điểm/câu) ở mục 20 phút thử thách."),
  source: "research-team",
  reviewed: true,
  challengeId: c.id,
}));

/** The newer missions stand behind the older ones, so that equal scores still favour what was there first. */
const MORE_TASKS: FocusTask[] = MISSIONS.map((m) => ({ grades: ALL, ...m, source: "focus-buddy", reviewed: false }));

export const TASK_BANK: readonly FocusTask[] = [...APP_TASKS, ...TEAM_TASKS, ...MORE_TASKS];

/** Text in the current interface language. */
export const textOf = (value: Text2) => (typeof value === "string" ? value : value.vi);

/** What a task is, in a word or two: its subject when it has one, otherwise what it trains. */
export const kindOf = (task: FocusTask) => (task.subject ? SUBJECTS[task.subject] : textOf(TASK_TYPES[task.type]));

/** Whether a task suits every grade, 6 to 9. */
export const forEveryGrade = (task: FocusTask) => task.grades.length === ALL.length;

/** One of the 100, or a part of the story in seven parts (src/case). */
export function findTask(id: string | null | undefined): FocusTask | undefined {
  return TASK_BANK.find((task) => task.id === id) ?? CASE_TASKS.find((task) => task.id === id);
}
