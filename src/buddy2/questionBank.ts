import { betaForPath, readBeta } from "../foundation/beta";

export type NavActionKind = "navigate" | "start-golden" | "open-research";

export interface NavDestination {
  route: string;
  labelVi: string;
  labelEn: string;
  descriptionVi: string;
  descriptionEn: string;
  kind: NavActionKind;
  keywords: readonly string[];
}

export interface ChallengeTask {
  number: number;
  area: string;
  prompt: string;
  rubric: string;
  answer?: string;
}

export interface ChatbotChallenge {
  number: number;
  id: string;
  title: string;
  titleEn: string;
  topic: string;
  topicEn: string;
  durationMin: number;
  scenario: string;
  questions: readonly ChallengeTask[];
  timePlan: readonly { minutes: string; step: string }[];
  followUp: string;
  followUpCriteria: readonly string[];
  takeaway: string;
  keywords: readonly string[];
}

export type QuestionCategory = "subjects" | "focus" | "challenges" | "navigate";

export interface StudyQuestionEntry {
  id: string;
  category: QuestionCategory;
  promptVi: string;
  promptEn: string;
  shortVi: string;
  shortEn: string;
  detailedVi: string;
  detailedEn: string;
  expression: "happy" | "curious" | "relieved" | "normal";
  animation: "pointing" | "curious" | "happy" | "peeking_relieved" | "idle";
  route?: string;
  actionKind?: NavActionKind;
  actionLabelVi?: string;
  actionLabelEn?: string;
  /** Required keyword groups: higher match count wins; at least one strong match required. */
  keywords: readonly string[];
  /** Subject/topic anchor words that strongly boost relevance. */
  anchors: readonly string[];
}

export const ASSISTANT_NAV_DESTINATIONS: readonly NavDestination[] = [
  {
    route: "/tap-trung-vang",
    labelVi: "20 phút tập trung vàng",
    labelEn: "20-Min Golden Focus",
    descriptionVi: "Phiên 20 phút đọc, viết, tư duy trên giấy không điện thoại",
    descriptionEn: "20-minute offline paper reading, writing, and thinking session",
    kind: "start-golden",
    keywords: [
      "tap trung vang",
      "20 phut",
      "golden focus",
      "20 min",
      "20 minute",
      "hoc tren giay",
      "phien tap trung",
    ],
  },
  {
    route: "/thu-thach",
    labelVi: "Thử thách 20 phút",
    labelEn: "20-Min Challenges",
    descriptionVi: "Bộ thử thách tình huống tích hợp 5 nhiệm vụ trong 20 phút",
    descriptionEn: "Integrated 5-task 20-minute real-world focus challenges",
    kind: "navigate",
    keywords: [
      "thu thach",
      "thu thach 20 phut",
      "challenge",
      "challenges",
      "bai tap tinh huong",
      "giai ma thu thach",
      "hanh tinh xanh",
      "bi mat suc khoe",
      "an toan mang",
      "duoi nuoc",
      "phong chay",
    ],
  },
  {
    route: "/popcorn-detox",
    labelVi: "Giải mã Popcorn Brain",
    labelEn: "Popcorn Brain Detox",
    descriptionVi: "Hiểu cơ chế Não bỏng ngô và lộ trình giảm lướt video ngắn",
    descriptionEn: "Understand Popcorn Brain and cut short-video scrolling",
    kind: "navigate",
    keywords: [
      "giai ma popcorn brain",
      "giai ma popcorn",
      "giai ma nao bong ngo",
      "popcorn brain",
      "popcorn detox",
      "popcorn",
      "nao bong ngo",
      "detox",
      "cai nghien dien thoai",
      "video ngan",
      "tiktok",
      "shorts",
      "reels",
    ],
  },
  {
    route: "/nghien-cuu",
    labelVi: "Hồ sơ & Nhật ký 7 ngày",
    labelEn: "Research & 7-Day Journal",
    descriptionVi: "Tự đánh giá tập trung, Nhật ký Dấu chân số 7 ngày và biểu đồ",
    descriptionEn: "Self-assessment, 7-day Digital Footprint journal, and progress",
    kind: "open-research",
    keywords: [
      "nghien cuu",
      "nhat ky",
      "dau chan so",
      "tu danh gia",
      "khao sat",
      "ho so",
      "journal",
      "research",
      "survey",
      "assessment",
      "progress",
    ],
  },
  {
    route: "/ba-nha-dong-hanh",
    labelVi: "Ba nhà đồng hành",
    labelEn: "Family & School Pillars",
    descriptionVi: "Quy ước sử dụng thiết bị số giữa gia đình, nhà trường và học sinh",
    descriptionEn: "Family, school, and student digital balance agreements",
    kind: "navigate",
    keywords: [
      "ba nha",
      "gia dinh",
      "phu huynh",
      "bo me",
      "quy uoc",
      "family",
      "parents",
      "pillars",
    ],
  },
  {
    route: "/gioi-thieu-du-an",
    labelVi: "Giới thiệu dự án",
    labelEn: "Project Overview",
    descriptionVi: "Mục tiêu, số liệu khảo sát và 3 giải pháp của Focus Buddy",
    descriptionEn: "Goals, survey data, and the 3 solutions of Focus Buddy",
    kind: "navigate",
    keywords: [
      "gioi thieu",
      "du an",
      "de tai",
      "about",
      "overview",
      "project",
    ],
  },
  {
    route: "/tap-trung",
    labelVi: "Đồng hồ tập trung",
    labelEn: "Focus Timer",
    descriptionVi: "Bộ đếm thời gian học tự chọn",
    descriptionEn: "Custom study focus timer",
    kind: "navigate",
    keywords: ["dong ho", "timer", "pomodoro", "bam gio", "dem nguoc"],
  },
  {
    route: "/am-nhac",
    labelVi: "Nhạc học tập trung",
    labelEn: "Study Music",
    descriptionVi: "Âm thanh nhẹ giúp giữ nhịp học yên tĩnh",
    descriptionEn: "Calm ambient sounds for quiet studying",
    kind: "navigate",
    keywords: ["am nhac", "nhac", "music", "tieng mua", "lofi", "ambient"],
  },
  {
    route: "/nhiem-vu",
    labelVi: "Nhiệm vụ học tập",
    labelEn: "Study Missions",
    descriptionVi: "Danh sách việc cần làm và chia nhỏ bài tập",
    descriptionEn: "Task checklist and study missions",
    kind: "navigate",
    keywords: ["nhiem vu", "missions", "todo", "danh sach viec", "checklist"],
  },
  {
    route: "/tro-choi",
    labelVi: "Trò chơi rèn tập trung",
    labelEn: "Focus Games",
    descriptionVi: "Trò chơi nhỏ rèn quan sát và trí nhớ sau giờ học",
    descriptionEn: "Short observation and memory focus games",
    kind: "navigate",
    keywords: ["tro choi", "game", "games", "choi"],
  },
  {
    route: "/thao-luan",
    labelVi: "Phòng thảo luận",
    labelEn: "Discussion Room",
    descriptionVi: "Trao đổi cách học cùng bạn bè có kiểm duyệt an toàn",
    descriptionEn: "Moderated peer study discussion room",
    kind: "navigate",
    keywords: ["thao luan", "phong chat", "cong dong", "discussion", "community"],
  },
  {
    route: "/ban-dong-hanh",
    labelVi: "Tùy chỉnh Buddy",
    labelEn: "Buddy Studio",
    descriptionVi: "Chọn nhân vật, màu sắc và phụ kiện cho Buddy",
    descriptionEn: "Customize Buddy species, color, and accessories",
    kind: "navigate",
    keywords: ["ban dong hanh", "tuy chinh buddy", "doi nhan vat", "studio", "avatar"],
  },
  {
    route: "/giao-dien",
    labelVi: "Giao diện & Chế độ tối",
    labelEn: "Appearance & Dark Mode",
    descriptionVi: "Chỉnh màu nền, cỡ chữ và chế độ giảm chuyển động",
    descriptionEn: "Adjust theme, dark mode, and reduced motion",
    kind: "navigate",
    keywords: ["giao dien", "che do toi", "dark mode", "theme", "appearance"],
  },
];

export const ALLOWLISTED_ASSISTANT_ROUTES = new Set<string>(
  ASSISTANT_NAV_DESTINATIONS.map((d) => d.route),
);

/** Normalize Vietnamese & English text for accent-insensitive keyword matching. */
export function normalizeSearchText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9\s/-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Strict allowlist + beta feature gate check for any internal route. */
export function isRouteAvailable(route: string | undefined): route is string {
  if (!route || !ALLOWLISTED_ASSISTANT_ROUTES.has(route)) return false;
  const feature = betaForPath(route);
  return !feature || readBeta()[feature.id];
}

/** Return all currently enabled destinations (never exposing switched-off beta pages). */
export function getAvailableNavDestinations(): NavDestination[] {
  return ASSISTANT_NAV_DESTINATIONS.filter((d) => isRouteAvailable(d.route));
}

export function findNavDestination(route: string | undefined): NavDestination | undefined {
  if (!isRouteAvailable(route)) return undefined;
  return ASSISTANT_NAV_DESTINATIONS.find((d) => d.route === route);
}

/**
 * Full 11 integrated 20-Minute Focus Challenges from the project's
 * teacher-authored chatbot question bank (CAU_HOI_CHATBOT).
 */
export const CHATBOT_CHALLENGE_BANK: readonly ChatbotChallenge[] = [
  {
    number: 1,
    id: "hanh-tinh-xanh",
    title: "Thử thách 1: Giải cứu Hành tinh xanh",
    titleEn: "Challenge 1: Save the Green Planet",
    topic: "Môi trường · KHTN · KHXH · Toán · Kĩ năng sống",
    topicEn: "Environment · Science · Civic Duty · Math · Life Skills",
    durationMin: 20,
    scenario:
      "Sau giờ ra chơi, sân trường xuất hiện nhiều chai nhựa, túi nilon và vỏ bánh kẹo. Một số vòi nước vẫn đang chảy, trong khi thùng rác chưa được phân loại. Nhóm em được giao nhiệm vụ xây dựng kế hoạch giúp lớp học và nhà trường xanh, sạch, tiết kiệm tài nguyên hơn.",
    questions: [
      {
        number: 1,
        area: "Kiến thức KHTN (2đ)",
        prompt:
          "Vì sao rác thải nhựa gây ảnh hưởng lâu dài đến môi trường? Hãy nêu hai việc làm giúp giảm lượng rác thải nhựa trong trường học.",
        rubric: "Nêu được tác hại lâu phân hủy/ô nhiễm của rác nhựa và 2 giải pháp thực tế tại trường.",
        answer:
          "Rác nhựa rất khó phân hủy, tồn tại hàng trăm năm gây ô nhiễm đất, nước và sinh vật. Hai giải pháp: mang bình nước cá nhân thay chai dùng một lần; phân loại rác nhựa để tái chế và giảm dùng túi nilon ở căn tin.",
      },
      {
        number: 2,
        area: "Kiến thức KHXH (2đ)",
        prompt:
          "Việc giữ gìn vệ sinh trường học không chỉ là trách nhiệm của nhân viên lao công mà còn là trách nhiệm của những ai? Vì sao?",
        rubric: "Nhận thức được trách nhiệm chung của học sinh, giáo viên, nhà trường và cộng đồng.",
        answer:
          "Là trách nhiệm chung của mọi học sinh, giáo viên, cán bộ nhà trường và phụ huynh vì tất cả cùng sinh hoạt, học tập trong không gian chung.",
      },
      {
        number: 3,
        area: "Tư duy & Toán (2đ)",
        prompt:
          "Lớp em có 30 học sinh. Mỗi học sinh dùng 1 chai nhựa dùng một lần mỗi ngày. Nếu cả lớp giảm được một nửa số chai nhựa trong 5 ngày học, lớp giảm được bao nhiêu chai?",
        rubric: "Tính đúng: 30 × 5 × 50% = 75 chai nhựa.",
        answer: "30 × 5 × 50% = 75 chai nhựa.",
      },
      {
        number: 4,
        area: "Kĩ năng sống (2đ)",
        prompt:
          "Trên đường vào lớp, em thấy một bạn vứt vỏ bánh xuống sân trường. Em sẽ ứng xử thế nào để vừa nhắc nhở bạn vừa giữ sự thân thiện?",
        rubric: "Nhắc nhở lịch sự, nhẹ nhàng, không chế giễu hoặc gây mâu thuẫn.",
        answer:
          "Nói nhẹ nhàng, riêng tư: 'Cậu ơi, vỏ bánh rơi kìa, mình cùng bỏ vào thùng rác cho sân sạch nhé!' — tránh quát mắng hay chế giễu trước đông người.",
      },
      {
        number: 5,
        area: "Sáng tạo & Hành động (2đ)",
        prompt:
          "Hãy nghĩ ra một khẩu hiệu ngắn (không quá 12 từ) vận động các bạn bảo vệ môi trường trường học.",
        rubric: "Ngắn gọn (≤12 từ), sáng tạo, tích cực, đúng chủ đề.",
        answer: "Ví dụ: 'Giảm một chai nhựa, thêm ngàn màu xanh cho trường mình!' (12 từ).",
      },
    ],
    timePlan: [
      { minutes: "3 phút", step: "Đọc tình huống, xác định vấn đề" },
      { minutes: "5 phút", step: "Trả lời câu 1 và 2" },
      { minutes: "4 phút", step: "Giải quyết câu 3" },
      { minutes: "4 phút", step: "Xử lí tình huống câu 4" },
      { minutes: "4 phút", step: "Sáng tạo khẩu hiệu câu 5" },
    ],
    followUp:
      "Sau 20 phút, em tự đánh giá: (1) Có hoàn thành đủ 5 nhiệm vụ không? (2) Có bị phân tâm không? (3) Mức tập trung từ 1–5?",
    followUpCriteria: [
      "Tự rà soát trung thực tiến độ 5 câu",
      "Gọi tên 1 yếu tố gây phân tâm (nếu có)",
      "Chọn 1 hành động xanh cụ thể áp dụng ngay tại lớp",
    ],
    takeaway: "Một tình huống – Nhiều kiến thức – Một hành động thiết thực.",
    keywords: ["thu thach 1", "hanh tinh xanh", "rac thai nhua", "chai nhua", "moi truong"],
  },
  {
    number: 2,
    id: "bi-mat-suc-khoe",
    title: "Thử thách 2: Giải mã “Bí mật sức khỏe”",
    titleEn: "Challenge 2: Decode the Health Secret",
    topic: "Dinh dưỡng · Vận động · Sức khỏe tinh thần",
    topicEn: "Nutrition · Movement · Mental Wellbeing",
    durationMin: 20,
    scenario:
      "Gần đây, một số học sinh thường xuyên thức khuya, bỏ bữa sáng, dùng điện thoại nhiều giờ và ít vận động nên cảm thấy mệt mỏi, khó tập trung trong giờ học. Em hãy trở thành 'Đại sứ sức khỏe học đường' tìm giải pháp.",
    questions: [
      {
        number: 1,
        area: "Kiến thức KHTN (2đ)",
        prompt:
          "Vì sao cơ thể cần được cung cấp đủ nước mỗi ngày? Nêu hai dấu hiệu thường gặp khi cơ thể thiếu nước.",
        rubric: "Nêu đúng vai trò của nước (trao đổi chất, điều hòa thân nhiệt) và 2 dấu hiệu (khát, khô môi, mệt mỏi, nước tiểu sẫm màu).",
        answer:
          "Nước giúp trao đổi chất, vận chuyển dinh dưỡng và điều hòa thân nhiệt. Dấu hiệu thiếu nước: khô môi/khát nước, mệt mỏi, đau đầu, nước tiểu sẫm màu.",
      },
      {
        number: 2,
        area: "Kiến thức KHXH (2đ)",
        prompt:
          "Thói quen thức khuya, bỏ bữa sáng và ít vận động ảnh hưởng như thế nào đến việc học tập và sinh hoạt?",
        rubric: "Phân tích được tác động đến sức khỏe, tinh thần và hiệu quả học tập.",
        answer:
          "Gây buồn ngủ, giảm trí nhớ và khả năng tập trung, dễ cáu gắt, tụt năng lượng buổi sáng và giảm sức bền thể chất.",
      },
      {
        number: 3,
        area: "Tư duy & Tính toán (2đ)",
        prompt:
          "Một học sinh xem video giải trí 3 giờ/ngày. Nếu giảm xuống còn 1 giờ/ngày thì sau 7 ngày tiết kiệm được bao nhiêu giờ?",
        rubric: "Tính đúng: (3 − 1) × 7 = 14 giờ.",
        answer: "(3 − 1) × 7 = 14 giờ mỗi tuần.",
      },
      {
        number: 4,
        area: "Kĩ năng sống (2đ)",
        prompt:
          "Một người bạn thường buồn bã, ít giao tiếp, thức khuya chơi điện thoại và không muốn tham gia hoạt động tập thể. Em sẽ làm gì để giúp bạn?",
        rubric: "Biết lắng nghe, động viên không phán xét và khuyến khích tìm người lớn đáng tin cậy khi cần.",
        answer:
          "Trò chuyện riêng nhẹ nhàng, lắng nghe không chê trách, rủ bạn đi dạo hoặc học nhóm ngắn, và khuyên bạn chia sẻ với bố mẹ hoặc cô tư vấn học đường nếu nỗi buồn kéo dài.",
      },
      {
        number: 5,
        area: "Sáng tạo & Hành động (2đ)",
        prompt:
          "Xây dựng thời gian biểu ngắn gồm 4 việc làm giúp học sinh khỏe mạnh và tập trung hơn.",
        rubric: "4 việc làm thiết thực, hợp lí và thực hiện được hằng ngày.",
        answer:
          "1) Ăn sáng đủ chất & uống đủ nước; 2) Học 20 phút tập trung không điện thoại; 3) Vận động 20–30 phút buổi chiều; 4) Cất điện thoại trước 22h để ngủ đủ giấc.",
      },
    ],
    timePlan: [
      { minutes: "3 phút", step: "Đọc tình huống" },
      { minutes: "5 phút", step: "Hoàn thành câu 1 và 2" },
      { minutes: "3 phút", step: "Giải quyết câu 3" },
      { minutes: "4 phút", step: "Xử lí tình huống câu 4" },
      { minutes: "5 phút", step: "Lập thời gian biểu câu 5" },
    ],
    followUp:
      "Tự đánh giá sau thử thách: Em có hoàn thành đủ 5 câu trong 20 phút không? Em bị phân tâm vì điều gì và tự chấm mức tập trung (1–5)?",
    followUpCriteria: [
      "Hoàn thành đủ 5 ý",
      "Nhận diện nguyên nhân gây phân tâm",
      "Tự chấm mức tập trung 1–5",
    ],
    takeaway: "Ngủ đủ, ăn sáng, vận động và cắt bớt thời gian lướt màn hình là nền tảng của trí nhớ.",
    keywords: ["thu thach 2", "bi mat suc khoe", "thuc khuya", "bo bua sang", "dinh duong", "uong nuoc"],
  },
  {
    number: 3,
    id: "hanh-trinh-an-toan",
    title: "Thử thách 3: Giải mã “Hành trình an toàn”",
    titleEn: "Challenge 3: Decode the Safe Journey",
    topic: "An toàn giao thông · Văn hóa ứng xử · Kĩ năng tự bảo vệ",
    topicEn: "Traffic Safety · Civic Behavior · Self-Protection",
    durationMin: 20,
    scenario:
      "Trên đường đến trường, một nhóm học sinh đi xe đạp dàn hàng ngang nói chuyện; một bạn vừa đi xe đạp điện vừa dùng điện thoại; ở ngã tư có người băng qua khi đèn chưa cho phép. Em là tuyên truyền viên an toàn giao thông.",
    questions: [
      {
        number: 1,
        area: "Kiến thức KHTN (2đ)",
        prompt:
          "Vì sao phương tiện đang chuyển động không thể dừng ngay lập tức khi thấy chướng ngại vật? Nêu một yếu tố làm tăng nguy cơ va chạm.",
        rubric: "Giải thích được quán tính và thời gian phản ứng; nêu yếu tố (tốc độ cao, mất tập trung, đường trơn).",
        answer:
          "Do quán tính (xe có xu hướng giữ nguyên vận tốc) và thời gian phản ứng của người lái. Yếu tố tăng nguy cơ: chạy tốc độ cao, nhìn điện thoại, đường trơn trượt.",
      },
      {
        number: 2,
        area: "Kiến thức KHXH (2đ)",
        prompt:
          "Vì sao người tham gia giao thông cần tuân thủ đèn tín hiệu, biển báo và quy định? Điều gì xảy ra nếu mọi người đi tùy tiện?",
        rubric: "Nêu được ý nghĩa bảo đảm an toàn chung và hậu quả ùn tắc, tai nạn khi đi tùy tiện.",
        answer:
          "Tuân thủ luật giúp điều phối dòng xe an toàn, bảo vệ tính mạng mọi người. Nếu ai cũng đi tùy tiện sẽ gây hỗn loạn, ùn tắc và tai nạn nghiêm trọng.",
      },
      {
        number: 3,
        area: "Tư duy & Tính toán (2đ)",
        prompt:
          "Một học sinh đi từ nhà đến trường dài 2 km với tốc độ trung bình 10 km/giờ. Cần bao nhiêu phút để đến trường?",
        rubric: "Tính đúng: (2 ÷ 10) × 60 = 12 phút.",
        answer: "(2 ÷ 10) × 60 = 12 phút.",
      },
      {
        number: 4,
        area: "Kĩ năng sống (2đ)",
        prompt:
          "Thấy bạn vừa đi xe đạp điện vừa dùng điện thoại, em sẽ khuyên thế nào để bạn hiểu nguy hiểm mà không thấy bị xúc phạm?",
        rubric: "Khuyên lịch sự, chân thành, hướng bạn dừng xe nếu thật sự cần xem điện thoại.",
        answer:
          "Nhắc nhẹ khi dừng đèn đỏ hoặc tới lớp: 'Cậu ơi, vừa lái xe vừa nhìn điện thoại dễ mất đà lắm, lần sau tấp lề dừng lại xem cho an toàn nhé!'",
      },
      {
        number: 5,
        area: "Sáng tạo & Hành động (2đ)",
        prompt:
          "Đề xuất 3 việc làm thiết thực xây dựng hình ảnh học sinh THCS tham gia giao thông văn minh, an toàn.",
        rubric: "3 hành động cụ thể, phù hợp lứa tuổi THCS.",
        answer:
          "1) Đi đúng làn, không dàn hàng ngang; 2) Đội mũ bảo hiểm cài quai đúng quy cách khi đi xe đạp điện/xe máy; 3) Không dùng điện thoại hay tai nghe khi đang lái xe.",
      },
    ],
    timePlan: [
      { minutes: "3 phút", step: "Đọc tình huống" },
      { minutes: "5 phút", step: "Trả lời câu 1 và 2" },
      { minutes: "3 phút", step: "Giải quyết câu 3" },
      { minutes: "4 phút", step: "Xử lí tình huống câu 4" },
      { minutes: "5 phút", step: "Hoàn thành câu 5" },
    ],
    followUp: "Hãy nêu một thói quen tham gia giao thông mà chính bản thân em cam kết thay đổi từ hôm nay.",
    followUpCriteria: ["Cam kết cụ thể, thực tế", "Gắn với hành vi hằng ngày khi đến trường"],
    takeaway: "Chậm một giây, an toàn cả hành trình.",
    keywords: ["thu thach 3", "hanh trinh an toan", "giao thong", "quan tinh", "xe dap dien"],
  },
  {
    number: 5,
    id: "an-toan-mang",
    title: "Thử thách 5: Giải mã “Cạm bẫy không gian mạng”",
    titleEn: "Challenge 5: Decode Cyberspace Traps",
    topic: "An toàn mạng · Bảo vệ thông tin cá nhân · Ứng xử số",
    topicEn: "Cyber Safety · Personal Privacy · Digital Citizenship",
    durationMin: 20,
    scenario:
      "Buổi tối, em nhận tin nhắn từ tài khoản lạ báo trúng thưởng điện thoại và yêu cầu nhấn link nhập họ tên, SĐT, mật khẩu. Đồng thời, một người tự xưng bạn học hỏi địa chỉ nhà và rủ gặp riêng; vài bạn trong lớp tự ý đăng ảnh người khác.",
    questions: [
      {
        number: 1,
        area: "Công nghệ số (2đ)",
        prompt:
          "Vì sao không nên nhấn vào đường link lạ hoặc cung cấp mật khẩu, mã OTP? Nêu hai nguy cơ có thể xảy ra.",
        rubric: "Nhận diện nguy cơ mất tài khoản, lộ dữ liệu cá nhân, mã độc hoặc bị lừa đảo tài sản.",
        answer:
          "Link lạ có thể là trang giả mạo (phishing) hoặc chứa mã độc. Hai nguy cơ: bị chiếm đoạt tài khoản mạng/ngân hàng và bị đánh cắp thông tin cá nhân để lừa đảo người thân.",
      },
      {
        number: 2,
        area: "Kiến thức KHXH (2đ)",
        prompt:
          "Vì sao cần tôn trọng quyền riêng tư và không tự ý đăng tải hình ảnh, thông tin cá nhân của người khác lên mạng?",
        rubric: "Hiểu quyền riêng tư, tôn trọng danh dự người khác và rủi ro lộ thông tin.",
        answer:
          "Mỗi người có quyền riêng tư đối với hình ảnh và thông tin cá nhân; tự ý đăng tải có thể khiến người khác bị trêu chọc, làm phiền hoặc bị kẻ xấu lợi dụng.",
      },
      {
        number: 3,
        area: "Tư duy & Tính toán (2đ)",
        prompt:
          "Một học sinh dùng Internet 2 giờ/ngày, trong đó 45 phút học tập, còn lại giải trí. Trong 7 ngày, bạn dành bao nhiêu giờ để giải trí?",
        rubric: "Mỗi ngày: 120 − 45 = 75 phút. 7 ngày: 75 × 7 = 525 phút = 8 giờ 45 phút.",
        answer: "Mỗi ngày giải trí 75 phút → 7 ngày là 525 phút = 8 giờ 45 phút.",
      },
      {
        number: 4,
        area: "Kĩ năng sống (2đ)",
        prompt:
          "Người quen qua mạng đề nghị em gửi ảnh cá nhân và giữ bí mật không kể với cha mẹ, thầy cô. Em xử lí thế nào?",
        rubric: "Không gửi, dừng trao đổi, lưu bằng chứng và báo ngay cho cha mẹ/thầy cô.",
        answer:
          "Tuyệt đối không gửi ảnh hay thông tin riêng, dừng trả lời ngay, chụp màn hình làm bằng chứng, chặn/báo cáo tài khoản và báo ngay cho bố mẹ hoặc thầy cô.",
      },
      {
        number: 5,
        area: "Sáng tạo & Hành động (2đ)",
        prompt: "Đề xuất 5 nguyên tắc giúp học sinh THCS dùng Internet an toàn, văn minh, có trách nhiệm.",
        rubric: "5 nguyên tắc cụ thể, thiết thực, phù hợp lứa tuổi.",
        answer:
          "1) Không bấm link lạ, không chia sẻ mật khẩu/OTP; 2) Giữ kín địa chỉ, SĐT, lịch học; 3) Xin phép trước khi đăng ảnh người khác; 4) Không gặp riêng người quen qua mạng; 5) Luôn báo người lớn khi thấy tin nhắn đáng ngờ.",
      },
    ],
    timePlan: [
      { minutes: "3 phút", step: "Đọc tình huống" },
      { minutes: "5 phút", step: "Trả lời câu 1 và 2" },
      { minutes: "3 phút", step: "Giải quyết câu 3" },
      { minutes: "4 phút", step: "Xử lí tình huống câu 4" },
      { minutes: "5 phút", step: "Đề xuất 5 nguyên tắc câu 5" },
    ],
    followUp:
      "Tình huống bổ sung: Nếu phát hiện người lạ dùng tài khoản giả nhắn tin đe dọa hoặc dụ dỗ một bạn trong lớp, em sẽ làm gì?",
    followUpCriteria: [
      "Không làm theo yêu cầu của đối tượng",
      "Không tiếp tục cung cấp thông tin cá nhân",
      "Lưu tin nhắn/hình ảnh làm bằng chứng, chặn và báo cáo tài khoản",
      "Báo ngay cho cha mẹ, giáo viên hoặc người lớn đáng tin cậy",
    ],
    takeaway: "Không bấm link lạ – Không chia sẻ OTP – Luôn bảo vệ quyền riêng tư.",
    keywords: ["thu thach 5", "an toan mang", "cam bay khong gian mang", "link la", "otp", "lua dao"],
  },
  {
    number: 6,
    id: "bat-coc-truc-tuyen",
    title: "Thử thách 6: Giải mã “Cạm bẫy bắt cóc trực tuyến”",
    titleEn: "Challenge 6: Decode Online Kidnapping Scams",
    topic: "Nhận diện bắt cóc trực tuyến · Phòng tránh thao túng · Tự bảo vệ",
    topicEn: "Online Kidnapping Scams · Anti-Manipulation · Self-Protection",
    durationMin: 20,
    scenario:
      "Người lạ trên mạng tự xưng công an báo học sinh liên quan đến vụ việc, yêu cầu giữ bí mật với gia đình, chuyển đến chỗ ở riêng, tắt điện thoại và gọi video chứng minh; đồng thời nhắn gia đình đòi tiền chuộc.",
    questions: [
      {
        number: 1,
        area: "Nhận diện tình huống (2đ)",
        prompt:
          "Tình huống trên có những dấu hiệu đáng ngờ nào? Vì sao đây có thể là thủ đoạn bắt cóc trực tuyến?",
        rubric: "Chỉ ra giả danh, đe dọa, ép giữ bí mật, cô lập học sinh và lừa gia đình chuyển tiền.",
        answer:
          "Dấu hiệu: tự xưng công an qua mạng xã hội, đe dọa, ép giữ bí mật không báo bố mẹ, yêu cầu tự cô lập và tắt máy. Đây là thủ đoạn thao túng tâm lí để lừa tiền chuộc từ gia đình.",
      },
      {
        number: 2,
        area: "Xã hội & Pháp luật (2đ)",
        prompt:
          "Vì sao học sinh cần bảo vệ địa chỉ nhà, số điện thoại, lịch trình học tập và ảnh riêng tư trên mạng xã hội?",
        rubric: "Hiểu nguy cơ bị theo dõi, mạo danh, cắt ghép thông tin để dụ dỗ hoặc tống tiền.",
        answer:
          "Kẻ xấu có thể gom thông tin này để giả danh người quen/cơ quan chức năng, dựng kịch bản đe dọa đáng tin hơn hoặc theo dõi ngoài đời thực.",
      },
      {
        number: 3,
        area: "Tư duy & Xử lí thông tin (2đ)",
        prompt:
          "Tin nhắn viết: 'Em đang liên quan đến vụ án. Nếu kể với bố mẹ, gia đình sẽ gặp nguy hiểm. Làm theo hướng dẫn của anh.' Chỉ ra 2 điểm bất hợp lí và cách kiểm chứng an toàn.",
        rubric: "Cơ quan chức năng không làm việc bí mật qua mạng và không cấm báo gia đình; kiểm chứng qua cha mẹ và kênh chính thức.",
        answer:
          "Hai điểm bất hợp lí: (1) Cơ quan công an không giải quyết vụ án qua tin nhắn mạng xã hội; (2) Với trẻ dưới 18 tuổi, cơ quan chức năng luôn làm việc qua gia đình/người giám hộ, không bao giờ cấm báo bố mẹ. Kiểm chứng: báo bố mẹ kiểm tra trực tiếp công an địa phương.",
      },
      {
        number: 4,
        area: "Kĩ năng sống (2đ)",
        prompt:
          "Nếu nhận cuộc gọi/tin nhắn đe dọa, dụ đến nơi vắng người và bắt giữ bí mật, em nêu ít nhất 4 việc cần làm.",
        rubric: "Không làm theo; không đi gặp; báo ngay bố mẹ/thầy cô; lưu bằng chứng và nhờ người lớn báo công an.",
        answer:
          "1) Bình tĩnh, ngắt cuộc gọi/không làm theo; 2) Tuyệt đối không rời nhà hay đến nơi hẹn; 3) Báo ngay cho bố mẹ, thầy cô hoặc người lớn tin cậy; 4) Lưu số gọi/tin nhắn làm bằng chứng để người lớn báo cơ quan công an.",
      },
      {
        number: 5,
        area: "Sáng tạo & Hành động (2đ)",
        prompt:
          "Viết một thông điệp cảnh báo ngắn (không quá 15 từ) giúp học sinh nhớ cách phòng tránh bắt cóc trực tuyến.",
        rubric: "Ngắn gọn (≤15 từ), rõ ràng, có tính cảnh báo và hướng dẫn hành động.",
        answer: "Ví dụ: 'Không tin người lạ – Không giữ bí mật nguy hiểm – Luôn báo bố mẹ ngay!' (15 từ).",
      },
    ],
    timePlan: [
      { minutes: "3 phút", step: "Đọc tình huống" },
      { minutes: "5 phút", step: "Hoàn thành câu 1 và 2" },
      { minutes: "3 phút", step: "Giải quyết câu 3" },
      { minutes: "4 phút", step: "Xử lí tình huống câu 4" },
      { minutes: "5 phút", step: "Sáng tạo thông điệp câu 5" },
    ],
    followUp:
      "Tình huống nâng cao: Một người lạ gọi điện yêu cầu em đến địa điểm theo chỉ dẫn và tuyệt đối không báo bố mẹ. Em sẽ làm gì?",
    followUpCriteria: [
      "Bình tĩnh, không làm theo yêu cầu",
      "Không tự ý đến địa điểm hẹn gặp",
      "Báo ngay cho cha mẹ, giáo viên hoặc người lớn đáng tin cậy",
      "Lưu bằng chứng và nhờ người lớn liên hệ công an khi cần",
    ],
    takeaway: "Không tin người lạ – Không giữ bí mật nguy hiểm – Không tự ý đi gặp – Luôn báo người lớn.",
    keywords: ["thu thach 6", "bat coc truc tuyen", "bat coc", "gia danh cong an", "co lap"],
  },
  {
    number: 7,
    id: "phong-chay-chua-chay",
    title: "Thử thách 7: Giải mã “Chủ động phòng cháy – Bình tĩnh thoát hiểm”",
    titleEn: "Challenge 7: Fire Safety & Calm Escape",
    topic: "Phòng cháy chữa cháy · Thoát nạn · Bảo vệ bản thân",
    topicEn: "Fire Prevention · Safe Escape · Personal Safety",
    durationMin: 20,
    scenario:
      "Buổi tối ở nhà bất ngờ có khói bốc lên từ ổ cắm điện. Có người định dội nước vào ổ điện, người khác định quay vào phòng lấy tài sản. Em là tuyên truyền viên PCCC hướng dẫn cách xử lí an toàn.",
    questions: [
      {
        number: 1,
        area: "Kiến thức KHTN (2đ)",
        prompt:
          "Vì sao không được dùng nước dập đám cháy thiết bị điện khi chưa ngắt nguồn? Nêu hai nguyên nhân thường gây cháy trong gia đình.",
        rubric: "Nước sinh hoạt dẫn điện gây điện giật; nguyên nhân: chập điện, quá tải ổ cắm, bất cẩn khi đun nấu.",
        answer:
          "Nước sinh hoạt có tạp chất dẫn điện nên dội vào ổ điện đang có điện sẽ gây điện giật rất nguy hiểm. Hai nguyên nhân phổ biến: quá tải/chập điện và bất cẩn khi dùng bếp gas, nến hoặc sạc pin qua đêm.",
      },
      {
        number: 2,
        area: "Kiến thức xã hội (2đ)",
        prompt:
          "Vì sao gia đình và nhà trường cần trang bị kiến thức, phương tiện PCCC và lối thoát nạn an toàn?",
        rubric: "Giúp phòng ngừa từ sớm, phản ứng kịp thời và giảm thiệt hại tính mạng, tài sản.",
        answer:
          "Cháy lan rất nhanh trong vài phút; có kiến thức, bình chữa cháy và lối thoát thông thoáng giúp phát hiện sớm, thoát nạn an toàn và bảo vệ tính mạng.",
      },
      {
        number: 3,
        area: "Tư duy & Tính toán (2đ)",
        prompt:
          "Một bình chữa cháy có dung tích 4 lít. Một gia đình chuẩn bị 3 bình như vậy. Tổng lượng chất chữa cháy là bao nhiêu lít?",
        rubric: "Tính đúng: 4 × 3 = 12 lít.",
        answer: "4 × 3 = 12 lít.",
      },
      {
        number: 4,
        area: "Kĩ năng sống (2đ)",
        prompt:
          "Khi phát hiện cháy trong nhà, em cần làm ít nhất 4 việc gì để bảo vệ bản thân?",
        rubric: "Báo động, gọi người lớn, thoát lối an toàn, cúi thấp khi có khói, gọi 114 khi an toàn, không quay lại lấy đồ.",
        answer:
          "1) Bình tĩnh hô lớn báo động và gọi người lớn; 2) Nhanh chóng thoát ra lối an toàn (không quay lại lấy tài sản); 3) Cúi thấp người, che mũi miệng bằng khăn ẩm nếu có khói; 4) Ra nơi an toàn và gọi 114.",
      },
      {
        number: 5,
        area: "Sáng tạo & Hành động (2đ)",
        prompt: "Đề xuất 5 nguyên tắc PCCC học sinh cần ghi nhớ ở nhà và trường.",
        rubric: "5 nguyên tắc cụ thể, an toàn, phù hợp học sinh.",
        answer:
          "1) Không cắm quá nhiều thiết bị chung một ổ điện; 2) Tắt thiết bị điện/bếp khi rời đi; 3) Không nghịch lửa, diêm, bật lửa; 4) Biết rõ lối thoát nạn ở nhà và lớp; 5) Thuộc số cứu hỏa 114 và ưu tiên thoát nạn, không tự dập cháy điện.",
      },
    ],
    timePlan: [
      { minutes: "3 phút", step: "Đọc tình huống" },
      { minutes: "5 phút", step: "Trả lời câu 1 và 2" },
      { minutes: "3 phút", step: "Giải quyết câu 3" },
      { minutes: "4 phút", step: "Xử lí tình huống câu 4" },
      { minutes: "5 phút", step: "Hoàn thành 5 nguyên tắc câu 5" },
    ],
    followUp:
      "Tình huống nâng cao: Em đang ở tầng 2, khói dày bốc lên từ cầu thang. Em định chạy xuống cầu thang thoát ra ngoài. Em xử lí thế nào?",
    followUpCriteria: [
      "Không lao vào khu vực khói dày hoặc lửa",
      "Báo động, gọi 114 và nêu rõ vị trí của mình",
      "Đóng cửa ngăn khói, chèn khe cửa bằng khăn/vải ướt, ra cửa sổ/ban công ra hiệu cứu hộ",
      "Không nhảy từ trên cao xuống, không quay lại lấy đồ đạc",
    ],
    takeaway: "Phòng cháy hơn chữa cháy – Phát hiện sớm – Báo động nhanh – Thoát nạn an toàn (gọi 114).",
    keywords: ["thu thach 7", "phong chay", "chua chay", "pccc", "thoat hiem", "o cam dien", "114"],
  },
  {
    number: 8,
    id: "ranh-gioi-an-toan",
    title: "Thử thách 8: Giải mã “Ranh giới an toàn – Bảo vệ chính mình”",
    titleEn: "Challenge 8: Safe Boundaries & Self-Protection",
    topic: "Phòng chống xâm hại trẻ em · Quyền trẻ em · Kĩ năng tự bảo vệ",
    topicEn: "Child Protection · Safe Boundaries · Self-Protection",
    durationMin: 20,
    scenario:
      "Một người quen thường nhắn tin đề nghị gửi ảnh riêng tư, hứa tặng quà và dặn giữ bí mật với bố mẹ, thầy cô; khi gặp mặt còn có hành vi khiến học sinh khó chịu. Em là tuyên truyền viên bảo vệ trẻ em.",
    questions: [
      {
        number: 1,
        area: "Nhận diện kiến thức (2đ)",
        prompt:
          "Thế nào là xâm hại tình dục trẻ em? Nêu hai hành vi hoặc dấu hiệu cảnh báo nguy cơ xâm hại.",
        rubric: "Hiểu đúng khái niệm và nêu 2 dấu hiệu (đụng chạm vùng riêng tư không mong muốn, dụ gửi ảnh nhạy cảm, ép giữ bí mật).",
        answer:
          "Là mọi hành vi dùng vũ lực, đe dọa hoặc dụ dỗ trẻ em tham gia hành vi mang tính tình dục hoặc tiếp xúc hình ảnh nhạy cảm. Dấu hiệu: dụ quà đổi ảnh riêng tư, chạm vào cơ thể gây khó chịu và ép giữ bí mật.",
      },
      {
        number: 2,
        area: "Quyền trẻ em (2đ)",
        prompt:
          "Vì sao cần tôn trọng ranh giới cơ thể của người khác? Khi tiếp xúc khiến em không thoải mái, em có quyền làm gì?",
        rubric: "Hiểu quyền được bảo vệ, quyền nói Không và quyền tìm kiếm sự giúp đỡ.",
        answer:
          "Cơ thể mỗi người đều thuộc quyền riêng tư và được pháp luật bảo vệ. Khi không thoải mái, em có quyền nói KHÔNG dứt khoát, rời đi và báo người lớn tin cậy.",
      },
      {
        number: 3,
        area: "Nhận diện nguy cơ (2đ)",
        prompt:
          "Tin nhắn: 'Gửi ảnh riêng tư cho anh, anh tặng quà và tuyệt đối không kể với ai.' Chỉ ra 2 dấu hiệu nguy hiểm và lí do không làm theo.",
        rubric: "Chỉ ra dấu hiệu dụ dỗ bằng quà, yêu cầu giữ bí mật và đòi ảnh riêng tư.",
        answer:
          "Dấu hiệu nguy hiểm: (1) Đòi hỏi hình ảnh riêng tư đổi lấy quà; (2) Ép giữ bí mật tuyệt đối. Không làm theo vì ảnh có thể bị phát tán, dùng để đe dọa hoặc dẫn tới xâm hại.",
      },
      {
        number: 4,
        area: "Kĩ năng sống (2đ)",
        prompt:
          "Nếu gặp tình huống đụng chạm không mong muốn hoặc bị ép gửi ảnh riêng tư, nêu ít nhất 4 cách xử lí an toàn.",
        rubric: "Nói Không, rời khỏi nơi nguy hiểm, báo người lớn tin cậy, lưu bằng chứng khi an toàn, gọi 111 khi cần.",
        answer:
          "1) Nói KHÔNG to, dứt khoát; 2) Rời ngay đến nơi đông người/an toàn; 3) Không giữ bí mật — kể ngay với bố mẹ, thầy cô hoặc người lớn tin cậy; 4) Lưu bằng chứng tin nhắn khi an toàn và gọi Tổng đài 111 (miễn phí, 24/7) khi cần.",
      },
      {
        number: 5,
        area: "Sáng tạo & Hành động (2đ)",
        prompt: "Sáng tạo thông điệp ngắn (≤12 từ) giúp học sinh nhớ cách bảo vệ cơ thể.",
        rubric: "Ngắn gọn (≤12 từ), rõ ràng, có ý nghĩa bảo vệ bản thân.",
        answer: "Ví dụ: 'Cơ thể là của em – Dũng cảm nói KHÔNG, gọi 111 khi cần!' (12 từ).",
      },
    ],
    timePlan: [
      { minutes: "3 phút", step: "Đọc tình huống" },
      { minutes: "5 phút", step: "Trả lời câu 1 và 2" },
      { minutes: "3 phút", step: "Giải quyết câu 3" },
      { minutes: "4 phút", step: "Xử lí tình huống câu 4" },
      { minutes: "5 phút", step: "Sáng tạo thông điệp câu 5" },
    ],
    followUp:
      "Tình huống bổ sung: Người quen yêu cầu em giữ bí mật về hành vi khiến em khó chịu và dọa kể với bố mẹ sẽ gặp rắc rối. Em làm gì?",
    followUpCriteria: [
      "Nhận biết quyền từ chối mọi tiếp xúc không mong muốn",
      "Không giữ bí mật gây nguy hiểm",
      "Chia sẻ ngay với cha mẹ, thầy cô hoặc người lớn đáng tin cậy",
      "Gọi Tổng đài quốc gia bảo vệ trẻ em 111 khi cần hỗ trợ",
    ],
    takeaway:
      "Cơ thể em là của em – Em có quyền nói KHÔNG – Đừng giữ bí mật nguy hiểm – Tổng đài bảo vệ trẻ em: 111.",
    keywords: ["thu thach 8", "ranh gioi an toan", "xam hai", "bao ve co the", "111"],
  },
  {
    number: 9,
    id: "phong-chong-duoi-nuoc",
    title: "Thử thách 9: Giải mã “Vượt qua vùng nước nguy hiểm”",
    titleEn: "Challenge 9: Drowning Prevention & Safe Rescue",
    topic: "Phòng chống đuối nước · Kĩ năng tự bảo vệ · Hỗ trợ an toàn",
    topicEn: "Drowning Prevention · Water Safety · Indirect Rescue",
    durationMin: 20,
    scenario:
      "Chiều hè, nhóm học sinh rủ ra sông tắm. Một bạn bơi ra xa bị đuối sức chới với giữa dòng. Vài bạn hoảng hốt định nhảy xuống cứu, số khác đứng nhìn. Em hướng dẫn cách xử lí an toàn.",
    questions: [
      {
        number: 1,
        area: "Kiến thức KHTN (2đ)",
        prompt:
          "Vì sao con người có thể bị chìm hoặc đuối sức dưới nước? Nêu hai yếu tố làm tăng nguy cơ đuối nước.",
        rubric: "Giải thích mất khả năng nổi/giữ đường thở, hoảng loạn, kiệt sức; nêu 2 yếu tố nguy hiểm.",
        answer:
          "Con người chìm khi mất khả năng nổi, kiệt sức, hoảng loạn hoặc hít nước vào đường thở. Hai yếu tố tăng nguy cơ: không biết bơi/kĩ năng an toàn nước và bơi ở nơi nước sâu, chảy xiết không giám sát.",
      },
      {
        number: 2,
        area: "Kiến thức xã hội (2đ)",
        prompt:
          "Vì sao không nên tự ý bơi ở sông, hồ, ao, suối không có người lớn giám sát? Nêu hai địa điểm cần cảnh giác.",
        rubric: "Nêu nguy cơ vùng nước sâu, dòng xiết, không có cứu hộ; nêu 2 địa điểm nguy hiểm.",
        answer:
          "Sông, hồ, ao, suối có đáy không đều, hố sâu bất ngờ, dòng chảy ngầm và không có lực lượng cứu hộ. Địa điểm cần cảnh giác: sông, hồ, ao, suối, kênh mương, hố nước công trình.",
      },
      {
        number: 3,
        area: "Tư duy & Tính toán (2đ)",
        prompt:
          "Học sinh đi bộ đến bể bơi an toàn dài 1,2 km với tốc độ 4 km/giờ. Cần bao nhiêu phút?",
        rubric: "Tính đúng: (1,2 ÷ 4) × 60 = 18 phút.",
        answer: "(1,2 ÷ 4) × 60 = 18 phút.",
      },
      {
        number: 4,
        area: "Kĩ năng sống (2đ)",
        prompt:
          "Thấy người chới với dưới nước, nêu ít nhất 4 việc cần làm để hỗ trợ mà không tự đặt mình vào nguy hiểm.",
        rubric: "Hô hoán gọi người lớn, gọi 112/114/115, dùng sào/dây/vật nổi cứu gián tiếp từ bờ, KHÔNG tự nhảy xuống nước.",
        answer:
          "1) Bình tĩnh hô hoán to gọi người lớn và người xung quanh; 2) Gọi cứu hộ 112 hoặc 114 (và cấp cứu 115 khi cần); 3) Tìm sào dài, dây, phao hoặc can nhựa nổi ném/đưa từ bờ an toàn; 4) Tuyệt đối KHÔNG tự ý nhảy xuống nước cứu khi chưa được huấn luyện.",
      },
      {
        number: 5,
        area: "Sáng tạo & Hành động (2đ)",
        prompt: "Đề xuất 5 nguyên tắc phòng chống đuối nước cho học sinh THCS mùa hè.",
        rubric: "5 nguyên tắc cụ thể, thiết thực, đúng an toàn nước.",
        answer:
          "1) Không tự ý tắm sông, hồ, ao, suối; 2) Chỉ bơi ở bể bơi an toàn có người lớn giám sát; 3) Mặc áo phao khi đi tàu thuyền/khu vực nước sâu; 4) Không xô đẩy, đùa nghịch gần bờ nước; 5) Biết hô hoán và cứu gián tiếp bằng vật nổi, không nhảy xuống nước.",
      },
    ],
    timePlan: [
      { minutes: "3 phút", step: "Đọc tình huống" },
      { minutes: "5 phút", step: "Trả lời câu 1 và 2" },
      { minutes: "3 phút", step: "Giải quyết câu 3" },
      { minutes: "4 phút", step: "Xử lí tình huống câu 4" },
      { minutes: "5 phút", step: "Hoàn thành 5 nguyên tắc câu 5" },
    ],
    followUp:
      "Tình huống nâng cao: Bạn em ngã xuống ao, đang chới với kêu cứu mà em không biết bơi. Em sẽ làm gì?",
    followUpCriteria: [
      "Hô hoán thật to gọi người lớn quanh đó",
      "Gọi cứu hộ 112 hoặc 114",
      "Tìm vật nổi, dây, sào dài hỗ trợ từ vị trí an toàn trên bờ",
      "Không nhảy xuống nước, không lao ra vùng nguy hiểm",
    ],
    takeaway:
      "Không tắm sông hồ tự phát – Không bơi khi thiếu giám sát – Cứu gián tiếp an toàn, không tự nhảy xuống nước.",
    keywords: ["thu thach 9", "duoi nuoc", "vung nuoc nguy hiem", "cuu duoi", "song ho"],
  },
  {
    number: 10,
    id: "noi-khong-voi-ma-tuy",
    title: "Thử thách 10: Giải mã “Lựa chọn thông minh – Nói không với ma túy”",
    titleEn: "Challenge 10: Smart Choices — Say No to Drugs",
    topic: "Phòng chống ma túy học đường · Bảo vệ sức khỏe · Kĩ năng từ chối",
    topicEn: "Drug Prevention · Health Protection · Refusal Skills",
    durationMin: 20,
    scenario:
      "Học sinh được rủ thử một loại thuốc lá điện tử chứa chất không rõ nguồn gốc với lời dụ 'chỉ thử một lần, không nghiện đâu', và có người nhờ cầm hộ gói đồ lạ trả tiền. Em là tuyên truyền viên phòng chống ma túy.",
    questions: [
      {
        number: 1,
        area: "Kiến thức KHTN (2đ)",
        prompt:
          "Ma túy gây những tác hại gì với não bộ, hệ thần kinh và sức khỏe? Nêu ít nhất hai tác hại.",
        rubric: "Nêu được tổn thương thần kinh/trí nhớ/kiểm soát hành vi và gây lệ thuộc, suy giảm sức khỏe.",
        answer:
          "Ma túy làm tổn thương não bộ và hệ thần kinh, suy giảm trí nhớ và khả năng kiểm soát hành vi, gây lệ thuộc nghiêm trọng và hủy hoại sức khỏe thể chất, tinh thần.",
      },
      {
        number: 2,
        area: "Kiến thức xã hội (2đ)",
        prompt:
          "Vì sao học sinh không nên thử, dùng hoặc cầm giữ chất, đồ vật không rõ nguồn gốc theo lời nhờ của người khác?",
        rubric: "Nguy cơ bị dụ dùng chất cấm, bị lợi dụng vận chuyển và chịu hậu quả pháp lí.",
        answer:
          "Có thể vô tình tiếp xúc chất gây nghiện/chất cấm, bị lợi dụng vận chuyển trái phép, ảnh hưởng tương lai và đối mặt hậu quả pháp lí.",
      },
      {
        number: 3,
        area: "Nhận diện nguy cơ (2đ)",
        prompt:
          "Có người nói: 'Dùng chất gây nghiện một lần không sao, muốn dừng lúc nào cũng được.' Chỉ ra 2 điểm sai.",
        rubric: "Sai 1: thử 1 lần vẫn có thể ngộ độc/dẫn đến lần sau. Sai 2: chất gây nghiện tạo lệ thuộc, rất khó tự dừng.",
        answer:
          "Sai 1: Ngay lần thử đầu tiên đã có thể gây ngộ độc, ảo giác hoặc mở đường cho những lần sau. Sai 2: Chất gây nghiện làm thay đổi não bộ, gây lệ thuộc khiến người dùng khó tự dừng lại.",
      },
      {
        number: 4,
        area: "Kĩ năng sống (2đ)",
        prompt:
          "Nếu bị rủ rê thử chất không rõ nguồn gốc hoặc ma túy, em nêu ít nhất 4 việc cần làm.",
        rubric: "Từ chối dứt khoát, rời đi, không cầm giữ đồ lạ, báo người lớn đáng tin cậy.",
        answer:
          "1) Kiên quyết từ chối, không tò mò thử dù 1 lần; 2) Rời khỏi tình huống đó ngay; 3) Không cầm hộ hay giữ gói đồ lạ; 4) Báo ngay cho bố mẹ, thầy cô hoặc người lớn tin cậy.",
      },
      {
        number: 5,
        area: "Sáng tạo & Hành động (2đ)",
        prompt: "Sáng tạo thông điệp ngắn (≤12 từ) tuyên truyền phòng chống ma túy học đường.",
        rubric: "Ngắn gọn (≤12 từ), đúng chủ đề, dễ nhớ.",
        answer: "Ví dụ: 'Không thử dù một lần – Vững vàng nói KHÔNG với ma túy!' (12 từ).",
      },
    ],
    timePlan: [
      { minutes: "3 phút", step: "Đọc tình huống" },
      { minutes: "5 phút", step: "Trả lời câu 1 và 2" },
      { minutes: "3 phút", step: "Giải quyết câu 3" },
      { minutes: "4 phút", step: "Xử lí tình huống câu 4" },
      { minutes: "5 phút", step: "Sáng tạo thông điệp câu 5" },
    ],
    followUp:
      "Tình huống nâng cao: Bạn nhờ em giữ hộ một gói kẹo lạ, sau đó em nghe có người nghi chứa chất ma túy. Em xử lí ra sao?",
    followUpCriteria: [
      "Không nhận, không dùng, không nếm thử hay tự vận chuyển",
      "Không tự mở kiểm tra chất nghi vấn",
      "Báo ngay cho cha mẹ, giáo viên hoặc người lớn đáng tin cậy",
      "Nhờ người lớn báo cơ quan chức năng khi có dấu hiệu vi phạm",
    ],
    takeaway: "Không thử – Không nhận giữ – Không vận chuyển – Chủ động nói KHÔNG với chất không rõ nguồn gốc.",
    keywords: ["thu thach 10", "phong chong ma tuy", "noi khong voi ma tuy", "thuoc la dien tu", "goi do la"],
  },
  {
    number: 11,
    id: "khong-bat-nat",
    title: "Thử thách 11: Giải mã “Nói không với bạo lực học đường”",
    titleEn: "Challenge 11: Say No to School Bullying",
    topic: "Phòng chống bạo lực học đường · Ứng xử văn minh · Giải quyết mâu thuẫn",
    topicEn: "Anti-Bullying · Respectful Communication · Conflict Resolution",
    durationMin: 20,
    scenario:
      "Trong lớp, một bạn bị đặt biệt danh chế giễu, cô lập; khi xảy ra xô xát có người quay video đăng mạng câu view, còn vài bạn biết nhưng im lặng vì sợ liên lụy. Em thuộc nhóm 'Trường học thân thiện'.",
    questions: [
      {
        number: 1,
        area: "Nhận diện kiến thức (2đ)",
        prompt: "Bạo lực học đường là gì? Nêu 3 biểu hiện của bạo lực học đường.",
        rubric: "Hiểu khái niệm và nêu đủ các dạng: thể chất, tinh thần/lời nói, và bạo lực mạng.",
        answer:
          "Là hành vi cố ý gây tổn hại thể chất, tinh thần, danh dự hoặc quyền lợi của học sinh. 3 biểu hiện: thể chất (đánh, xô đẩy), tinh thần (chế giễu, cô lập, đe dọa), và bạo lực mạng (đăng video/tin xúc phạm, bắt nạt online).",
      },
      {
        number: 2,
        area: "Kiến thức xã hội (2đ)",
        prompt: "Bạo lực học đường gây hậu quả gì đối với nạn nhân, người gây bạo lực và tập thể lớp?",
        rubric: "Phân tích đủ 3 đối tượng: nạn nhân, người gây ra và tập thể lớp.",
        answer:
          "Nạn nhân bị tổn thương thể chất/tâm lí, sợ đi học; người gây bạo lực chịu kỉ luật và ảnh hưởng tương lai; tập thể lớp mất đoàn kết và thiếu an toàn.",
      },
      {
        number: 3,
        area: "Giải quyết vấn đề (2đ)",
        prompt:
          "Một học sinh bị 5 bạn chế giễu, cô lập trên mạng xã hội. Đây có phải bạo lực học đường không? Vì sao?",
        rubric: "Trả lời Có; giải thích đó là bạo lực tinh thần và bạo lực mạng.",
        answer:
          "Có. Việc cố tình chế giễu, xúc phạm và cô lập bạn trên mạng là bạo lực tinh thần và bạo lực không gian mạng, gây tổn thương tâm lí sâu sắc.",
      },
      {
        number: 4,
        area: "Kĩ năng sống (2đ)",
        prompt:
          "Nếu chứng kiến bạn bị đánh hoặc bị chế giễu, cô lập, nêu ít nhất 4 việc phù hợp để hỗ trợ bạn và giữ an toàn.",
        rubric: "Không cổ vũ/quay phim; báo thầy cô/người lớn; hỗ trợ bạn rời nơi nguy hiểm khi an toàn; lắng nghe động viên bạn.",
        answer:
          "1) Không tham gia, cổ vũ hay quay video phát tán; 2) Báo ngay giáo viên, giám thị hoặc người lớn tin cậy; 3) Nếu an toàn, hỗ trợ bạn rời khu vực nguy hiểm; 4) Lắng nghe, động viên bạn tìm sự trợ giúp.",
      },
      {
        number: 5,
        area: "Sáng tạo & Hành động (2đ)",
        prompt: "Đề xuất 5 việc làm thiết thực xây dựng lớp học đoàn kết, thân thiện, không bạo lực.",
        rubric: "5 việc làm cụ thể, tích cực, thực hiện được tại lớp.",
        answer:
          "1) Tôn trọng khác biệt, không đặt biệt danh xấu; 2) Giải quyết bất đồng bằng đối thoại bình tĩnh; 3) Không chia sẻ video xô xát; 4) Quan tâm, kéo bạn ít nói vào hoạt động chung; 5) Chủ động báo thầy cô khi thấy dấu hiệu bắt nạt.",
      },
    ],
    timePlan: [
      { minutes: "3 phút", step: "Đọc tình huống" },
      { minutes: "5 phút", step: "Trả lời câu 1 và 2" },
      { minutes: "3 phút", step: "Giải quyết câu 3" },
      { minutes: "4 phút", step: "Xử lí tình huống câu 4" },
      { minutes: "5 phút", step: "Đề xuất 5 việc làm câu 5" },
    ],
    followUp: "Khẩu hiệu ghi nhớ: 'Không bắt nạt – Không im lặng – Cùng nhau bảo vệ bạn bè.'",
    followUpCriteria: [
      "Thể hiện thái độ phản đối bạo lực rõ ràng",
      "Biết tìm sự trợ giúp an toàn, không tự đẩy mình vào nguy hiểm",
    ],
    takeaway: "Trường học hạnh phúc – Nói không với bạo lực (kể cả trên mạng xã hội).",
    keywords: ["thu thach 11", "bao luc hoc duong", "bat nat", "co lap", "truong hoc than thien"],
  },
  {
    number: 12,
    id: "nao-bong-ngo",
    title: "Thử thách 12: Giải mã “Não bỏng ngô – Lấy lại sự tập trung”",
    titleEn: "Challenge 12: Decode Popcorn Brain & Reclaim Focus",
    topic: "Popcorn Brain · Thói quen số · Rèn luyện tập trung",
    topicEn: "Popcorn Brain · Digital Habits · Focus Training",
    durationMin: 20,
    scenario:
      "Minh hay xem video ngắn trên điện thoại. Khi học, Minh chỉ tập trung một lúc lại muốn kiểm tra tin nhắn; đọc văn bản dài dễ chán và nhanh quên. Em thuộc nhóm 'Đánh thức não bộ' giúp Minh cải thiện sự tập trung.",
    questions: [
      {
        number: 1,
        area: "Kiến thức KHTN (2đ)",
        prompt:
          "Việc liên tục chuyển từ video này sang video khác, ứng dụng này sang ứng dụng khác ảnh hưởng thế nào đến khả năng chú ý và ghi nhớ?",
        rubric: "Làm gián đoạn chú ý, giảm ghi nhớ sâu và khiến khó kiên trì với bài học cần suy nghĩ lâu.",
        answer:
          "Chuyển ngữ cảnh liên tục làm gián đoạn mạch chú ý, khiến thông tin khó đi vào trí nhớ dài hạn và tạo thói quen đòi kích thích nhanh, khó kiên nhẫn với bài đọc dài.",
      },
      {
        number: 2,
        area: "Nhận diện & Xã hội (2đ)",
        prompt:
          "Nêu 3 biểu hiện thường gặp khi dùng nội dung số thiếu kiểm soát. Vì sao không nên vội kết luận học sinh mắc 'bệnh Não bỏng ngô'?",
        rubric: "Nêu 3 biểu hiện và nhấn mạnh Popcorn Brain là thuật ngữ mô tả hiện tượng/thói quen, KHÔNG phải chẩn đoán bệnh lí.",
        answer:
          "3 biểu hiện: dễ mất tập trung khi đọc dài, hay muốn mở điện thoại kiểm tra tin nhắn, nhanh chán và bỏ dở việc. Không vội gọi là 'bệnh' vì Popcorn Brain chỉ là thuật ngữ mô tả hiện tượng phân tán chú ý do thói quen số, không phải chẩn đoán y khoa.",
      },
      {
        number: 3,
        area: "Tư duy & Tính toán (2đ)",
        prompt:
          "Học sinh giảm xem video giải trí từ 3 giờ/ngày xuống 1 giờ 30 phút/ngày. a) Mỗi ngày giảm bao nhiêu phút? b) Sau 7 ngày giảm bao nhiêu giờ?",
        rubric: "a) 180 − 90 = 90 phút/ngày. b) 90 × 7 = 630 phút = 10,5 giờ.",
        answer: "a) Giảm 90 phút/ngày. b) Sau 7 ngày giảm 630 phút = 10,5 giờ.",
      },
      {
        number: 4,
        area: "Kĩ năng tự điều chỉnh (2đ)",
        prompt:
          "Khi đang học mà liên tục muốn kiểm tra điện thoại vì có thông báo mới, nêu 4 việc em làm để giữ tập trung.",
        rubric: "Tắt thông báo/DND, đặt điện thoại xa tầm tay, dọn bàn yên tĩnh, đặt mục tiêu hoàn thành 1 nhiệm vụ trong 20 phút.",
        answer:
          "1) Bật Không làm phiền/tắt thông báo; 2) Đặt điện thoại xa tầm tay hoặc phòng khác; 3) Dọn bàn học gọn, đủ sách vở; 4) Chốt 1 nhiệm vụ cụ thể trong 20 phút rồi mới nghỉ.",
      },
      {
        number: 5,
        area: "Sáng tạo & Kế hoạch 20 phút vàng (2đ)",
        prompt:
          "Xây dựng kế hoạch '20 phút tập trung vàng' gồm: (1) Nhiệm vụ học tập cụ thể, (2) Cách loại bỏ xao nhãng, (3) Kết quả muốn đạt sau 20 phút.",
        rubric: "Đủ 4 tiêu chí: mục tiêu rõ ràng, biện pháp chặn xao nhãng cụ thể, thời gian 20 phút và kết quả kiểm chứng được.",
        answer:
          "Ví dụ: Nhiệm vụ = Đọc hiểu 1 văn bản Ngữ văn; Loại xao nhãng = Tắt thông báo, để điện thoại ngoài phòng; Thời gian = 20 phút liên tục; Kết quả = Ghi lại 3 ý chính và 2 câu hỏi ra giấy.",
      },
    ],
    timePlan: [
      { minutes: "3 phút", step: "Đọc tình huống" },
      { minutes: "5 phút", step: "Hoàn thành câu 1 và 2" },
      { minutes: "3 phút", step: "Giải quyết câu 3" },
      { minutes: "4 phút", step: "Xử lí tình huống câu 4" },
      { minutes: "5 phút", step: "Lập kế hoạch 20 phút vàng câu 5" },
    ],
    followUp:
      "Thử thách bổ sung: Em đang đọc sách được 5 phút thì muốn mở điện thoại xem video. Em chọn cách xử lí nào để đọc tiếp đủ 20 phút?",
    followUpCriteria: [
      "Nhận diện được cơn thèm lướt/yếu tố gây xao nhãng",
      "Trì hoãn mong muốn mở điện thoại sang sau giờ học",
      "Giữ môi trường đọc yên tĩnh",
      "Kiên trì hoàn thành mục tiêu đã đặt ra",
    ],
    takeaway: "Giảm lướt vô thức – Tăng trải nghiệm thực – Rèn luyện tập trung mỗi ngày.",
    keywords: [
      "thu thach 12",
      "nao bong ngo",
      "popcorn brain",
      "danh thuc nao bo",
      "lay lai su tap trung",
    ],
  },
];

/**
 * Curated student Q&A knowledge base covering subjects (Literature, Math, English,
 * Science, History/Geography), Popcorn Brain focus habits, and study skills.
 * Guarantees accurate, directly relevant responses even when live AI is offline or busy.
 */
export const STUDY_QUESTION_BANK: readonly StudyQuestionEntry[] = [
  {
    id: "focus-literature",
    category: "subjects",
    promptVi: "Làm sao tập trung khi học Ngữ văn?",
    promptEn: "How to focus when studying literature?",
    shortVi:
      "Cầm bút chì đọc từng đoạn Văn, gạch 1 chi tiết đắt và ghi 3 gạch đầu dòng ý chính ra giấy, để điện thoại xa bàn nhé.",
    shortEn:
      "Read literature with a pencil, underline one key phrase per paragraph, jot a 3-bullet outline on paper, and keep your phone away.",
    detailedVi: [
      "### Cách giữ tập trung khi học Ngữ văn",
      "Văn bản dài dễ làm mắt đọc lướt nếu chỉ nhìn thụ động. Hãy chuyển sang **đọc chủ động trên giấy**:",
      "1. **Cầm bút chì khi đọc:** Hết mỗi đoạn, gạch dưới 1 hình ảnh/chi tiết nổi bật và viết 3–5 từ tóm tắt ra lề.",
      "2. **Lập dàn ý 3 ý trước khi viết:** Ghi nhanh *Luận điểm chính → 1 dẫn chứng → Cảm nhận của em* để đầu óc có đích rõ ràng.",
      "3. **Đọc to câu mở bài hoặc câu thơ khó:** Tai nghe giọng mình giúp ngắt cơn buồn ngủ và tránh đọc trôi chữ.",
      "4. **Cắt xao nhãng trong 20 phút:** Bật Không làm phiền, để điện thoại xa tầm tay và đặt mục tiêu xong đúng 1 văn bản hoặc 1 đoạn nghị luận.",
      "",
      "Bạn đang đọc tác phẩm hay chuẩn bị viết bài nghị luận nào? Nhắn tên bài để mình chia bước nhỏ hơn nhé.",
    ].join("\n"),
    detailedEn: [
      "### How to stay focused when studying Literature",
      "Long texts invite skimming when you only read with your eyes. Switch to **active paper reading**:",
      "1. **Read with a pencil:** After each paragraph, underline one vivid detail and jot a 3–5 word note in the margin.",
      "2. **Sketch a 3-bullet outline:** Write *Main idea → 1 quote/evidence → Why it matters* so your brain has a clear target.",
      "3. **Read tough passages softly aloud:** Hearing the rhythm breaks daydreaming and keeps you anchored to the text.",
      "4. **Run one 20-minute offline block:** Silence notifications, put your phone in another room, and aim to finish one scene or paragraph.",
      "",
      "Which text or essay topic are you working on right now?",
    ].join("\n"),
    expression: "curious",
    animation: "pointing",
    route: "/tap-trung-vang",
    actionKind: "start-golden",
    actionLabelVi: "Mở 20 phút đọc trên giấy",
    actionLabelEn: "Start 20-Min Paper Focus",
    anchors: [
      "literature",
      "ngu van",
      "mon van",
      "hoc van",
      "doc van",
      "viet van",
      "nghi luan",
      "tac pham",
      "bai tho",
      "essay",
      "poem",
      "poetry",
      "novel",
      "reading comprehension",
      "doc hieu",
    ],
    keywords: ["van", "literature", "reading", "doc", "viet", "focus", "tap trung", "study", "hoc"],
  },
  {
    id: "focus-math",
    category: "subjects",
    promptVi: "Làm sao tập trung và đỡ bí khi học Toán?",
    promptEn: "How to focus when studying math?",
    shortVi:
      "Chia nháp làm 2 cột Đã biết – Cần tìm, tự thử 5 phút cho 1 bài trước rồi mới kiểm tra lời giải nhé.",
    shortEn:
      "Split scratch paper into Given and Find, try one problem solo for 5 minutes, then check only the stuck step.",
    detailedVi: [
      "### Cách tập trung và đỡ bí khi học Toán",
      "1. **Đừng nhìn bài quá lâu mà không viết:** Chia giấy nháp thành 2 cột **Đã biết** và **Cần tìm**, vẽ hình hoặc viết lại giả thiết ngay.",
      "2. **Quy tắc 1 bài – 5 phút:** Chọn 1 bài vừa sức, tự nháp ít nhất 5 phút mà không mở đáp án hay điện thoại.",
      "3. **Gặp bước bí thì khoanh tròn:** Ghi đúng câu hỏi mình đang vướng (thiếu công thức nào? sai dấu ở dòng nào?) thay vì bỏ cả bài.",
      "4. **Kiểm tra ngược kết quả:** Thay nghiệm hoặc ước lượng độ lớn để luyện thói quen tỉnh táo.",
      "",
      "Bạn đang ôn Đại số hay Hình học? Gửi đề bài nếu muốn mình gợi ý bước đầu nhé.",
    ].join("\n"),
    detailedEn: [
      "### How to stay focused when studying Math",
      "1. **Start writing immediately:** Split scratch paper into **Given** and **Find**, sketch the diagram, or rewrite the equation.",
      "2. **One problem, 5 focused minutes:** Attempt one manageable problem without checking answers or your phone.",
      "3. **Circle the exact stuck step:** Write down what is missing (a formula, sign check, or theorem) instead of giving up.",
      "4. **Plug your answer back in:** Quick self-checks keep attention sharp and catch small slips.",
      "",
      "Are you working on algebra or geometry right now?",
    ].join("\n"),
    expression: "curious",
    animation: "curious",
    route: "/tap-trung-vang",
    actionKind: "start-golden",
    actionLabelVi: "Mở 20 phút luyện Toán",
    actionLabelEn: "Open 20-Min Focus",
    anchors: [
      "math",
      "maths",
      "toan",
      "mon toan",
      "dai so",
      "hinh hoc",
      "phuong trinh",
      "algebra",
      "geometry",
    ],
    keywords: ["toan", "math", "tinh", "bai tap", "focus", "tap trung", "study", "hoc"],
  },
  {
    id: "focus-english",
    category: "subjects",
    promptVi: "Cách tập trung học từ vựng và đọc Tiếng Anh?",
    promptEn: "How to focus when studying English?",
    shortVi:
      "Đọc hết đoạn Tiếng Anh lấy ý chính trước, chỉ gạch tối đa 5 từ mới rồi tự đặt 1 câu ngắn cho mỗi từ nhé.",
    shortEn:
      "Read the English passage once for gist, underline at most 5 new words, then write one short sentence per word.",
    detailedVi: [
      "### Cách tập trung học Tiếng Anh hiệu quả",
      "1. **Đọc lấy ý trước, tra từ sau:** Đọc liền một đoạn không dừng tra từng từ để mạch tập trung không bị đứt.",
      "2. **Giới hạn 5 từ mới mỗi phiên:** Gạch tối đa 5 từ quan trọng, đọc to phát âm và tự đặt 1 câu gắn với đời sống của em.",
      "3. **Che nghĩa tự kiểm tra (Active Recall):** Gấp vở lại, nhìn từ tiếng Việt viết lại từ tiếng Anh sau 10 phút.",
      "4. **Tách điện thoại khi học từ:** Dùng giấy nhớ hoặc sổ tay thay vì mở nhiều tab từ điển dễ bị kéo sang mạng xã hội.",
    ].join("\n"),
    detailedEn: [
      "### How to stay focused when studying English",
      "1. **Read for gist first:** Finish one paragraph before checking a dictionary so you do not break your flow.",
      "2. **Cap at 5 new words per block:** Say each word aloud and write one personal example sentence on paper.",
      "3. **Cover and recall:** Hide the definitions and test yourself from memory after 10 minutes.",
      "4. **Use paper flashcards:** Keeping vocabulary off your phone prevents notification detours.",
    ].join("\n"),
    expression: "happy",
    animation: "curious",
    route: "/tap-trung-vang",
    actionKind: "start-golden",
    actionLabelVi: "Thử 20 phút tập trung vàng",
    actionLabelEn: "Try 20-Min Golden Focus",
    anchors: [
      "tieng anh",
      "mon anh",
      "english",
      "tu vung",
      "vocabulary",
      "grammar",
      "ngu phap",
    ],
    keywords: ["anh", "english", "tu vung", "vocab", "focus", "tap trung", "study"],
  },
  {
    id: "focus-science",
    category: "subjects",
    promptVi: "Làm sao nhớ bài Khoa học tự nhiên (Lý, Hóa, Sinh)?",
    promptEn: "How to focus and remember Science (Physics, Chemistry, Biology)?",
    shortVi:
      "Với mỗi bài KHTN, tóm tắt thành 3 dòng trên giấy: Hiện tượng – Nguyên nhân – 1 ví dụ đời thường rồi gấp sách tự nói lại nhé.",
    shortEn:
      "Summarize each science topic on paper in 3 lines: Phenomenon, Cause, and 1 Everyday Example, then explain it closed-book.",
    detailedVi: [
      "### Cách học tập trung môn Khoa học tự nhiên (Lý – Hóa – Sinh)",
      "1. **Khung 3 dòng cho mỗi khái niệm:** Ghi ra giấy: *Hiện tượng là gì? → Vì sao xảy ra? → 1 ví dụ ngoài đời*.",
      "2. **Vẽ sơ đồ nhỏ thay vì chép dài:** Mũi tên nhân quả hoặc hình vẽ đơn giản giúp mắt và tay cùng tham gia.",
      "3. **Tự giảng lại không nhìn sách:** Đóng vở và giải thích lại bằng lời của em trong 60 giây — chỗ nào ngập ngừng là chỗ cần xem lại.",
      "4. **Kiểm tra đơn vị ngay khi làm bài tập:** Ghi rõ đơn vị (m/s, N, mol, °C) để không mất điểm oan.",
    ].join("\n"),
    detailedEn: [
      "### How to focus when studying Science",
      "1. **Use the 3-line card:** Write *What happens → Why it happens → 1 real-world example* on paper.",
      "2. **Draw simple cause-and-effect arrows:** Sketching keeps your hands and eyes engaged instead of glazing over.",
      "3. **Teach it closed-book in 60 seconds:** Where you pause shows the exact gap to review.",
      "4. **Check units on every calculation:** Labeling units keeps your reasoning grounded.",
    ].join("\n"),
    expression: "curious",
    animation: "curious",
    route: "/thu-thach",
    actionKind: "navigate",
    actionLabelVi: "Xem Thử thách 20 phút",
    actionLabelEn: "Explore 20-Min Challenges",
    anchors: [
      "khoa hoc tu nhien",
      "khtn",
      "vat li",
      "vat ly",
      "hoa hoc",
      "sinh hoc",
      "science",
      "physics",
      "chemistry",
      "biology",
    ],
    keywords: ["khoa hoc", "ly", "hoa", "sinh", "science", "focus", "tap trung", "nho bai"],
  },
  {
    id: "focus-history-geo",
    category: "subjects",
    promptVi: "Cách học Lịch sử, Địa lí đỡ chán và không học vẹt?",
    promptEn: "How to focus when studying History or Geography?",
    shortVi:
      "Vẽ trục thời gian 3–5 mốc theo chuỗi Nguyên nhân → Diễn biến → Kết quả trên giấy, rồi tự che mốc thử nhớ lại nhé.",
    shortEn:
      "Sketch a 3–5 point Cause → Event → Result timeline on paper, then cover the dates and test yourself from memory.",
    detailedVi: [
      "### Cách tập trung học Lịch sử & Địa lí không nhàm chán",
      "1. **Biến bài học thành câu chuyện 3 bước:** *Vì sao xảy ra? → Chuyện gì diễn ra? → Kết quả để lại gì?*",
      "2. **Vẽ trục thời gian hoặc sơ đồ vùng trên 1 mặt giấy:** Tối đa 5 mốc/ý chính để não dễ quét lại.",
      "3. **Gắn bản đồ & biểu đồ (với Địa lí):** Tự đặt 1 câu hỏi 'Tại sao vùng này có đặc điểm đó?' thay vì đọc thuộc lòng.",
      "4. **Tự kiểm tra 3 phút cuối:** Gấp sách và kể lại 3 mốc quan trọng nhất bằng lời của em.",
    ].join("\n"),
    detailedEn: [
      "### How to stay focused on History & Geography",
      "1. **Turn facts into a 3-step story:** *Cause → Turning point → Result*.",
      "2. **Sketch a 1-page timeline or map:** Limit it to 5 key milestones so your eyes stay engaged.",
      "3. **Ask one 'why here?' question for Geography:** Connect climate, terrain, and human activity.",
      "4. **Close the book for 3 minutes:** Recall the 3 biggest takeaways in your own words.",
    ].join("\n"),
    expression: "curious",
    animation: "curious",
    route: "/tap-trung-vang",
    actionKind: "start-golden",
    actionLabelVi: "Mở 20 phút tập trung vàng",
    actionLabelEn: "Open 20-Min Golden Focus",
    anchors: [
      "lich su",
      "mon su",
      "dia li",
      "dia ly",
      "mon dia",
      "history",
      "geography",
    ],
    keywords: ["su", "dia", "history", "geography", "moc thoi gian", "focus", "tap trung"],
  },
  {
    id: "popcorn-brain-explain",
    category: "focus",
    promptVi: "Não bỏng ngô (Popcorn Brain) là gì? Mình có bị bệnh không?",
    promptEn: "What is Popcorn Brain? Is it a medical disorder?",
    shortVi:
      "Popcorn Brain chỉ là thuật ngữ mô tả thói quen phân tán chú ý do lướt nội dung nhanh, KHÔNG phải chẩn đoán bệnh lí nhé.",
    shortEn:
      "Popcorn Brain describes a fast-scrolling distraction habit, NOT a medical diagnosis—you can retrain focus with small offline habits.",
    detailedVi: [
      "### Não bỏng ngô (Popcorn Brain) là gì?",
      "- **Không phải chẩn đoán bệnh lí:** Đây là thuật ngữ mô tả hiện tượng não quen với nhịp chuyển nhanh của video ngắn, thông báo liên tục nên thấy chán khi đọc sách hoặc học bài yên tĩnh.",
      "- **3 dấu hiệu thói quen thường gặp:** Dễ mất tập trung khi đọc dài; hay muốn cầm điện thoại kiểm tra tin nhắn; nhanh bỏ dở việc để chuyển sang việc khác.",
      "- **Cách rèn lại sự tập trung:** Giảm lướt vô thức trước giờ học, bật Không làm phiền, để điện thoại xa bàn và luyện mỗi ngày một phiên **20 phút tập trung vàng** trên giấy.",
      "",
      "Bạn muốn xem hướng dẫn chi tiết ở trang **Giải mã Popcorn Brain** hoặc làm **Thử thách số 12** không?",
    ].join("\n"),
    detailedEn: [
      "### What is Popcorn Brain?",
      "- **Not a medical diagnosis:** It is a descriptive term for attention feeling jumpy after lots of rapid short videos and notifications, making quiet reading feel slow.",
      "- **Common habit signs:** Restlessness during long reading, frequent urges to check messages, and switching tasks before finishing.",
      "- **How to retrain it:** Pause short videos before study, place your phone out of reach, and practice one **20-Minute Golden Focus** paper block each day.",
    ].join("\n"),
    expression: "relieved",
    animation: "pointing",
    route: "/popcorn-detox",
    actionKind: "navigate",
    actionLabelVi: "Mở Giải mã Popcorn Brain",
    actionLabelEn: "Open Popcorn Brain Detox",
    anchors: ["popcorn brain", "nao bong ngo", "popcorn", "bong ngo", "benh"],
    keywords: ["popcorn", "nao", "bong ngo", "chan doan", "benh", "video ngan"],
  },
  {
    id: "cut-short-videos",
    category: "focus",
    promptVi: "Làm sao bỏ thói quen lướt TikTok, Shorts trước khi học?",
    promptEn: "How do I stop scrolling TikTok or Shorts before studying?",
    shortVi:
      "Đặt điện thoại sang phòng khác và hẹn 5 phút mở vở làm 1 việc thật nhỏ trước khi chạm vào màn hình nhé.",
    shortEn:
      "Leave your phone in another room and start one tiny 5-minute desk task before touching any short-video app.",
    detailedVi: [
      "### Cách ngắt cơn lướt video ngắn trước giờ học",
      "1. **Tạo khoảng cách vật lí:** Để điện thoại ngoài tầm tay hoặc ở phòng khác trước khi ngồi vào bàn.",
      "2. **Bật Không làm phiền (DND):** Tắt thông báo mạng xã hội để không bị kéo lại giữa chừng.",
      "3. **Bắt đầu bằng 2 phút cực nhỏ:** Mở đúng trang vở và viết tiêu đề bài — khi đã vào đà, cơn thèm lướt giảm rất nhanh.",
      "4. **Ghi vào Nhật ký Dấu chân số:** Theo dõi 7 ngày giúp bạn tự thấy khung giờ nào mình hay lướt nhất để đổi thói quen.",
    ].join("\n"),
    detailedEn: [
      "### How to stop scrolling short videos before studying",
      "1. **Add physical friction:** Place your phone in another room before sitting at your desk.",
      "2. **Enable Do Not Disturb:** Silence social alerts so notifications cannot pull you back.",
      "3. **Use a 2-minute launch step:** Open your notebook and write the title first—momentum weakens the scrolling urge.",
      "4. **Log it in the 7-Day Journal:** Spotting your peak scrolling hour makes it much easier to swap habits.",
    ].join("\n"),
    expression: "happy",
    animation: "pointing",
    route: "/popcorn-detox",
    actionKind: "navigate",
    actionLabelVi: "Xem lộ trình Popcorn Detox",
    actionLabelEn: "Open Popcorn Detox",
    anchors: ["tiktok", "shorts", "reels", "video ngan", "luot dien thoai", "luot mang", "short video", "scroll"],
    keywords: ["tiktok", "shorts", "reels", "luot", "scroll", "dien thoai", "phone", "video"],
  },
  {
    id: "beat-procrastination",
    category: "focus",
    promptVi: "Mình bị trì hoãn, ngại mở vở thì bắt đầu từ đâu?",
    promptEn: "I keep procrastinating—how do I start studying?",
    shortVi:
      "Đừng nghĩ cả bài lớn; dọn bàn 1 phút rồi làm đúng 1 câu hoặc đọc 1 đoạn trong 5 phút thôi nhé.",
    shortEn:
      "Shrink the first step: clear your desk for 1 minute and finish just one question or paragraph in 5 minutes.",
    detailedVi: [
      "### Cách vượt trì hoãn trong 3 bước nhỏ",
      "1. **Thu nhỏ mục tiêu xuống 5 phút:** Đừng đặt mục tiêu 'học hết chương'; chỉ đặt mục tiêu *mở vở và làm đúng 1 câu đầu tiên*.",
      "2. **Dọn sạch mặt bàn:** Chỉ giữ lại đúng 1 quyển vở, 1 cây bút và bình nước.",
      "3. **Hết 5 phút tự chọn tiếp:** Thường khi đã qua 5 phút mở đầu, bạn sẽ đủ đà để chạy trọn phiên **20 phút tập trung vàng**.",
    ].join("\n"),
    detailedEn: [
      "### Beat procrastination in 3 tiny steps",
      "1. **Shrink the start to 5 minutes:** Aim to open your notebook and do just the first question—not the whole chapter.",
      "2. **Clear your desk:** Leave only one notebook, one pen, and water in front of you.",
      "3. **Decide after 5 minutes:** Once friction is broken, continuing into a 20-minute focus block feels much lighter.",
    ].join("\n"),
    expression: "relieved",
    animation: "pointing",
    route: "/tap-trung-vang",
    actionKind: "start-golden",
    actionLabelVi: "Bắt đầu 20 phút vàng",
    actionLabelEn: "Start 20-Min Focus",
    anchors: ["tri hoan", "luoi", "ngai hoc", "procrastinat", "cant start", "khong muon hoc", "bat dau tu dau"],
    keywords: ["tri hoan", "luoi", "bat dau", "procrastinat", "start", "mo vo"],
  },
  {
    id: "tired-rest",
    category: "focus",
    promptVi: "Hôm nay mình hơi mệt và buồn ngủ",
    promptEn: "I feel tired and sleepy while studying",
    shortVi:
      "Nghỉ mắt 5 phút rời màn hình, uống nước rồi thử một bài mức 1 trên giấy nhé.",
    shortEn:
      "Rest 5 minutes away from screens, drink water, then try one gentle level-1 paper task.",
    detailedVi: [
      "### Khi cơ thể đang mệt hoặc buồn ngủ",
      "Mệt một chút cũng không sao. Bạn thử thả lỏng vai, uống một ngụm nước và đứng dậy rời màn hình 5 phút nhé.",
      "1. **Đừng lướt điện thoại lúc nghỉ:** Ánh sáng và video nhanh làm mắt càng mỏi hơn.",
      "2. **Rửa mặt hoặc giãn vai 2 phút:** Giúp máu lưu thông và đầu óc tỉnh táo lại.",
      "3. **Chọn một việc thật nhỏ để quay lại:** Dành **5 phút chọn chủ đề** nhẹ nhất (đọc 1 đoạn ngắn hoặc làm 1 bài mức 1 trên giấy), rồi nghỉ sớm nếu đã khuya.",
    ].join("\n"),
    detailedEn: [
      "### When you feel tired or sleepy",
      "It is okay to feel tired. Relax your shoulders, drink some water, and step away from screens for 5 minutes.",
      "1. **Avoid scrolling during your break:** Fast videos drain attention even more.",
      "2. **Stretch or wash your face for 2 minutes:** Gentle movement resets alertness.",
      "3. **Pick one tiny step when ready:** Try a light level-1 paper task, or sleep early if it is late.",
    ].join("\n"),
    expression: "relieved",
    animation: "peeking_relieved",
    route: "/tap-trung-vang",
    actionKind: "start-golden",
    actionLabelVi: "Chọn bài nhẹ 20 phút",
    actionLabelEn: "Gentle 20-Min Task",
    anchors: ["hoi met", "buon ngu", "met moi", "met qua", "met", "tired", "sleepy", "exhausted", "burnout"],
    keywords: ["met", "ngu", "nghi", "tired", "sleepy", "rest"],
  },
  {
    id: "exam-plan",
    category: "focus",
    promptVi: "Lập kế hoạch ôn kiểm tra 30 phút thế nào cho hiệu quả?",
    promptEn: "How do I plan a focused 30-minute exam review?",
    shortVi:
      "Chia 30 phút: 5 phút chốt 1 phần yếu, 20 phút tự làm bài trên giấy không điện thoại, 5 phút tự đối chiếu lỗi sai nhé.",
    shortEn:
      "Split 30 minutes: 5 min to pick your weakest topic, 20 min closed-book paper practice, and 5 min to check mistakes.",
    detailedVi: [
      "### Kế hoạch ôn kiểm tra 30 phút không bị ngợp",
      "- **5 phút đầu:** Xem mục lục và khoanh đúng **1 phần mình yếu nhất** (không ôm tất cả).",
      "- **20 phút giữa (Tập trung vàng):** Đóng điện thoại, làm 3–5 câu tự kiểm tra hoặc tóm tắt ý chính ra giấy.",
      "- **5 phút cuối:** Mở sách đối chiếu, tô đậm chỗ sai để lần sau tránh lặp lại rồi đứng dậy nghỉ mắt.",
      "",
      "Bạn sắp kiểm tra môn gì và còn mấy ngày? Nhắn mình để chia lịch cụ thể nhé.",
    ].join("\n"),
    detailedEn: [
      "### A calm 30-minute exam review plan",
      "- **First 5 min:** Pick just **one weak section** instead of trying to review everything.",
      "- **Middle 20 min (Golden Focus):** Put your phone away and practice 3–5 closed-book questions on paper.",
      "- **Last 5 min:** Check answers, mark the mistakes to fix next time, then stand up for a break.",
      "",
      "Which subject is your upcoming test for?",
    ].join("\n"),
    expression: "happy",
    animation: "pointing",
    route: "/tap-trung-vang",
    actionKind: "start-golden",
    actionLabelVi: "Bắt đầu phiên 20 phút vàng",
    actionLabelEn: "Start 20-Min Session",
    anchors: ["on thi", "kiem tra", "ke hoach", "lich hoc", "exam", "test", "study plan", "30 phut"],
    keywords: ["on thi", "kiem tra", "ke hoach", "exam", "test", "plan", "review"],
  },
];

/** Quick curated question chips shown inside the Assistant & Buddy question bank UI. */
export interface QuestionBankChip {
  id: string;
  category: QuestionCategory;
  labelVi: string;
  labelEn: string;
  promptVi: string;
  promptEn: string;
  route?: string;
}

export const CURATED_QUESTION_BANK_CHIPS: readonly QuestionBankChip[] = [
  // Subject focus
  {
    id: "q-lit",
    category: "subjects",
    labelVi: "Tập trung học Ngữ văn",
    labelEn: "Focus on Literature",
    promptVi: "Làm sao tập trung khi học Ngữ văn?",
    promptEn: "How to focus when studying literature?",
  },
  {
    id: "q-math",
    category: "subjects",
    labelVi: "Gỡ bí & tập trung Toán",
    labelEn: "Focus on Math",
    promptVi: "Làm sao tập trung và đỡ bí khi học Toán?",
    promptEn: "How to focus when studying math?",
  },
  {
    id: "q-eng",
    category: "subjects",
    labelVi: "Học từ vựng Tiếng Anh",
    labelEn: "Focus on English",
    promptVi: "Cách tập trung học từ vựng và đọc Tiếng Anh?",
    promptEn: "How to focus when studying English?",
  },
  {
    id: "q-sci",
    category: "subjects",
    labelVi: "Nhớ bài KHTN (Lý–Hóa–Sinh)",
    labelEn: "Remember Science",
    promptVi: "Làm sao nhớ bài Khoa học tự nhiên (Lý, Hóa, Sinh)?",
    promptEn: "How to focus and remember Science (Physics, Chemistry, Biology)?",
  },
  {
    id: "q-hist",
    category: "subjects",
    labelVi: "Học Sử–Địa không học vẹt",
    labelEn: "Study History & Geo",
    promptVi: "Cách học Lịch sử, Địa lí đỡ chán và không học vẹt?",
    promptEn: "How to focus when studying History or Geography?",
  },
  // Focus & Popcorn Brain
  {
    id: "q-popcorn",
    category: "focus",
    labelVi: "Não bỏng ngô là gì?",
    labelEn: "What is Popcorn Brain?",
    promptVi: "Não bỏng ngô (Popcorn Brain) là gì? Mình có bị bệnh không?",
    promptEn: "What is Popcorn Brain? Is it a medical disorder?",
  },
  {
    id: "q-scroll",
    category: "focus",
    labelVi: "Cắt cơn lướt video ngắn",
    labelEn: "Stop short-video scrolling",
    promptVi: "Làm sao bỏ thói quen lướt TikTok, Shorts trước khi học?",
    promptEn: "How do I stop scrolling TikTok or Shorts before studying?",
  },
  {
    id: "q-proc",
    category: "focus",
    labelVi: "Vượt trì hoãn mở vở",
    labelEn: "Beat procrastination",
    promptVi: "Mình bị trì hoãn, ngại mở vở thì bắt đầu từ đâu?",
    promptEn: "I keep procrastinating—how do I start studying?",
  },
  {
    id: "q-exam",
    category: "focus",
    labelVi: "Kế hoạch ôn thi 30 phút",
    labelEn: "30-min exam plan",
    promptVi: "Lập kế hoạch ôn kiểm tra 30 phút thế nào cho hiệu quả?",
    promptEn: "How do I plan a focused 30-minute exam review?",
  },
  // Integrated 20-Minute Challenges from CAU_HOI_CHATBOT
  ...CHATBOT_CHALLENGE_BANK.map((c) => ({
    id: `q-ch-${c.number}`,
    category: "challenges" as const,
    labelVi: `Thử thách ${c.number}: ${c.title.replace(/^Thử thách \d+:\s*/, "")}`,
    labelEn: c.titleEn,
    promptVi: `Cho mình làm ${c.title}`,
    promptEn: `Give me ${c.titleEn} (${c.title})`,
  })),
  // Direct app navigation options
  {
    id: "q-nav-golden",
    category: "navigate",
    labelVi: "Mở 20 phút tập trung vàng",
    labelEn: "Open 20-Min Golden Focus",
    promptVi: "Mở giúp mình trang 20 phút tập trung vàng",
    promptEn: "Take me to 20-Minute Golden Focus",
    route: "/tap-trung-vang",
  },
  {
    id: "q-nav-challenges",
    category: "navigate",
    labelVi: "Mở Thử thách 20 phút",
    labelEn: "Open 20-Min Challenges",
    promptVi: "Mở giúp mình trang Thử thách 20 phút",
    promptEn: "Open the 20-Minute Challenges page",
    route: "/thu-thach",
  },
  {
    id: "q-nav-detox",
    category: "navigate",
    labelVi: "Mở Giải mã Popcorn Brain",
    labelEn: "Open Popcorn Brain Detox",
    promptVi: "Mở giúp mình trang Giải mã Popcorn Brain",
    promptEn: "Take me to Popcorn Brain Detox",
    route: "/popcorn-detox",
  },
  {
    id: "q-nav-research",
    category: "navigate",
    labelVi: "Mở Hồ sơ & Nhật ký 7 ngày",
    labelEn: "Open Research & Journal",
    promptVi: "Mở giúp mình Hồ sơ nghiên cứu và Nhật ký 7 ngày",
    promptEn: "Open my Research Profile and 7-Day Journal",
    route: "/nghien-cuu",
  },
  {
    id: "q-nav-family",
    category: "navigate",
    labelVi: "Mở Ba nhà đồng hành",
    labelEn: "Open Family & School",
    promptVi: "Mở giúp mình trang Ba nhà đồng hành",
    promptEn: "Open the Three Pillars Family page",
    route: "/ba-nha-dong-hanh",
  },
];

const NAV_VERB_RE =
  /\b(mo|di toi|di den|chuyen den|chuyen toi|vao trang|den trang|toi trang|xem trang|dan minh den|dua minh den|open|go to|take me to|navigate to|show me|visit|launch)\b/;

export interface NavigationMatch {
  destination: NavDestination;
  shortMessage: string;
  detailedMessage: string;
}

/** Detects explicit requests to jump to a Focus Buddy page/feature. */
export function detectDirectNavigationIntent(
  question: string,
  english: boolean,
  currentPath?: string,
): NavigationMatch | null {
  const norm = normalizeSearchText(question);
  if (!norm) return null;

  const hasVerb = NAV_VERB_RE.test(norm);
  // Only auto-match navigation when the user explicitly asks to open/go to a page
  // or types the exact page name cleanly (<= 6 words).
  if (!hasVerb && norm.split(" ").length > 6) return null;

  let best: { dest: NavDestination; score: number } | null = null;
  for (const dest of getAvailableNavDestinations()) {
    let score = 0;
    for (const kw of dest.keywords) {
      if (norm.includes(kw)) {
        score += kw.includes(" ") ? 3 : 2;
      }
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { dest, score };
    }
  }
  if (!best) return null;
  // Require at least a clear phrase match if no explicit nav verb was used.
  if (!hasVerb && best.score < 3) return null;

  const dest = best.dest;
  const label = english ? dest.labelEn : dest.labelVi;
  const desc = english ? dest.descriptionEn : dest.descriptionVi;

  if (currentPath && currentPath === dest.route) {
    return {
      destination: dest,
      shortMessage: english
        ? `You're already on ${label}! Pick a step right on this screen to begin.`
        : `Bạn đang ở ngay trang ${label} rồi! Chọn bước đầu tiên trên màn hình nhé.`,
      detailedMessage: english
        ? `You are already on **${label}** (${desc}). Pick any step on this page, or ask me to walk you through it.`
        : `Bạn đang ở ngay trang **${label}** (${desc}). Bạn có thể bắt đầu ngay trên màn hình hoặc hỏi mình hướng dẫn từng bước nhé.`,
    };
  }

  return {
    destination: dest,
    shortMessage: english
      ? `Here is ${label}—tap the button below to jump straight there!`
      : `Mình mở lối tắt tới ${label} cho bạn ngay bên dưới nhé!`,
    detailedMessage: english
      ? `**${label}** — ${desc}.\n\nTap the navigation button below to go straight there.`
      : `**${label}** — ${desc}.\n\nBấm nút điều hướng ngay bên dưới để chuyển tới trang này nhé.`,
  };
}

export interface ChallengeMatch {
  challenge: ChatbotChallenge;
  wantsRubric: boolean;
}

/** Matches any of the 11 integrated 20-minute challenges by number or topic. */
export function matchChallengeBank(question: string): ChallengeMatch | null {
  const norm = normalizeSearchText(question);
  if (!norm) return null;

  const wantsRubric =
    /\b(dap an|cham diem|huong dan danh gia|thang diem|rubric|answer key|solution|ket qua)\b/.test(
      norm,
    );

  // Explicit challenge number: "thu thach 12", "challenge 7", "so 9"
  const numMatch = norm.match(/\b(?:thu thach(?:\s+20\s+phut)?(?:\s+so)?|challenge)\s*(\d{1,2})\b/);
  if (numMatch) {
    const num = Number(numMatch[1]);
    const found = CHATBOT_CHALLENGE_BANK.find((c) => c.number === num);
    if (found) return { challenge: found, wantsRubric };
  }

  // Topic match (require challenge cue OR strong unique challenge keyword)
  const hasChallengeCue = /\b(thu thach|challenge|tinh huong|dap an|giai ma|bai tap 20 phut)\b/.test(
    norm,
  );
  let best: { ch: ChatbotChallenge; score: number } | null = null;
  for (const ch of CHATBOT_CHALLENGE_BANK) {
    let score = 0;
    for (const kw of ch.keywords) {
      if (norm.includes(kw)) {
        score += kw.includes(" ") ? 3 : 1;
      }
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { ch, score };
    }
  }
  if (!best) return null;
  if (hasChallengeCue && best.score >= 2) {
    return { challenge: best.ch, wantsRubric };
  }
  // Unique high-specificity challenge topics (e.g., online kidnapping, drowning, fire safety)
  if (best.score >= 3 && best.ch.number !== 12) {
    return { challenge: best.ch, wantsRubric };
  }
  return null;
}

/** Format a challenge prompt or answer rubric in clean Markdown (no LaTeX). */
export function formatChallengeMarkdown(
  challenge: ChatbotChallenge,
  wantsRubric: boolean,
  english: boolean,
): string {
  if (wantsRubric) {
    const header = english
      ? `### Answer Key & Rubric — ${challenge.titleEn} (${challenge.title})`
      : `### Đáp án & Thang điểm — ${challenge.title}`;
    const items = challenge.questions
      .map(
        (q) =>
          `${q.number}. **${q.area}:** ${q.answer ?? q.rubric}\n   - *Tiêu chí:* ${q.rubric}`,
      )
      .join("\n");
    return [
      header,
      items,
      "",
      `**${english ? "Follow-up prompt" : "Câu hỏi nâng cao / tự đánh giá"}:** ${challenge.followUp}`,
      `**${english ? "Key takeaway" : "Thông điệp ghi nhớ"}:** ${challenge.takeaway}`,
    ].join("\n");
  }

  const header = english
    ? `### ${challenge.titleEn} (${challenge.durationMin} min)\n*Topic:* ${challenge.topicEn}`
    : `### ${challenge.title} (${challenge.durationMin} phút)\n*Chủ đề:* ${challenge.topic}`;

  const tasks = challenge.questions
    .map((q) => `${q.number}. **${q.area}:** ${q.prompt}`)
    .join("\n");

  const timing = challenge.timePlan.map((t) => `${t.minutes}: ${t.step}`).join(" · ");

  return [
    header,
    "",
    `**${english ? "Scenario" : "Tình huống"}:** ${challenge.scenario}`,
    "",
    `**${english ? "5 Tasks" : "5 nhiệm vụ thử thách"}:**`,
    tasks,
    "",
    `**${english ? "Time plan" : "Phân bổ 20 phút"}:** ${timing}`,
    "",
    english
      ? `Work offline on paper for 20 minutes, then type **"answer key challenge ${challenge.number}"** or send your answers for feedback!`
      : `Hãy làm độc lập trên giấy trong 20 phút, rồi gửi câu trả lời hoặc nhắn **"đáp án thử thách ${challenge.number}"** để tự đối chiếu nhé!`,
  ].join("\n");
}

/** Matches a curated study/subject/focus entry with strict relevance scoring. */
export function matchStudyQuestion(
  question: string,
  english: boolean,
  currentPath?: string,
): {
  entry: StudyQuestionEntry;
  shortMessage: string;
  detailedMessage: string;
  route?: string;
  actionKind?: NavActionKind;
  actionLabel?: string;
} | null {
  const norm = normalizeSearchText(question);
  if (!norm) return null;

  let best: { entry: StudyQuestionEntry; score: number } | null = null;
  for (const entry of STUDY_QUESTION_BANK) {
    let anchorHits = 0;
    let kwHits = 0;
    for (const a of entry.anchors) {
      const re = new RegExp(`(?:^|\\s)${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|\\s)`);
      if (re.test(norm) || (a.includes(" ") && norm.includes(a))) {
        anchorHits += a.includes(" ") ? 4 : 3;
      }
    }
    if (anchorHits === 0) continue;
    for (const k of entry.keywords) {
      if (norm.includes(k)) kwHits += 1;
    }
    const total = anchorHits * 3 + kwHits;
    if (!best || total > best.score) {
      best = { entry, score: total };
    }
  }
  if (!best) return null;

  const { entry } = best;
  const route =
    entry.route && isRouteAvailable(entry.route) && entry.route !== currentPath
      ? entry.route
      : undefined;

  return {
    entry,
    shortMessage: english ? entry.shortEn : entry.shortVi,
    detailedMessage: english ? entry.detailedEn : entry.detailedVi,
    route,
    actionKind: route ? entry.actionKind ?? "navigate" : undefined,
    actionLabel: route ? (english ? entry.actionLabelEn : entry.actionLabelVi) : undefined,
  };
}

/**
 * Generates a grounded, directly relevant local/offline Assistant reply
 * (used when the online AI is unavailable, busy, or in offline demo mode).
 */
/**
 * Offline replies for the two chatbot moments of "Ngắt nhiễu trước – AI kích
 * hoạt – Tự tập trung": asking for a task before the 20 minutes and bringing
 * the report back after them. These are fixed text, not AI feedback.
 */
export function sessionRoutineReply(question: string, english: boolean): string | null {
  const text = normalizeSearchText(question);
  if (text.startsWith("bao cao phien 20 phut") || text.startsWith("my 20-minute session report")) {
    return english
      ? [
          "### Thanks for your report",
          "The AI assistant is offline, so this is not AI feedback and your answers were not checked.",
          "1. **Check yourself:** compare your answers with the book or the task's checklist.",
          "2. **Save it:** fill in the self-check step on **20-Minute Golden Focus** to save the result on this device and see your progress across sessions.",
          "3. **Next session:** if you got distracted, put your phone further away before you start.",
          "",
          "Only you know how focused you were: this report is your own self-assessment.",
        ].join("\n")
      : [
          "### Cảm ơn bạn đã báo cáo",
          "Trợ lý AI đang ngoại tuyến nên đây chưa phải nhận xét của AI và bài làm chưa được kiểm tra.",
          "1. **Tự đối chiếu:** so câu trả lời với sách hoặc phần tự kiểm tra của nhiệm vụ.",
          "2. **Lưu kết quả:** ghi ở bước tự đánh giá của trang **20 phút tập trung vàng** để lưu trên thiết bị và xem tiến bộ qua các phiên.",
          "3. **Phiên sau:** nếu có lúc xao nhãng, hãy đặt điện thoại xa hơn trước khi bắt đầu.",
          "",
          "Chỉ bạn biết mình đã tập trung thế nào: báo cáo này là phần tự đánh giá của bạn.",
        ].join("\n");
  }
  if (text.includes("giao cho minh mot nhiem vu 20 phut") || text.includes("give me a 20-minute task")) {
    return english
      ? [
          "### Disconnect first, then focus",
          "1. **Get a task:** open **20-Minute Golden Focus**, it suggests a paper task that fits your energy.",
          "2. **Disconnect:** notifications off, Do Not Disturb on, phone out of sight, books and paper ready.",
          "3. **Focus for 20 minutes:** work on paper without looking at the screen.",
          "4. **Come back:** when time is up, tell me what you finished and whether you got distracted.",
        ].join("\n")
      : [
          "### Ngắt nhiễu trước, rồi tự tập trung",
          "1. **Nhận nhiệm vụ:** mở trang **20 phút tập trung vàng**, trang sẽ gợi ý nhiệm vụ làm trên giấy hợp với sức của bạn.",
          "2. **Ngắt nhiễu:** tắt thông báo, bật Không làm phiền, đặt điện thoại ngoài tầm nhìn, chuẩn bị sẵn sách vở.",
          "3. **Tập trung 20 phút:** làm bài trên giấy, không nhìn màn hình.",
          "4. **Quay lại báo cáo:** hết giờ, kể cho mình bạn đã làm được gì và có bị xao nhãng không.",
        ].join("\n");
  }
  return null;
}

export function buildGroundedAssistantReply(
  question: string,
  english: boolean,
  currentPath?: string,
): { content: string; actions: NavDestination[] } {
  const nav = detectDirectNavigationIntent(question, english, currentPath);
  if (nav) {
    const actions =
      currentPath !== nav.destination.route ? [nav.destination] : [];
    return { content: nav.detailedMessage, actions };
  }

  const ch = matchChallengeBank(question);
  if (ch) {
    const actions: NavDestination[] = [];
    const chalDest = findNavDestination("/thu-thach");
    const goldenDest = findNavDestination("/tap-trung-vang");
    if (chalDest && currentPath !== chalDest.route) actions.push(chalDest);
    if (goldenDest && currentPath !== goldenDest.route) actions.push(goldenDest);
    return {
      content: formatChallengeMarkdown(ch.challenge, ch.wantsRubric, english),
      actions,
    };
  }

  const routine = sessionRoutineReply(question, english);
  if (routine) {
    const golden = findNavDestination("/tap-trung-vang");
    return {
      content: routine,
      actions: golden && currentPath !== golden.route ? [golden] : [],
    };
  }

  const study = matchStudyQuestion(question, english, currentPath);
  if (study) {
    const actions: NavDestination[] = [];
    if (study.route) {
      const dest = findNavDestination(study.route);
      if (dest) actions.push(dest);
    }
    return { content: study.detailedMessage, actions };
  }

  // Context-aware generic study coaching (never dumps an unrelated canned math example!)
  const clean = question.trim().slice(0, 140);
  const actions: NavDestination[] = [];
  const golden = findNavDestination("/tap-trung-vang");
  if (golden && currentPath !== golden.route) actions.push(golden);

  if (english) {
    return {
      content: [
        `### Let's tackle: "${clean}"`,
        "1. **Pin down one concrete goal:** Write the exact section, page, or question you want to finish in the next 15–20 minutes.",
        "2. **Use paper and pen first:** Jot down 3 key ideas or what you already know before looking up answers.",
        "3. **Remove phone triggers:** Turn on Do Not Disturb and place your phone out of reach while working.",
        "",
        "You can also pick a subject strategy, a **20-Minute Integrated Challenge**, or a quick navigation shortcut from the **Question Bank** above.",
      ].join("\n"),
      actions,
    };
  }

  return {
    content: [
      `### Cùng gỡ câu hỏi: "${clean}"`,
      "1. **Chốt đúng 1 mục tiêu nhỏ:** Ghi rõ phần bài, trang sách hoặc câu hỏi bạn muốn xong trong 15–20 phút tới.",
      "2. **Dùng giấy và bút trước:** Viết nhanh 3 ý bạn đã biết hoặc chỗ đang vướng thay vì chỉ đọc lướt trên màn hình.",
      "3. **Chặn xao nhãng:** Bật Không làm phiền và đặt điện thoại xa bàn học cho đến hết phiên.",
      "",
      "Bạn có thể chọn thêm mẹo theo từng môn (Ngữ văn, Toán, Anh, KHTN, Sử–Địa), **11 Thử thách 20 phút** hoặc lối tắt mở trang trong **Ngân hàng câu hỏi** ngay phía trên nhé.",
    ].join("\n"),
    actions,
  };
}

const NAV_MARKER_RE = /\[\[NAV:(\/[a-z0-9-]+)\]\]/gi;
const ANY_NAV_MARKER_RE = /\[\[NAV:[^\]]*\]\]/gi;

/** Strips inline [[NAV:...]] markers (valid or malformed) from assistant text before displaying. */
export function stripNavMarkers(text: string): string {
  return text.replace(ANY_NAV_MARKER_RE, "").replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Extracts up to 2 safe, allowlisted navigation destinations for an Assistant reply:
 * 1) Explicit [[NAV:/route]] markers emitted by the live AI (verified against allowlist + beta flags)
 * 2) Direct navigation intent in the student's question or topic match
 */
export function extractSafeNavActions(
  question: string,
  replyText: string,
  english: boolean,
  currentPath?: string,
): NavDestination[] {
  const seen = new Set<string>();
  const out: NavDestination[] = [];
  const pushRoute = (route: string | undefined) => {
    if (!route || seen.has(route) || route === currentPath) return;
    const dest = findNavDestination(route);
    if (!dest) return;
    seen.add(route);
    out.push(dest);
  };

  for (const match of replyText.matchAll(NAV_MARKER_RE)) {
    pushRoute(match[1]);
  }

  const direct = detectDirectNavigationIntent(question, english, currentPath);
  if (direct) pushRoute(direct.destination.route);

  const ch = matchChallengeBank(question);
  if (ch) {
    pushRoute("/thu-thach");
    pushRoute("/tap-trung-vang");
  }

  const study = matchStudyQuestion(question, english, currentPath);
  if (study?.route) pushRoute(study.route);

  // Also check if the AI reply explicitly named a core Focus Buddy tool.
  if (out.length === 0) {
    const normReply = normalizeSearchText(replyText);
    if (normReply.includes("20 phut tap trung vang") || normReply.includes("20-minute golden focus")) {
      pushRoute("/tap-trung-vang");
    } else if (normReply.includes("popcorn detox") || normReply.includes("giai ma popcorn")) {
      pushRoute("/popcorn-detox");
    } else if (normReply.includes("nhat ky 7 ngay") || normReply.includes("dau chan so")) {
      pushRoute("/nghien-cuu");
    } else if (normReply.includes("thu thach 20 phut")) {
      pushRoute("/thu-thach");
    }
  }

  return out.slice(0, 2);
}
