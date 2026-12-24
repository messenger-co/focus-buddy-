import { BookOpen, House, Leaf, Timer } from "lucide-react";
import { locale } from "../foundation/language";
import { TASK_BANK } from "../golden/taskBank";

/** Figures stated in the research team's report (historical, not app data). */
export const REPORTED = { weeks: 7, students: 360, before: 2.63, after: 3.86 } as const;
export const fmt = (n: number, digits: number) =>
  n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const int = (n: number) => n.toLocaleString(locale);
export const pct = (n: number, digits: number) => `${fmt(n, digits)}%`;
/** "M ± SD", as the report writes its means. */
export const msd = ([m, sd]: readonly [number, number]) => `${fmt(m, 2)} ± ${fmt(sd, 2)}`;

/** Section III of the report: design, sample, measures and ethics. */
export const DESIGN: { term: string; detail: string }[] = [
  {
    term: "Thiết kế",
    detail: "Tiền thực nghiệm một nhóm, đo trước và sau tác động (One-group Pre-test – Post-test Design).",
  },
  {
    term: "Đối tượng",
    detail: "Học sinh khối 6–9 (11–15 tuổi) của 3 trường THCS Đồng Giao, Tây Sơn, Quang Trung, thuộc phường Tam Điệp và phường Quang Trung, tỉnh Ninh Bình.",
  },
  {
    term: "Cỡ mẫu",
    detail: "Khảo sát trước tác động N = 1.338; sau tác động N = 1.332; theo dõi chuyên sâu n = 360 (120 học sinh mỗi trường).",
  },
  {
    term: "Công cụ đo",
    detail: "Phiếu hỏi Google Forms; Bộ chỉ số Popcorn Brain 5 tiêu chí, thang 1–5 (khảo sát thử trên 30 học sinh, Cronbach's α = 0,84); bài kiểm tra nhận thức; quan sát 36 tiết học và hoạt động tập thể; phỏng vấn sâu 45 học sinh, 18 giáo viên, 30 phụ huynh.",
  },
  {
    term: "Xử lý số liệu",
    detail: "Microsoft Excel: tần số, tỷ lệ %, điểm trung bình M, độ lệch chuẩn SD, tương quan hạng Spearman, kiểm định χ² và T-test ghép cặp; mức ý nghĩa p < 0,001.",
  },
  {
    term: "Đạo đức nghiên cứu",
    detail: "Theo Điều 4 Thông tư 84/2026/TT-BGDĐT về nghiên cứu trên người chưa thành niên: nhà trường xem xét sơ bộ mức độ an toàn; cha mẹ hoặc người giám hộ đồng ý bằng văn bản (Phiếu IVd); 100% dữ liệu được mã hóa ẩn danh.",
  },
];

/** The report's five steps, September to November 2026. */
export const STUDY_STEPS: { dates: string; title: string; /** Said simply. */ plain: string; /** As the report writes it. */ text: string }[] = [
  {
    dates: "01/09 – 15/09/2026",
    title: "Khảo sát thực trạng",
    plain: "1.338 em trả lời phiếu hỏi. Nhóm phỏng vấn và quan sát thêm.",
    text: "Khảo sát đầu vào (Pre-test) 1.338 học sinh qua Google Forms, kèm phỏng vấn và quan sát.",
  },
  {
    dates: "16/09 – 30/09/2026",
    title: "Chuẩn bị và xin đồng ý",
    plain: "Thử lại bộ chỉ số, nhà trường duyệt kế hoạch, cha mẹ ký phiếu đồng ý.",
    text: "Chọn khách thể ở 3 trường, kiểm định thang đo Bộ chỉ số (α = 0,84), nhà trường thẩm định sơ bộ mức độ an toàn và duyệt kế hoạch, thu Phiếu đồng ý của phụ huynh (Phiếu IVd).",
  },
  {
    dates: "01/10 – 20/11/2026",
    title: "Triển khai bốn giải pháp",
    plain: "Bốn giải pháp chạy cùng lúc trong 7 tuần ở cả 3 trường. 360 em được theo dõi kỹ hơn.",
    text: "Bốn giải pháp chạy cùng lúc trong 7 tuần ở cả 3 trường; riêng 360 học sinh được theo dõi kỹ hơn.",
  },
  {
    dates: "21/11 – 23/11/2026",
    title: "Đánh giá sau tác động",
    plain: "1.332 em trả lời lại phiếu hỏi và làm bài kiểm tra. 360 em được đo lại bộ chỉ số.",
    text: "Khảo sát sau tác động (Post-test) 1.332 học sinh, bài kiểm tra nhận thức, đo lại Bộ chỉ số (n = 360), xuất dữ liệu vận hành Chatbot, phỏng vấn sâu và kiểm định thống kê.",
  },
  {
    dates: "24/11 – 25/11/2026",
    title: "Báo cáo",
    plain: "Viết báo cáo, nhật ký nghiên cứu và làm poster dự thi.",
    text: "Hoàn thiện báo cáo, nhật ký nghiên cứu, phiếu khai báo sử dụng công nghệ số và AI, và poster dự thi.",
  },
];

/** Table 1 of the report: the index before and after (n = 360, 1–5 scale, paired t-test p < 0.001 for each). */
export const INDEX_TABLE: { name: string; before: readonly [number, number]; after: readonly [number, number] }[] = [
  { name: "Duy trì sự chú ý vào nhiệm vụ học tập liên tục", before: [2.67, 0.6], after: [3.92, 0.55] },
  { name: "Kiểm soát sao nhãng trước thông báo/thiết bị số", before: [2.42, 0.64], after: [3.79, 0.58] },
  { name: "Đọc sâu và ghi nhớ văn bản dài", before: [2.74, 0.59], after: [3.86, 0.54] },
  { name: "Tính kiên trì hoàn thành bài tập/nhiệm vụ khó", before: [2.8, 0.61], after: [3.9, 0.56] },
  { name: "Tự kiểm soát thời gian sử dụng thiết bị giải trí", before: [2.52, 0.66], after: [3.83, 0.59] },
];
export const INDEX_SD = { before: 0.46, after: 0.41, t: 42.8 } as const;

/** How the report runs "20 phút tập trung vàng", step by step, and where each step lives in the app. */
export const STAGES = [
  {
    no: 1,
    title: "Xây dựng ngân hàng nhiệm vụ",
    text: "Thiết kế các bài tập đọc hiểu, quan sát, ghi nhớ, tư duy và nhiệm vụ học tập phù hợp với học sinh THCS.",
    data: `${TASK_BANK.length} nhiệm vụ trong ứng dụng`,
    to: "/tap-trung-vang",
  },
  {
    no: 2,
    title: "Thiết kế Chatbot AI",
    text: "Chatbot “Cứu trợ tập trung” tiếp nhận thông tin tự đánh giá, gợi ý nhiệm vụ, thiết lập thời gian 20 phút, kiểm tra và phản hồi kết quả.",
    data: "Quy tắc + AI tùy chọn",
    to: "/tap-trung-vang",
  },
  {
    no: 3,
    title: "Tổ chức thử thách",
    text: "Học sinh dùng 1–2 phút đầu để nhận nhiệm vụ, chuyển thiết bị sang Không làm phiền hoặc Chế độ tập trung và đặt ngoài tầm nhìn, rồi làm nhiệm vụ trên giấy hoặc sách trong 20 phút liên tục. Hết giờ mới quay lại nhập kết quả.",
    data: "Đo được",
    to: "/tap-trung-vang",
  },
  {
    no: 4,
    title: "Kiểm tra, phản hồi",
    text: "Chatbot đưa tiêu chí để học sinh kiểm tra kết quả, ghi nhận mức độ hoàn thành và những lần xao nhãng do học sinh tự báo cáo, rồi đưa ra nhận xét, gợi ý phù hợp.",
    data: "Tự báo cáo + AI có nhãn",
    to: "/tap-trung-vang",
  },
  {
    no: 5,
    title: "Theo dõi, đánh giá",
    text: "Tổng hợp kết quả các phiên thử thách, đối chiếu với đánh giá ban đầu để nhận xét sự tiến bộ về khả năng tập trung và hoàn thành nhiệm vụ.",
    data: "Tổng hợp minh bạch",
    to: "/nghien-cuu",
  },
] as const;

/** The report's four solutions, each with the results it states and where the app offers it. */
export function solutions() {
  const total = int(3389);
  return [
    {
      no: 1,
      icon: Leaf,
      tone: "detox" as const,
      short: "Popcorn Brain Detox",
      line: "24 giờ không lướt vô thức, và mỗi tuần một buổi đọc sâu ở thư viện.",
      big: int(1873),
      bigText: "em hoàn thành trọn vẹn thử thách 24 giờ",
      title: "Chiến dịch “Popcorn Brain Detox”",
      about: "Thử thách “24 giờ không Bỏng ngô”, đọc sâu hằng tuần ở thư viện “Popcorn Brain Reset” với phiếu Deep Reading Journal, cuộc thi truyện tranh và fanpage của chiến dịch.",
      results: [
        `Thử thách 24 giờ: ${int(2487)}/${total} học sinh tham gia (${pct(73.38, 2)}); ${int(1873)} em hoàn thành trọn vẹn (${pct(75.31, 2)} số tham gia).`,
        `Đọc sâu ở thư viện: ${int(2436)}/${total} học sinh tham gia (${pct(71.88, 2)}); thời lượng đọc sâu liên tục trung bình tăng từ ${fmt(11.5, 1)} lên ${fmt(27, 1)} phút mỗi phiên.`,
        "Cuộc thi truyện tranh “Bản tin Popcorn Brain”: 186 sản phẩm, 30 sản phẩm đạt giải.",
      ],
      source: null,
      inApp: "Trong ứng dụng: đăng ký và ghi lại thử thách 24 giờ, Deep Reading Journal.",
      to: "/popcorn-detox",
      action: "Mở chiến dịch",
    },
    {
      no: 2,
      icon: BookOpen,
      tone: "trace" as const,
      short: "Bộ chỉ số và Dấu chân số",
      line: "Em tự chấm 5 tiêu chí, rồi ghi lại mình dùng thiết bị vào việc gì.",
      big: `${fmt(REPORTED.before, 2)} → ${fmt(REPORTED.after, 2)}`,
      bigText: "điểm trung bình trên thang 5 của 360 em được theo dõi",
      title: "Bộ chỉ số Popcorn Brain và Nhật ký “Dấu chân số”",
      about: "Học sinh tự đánh giá 5 tiêu chí (thang 1–5) và ghi lại việc dùng thiết bị số để tự theo dõi.",
      results: [
        `n = 360: điểm trung bình chung tăng từ ${msd([REPORTED.before, INDEX_SD.before])} lên ${msd([REPORTED.after, INDEX_SD.after])} (t = ${fmt(INDEX_SD.t, 1)}; p < ${fmt(0.001, 3)}); cả 5 tiêu chí đều tăng (bảng bên dưới).`,
      ],
      source: null,
      inApp: "Trong ứng dụng: tự đánh giá, Nhật ký Dấu chân số 7 ngày và biểu đồ tiến bộ.",
      to: "/nghien-cuu",
      action: "Mở hồ sơ nghiên cứu",
    },
    {
      no: 3,
      icon: Timer,
      tone: "golden" as const,
      short: "20 phút tập trung vàng",
      line: "Một nhiệm vụ trên giấy, 20 phút không thiết bị, rồi tự nhìn lại.",
      big: int(7644),
      bigText: "phiên 20 phút đã được ghi lại",
      title: "“20 phút tập trung vàng”: ứng dụng web Focus Buddy tích hợp Groq API",
      about: "Nhóm thiết kế ứng dụng web Focus Buddy tích hợp dịch vụ suy luận ngôn ngữ Groq API (ứng dụng công nghệ AI có sẵn, không tự huấn luyện mô hình AI) nhằm tổ chức các phiên rèn luyện 20 phút phù hợp khoảng chú ý của học sinh THCS. Khác với đồng hồ Pomodoro thông thường hay chatbot mở phổ thông, Focus Buddy đóng gói ngân hàng nhiệm vụ THCS, bộ hẹn giờ 20 phút, ghi nhận kết quả phiên và trợ lý chatbot “Cứu trợ tập trung” theo quy trình bán tự động:",
      // Section 3.3 of the report, in its order.
      process: [
        "Tự đánh giá khả năng tập trung.",
        "Xác định nhu cầu rèn luyện (từ Thang đo 05 tiêu chí và Nhật ký giấy).",
        "Lựa chọn hoặc nhập nhiệm vụ.",
        "AI hỗ trợ chia nhỏ nhiệm vụ qua System Prompt giới hạn phạm vi tư vấn phương pháp học tập phù hợp THCS.",
        "Thực hiện phiên tập trung 20 phút (đặt thiết bị ngoài tầm nhìn).",
        "Phản hồi sau phiên.",
      ],
      note: "Kết quả nghiên cứu ghi theo mã ẩn danh; tài khoản học sinh chỉ cần tên đăng nhập và tên gọi. Chỉ em nào tự lên bảng xếp hạng mới ghi họ tên thật và lớp. Giáo viên hướng dẫn học sinh không nhập dữ liệu riêng tư vào khung chat và lưu ý giới hạn của phản hồi AI.",
      results: [
        `${int(328)}/360 học sinh kích hoạt và sử dụng (${pct(91.1, 1)}); ${int(7644)} phiên 20 phút, trung bình ${fmt(3.3, 1)} phiên mỗi em mỗi tuần.`,
        `${int(6543)} phiên hoàn thành trọn vẹn (${pct(85.6, 1)}); tỷ lệ sao nhãng giảm từ ${pct(27.8, 1)} (tuần 1) xuống ${pct(5.6, 1)} (tuần 7).`,
        `Thời gian tập trung liên tục trung bình tăng từ ${fmt(12.4, 1)} phút (tuần 1) lên ${fmt(19.3, 1)} phút (tuần 7).`,
        `${pct(89.3, 1)} (293/328) học sinh thấy Chatbot hữu ích trong việc chia nhỏ nhiệm vụ.`,
      ],
      source: "Nguồn: Bảng 2 của báo cáo, theo nhật ký phiên trên nền tảng Coze.",
      inApp: "Trong ứng dụng: tự đánh giá 5 tiêu chí, chọn hoặc tự đặt nhiệm vụ, “Cứu trợ tập trung” chia nhỏ nhiệm vụ, phiên 20 phút và phản hồi sau phiên.",
      to: "/tap-trung-vang",
      action: "Bắt đầu 20 phút",
    },
    {
      no: 4,
      icon: House,
      tone: "family" as const,
      short: "Ba nhà đồng hành",
      line: "Nhà trường, gia đình và học sinh cùng giữ một bộ quy tắc dùng thiết bị.",
      big: int(3047),
      bigText: "em ký Cam kết học tập tập trung",
      title: "Mô hình “Ba nhà đồng hành – Một hành trình tập trung số”",
      about: "Nhà trường định hướng và theo dõi, gia đình đồng hành và đặt quy tắc dùng thiết bị số, học sinh tự lập kế hoạch, giữ cam kết và tự đánh giá.",
      results: [
        `${int(3047)}/${total} học sinh (${pct(89.91, 2)}) ký “Cam kết học tập tập trung”.`,
        `${int(1837)} gia đình ký “Quy tắc gia đình số”; ${int(513)} gia đình cài đặt và dùng ứng dụng quản lý thời gian màn hình.`,
      ],
      source: null,
      inApp: "Trong ứng dụng: đọc quy tắc và cam kết, ghi nhận bản giấy đã ký và công cụ gia đình đang dùng.",
      to: "/ba-nha-dong-hanh",
      action: "Mở mô hình",
    },
  ];
}
