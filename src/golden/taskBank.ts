/**
 * Task bank for "20 phút tập trung vàng".
 *
 * Every task is done OFFLINE (paper, textbook, real objects) in 20 minutes.
 * - source "research-team": scenarios from the project's question set
 *   ("CÂU HỎI CHAT BOT (2)", see src/challenges/challenges.ts), reviewed.
 * - source "focus-buddy": study tasks written for the app; marked
 *   reviewed: false until the research team approves them.
 * `trains` lists the Popcorn Brain criteria a task practises; the task
 * selector uses it to match the student's lowest self-rated criteria.
 */
import { CHALLENGES } from "../challenges/challenges";
import { tr } from "../foundation/language";
import type { CriterionId } from "../research/store";

export type TaskType = "doc-hieu" | "quan-sat" | "tri-nho" | "tu-duy" | "hoc-thuat";
export type Text2 = { vi: string; en: string } | string;
export type FocusTask = {
  id: string;
  type: TaskType;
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

export const TASK_TYPES: Record<TaskType, { vi: string; en: string }> = {
  "doc-hieu": { vi: "Đọc hiểu", en: "Reading comprehension" },
  "quan-sat": { vi: "Quan sát", en: "Observation" },
  "tri-nho": { vi: "Trí nhớ", en: "Memory" },
  "tu-duy": { vi: "Tư duy", en: "Reasoning" },
  "hoc-thuat": { vi: "Học thuật · Tình huống", en: "Academic scenario" },
};

export const TASK_TYPE_ORDER: readonly TaskType[] = [
  "hoc-thuat",
  "doc-hieu",
  "quan-sat",
  "tri-nho",
  "tu-duy",
];

const ALL = [6, 7, 8, 9] as const;
const t = (vi: string, en: string) => ({ vi, en });

const APP_TASKS: FocusTask[] = [
  {
    id: "doc-y-chinh",
    type: "doc-hieu",
    difficulty: 1,
    grades: ALL,
    trains: ["reading", "attention"],
    title: t("Ba ý chính và một câu hỏi", "Three main ideas and one question"),
    materials: t("Sách giáo khoa bài đang học, bút, giấy", "Textbook lesson you are studying, pen, paper"),
    steps: [
      t("Đọc chậm 2–3 trang của bài đang học.", "Slowly read 2–3 pages of your current lesson."),
      t("Gạch chân từ khóa quan trọng (tối đa 8 từ).", "Underline the key words (at most 8)."),
      t("Gấp sách, viết 3 ý chính bằng lời của em.", "Close the book and write 3 main ideas in your own words."),
      t("Viết 1 câu hỏi em vẫn còn thắc mắc.", "Write 1 question you still wonder about."),
    ],
    check: t("Mở sách đối chiếu: mỗi ý chính có đúng với bài không?", "Open the book: does each main idea match the lesson?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "doc-cornell",
    type: "doc-hieu",
    difficulty: 2,
    grades: ALL,
    trains: ["reading", "persistence"],
    title: t("Ghi chép Cornell", "Cornell notes"),
    materials: t("Một mục trong sách giáo khoa, giấy kẻ, bút", "One textbook section, lined paper, pen"),
    steps: [
      t("Chia trang giấy: cột trái hẹp (câu hỏi), cột phải rộng (ghi chép), dải dưới cùng (tóm tắt).", "Split the page: narrow left column (questions), wide right column (notes), strip at the bottom (summary)."),
      t("Đọc từng đoạn, ghi ý chính vào cột phải.", "Read paragraph by paragraph and note the main points on the right."),
      t("Ở cột trái, viết câu hỏi cho mỗi ý.", "In the left column, write a question for each point."),
      t("Viết tóm tắt 3 dòng ở cuối trang.", "Write a 3-line summary at the bottom."),
    ],
    check: t("Che cột phải, tự trả lời các câu hỏi ở cột trái.", "Cover the right column and answer the questions on the left."),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "doc-tom-tat",
    type: "doc-hieu",
    difficulty: 2,
    grades: ALL,
    trains: ["reading", "attention"],
    title: t("Tóm tắt trong 5 câu", "A five-sentence summary"),
    materials: t("Một truyện ngắn hoặc bài đọc trong sách, giấy, bút", "A short story or reading passage in a book, paper, pen"),
    steps: [
      t("Đọc trọn bài một lần, không dừng giữa chừng.", "Read the whole text once without stopping."),
      t("Ghi: Ai? Ở đâu? Chuyện gì xảy ra? Khó khăn là gì? Kết thúc ra sao?", "Note: Who? Where? What happens? What is the problem? How does it end?"),
      t("Viết tóm tắt đúng 5 câu, mỗi câu trả lời một ý trên.", "Write a summary of exactly 5 sentences, one for each question above."),
    ],
    check: t("Đọc lại bài: tóm tắt có bỏ sót sự việc chính nào không?", "Reread the text: did the summary miss any key event?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "doc-so-do",
    type: "doc-hieu",
    difficulty: 3,
    grades: [7, 8, 9],
    trains: ["reading", "persistence"],
    title: t("Sơ đồ khái niệm", "Concept map"),
    materials: t("Một bài trong sách giáo khoa, giấy khổ lớn, bút màu", "A textbook lesson, a large sheet of paper, coloured pens"),
    steps: [
      t("Đọc bài và liệt kê ít nhất 8 khái niệm.", "Read the lesson and list at least 8 concepts."),
      t("Đặt khái niệm lớn nhất ở giữa trang.", "Put the biggest concept in the middle of the page."),
      t("Nối các khái niệm bằng mũi tên kèm từ nối (gây ra, gồm, ví dụ…).", "Link the concepts with arrows and linking words (causes, includes, for example…)."),
      t("Đánh dấu 2 chỗ em chưa chắc để hỏi thầy cô.", "Mark 2 places you are unsure about to ask your teacher."),
    ],
    check: t("Dùng sơ đồ, giải thích lại bài cho chính mình trong 1 phút.", "Use the map to explain the lesson to yourself in 1 minute."),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "quan-sat-15",
    type: "quan-sat",
    difficulty: 1,
    grades: ALL,
    trains: ["attention", "distraction"],
    title: t("15 chi tiết quanh em", "15 details around you"),
    materials: t("Một đồ vật, chậu cây hoặc khung cửa sổ; giấy, bút", "An object, a plant or a window view; paper, pen"),
    steps: [
      t("Chọn một thứ để quan sát trong 5 phút liền.", "Pick one thing to observe for 5 minutes straight."),
      t("Ghi 15 chi tiết: màu, hình dạng, chất liệu, âm thanh, thay đổi…", "Write 15 details: colour, shape, texture, sound, changes…"),
      t("Xếp các chi tiết thành 3 nhóm và đặt tên mỗi nhóm.", "Sort the details into 3 groups and name each group."),
      t("Viết 2 câu miêu tả hay nhất từ những chi tiết đó.", "Write the 2 best descriptive sentences from those details."),
    ],
    check: t("Nhìn lại vật: em có bỏ qua chi tiết nổi bật nào không?", "Look again: did you miss any obvious detail?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "quan-sat-hinh",
    type: "quan-sat",
    difficulty: 2,
    grades: ALL,
    trains: ["attention", "reading"],
    title: t("So sánh hai hình trong sách", "Compare two figures in your book"),
    materials: t("Sách có hình, bản đồ hoặc sơ đồ; giấy, thước", "A book with figures, maps or diagrams; paper, ruler"),
    steps: [
      t("Chọn hai hình/bản đồ/sơ đồ cùng chủ đề.", "Choose two figures, maps or diagrams on the same topic."),
      t("Kẻ bảng hai cột: Giống nhau / Khác nhau.", "Draw a two-column table: Similar / Different."),
      t("Tìm ít nhất 6 điểm, mỗi điểm ghi rõ vị trí trên hình.", "Find at least 6 points and note where each appears in the figure."),
      t("Viết 1 câu kết luận rút ra từ việc so sánh.", "Write 1 conclusion drawn from the comparison."),
    ],
    check: t("Mỗi điểm trong bảng có chỉ ra được trên hình không?", "Can you point to every item in the table on the figures?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "quan-sat-khoa-hoc",
    type: "quan-sat",
    difficulty: 3,
    grades: [7, 8, 9],
    trains: ["attention", "persistence"],
    title: t("Nhật ký quan sát khoa học", "Science observation log"),
    materials: t("Một hiện tượng an toàn (bóng nắng, cốc nước đá tan, lá cây); giấy, đồng hồ", "A safe phenomenon (a shadow, melting ice in a cup, a leaf); paper, clock"),
    steps: [
      t("Chọn hiện tượng an toàn. Không dùng lửa, điện hay hóa chất.", "Choose a safe phenomenon. No fire, electricity or chemicals."),
      t("Cứ 5 phút ghi một lần: thời điểm, điều em thấy, số đo nếu có.", "Every 5 minutes, note the time, what you see and any measurement."),
      t("Ghi đủ 4 lần quan sát vào bảng.", "Record 4 observations in a table."),
      t("Viết một giải thích khoa học cho sự thay đổi.", "Write a scientific explanation for the change."),
    ],
    check: t("Các số đo có cùng đơn vị và đúng thời điểm không?", "Do the measurements use the same unit and the right times?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "nho-tu-vung",
    type: "tri-nho",
    difficulty: 1,
    grades: ALL,
    trains: ["reading", "persistence"],
    title: t("Thuộc 10 từ mới", "Learn 10 new words"),
    materials: t("Sách tiếng Anh hoặc thuật ngữ môn học, giấy, bút", "An English book or subject terms, paper, pen"),
    steps: [
      t("Chọn 10 từ mới, viết từ ở cột trái và nghĩa ở cột phải.", "Pick 10 new words; write the word on the left and the meaning on the right."),
      t("Che cột nghĩa, tự đọc và nói nghĩa từng từ.", "Cover the meanings and say each meaning aloud."),
      t("Lặp lại 3 vòng, đánh dấu từ còn nhầm.", "Repeat 3 rounds and mark the words you still miss."),
      t("Đặt một câu cho mỗi từ khó nhất.", "Write a sentence for each of the hardest words."),
    ],
    check: t("Vòng cuối: em nhớ đúng bao nhiêu/10 từ?", "Final round: how many of the 10 do you remember?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "nho-the-giay",
    type: "tri-nho",
    difficulty: 2,
    grades: ALL,
    trains: ["reading", "attention"],
    title: t("Thẻ ghi nhớ bằng giấy", "Paper flashcards"),
    materials: t("Giấy nhỏ hoặc giấy cắt đôi, bút, bài đang học", "Small paper cards, pen, your current lesson"),
    steps: [
      t("Làm 8 thẻ: mặt trước là câu hỏi, mặt sau là câu trả lời ngắn.", "Make 8 cards: a question on the front, a short answer on the back."),
      t("Tự hỏi đáp hết 8 thẻ, thẻ trả lời đúng để sang một bên.", "Quiz yourself on all 8; put correct cards aside."),
      t("Hỏi lại những thẻ sai cho đến khi đúng hết.", "Repeat the wrong cards until all are correct."),
    ],
    check: t("Trộn thẻ và hỏi lần cuối: đúng bao nhiêu thẻ?", "Shuffle and test once more: how many are correct?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "nho-goi-lai",
    type: "tri-nho",
    difficulty: 3,
    grades: ALL,
    trains: ["reading", "persistence"],
    title: t("Gợi nhớ chủ động", "Active recall"),
    materials: t("Một mục trong sách giáo khoa, giấy, hai màu bút", "A textbook section, paper, two pen colours"),
    steps: [
      t("Đọc kỹ mục học trong 8 phút.", "Read the section carefully for 8 minutes."),
      t("Gấp sách, viết lại mọi điều em nhớ trong 7 phút.", "Close the book and write everything you remember for 7 minutes."),
      t("Mở sách, dùng bút màu khác bổ sung chỗ thiếu hoặc sai trong 5 phút.", "Open the book and, in another colour, fill gaps or fix errors for 5 minutes."),
    ],
    check: t("Phần bút màu thứ hai cho biết em cần ôn lại điều gì.", "The second colour shows what you need to review."),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "tu-duy-3-bai",
    type: "tu-duy",
    difficulty: 1,
    grades: ALL,
    trains: ["persistence", "attention"],
    title: t("Ba bài tập, từng bước một", "Three exercises, step by step"),
    materials: t("Sách bài tập Toán hoặc Khoa học tự nhiên, giấy nháp", "A maths or science workbook, scrap paper"),
    steps: [
      t("Chọn 3 bài vừa sức trong bài đang học.", "Choose 3 suitable exercises from your current lesson."),
      t("Với mỗi bài, viết rõ: đã cho gì, cần tìm gì.", "For each, write what is given and what you need to find."),
      t("Giải từng bước, ghi lý do của mỗi bước.", "Solve step by step and write the reason for each step."),
      t("Kiểm tra kết quả bằng cách thay số hoặc ước lượng.", "Check each answer by substituting or estimating."),
    ],
    check: t("Mỗi bước có lý do rõ ràng và kết quả hợp lý không?", "Does each step have a clear reason and a sensible result?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "tu-duy-tim-loi",
    type: "tu-duy",
    difficulty: 2,
    grades: ALL,
    trains: ["persistence", "distraction"],
    title: t("Truy tìm lỗi sai", "Track down a mistake"),
    materials: t("Một bài kiểm tra hoặc bài tập em từng làm sai, giấy", "A test or exercise you got wrong before, paper"),
    steps: [
      t("Làm lại bài đó từ đầu, không nhìn lời giải cũ.", "Redo the exercise from scratch without looking at the old answer."),
      t("So sánh với bài cũ và khoanh chỗ bắt đầu sai.", "Compare with your old work and circle where it went wrong."),
      t("Viết một quy tắc ngắn giúp em tránh lỗi đó.", "Write a short rule that will help you avoid that mistake."),
      t("Tự đặt một bài tương tự và giải đúng.", "Make up a similar exercise and solve it correctly."),
    ],
    check: t("Quy tắc em viết có áp dụng được cho bài tương tự không?", "Does your rule work on the similar exercise?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "tu-duy-ra-de",
    type: "tu-duy",
    difficulty: 3,
    grades: [7, 8, 9],
    trains: ["persistence", "reading"],
    title: t("Tự ra đề và giải", "Write and solve your own questions"),
    materials: t("Bài vừa học, giấy, bút", "The lesson you just studied, paper, pen"),
    steps: [
      t("Ôn nhanh bài học trong 5 phút.", "Review the lesson quickly for 5 minutes."),
      t("Tự viết 2 câu hỏi: một câu hiểu bài, một câu vận dụng.", "Write 2 questions: one for understanding, one for applying."),
      t("Viết lời giải đầy đủ cho cả hai câu.", "Write full solutions to both."),
      t("Đối chiếu với sách để kiểm tra kiến thức.", "Check the knowledge against your textbook."),
    ],
    check: t("Câu hỏi có rõ ràng và lời giải có đúng với sách không?", "Are the questions clear and the solutions consistent with the book?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "ke-hoach-thiet-bi",
    type: "tu-duy",
    difficulty: 1,
    grades: ALL,
    trains: ["device", "distraction"],
    title: t("Kế hoạch dùng thiết bị tuần tới", "Next week's device plan"),
    materials: t("Nhật ký Dấu chân số (nếu có), giấy, bút", "Your Digital Footprint journal (if any), paper, pen"),
    steps: [
      t("Liệt kê những lúc thiết bị giúp em học và những lúc làm em xao nhãng.", "List when devices helped you study and when they distracted you."),
      t("Với mỗi lúc xao nhãng, viết một hoạt động thay thế không cần màn hình.", "For each distraction, write a screen-free activity to do instead."),
      t("Viết 3 quy tắc dùng thiết bị cho tuần tới (giờ, nơi để máy, mục đích).", "Write 3 device rules for next week (time, where the device stays, purpose)."),
      t("Dán quy tắc ở góc học tập.", "Put the rules up at your study desk."),
    ],
    check: t("Mỗi quy tắc có cụ thể: khi nào, ở đâu, làm gì?", "Is each rule specific: when, where, what?"),
    source: "focus-buddy",
    reviewed: false,
  },
  {
    id: "y-nghi-de-sau",
    type: "tu-duy",
    difficulty: 2,
    grades: ALL,
    trains: ["distraction", "device"],
    title: t("Danh sách “để sau”", "A “later” list"),
    materials: t("Bài tập đang làm, một tờ giấy nhỏ ghi “Để sau”", "The homework you are doing, a small sheet labelled “Later”"),
    steps: [
      t("Làm bài tập như bình thường, điện thoại để ngoài tầm mắt.", "Work on your homework as usual with your phone out of sight."),
      t("Mỗi khi muốn kiểm tra máy hay nghĩ việc khác, ghi một dòng vào tờ “Để sau”.", "Whenever you want to check your phone or think of something else, write one line on the “Later” sheet."),
      t("Quay lại bài ngay sau khi ghi.", "Go straight back to the work after writing it."),
      t("Hết giờ, đếm số dòng và xử lý chúng trong giờ nghỉ.", "At the end, count the lines and deal with them during your break."),
    ],
    check: t("Số dòng “để sau” chính là số lần xao nhãng em cần báo cáo.", "The number of “later” lines is the distraction count to report."),
    source: "focus-buddy",
    reviewed: false,
  },
];

/** The project's scenario challenges, done on paper with the rubric. */
const TEAM_TASKS: FocusTask[] = CHALLENGES.map((c) => ({
  id: "thu-thach-" + c.id,
  type: "hoc-thuat",
  difficulty: 2,
  grades: ALL,
  trains: ["persistence", "attention"],
  title: c.title,
  materials: t("Giấy, bút; đọc đề trên giấy hoặc ghi lại trước khi bắt đầu", "Paper, pen; copy the questions down before you start"),
  steps: [c.scenario, ...c.questions.map((q) => q.prompt)],
  check: t("Sau phiên, tự chấm theo tiêu chí của từng câu (tối đa 2 điểm/câu) ở mục 20 phút thử thách.", "After the session, score yourself with each question's criteria (up to 2 points each) under 20-minute challenges."),
  source: "research-team",
  reviewed: true,
  challengeId: c.id,
}));

export const TASK_BANK: readonly FocusTask[] = [...APP_TASKS, ...TEAM_TASKS];

/** Text in the current interface language. */
export const textOf = (value: Text2) => (typeof value === "string" ? value : tr(value.vi, value.en));

export function findTask(id: string | null | undefined): FocusTask | undefined {
  return TASK_BANK.find((task) => task.id === id);
}
