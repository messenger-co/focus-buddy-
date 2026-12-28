import type { Guide } from "../golden/guides";
import type { FocusTask, TaskType } from "../golden/taskBank";
import type { CriterionId } from "../research/store";

/*
 * "Quả chuông không người kéo": one story in seven parts. Each part is a puzzle solved on paper in
 * one session of 20 minutes, and the next one opens after it. The people and the school are made up.
 * case.test.tsx works every puzzle out by trying all possibilities: each has exactly one answer.
 */
export { CASE_PATH, CASE_TITLE } from "./path";

/** What the student has to look at while working. */
export type Sheet =
  | { kind: "clues"; intro?: string; clues: readonly string[] }
  | { kind: "code"; rows: readonly string[]; note: string }
  | { kind: "table"; head: readonly string[]; rows: readonly (readonly string[])[]; note?: string }
  | { kind: "map"; way: readonly string[]; rule: string }
  | { kind: "said"; lines: readonly { who: string; says: string }[]; note: string }
  | { kind: "letter"; lines: readonly string[]; pairs: readonly (readonly [number, number])[]; note: string };

/** One thing to fill in when the time is up. */
export type Ask = { label: string; options: readonly string[]; right: string } | { label: string; digits: number; right: string };

export type Episode = {
  no: number;
  id: string;
  title: string;
  type: TaskType;
  trains: readonly CriterionId[];
  difficulty: 1 | 2 | 3;
  materials: string;
  story: readonly string[];
  sheet: Sheet;
  question: string;
  steps: readonly [string, string, string, string];
  guide: Guide;
  asks: readonly Ask[];
  /** How the answer comes out. */
  solution: readonly string[];
  /** What happens then. */
  after: readonly string[];
};

// ---------- 2: every letter four places on ----------
export const SHIFT = 4;
export const PLAIN = "TIM QUYEN SO BIA XANH SAU KE SACH DIA LI NGAN THU BA";
export const shifted = (text: string, by: number): string =>
  text.replace(/[A-Z]/g, (letter) => String.fromCharCode(((letter.charCodeAt(0) - 65 + by + 26) % 26) + 65));

// ---------- 3: one book, eight loans ----------
/** Name, day borrowed and day returned, as [day, month] of 1986. */
export const LOANS: readonly (readonly [string, readonly [number, number], readonly [number, number]])[] = [
  ["Minh", [14, 11], [22, 11]],
  ["Lan", [8, 10], [13, 10]],
  ["Sơn", [10, 11], [20, 11]],
  ["Bình", [1, 10], [7, 10]],
  ["Tuyết", [5, 11], [12, 11]],
  ["Cúc", [22, 10], [27, 10]],
  ["Dũng", [29, 10], [4, 11]],
  ["Hòa", [15, 10], [21, 10]],
];
const date = ([day, month]: readonly [number, number]) => `${day}/${month}`;

// ---------- 4: the school yard on squared paper, x to the east and y to the north ----------
export const SIZE = 10;
export const PLACES: Record<string, readonly [number, number]> = {
  "cột cờ": [5, 4],
  "cây bàng": [2, 9],
  "giếng cũ": [9, 2],
  "nhà kho": [8, 9],
  "vườn thuốc": [2, 3],
  "nhà xe": [1, 6],
  "bể đá": [9, 6],
};
export const POND: readonly (readonly [number, number])[] = [[4, 7], [5, 7], [4, 8], [5, 8]];
export const WAYS: Record<string, readonly [number, number]> = { đông: [1, 0], tây: [-1, 0], nam: [0, -1], bắc: [0, 1] };
/** The fourth direction cannot be read any more. */
export const MOVES: readonly (readonly [string | null, number])[] = [["nam", 2], ["đông", 3], ["bắc", 5], [null, 2], ["nam", 3], ["tây", 2], ["bắc", 5]];

// ---------- 5: the lock ----------
export const LOCK = "7025";
/** A try, how many digits stand in their place, how many are there but elsewhere. */
export const TRIES: readonly (readonly [string, number, number])[] = [["6074", 1, 1], ["0684", 0, 1], ["0189", 0, 1], ["1465", 1, 0], ["5673", 0, 2]];
const said = (place: number, elsewhere: number) =>
  [place && `${place} số đúng chỗ`, elsewhere && `${elsewhere} số có trong mã nhưng sai chỗ`].filter(Boolean).join(", ");

// ---------- 6: who left the boat when ----------
export const BOAT = ["Bình", "Cúc", "Dũng", "Hòa", "Lan"] as const;

// ---------- 7: words in a letter ----------
export const LETTER = [
  "Các em lớp 8B, hôm nay là ngày vui của thầy trò mình.",
  "Ba mươi hai bạn đã viết thư cho chính mình của sau này.",
  "Sơn không đi học nữa nhưng em vẫn ở bên lớp như trước.",
  "Em chở đò, và em xin giữ quả chuông cũ của trường.",
  "Ai đi xa thì cứ đi, chỉ nhớ hẹn một ngày trở lại.",
  "Bốn mươi năm nữa, khi các em đã có tuổi, hãy về đây.",
  "Thầy có thể không còn đợi được, nhưng sẽ có người đợi thay.",
  "Chuông kêu bốn tiếng là đủ để biết đò đã sang.",
] as const;
/** Line and word, both counted from 1. */
export const WORDS: readonly (readonly [number, number])[] = [[3, 1], [3, 9], [5, 13], [4, 7], [4, 9], [7, 6], [8, 6], [6, 6], [2, 4], [6, 12]];
/** As they stand on the paper: the digits of the lock have been added, one after the other. */
export const PAIRS = WORDS.map(([line, word], i) => [line, word + Number(LOCK[i % LOCK.length])] as const);
export const wordAt = ([line, word]: readonly [number, number]): string => LETTER[line - 1].split(" ")[word - 1].replace(/[.,]/g, "");

const guide = (begin: string, model: string, stuck: string): Guide => ({ begin, model, stuck });

export const EPISODES: readonly Episode[] = [
  {
    no: 1,
    id: "vu-an-1",
    title: "Ai ở gần gác chuông nhất?",
    type: "tu-duy",
    trains: ["attention", "persistence"],
    difficulty: 2,
    materials: "Một tờ giấy kẻ ô, bút chì, thước",
    story: [
      "Tối thứ Sáu, một tuần trước ngày 20/11. Trường Bến Đá nằm bên sông, dưới chân núi đá. Mọi người đã về, chỉ còn bốn bạn lớp 8 ở lại trang trí: An, Vy, Khôi và Thảo.",
      "Đúng 21 giờ 20, quả chuông đồng trên gác vang lên bốn tiếng. Quả chuông ấy đã im lặng mười năm, vì dây kéo đứt từ lâu.",
      "Lúc chuông kêu, mỗi bạn ở một nơi và cầm một món đồ khác nhau. Bạn ở gần nhất có thể đã thấy điều gì đó.",
    ],
    sheet: {
      kind: "clues",
      intro: "Bốn nơi: ngoài sân, thư viện, hội trường, chân gác chuông. Bốn món: đèn pin, máy ảnh, cuộn dây, quyển sổ.",
      clues: [
        "Bạn cầm cuộn dây không ở chân gác chuông.",
        "Thảo không cầm đèn pin, cũng không cầm máy ảnh.",
        "Bạn ở ngoài sân cầm máy ảnh.",
        "Bạn ở ngoài sân không phải là Vy.",
        "Bạn cầm quyển sổ ở trong thư viện.",
        "Thảo không ở hội trường.",
        "An và Vy đều không cầm cuộn dây.",
      ],
    },
    question: "Ai ở chân gác chuông, và bạn ấy cầm gì?",
    steps: [
      "Chép bảy manh mối ra giấy, rồi úp máy xuống.",
      "Kẻ hai bảng 4 × 4: bạn với nơi, bạn với món đồ.",
      "Đọc từng manh mối, gạch ô không thể xảy ra. Hàng nào chỉ còn một ô thì khoanh ô ấy.",
      "Viết câu trả lời, kèm hai câu giải thích vì sao.",
    ],
    guide: guide(
      "Bắt đầu từ Thảo, vì có hai manh mối nói về bạn ấy.",
      "“Manh mối 3: ngoài sân đi với máy ảnh. Manh mối 2: Thảo không cầm máy ảnh. Vậy Thảo không ở ngoài sân.”",
      "Thử từng món đồ cho Thảo. Món nào dẫn tới chỗ vô lí thì gạch đi.",
    ),
    asks: [
      { label: "Bạn ở chân gác chuông", options: ["An", "Vy", "Khôi", "Thảo"], right: "Vy" },
      { label: "Bạn ấy cầm", options: ["đèn pin", "máy ảnh", "cuộn dây", "quyển sổ"], right: "đèn pin" },
    ],
    solution: [
      "Thảo chỉ có thể cầm cuộn dây hoặc quyển sổ (manh mối 2).",
      "Nếu Thảo cầm cuộn dây thì bạn ấy không còn nơi nào để đứng: không ở gác chuông (1), không ở sân (3), không ở thư viện (5), không ở hội trường (6). Vậy Thảo cầm quyển sổ, ở thư viện.",
      "An và Vy không cầm cuộn dây (7), nên Khôi cầm. Khôi không ở gác chuông (1), vậy ở hội trường.",
      "Bạn ở sân không phải Vy (4), vậy là An với máy ảnh. Còn lại Vy ở chân gác chuông, cầm đèn pin.",
    ],
    after: [
      "Vy kể: “Mình rọi đèn lên thì không thấy ai. Nhưng dây chuông còn mới tinh, và đầu dây buộc một mảnh giấy.”",
      "Trên mảnh giấy là mấy hàng chữ in, đọc lên không thành tiếng nào.",
    ],
  },
  {
    no: 2,
    id: "vu-an-2",
    title: "Mảnh giấy buộc ở dây chuông",
    type: "tu-duy",
    trains: ["attention", "distraction"],
    difficulty: 1,
    materials: "Một tờ giấy kẻ ô, bút chì",
    story: [
      "Mảnh giấy Vy tìm thấy viết bằng bút máy, toàn chữ in hoa, không dấu. Đọc xuôi hay đọc ngược đều vô nghĩa.",
      "Khôi lật mặt sau, thấy một dòng bút chì rất mờ: “Chuông kêu mấy tiếng thì lùi lại bấy nhiêu chữ.”",
    ],
    sheet: {
      kind: "code",
      rows: [shifted(PLAIN.slice(0, 21), SHIFT), shifted(PLAIN.slice(22), SHIFT)],
      note: "Dùng bảng 26 chữ cái từ A đến Z. Lùi quá chữ A thì vòng về Z.",
    },
    question: "Mảnh giấy bảo tìm vật gì, ở đâu?",
    steps: [
      "Chép mảnh giấy, mỗi chữ một ô. Viết thêm một hàng 26 chữ cái.",
      "Nhớ lại tập 1: chuông kêu mấy tiếng? Đó là số chữ phải lùi.",
      "Dịch từng chữ, viết ngay bên dưới chữ cũ.",
      "Thêm dấu cho thành câu tiếng Việt, gạch chân nơi cất đồ.",
    ],
    guide: guide(
      "Viết hai hàng chữ cái, hàng dưới bắt đầu từ W, X, Y, Z rồi mới tới A. Chữ ở hàng trên dịch thành chữ ngay dưới nó.",
      "“Chữ J lùi bốn chữ: I, H, G, F. Vậy J là F.”",
      "Dịch những từ ngắn trước. Từ hai chữ cái mà ra tiếng Việt thì em đã lùi đúng.",
    ),
    asks: [
      { label: "Vật ấy nằm sau kệ sách", options: ["Toán", "Ngữ văn", "Lịch sử", "Địa lí"], right: "Địa lí" },
      { label: "Ngăn thứ", options: ["nhất", "hai", "ba", "tư", "năm"], right: "ba" },
    ],
    solution: [
      "Chuông kêu bốn tiếng, nên mỗi chữ lùi lại bốn chữ: X thành T, M thành I, Q thành M.",
      `Cả mảnh giấy: ${PLAIN}.`,
      "Thêm dấu: Tìm quyển sổ bìa xanh sau kệ sách Địa lí, ngăn thứ ba.",
    ],
    after: [
      "Cô Hiền thư viện cùng các bạn đẩy kệ Địa lí ra. Sau ngăn thứ ba đúng là có một quyển sổ bìa xanh, giấy đã ngả vàng.",
      "Trang đầu ghi: “Sổ mượn sách, lớp 8B, năm 1986. Thầy Lâm.”",
    ],
  },
  {
    no: 3,
    id: "vu-an-3",
    title: "Người không có trong danh sách",
    type: "quan-sat",
    trains: ["attention", "persistence"],
    difficulty: 2,
    materials: "Hai tờ giấy kẻ ô, bút chì, hai màu bút",
    story: [
      "Năm 1986, lớp 8B chỉ có đúng một cuốn Dế Mèn phiêu lưu ký. Bạn này trả rồi bạn khác mới mượn được. Trong sổ có tám lượt mượn.",
      "Thảo đọc đi đọc lại rồi lắc đầu: “Có một dòng không thể nào đúng được.”",
    ],
    sheet: { kind: "table", head: ["Tên", "Ngày mượn", "Ngày trả"], rows: LOANS.map(([name, from, to]) => [name, date(from), date(to)]) },
    question: "Dòng nào không thể đúng? Người ấy trả sách ngày nào?",
    steps: [
      "Chép tám dòng ra giấy, xếp lại theo ngày mượn.",
      "Kẻ một dải ô từ 1/10 đến 22/11, mỗi ô một ngày. Tháng 10 có 31 ngày.",
      "Tô mỗi lượt mượn thành một đoạn. Hai đoạn chồng lên nhau là có chuyện.",
      "Tìm dòng mà bỏ đi thì không còn chỗ nào chồng nhau. Viết tên và ngày trả.",
    ],
    guide: guide(
      "Tô các lượt trong tháng 10 trước, vì chúng nối nhau rất đều.",
      "“Bình giữ sách từ 1/10 đến 7/10, Lan mượn ngày 8/10. Hai đoạn không chồng nhau.”",
      "Có hai chỗ chồng nhau. Xem tên nào có mặt ở cả hai chỗ.",
    ),
    asks: [
      { label: "Dòng không thể đúng là của", options: LOANS.map(([name]) => name), right: "Sơn" },
      { label: "Ngày trả ghi ở dòng ấy", options: LOANS.map(([, , to]) => date(to)), right: "20/11" },
    ],
    solution: [
      "Xếp theo ngày mượn: Bình, Lan, Hòa, Cúc, Dũng, Tuyết, Sơn, Minh.",
      "Từ 10/11 đến 12/11, cuốn sách vừa ở nhà Tuyết vừa ở nhà Sơn. Từ 14/11 đến 20/11, vừa ở nhà Sơn vừa ở nhà Minh.",
      "Bỏ dòng của Sơn thì không còn chỗ nào chồng nhau. Bỏ bất kì dòng nào khác thì vẫn còn.",
    ],
    after: [
      "Cô Hiền mở danh sách lớp 8B năm 1986: ba mươi hai học sinh, không có ai tên Sơn. Vậy mà thầy Lâm vẫn ghi cho bạn ấy mượn sách, hẹn trả đúng ngày 20/11.",
      "Ở bìa sau quyển sổ, An sờ thấy một tờ giấy gấp tư.",
    ],
  },
  {
    no: 4,
    id: "vu-an-4",
    title: "Tấm bản đồ mất một chữ",
    type: "hoc-thuat",
    trains: ["attention", "distraction"],
    difficulty: 2,
    materials: "Một tờ giấy kẻ ô, thước, hai màu bút",
    story: [
      "Tờ giấy gấp tư là bản đồ sân trường ngày xưa, vẽ trên lưới ô vuông. Góc dưới có bảy dòng chỉ đường, bắt đầu từ cột cờ.",
      "Nước mưa đã làm nhòe mất một chữ ở dòng thứ tư.",
    ],
    sheet: {
      kind: "map",
      way: MOVES.map(([way, by]) => `${way ? `Đi về phía ${way}` : "Đi về phía …"}, ${by} ô`),
      rule: "Đường đi không ra ngoài lưới, không lội qua ao, và dừng đúng ở một nơi có tên.",
    },
    question: "Chữ bị nhòe là hướng nào? Đường đi dừng ở đâu?",
    steps: [
      "Kẻ lưới 10 × 10, chấm bảy nơi và tô cái ao. Phía bắc ở trên.",
      "Từ cột cờ, đi ba dòng đầu. Đánh dấu chỗ đang đứng.",
      "Thử lần lượt bốn hướng cho dòng thứ tư, đi tiếp cho hết đường.",
      "Gạch những đường phạm luật. Viết hướng đúng và nơi dừng.",
    ],
    guide: guide(
      "Viết tọa độ sau mỗi dòng. Hai dòng đầu đưa em từ (5; 4) tới (8; 2).",
      "“Về phía nam 2 ô: từ (5; 4) xuống (5; 2). Số thứ hai giảm 2.”",
      "Đi hết cả bốn hướng. Ba hướng sẽ hỏng, mỗi hướng hỏng một kiểu.",
    ),
    asks: [
      { label: "Hướng bị nhòe", options: Object.keys(WAYS), right: "đông" },
      { label: "Đường đi dừng ở", options: Object.keys(PLACES).slice(1), right: "nhà kho" },
    ],
    solution: [
      "Sau ba dòng đầu, em đứng ở (8; 7).",
      "Thử tây: cuối đường phải lội qua ao. Thử bắc: dòng cuối ra khỏi lưới. Thử nam: dừng ở (6; 7), nơi không có tên. Cả ba đều hỏng.",
      "Thử đông: (10; 7), (10; 4), (8; 4), rồi (8; 9). Dừng đúng ở nhà kho.",
    ],
    after: [
      "Nhà kho cũ vẫn còn, khuất sau rặng tre. Bác Tư bảo vệ mở cửa giúp, rồi đứng ngoài chờ, không nói gì.",
      "Dưới tấm phản gỗ có một cái hộp sắt, khóa bằng bốn vòng số.",
    ],
  },
  {
    no: 5,
    id: "vu-an-5",
    title: "Ổ khóa bốn vòng số",
    type: "tu-duy",
    trains: ["attention", "persistence"],
    difficulty: 3,
    materials: "Một tờ giấy, bút chì, tẩy",
    story: [
      "Mỗi vòng của ổ khóa có các số từ 0 đến 9. Bốn số của mã đều khác nhau.",
      "Trong quyển sổ bìa xanh, thầy Lâm ghi lại năm lần học trò mở thử. Sau mỗi lần, thầy cho biết đúng được mấy số.",
    ],
    sheet: { kind: "table", head: ["Lần thử", "Lời thầy ghi"], rows: TRIES.map(([code, place, elsewhere]) => [[...code].join(" "), said(place, elsewhere)]) },
    question: "Mã của ổ khóa là gì?",
    steps: [
      "Chép năm lần thử và lời thầy ghi, rồi úp máy xuống.",
      "Viết các số từ 0 đến 9 thành một hàng. Số nào chắc chắn không có thì gạch.",
      "Kẻ bốn ô cho bốn vòng số. Dùng từng lời ghi để loại bớt.",
      "Thử lại mã tìm được với cả năm lần. Khớp hết mới là đúng.",
    ],
    guide: guide(
      "So lần 1 với lần 2. Ba số 6, 0, 4 có mặt ở cả hai lần, mà lần 2 chỉ đúng được một số.",
      "“Trong ba số 6, 0, 4 chỉ có nhiều nhất một số đúng. Lần 1 lại có hai số đúng, vậy số còn lại là 7.”",
      "Giả sử số 0 có trong mã rồi đi tiếp. Gặp chỗ vô lí thì quay lại, thử số 6, rồi số 4.",
    ),
    asks: [{ label: "Bốn số của mã", digits: 4, right: LOCK }],
    solution: [
      "Lần 1 có hai số đúng, lần 2 chỉ có một. Ba số 6, 0, 4 ở cả hai lần, nên mã có số 7 và đúng một trong ba số ấy.",
      "Thử số 6: lần 4 bảo 6 đứng ở vòng 3, nhưng lần 1 lại bảo 7 đứng ở vòng 3. Vô lí. Thử số 4: lần 1 bảo 7 đứng ở vòng 3, lần 5 bảo không. Vô lí.",
      "Vậy mã có 0 và 7. Lần 3 loại 1, 8, 9, nên số đúng của lần 4 là 5, đứng ở vòng 4. Lần 5 đã đủ hai số 5 và 7, nên loại 3. Số cuối cùng là 2.",
      "Lần 5 bảo 7 không ở vòng 3, nên số đúng chỗ của lần 1 là 0, ở vòng 2. Còn lại 7 ở vòng 1, 2 ở vòng 3. Mã là 7 0 2 5.",
    ],
    after: [
      "Ổ khóa bật ra. Trong hộp có một xấp phong bì buộc dây, đếm được ba mươi hai lá, và một tấm ảnh chụp bên sông.",
      "Trên mỗi phong bì là một cái tên, cùng dòng chữ: “Mở khi đủ bốn mươi năm.”",
    ],
  },
  {
    no: 6,
    id: "vu-an-6",
    title: "Năm người xuống đò",
    type: "tu-duy",
    trains: ["attention", "distraction"],
    difficulty: 3,
    materials: "Một tờ giấy, bút chì, tẩy",
    story: [
      "Tấm ảnh chụp năm học sinh trên bến. Mặt sau, mỗi bạn viết một câu về chuyến đò chiều hôm ấy, hôm cả lớp cất chiếc hộp.",
      "Cuối trang là nét chữ thầy Lâm: “Có đúng một em nhớ nhầm. Người xuống đò cuối cùng giữ lá thư của thầy.”",
    ],
    sheet: {
      kind: "said",
      lines: [
        { who: "Bình", says: "Mình xuống ngay sau Lan." },
        { who: "Cúc", says: "Mình xuống sau Hòa." },
        { who: "Dũng", says: "Mình xuống ngay sau Cúc." },
        { who: "Hòa", says: "Trước mình có đúng hai bạn." },
        { who: "Lan", says: "Mình xuống đầu tiên." },
      ],
      note: "Năm bạn xuống lần lượt, không ai xuống cùng lúc.",
    },
    question: "Ai xuống đò cuối cùng? Ai nhớ nhầm?",
    steps: [
      "Chép năm câu ra giấy, rồi úp máy xuống.",
      "Kẻ năm ô, đánh số từ 1 đến 5 theo thứ tự xuống đò.",
      "Giả sử lần lượt từng bạn nhớ nhầm. Bốn câu còn lại có xếp được vào năm ô không?",
      "Chỉ một trường hợp xếp được. Viết thứ tự và tên người nhớ nhầm.",
    ],
    guide: guide(
      "Thử giả sử Bình nhớ nhầm. Khi ấy Lan ở ô 1 và Hòa ở ô 3.",
      "“Cúc sau Hòa, Dũng ngay sau Cúc, nên Cúc ô 4, Dũng ô 5. Bình chỉ còn ô 2, tức là ngay sau Lan. Vậy câu của Bình đúng, Bình không nhầm.”",
      "Người nhớ nhầm thì câu của người ấy phải sai. Xếp xong mà câu ấy vẫn đúng thì bỏ trường hợp đó.",
    ),
    asks: [
      { label: "Xuống đò cuối cùng", options: BOAT, right: "Cúc" },
      { label: "Nhớ nhầm", options: BOAT, right: "Dũng" },
    ],
    solution: [
      "Giả sử Bình, Cúc, Hòa hoặc Lan nhớ nhầm: lần nào bốn câu còn lại cũng xếp ra Lan, Bình, Hòa, Cúc, Dũng. Mà như thế thì cả năm câu đều đúng, không ai nhầm.",
      "Vậy Dũng nhớ nhầm. Lan ô 1, Bình ô 2, Hòa ô 3. Dũng không ngay sau Cúc, nên Dũng ô 4 và Cúc ô 5.",
      "Cúc xuống đò cuối cùng.",
    ],
    after: [
      "Cô Cúc bây giờ bán thuốc ở đầu chợ. Nghe nhắc tới chiếc hộp, cô lặng đi một lúc, rồi mở ngăn kéo lấy ra một tờ giấy.",
      "“Thầy dặn cô giữ, đợi khi nào có người hỏi.”",
    ],
  },
  {
    no: 7,
    id: "vu-an-7",
    title: "Lá thư bốn mươi năm",
    type: "doc-hieu",
    trains: ["attention", "reading"],
    difficulty: 2,
    materials: "Một tờ giấy, bút chì",
    story: [
      "Tờ giấy của cô Cúc là lá thư thầy Lâm viết cho cả lớp. Dưới lá thư có mười cặp số.",
      "Bên lề, thầy ghi: “Số thứ nhất là dòng. Số thứ hai trừ đi số trên ổ khóa thì ra chữ thứ mấy. Dùng lần lượt bốn số của mã, hết thì quay lại.”",
    ],
    sheet: { kind: "letter", lines: LETTER, pairs: PAIRS, note: `Mã ổ khóa ở tập 5: ${[...LOCK].join(" ")}.` },
    question: "Mười cặp số ghép thành câu gì?",
    steps: [
      `Chép mười cặp số. Viết ${[...LOCK].join(", ")} lặp lại bên dưới cho đủ mười số.`,
      "Làm phép trừ để biết chữ thứ mấy trong dòng.",
      "Nhìn lá thư, đếm chữ và chép từng chữ tìm được ra giấy.",
      "Đọc cả câu. Người trong câu là ai? Viết điều em đoán.",
    ],
    guide: guide(
      "Cặp thứ hai trừ đi 0, nên giữ nguyên. Đếm thẳng tới chữ ấy trong dòng 3.",
      "“Dòng 1, chữ thứ ba: Các, em, lớp. Chữ cần tìm là lớp.”",
      "Đếm lệch một chữ là cả câu hỏng. Đặt đầu bút dưới từng chữ mà đếm.",
    ),
    asks: [
      { label: "Người ở lại giữ chuông", options: ["Bình", "Cúc", "Lan", "Sơn", "thầy Lâm"], right: "Sơn" },
      { label: "Người ấy đợi", options: ["thầy Lâm khỏe lại", "chuyến đò cuối", "đủ các bạn về", "mùa nước lên"], right: "đủ các bạn về" },
    ],
    solution: [
      `Trừ xong, các chữ cần tìm là: ${WORDS.map(([line, word]) => `dòng ${line} chữ ${word}`).join(", ")}.`,
      `Ghép lại: ${WORDS.map(wordAt).join(" ")}.`,
    ],
    after: [
      "Các bạn chạy về trường. Bác Tư bảo vệ đang lau quả chuông. Cả trường gọi bác là Tư vì bác là con thứ tư trong nhà. Tên thật của bác là Sơn.",
      "Năm 1986, bác nghỉ học giữa chừng để chở đò thay cha. Thầy Lâm vẫn cho bác mượn sách, và giao cho bác quả chuông. Bốn tiếng là hiệu lệnh gọi đò ngày ấy.",
      "“Tuần trước bác thay dây chuông,” bác nói. “Bốn mươi năm rồi. Bác sợ các bạn quên.”",
      "Sáng 20/11/2026, chuông trường Bến Đá kêu bốn tiếng. Ba mươi hai người tóc đã bạc bước lên bến, và mở lá thư của chính mình.",
    ],
  },
];

export const CASE_IDS: readonly string[] = EPISODES.map((one) => one.id);
export const episodeOf = (id: string | null | undefined): Episode | undefined => EPISODES.find((one) => one.id === id);

/** The parts as tasks for the clock. They stand beside the 100, not among them: a story has an order. */
export const CASE_TASKS: readonly FocusTask[] = EPISODES.map((one) => ({
  id: one.id,
  type: one.type,
  ...(one.type === "hoc-thuat" ? { subject: "toan" as const } : {}),
  difficulty: one.difficulty,
  grades: [6, 7, 8, 9],
  trains: one.trains,
  title: `Tập ${one.no}. ${one.title}`,
  materials: one.materials,
  steps: one.steps,
  check: one.question,
  source: "focus-buddy",
  reviewed: false,
}));
