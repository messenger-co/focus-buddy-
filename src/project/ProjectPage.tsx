import { useRef, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  Bot,
  ClipboardList,
  Database,
  ListChecks,
  GraduationCap,
  House,
  Leaf,
  Lock,
  MonitorSmartphone,
  Scale,
  Server,
  ShieldCheck,
  Sparkles,
  Timer,
  TriangleAlert,
} from "lucide-react";
import { CHAT_MODEL } from "../chat";
import { CampaignPosterLink } from "../foundation/CampaignShowcase";
import { campaignImgProps, getCampaignAsset } from "../foundation/campaignMedia";
import { locale } from "../foundation/language";
import { CountUp, useLampReady, usePointerLight, useReveal } from "../foundation/motion";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { AI_TIMEOUT_MS } from "../golden/aiCoach";
import { WEIGHTS } from "../golden/select";
import { TASK_BANK } from "../golden/taskBank";
import { INSTRUMENT_VERSION, INTERVENTION_VERSION, JOURNAL_VERSION } from "../research/store";
import ChapterRail from "./ChapterRail";
import PopcornDemo from "./PopcornDemo";
import SelectionDemo from "./SelectionDemo";
import "./project.css";

/** Figures stated in the research team's report (historical, not app data). */
export const REPORTED = { weeks: 7, students: 360, before: 2.63, after: 3.86 } as const;
const fmt = (n: number, digits: number) =>
  n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
const int = (n: number) => n.toLocaleString(locale);
const pct = (n: number, digits: number) => `${fmt(n, digits)}%`;
/** "M ± SD", as the report writes its means. */
const msd = ([m, sd]: readonly [number, number]) => `${fmt(m, 2)} ± ${fmt(sd, 2)}`;

/** Section III of the report: design, sample, measures and ethics. */
const DESIGN: { term: string; detail: string }[] = [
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
const STUDY_STEPS: { dates: string; title: string; text: string }[] = [
  {
    dates: "01/09 – 15/09/2026",
    title: "Khảo sát thực trạng",
    text: "Khảo sát đầu vào (Pre-test) 1.338 học sinh qua Google Forms, kèm phỏng vấn và quan sát.",
  },
  {
    dates: "16/09 – 30/09/2026",
    title: "Chuẩn bị và xin đồng ý",
    text: "Chọn khách thể ở 3 trường, kiểm định thang đo Bộ chỉ số (α = 0,84), nhà trường thẩm định sơ bộ mức độ an toàn và duyệt kế hoạch, thu Phiếu đồng ý của phụ huynh (Phiếu IVd).",
  },
  {
    dates: "01/10 – 20/11/2026",
    title: "Triển khai bốn giải pháp",
    text: "Bốn giải pháp chạy cùng lúc trong 7 tuần ở cả 3 trường; riêng 360 học sinh được theo dõi kỹ hơn.",
  },
  {
    dates: "21/11 – 23/11/2026",
    title: "Đánh giá sau tác động",
    text: "Khảo sát sau tác động (Post-test) 1.332 học sinh, bài kiểm tra nhận thức, đo lại Bộ chỉ số (n = 360), xuất dữ liệu vận hành Chatbot, phỏng vấn sâu và kiểm định thống kê.",
  },
  {
    dates: "24/11 – 25/11/2026",
    title: "Báo cáo",
    text: "Hoàn thiện báo cáo, nhật ký nghiên cứu, phiếu khai báo sử dụng công nghệ số và AI, và poster dự thi.",
  },
];

/** Table 1 of the report: the index before and after (n = 360, 1–5 scale, paired t-test p < 0.001 for each). */
const INDEX_TABLE: { name: string; before: readonly [number, number]; after: readonly [number, number] }[] = [
  { name: "Duy trì sự chú ý vào nhiệm vụ học tập liên tục", before: [2.67, 0.6], after: [3.92, 0.55] },
  { name: "Kiểm soát sao nhãng trước thông báo/thiết bị số", before: [2.42, 0.64], after: [3.79, 0.58] },
  { name: "Đọc sâu và ghi nhớ văn bản dài", before: [2.74, 0.59], after: [3.86, 0.54] },
  { name: "Tính kiên trì hoàn thành bài tập/nhiệm vụ khó", before: [2.8, 0.61], after: [3.9, 0.56] },
  { name: "Tự kiểm soát thời gian sử dụng thiết bị giải trí", before: [2.52, 0.66], after: [3.83, 0.59] },
];
const INDEX_SD = { before: 0.46, after: 0.41, t: 42.8 } as const;

/** How the report runs "20 phút tập trung vàng", step by step, and where each step lives in the app. */
const STAGES = [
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
function solutions() {
  const total = int(3389);
  return [
    {
      no: 1,
      icon: Leaf,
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
      note: "Ứng dụng dùng mã ẩn danh, không yêu cầu thông tin cá nhân. Giáo viên hướng dẫn học sinh không nhập dữ liệu riêng tư vào khung chat và lưu ý giới hạn của phản hồi AI.",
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

/** Stagger index for a revealed element (see project.css: --d). */
const delay = (i: number) => ({ "--d": i }) as CSSProperties;

/**
 * Before and after on the index's 1–5 scale. Decorative: every number it
 * draws is also written in the text and the tables beside it.
 */
function Dumbbell({ before, after, scale = false }: { before: number; after: number; scale?: boolean }) {
  const at = (v: number) => `${((v - 1) / 4) * 100}%`;
  return (
    <span
      className={scale ? "pj-db pj-db-scale" : "pj-db"}
      aria-hidden="true"
      style={{ "--a": at(before), "--b": at(after) } as CSSProperties}
    >
      <span className="pj-db-seg" />
      <span className="pj-db-dot pj-db-before" />
      <span className="pj-db-dot pj-db-after" />
      {scale &&
        [1, 2, 3, 4, 5].map((n) => (
          <span key={n} className="pj-db-tick" style={{ "--t": at(n) } as CSSProperties}>
            {n}
          </span>
        ))}
    </span>
  );
}

export default function ProjectPage() {
  const change = REPORTED.after - REPORTED.before;
  const appTasks = TASK_BANK.filter((t) => !t.reviewed).length;
  const teamTasks = TASK_BANK.length - appTasks;
  const library = getCampaignAsset("banner-yard");
  const routine = getCampaignAsset("card-reset-guide");
  const page = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const figures = useRef<HTMLDivElement>(null);
  useReveal(page);
  useLampReady(cover, ".pj-cover-img");
  usePointerLight(cover);
  usePointerLight(figures, { x: 0, y: 0 });

  const showSolutions = () => {
    const demo = document.getElementById("giai-phap");
    demo?.scrollIntoView({ behavior: prefersLessMotion() ? "auto" : "smooth", block: "start" });
    demo?.focus({ preventScroll: true });
  };

  return (
    <div className="pj-page" ref={page}>
      <div className="pj-progress" aria-hidden="true" />
      <header className="pj-head">
        <div className="pj-cover" ref={cover}>
          <div className="pj-cover-drift">
            <div className="pj-cover-tilt" data-tilt="">
              <img
                className="pj-cover-img"
                {...campaignImgProps("popcorn-brain-keyvisual.webp", "100vw")}
                alt="Minh họa: bộ não “bỏng ngô” bị thông báo kéo đi chuyển thành bộ não kết nối, bên cạnh học sinh đang làm bài trên giấy"
                fetchPriority="high"
                decoding="async"
              />
            </div>
          </div>
          <span className="pj-cover-light" data-light="" aria-hidden="true" />
        </div>
        <div className="pj-intro">
          <div className="pj-intro-main" data-reveal="">
            <h1>
              Nghiên cứu hiện tượng Popcorn Brain ở học sinh THCS và xây dựng mô hình can thiệp có ứng dụng trí tuệ nhân tạo (AI) nhằm cải thiện khả năng tập trung trong học tập
            </h1>
          </div>
          <div className="pj-intro-side" data-reveal="">
            <p className="pj-intro-lead">
              Focus Buddy là ứng dụng đi cùng đề tài, giúp học sinh THCS luyện tập trung: mỗi ngày 20 phút học trên giấy, cất điện thoại sang một bên.
            </p>
            <div className="pj-intro-actions">
              <Link className="button primary" to="/tap-trung-vang">
                <Sparkles size={16} aria-hidden="true" /> Thử 20 phút tập trung vàng
              </Link>
              <button type="button" className="button secondary" onClick={showSolutions}>
                <ListChecks size={16} aria-hidden="true" /> Xem bốn giải pháp
              </button>
            </div>
            <dl className="pj-intro-facts">
              <div>
                <dt>trường THCS ở Ninh Bình</dt>
                <dd>3</dd>
              </div>
              <div>
                <dt>học sinh trong khảo sát đầu vào</dt>
                <dd>
                  <CountUp value={1338} />
                </dd>
              </div>
              <div>
                <dt>tuần can thiệp, tháng 10–11/2026</dt>
                <dd>{REPORTED.weeks}</dd>
              </div>
            </dl>
          </div>
        </div>
      </header>

      <div className="pj-body">
        <ChapterRail />
        <div className="pj-chapters">
          <section id="van-de" tabIndex={-1} className="pj-chapter pj-problem" aria-labelledby="pj-problem">
            <header className="pj-chapter-head" data-reveal="">
              <h2 id="pj-problem">“Não bỏng ngô” là gì?</h2>
            </header>
            <div className="pj-problem-grid">
              <div className="pj-problem-text" data-reveal="">
                <p className="pj-lead">
                  Popcorn Brain (não bỏng ngô) là cách gọi hiện tượng tâm trí liên tục “nhảy” giữa các kích thích số như thông báo, video ngắn, mạng xã hội, khiến khó tập trung vào những việc chậm và sâu như đọc sách hay giải bài.
                </p>
                <p className="pj-note">
                  <ShieldCheck size={15} aria-hidden="true" />
                  Trong dự án, Popcorn Brain là một khái niệm hành vi để nghiên cứu, không phải chẩn đoán y khoa. Ứng dụng không xếp loại hay gắn nhãn học sinh.
                </p>
              </div>
              <div className="pj-goals-block" data-reveal="">
                <h3 className="pj-label">Mục tiêu</h3>
                <ol className="pj-goals">
                  <li>Tìm hiểu hiện tượng Popcorn Brain ở học sinh THCS.</li>
                  <li>
                    Xây dựng mô hình can thiệp có ứng dụng AI nhằm cải thiện khả năng tập trung trong học tập.
                  </li>
                </ol>
              </div>
            </div>
            <PopcornDemo />
            <div className="pj-baseline">
              <h3 className="pj-label" data-reveal="">
                Khảo sát đầu vào với 1.338 học sinh, tháng 9/2026
              </h3>
              <dl className="pj-baseline-figures reveal-stagger" data-reveal="">
                <div style={delay(0)}>
                  <dt>chưa hiểu rõ hiện tượng Popcorn Brain</dt>
                  <dd>
                    <CountUp value={70.9} digits={1} suffix="%" />
                  </dd>
                </div>
                <div style={delay(1)}>
                  <dt>giải trí trên thiết bị số từ 2 giờ mỗi ngày trở lên</dt>
                  <dd>
                    <CountUp value={13.5} digits={1} suffix="%" />
                  </dd>
                </div>
                <div style={delay(2)}>
                  <dt>tự đánh giá khả năng tập trung tốt hoặc rất tốt</dt>
                  <dd>
                    <CountUp value={39.5} digits={1} suffix="%" />
                  </dd>
                </div>
                <div style={delay(3)}>
                  <dt>
                    {"tương quan giữa thời gian xem video ngắn và khả năng tập trung trong học tập (p < 0,001)"}
                  </dt>
                  <dd className="pj-r">r = −0,46</dd>
                </div>
              </dl>
            </div>
          </section>

          <section id="thiet-ke" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-design">
            <header className="pj-chapter-head" data-reveal="">
              <h2 id="pj-design">Nghiên cứu được tiến hành thế nào?</h2>
            </header>
            <dl className="pj-facts" data-reveal="">
              {DESIGN.map((d) => (
                <div key={d.term}>
                  <dt>{d.term}</dt>
                  <dd>{d.detail}</dd>
                </div>
              ))}
            </dl>
            <h3 className="pj-subhead" data-reveal="">
              Năm bước, từ tháng 9 đến tháng 11/2026
            </h3>
            <ol className="pj-timeline reveal-stagger" data-reveal="">
              {STUDY_STEPS.map((s, i) => (
                <li key={s.dates} className={i === 2 ? "is-main" : undefined} style={delay(i)}>
                  <span className="pj-date">
                    Bước {i + 1}: {s.dates}
                  </span>
                  <h4>{s.title}</h4>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
            <p className="pj-note" data-reveal="">
              <ClipboardList size={15} aria-hidden="true" />
              <span>
                Ứng dụng làm theo cùng nguyên tắc: tham gia là tự nguyện và cần Phiếu IVd của cha mẹ, mỗi em có một mã ẩn danh, dữ liệu chỉ lưu trên thiết bị. Phiếu khảo sát 4 câu trước và sau tác động, kèm điểm bài kiểm tra nhận thức, nằm ở trang Nghiên cứu.{" "}
                <Link className="inline-link" to="/nghien-cuu#khao-sat">
                  Mở phiếu khảo sát
                </Link>
              </span>
            </p>
          </section>

          <section id="giai-phap" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-solutions">
            <header className="pj-chapter-head" data-reveal="">
              <h2 id="pj-solutions">Bốn cách giúp học sinh tập trung hơn</h2>
              <p className="pj-lead">
                Mỗi giải pháp kèm kết quả nhóm đã ghi trong báo cáo (không phải dữ liệu thu từ website) và nơi thực hành ngay trong ứng dụng.
              </p>
            </header>
            <ol className="pj-solutions">
              {solutions().map((s) => {
                const Icon = s.icon;
                return (
                  <li key={s.no} className="pj-solution" data-reveal="">
                    <span className="pj-solution-no" aria-hidden="true">
                      {String(s.no).padStart(2, "0")}
                    </span>
                    <div className="pj-solution-main">
                      <h3 id={`pj-solution-${s.no}`}>
                        <span className="pj-sr">{`Giải pháp ${s.no}: `}</span>
                        <Icon size={18} aria-hidden="true" className="pj-solution-icon" />
                        {s.title}
                      </h3>
                      <p>{s.about}</p>
                      {s.process && (
                        <ol className="pj-sol-process" aria-label="Quy trình bán tự động">
                          {s.process.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                      )}
                      {s.note && <p className="pj-sol-note">{s.note}</p>}
                      <p className="pj-in-app">{s.inApp}</p>
                      <Link className="pj-solution-link" to={s.to} aria-describedby={`pj-solution-${s.no}`}>
                        {s.action}
                      </Link>
                    </div>
                    <div className="pj-results">
                      <strong>Kết quả theo báo cáo</strong>
                      <ul>
                        {s.results.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                      {s.source && <small>{s.source}</small>}
                    </div>
                    {s.no === 1 && (
                      <figure className="pj-photo">
                        <div className="pj-photo-frame">
                          <img
                            {...campaignImgProps(library.file, "(max-width: 1100px) 100vw, 860px")}
                            alt="Lễ phát động chiến dịch Popcorn Brain Reset trên sân trường THCS Đồng Giao"
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                        <figcaption>{library.titleVi}</figcaption>
                      </figure>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          <section id="ket-qua" tabIndex={-1} className="pj-chapter pj-findings" aria-labelledby="pj-findings">
            <header className="pj-chapter-head" data-reveal="">
              <h2 id="pj-findings">Theo báo cáo nghiên cứu của nhóm</h2>
            </header>
            <div className="pj-figures" ref={figures} data-reveal="">
              <span className="pj-figures-light" data-light="" aria-hidden="true" />
              <div className="pj-figure">
                <strong>{REPORTED.weeks}</strong>
                <span>tuần can thiệp kết hợp</span>
              </div>
              <div className="pj-figure">
                <strong>
                  <CountUp value={REPORTED.students} />
                </strong>
                <span>học sinh được theo dõi</span>
              </div>
              <div className="pj-figure wide">
                <strong>
                  {fmt(REPORTED.before, 2)} <ArrowRight size={22} aria-hidden="true" />
                  <span className="pj-sr">lên</span>{" "}
                  <CountUp value={REPORTED.after} from={REPORTED.before} digits={2} />
                </strong>
                <span>
                  chỉ số trung bình (thang 1–5) · {fmt(REPORTED.after, 2)} − {fmt(REPORTED.before, 2)} ={" "}
                  {fmt(change, 2)}
                </span>
                <Dumbbell before={REPORTED.before} after={REPORTED.after} scale />
              </div>
            </div>
            {/* The report's notation, said in plain words for readers who are not statisticians. */}
            <details className="pj-legend" data-reveal="">
              <summary>Cách đọc các ký hiệu trong bảng</summary>
              <dl>
                <div>
                  <dt>N, n</dt>
                  <dd>Số học sinh được tính trong kết quả đó.</dd>
                </div>
                <div>
                  <dt>M ± SD</dt>
                  <dd>Điểm trung bình, kèm độ lệch chuẩn: điểm của các em chênh nhau nhiều hay ít quanh mức trung bình.</dd>
                </div>
                <div>
                  <dt>t, χ²</dt>
                  <dd>Kết quả của phép kiểm định thống kê, dùng để xem thay đổi có đủ lớn hay không.</dd>
                </div>
                <div>
                  <dt>p &lt; 0,001</dt>
                  <dd>Khác biệt này rất khó xảy ra do ngẫu nhiên. Điều đó chưa cho biết nguyên nhân của khác biệt.</dd>
                </div>
                <div>
                  <dt>α (Cronbach)</dt>
                  <dd>Độ tin cậy của thang đo, từ 0 đến 1; càng gần 1 thì các câu hỏi càng đo cùng một điều.</dd>
                </div>
              </dl>
            </details>
            <div className="pj-tables">
              <div className="pj-table-block" data-reveal="">
                {/* Titles sit outside the scrolling area so they wrap on a phone instead of being cut off. */}
                <h3 id="pj-survey-caption" className="pj-caption">
                  Khảo sát và kiểm tra nhận thức trước, sau tác động (N = 1.338 trước; N = 1.332 sau)
                </h3>
                <div className="pj-table-wrap" role="region" aria-labelledby="pj-survey-caption" tabIndex={0}>
                  <table className="pj-table pj-compare" aria-labelledby="pj-survey-caption">
                    <thead>
                      <tr>
                        <th scope="col">Chỉ số</th>
                        <th scope="col">Trước</th>
                        <th scope="col">Sau</th>
                        <th scope="col">Kiểm định</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th scope="row">Điểm bài kiểm tra nhận thức (M ± SD, thang 10)</th>
                        <td>{msd([4.62, 1.4])}</td>
                        <td className="pj-after">{msd([8.72, 1.18])}</td>
                        <td>t = {fmt(80.2, 1)}; p &lt; {fmt(0.001, 3)}</td>
                      </tr>
                      <tr>
                        <th scope="row">Học sinh đạt từ 7 điểm trở lên</th>
                        <td>không nêu</td>
                        <td className="pj-after">{pct(88.44, 2)}</td>
                        <td>—</td>
                      </tr>
                      <tr>
                        <th scope="row">Giải trí trên thiết bị số dưới 1 giờ/ngày</th>
                        <td>{pct(46.8, 1)}</td>
                        <td className="pj-after">{pct(59.83, 2)}</td>
                        <td rowSpan={2}>χ² = {fmt(68.4, 1)}; p &lt; {fmt(0.001, 3)}</td>
                      </tr>
                      <tr>
                        <th scope="row">Giải trí trên thiết bị số từ 2 giờ/ngày trở lên</th>
                        <td>{pct(13.5, 1)}</td>
                        <td className="pj-after">{pct(5.03, 2)}</td>
                      </tr>
                      <tr>
                        <th scope="row">Tự đánh giá tập trung tốt và rất tốt</th>
                        <td>{pct(39.5, 1)}</td>
                        <td className="pj-after">{pct(67.5, 1)}</td>
                        <td>χ² = {fmt(214.6, 1)}; p &lt; {fmt(0.001, 3)}</td>
                      </tr>
                      <tr>
                        <th scope="row">Thường xuyên chủ động thực hiện biện pháp phòng tránh</th>
                        <td>{pct(29.7, 1)}</td>
                        <td className="pj-after">{pct(48.8, 1)}</td>
                        <td>—</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="pj-table-block" data-reveal="">
                <h3 id="pj-index-caption" className="pj-caption">
                  Bộ chỉ số Popcorn Brain, n = 360 (Bảng 1, thang 1–5, M ± SD)
                </h3>
                <div className="pj-table-wrap" role="region" aria-labelledby="pj-index-caption" tabIndex={0}>
                  <table className="pj-table pj-compare pj-index" aria-labelledby="pj-index-caption">
                    <thead>
                      <tr>
                        <th scope="col">Tiêu chí</th>
                        <th scope="col">
                          <span className="pj-key pj-key-before" aria-hidden="true" />
                          Trước
                        </th>
                        <th scope="col">
                          <span className="pj-key pj-key-after" aria-hidden="true" />
                          Sau
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {INDEX_TABLE.map((row) => (
                        <tr key={row.name}>
                          <th scope="row">
                            {row.name}
                            <Dumbbell before={row.before[0]} after={row.after[0]} />
                          </th>
                          <td>{msd(row.before)}</td>
                          <td className="pj-after">{msd(row.after)}</td>
                        </tr>
                      ))}
                      <tr className="pj-total">
                        <th scope="row">Điểm trung bình chung</th>
                        <td>{msd([REPORTED.before, INDEX_SD.before])}</td>
                        <td className="pj-after">{msd([REPORTED.after, INDEX_SD.after])}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="pj-table-note">
                  {`T-test ghép cặp: p < ${fmt(0.001, 3)} ở cả 5 tiêu chí; điểm chung t = ${fmt(INDEX_SD.t, 1)}.`}
                </p>
              </div>
            </div>
            <ul className="pj-caveats" data-reveal="">
              <li>
                <Scale size={15} aria-hidden="true" />
                Đây là kết quả của một can thiệp kết hợp nhiều hoạt động trong 7 tuần. Mức thay đổi này không thể quy riêng cho Focus Buddy.
              </li>
              <li>
                <Database size={15} aria-hidden="true" />
                Đây không phải dữ liệu thu từ website. Dữ liệu mới trên website nằm riêng trên thiết bị của từng học sinh và không được gộp vào các con số này.
              </li>
              <li>
                <TriangleAlert size={15} aria-hidden="true" />
                Báo cáo tự nêu hạn chế: thiết kế một nhóm, chưa có nhóm đối chứng độc lập; chưa phân tích theo khối lớp hay giới tính; dữ liệu tự báo cáo có thể bị thiên lệch theo mong muốn xã hội; 7 tuần chưa đủ để biết kết quả có bền qua nhiều học kỳ.
              </li>
              <li>
                <BookOpenCheck size={15} aria-hidden="true" />
                Phương pháp, cách chọn mẫu và cách đo chi tiết: xem báo cáo nghiên cứu của nhóm.
              </li>
            </ul>
          </section>

          <section id="giai-doan" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-stages">
            <header className="pj-chapter-head" data-reveal="">
              <h2 id="pj-stages">Cách tiến hành 20 phút tập trung vàng</h2>
              <p className="pj-lead">
                Mục đích: rèn luyện khả năng duy trì chú ý, hạn chế sao nhãng trong học tập; hình thành thói quen học tập chủ
                động, kiên trì, biết kiểm soát sự phân tán chú ý và hoàn thành nhiệm vụ; ứng dụng Chatbot AI để cá nhân hóa
                nhiệm vụ, hướng dẫn thực hành và phản hồi kết quả rèn luyện.
              </p>
            </header>
            <div className="pj-split">
              <div>
                <ol className="pj-stages">
                  {STAGES.map((s) => (
                    <li key={s.no} data-reveal="">
                      <span className="pj-stage-no">{s.no}</span>
                      <div>
                        <h3>{s.title}</h3>
                        <p>{s.text}</p>
                        <span className="pj-data-tag">{s.data}</span>{" "}
                        <Link className="inline-link" to={s.to}>
                          Mở
                        </Link>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <figure className="pj-poster pj-poster-photo" data-reveal="">
                <div className="pj-photo-frame">
                  <img
                    {...campaignImgProps(routine.file, "(max-width: 640px) 80vw, 360px")}
                    alt="Một học sinh viết vào vở, điện thoại úp trong khay gỗ, đồng hồ đặt trên bàn"
                    loading="lazy"
                    decoding="async"
                    style={{ "--campaign-focus": routine.focus } as CSSProperties}
                  />
                </div>
                <figcaption>
                  {routine.captionVi}{" "}
                  <CampaignPosterLink assetId="poster-20min-golden" />
                </figcaption>
              </figure>
            </div>
          </section>

          <section id="rieng-tu" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-ethics">
            <header className="pj-chapter-head" data-reveal="">
              <h2 id="pj-ethics">Quyền riêng tư, ứng dụng và hạn chế</h2>
            </header>
            <div className="pj-cols">
              <div data-reveal="">
                <h3>
                  <ShieldCheck size={17} aria-hidden="true" /> Bảo vệ quyền riêng tư
                </h3>
                <ul>
                  <li>Tham gia tự nguyện, có hộp đồng ý; rút lui và xóa toàn bộ bất cứ lúc nào.</li>
                  <li>Chỉ tham gia khi cha mẹ hoặc người giám hộ đã ký Phiếu đồng ý (Phiếu IVd), như báo cáo yêu cầu.</li>
                  <li>Mã tham gia ngẫu nhiên (FB-XXXXXX) thay cho tên thật.</li>
                  <li>Số điện thoại, email trong ghi chú được ẩn khi xuất tệp và khi gửi cho AI.</li>
                  <li>Mỗi bản ghi lưu phiên bản công cụ để phân biệt kết quả giữa các phiên bản.</li>
                </ul>
              </div>
              <div data-reveal="">
                <h3>
                  <GraduationCap size={17} aria-hidden="true" /> Ứng dụng trong giáo dục
                </h3>
                <ul>
                  <li>Một phiên 20 phút tập trung vàng trong giờ học hoặc giờ tự học.</li>
                  <li>Học sinh tự nhìn lại thói quen số qua Nhật ký Dấu chân số.</li>
                  <li>Thầy cô nhận tệp ẩn danh để tổng hợp theo lớp.</li>
                </ul>
              </div>
              <div data-reveal="">
                <h3>
                  <TriangleAlert size={17} aria-hidden="true" /> Hạn chế
                </h3>
                <ul>
                  <li>Chỉ số, số lần xao nhãng và mức hoàn thành là tự báo cáo, có thể thiên lệch.</li>
                  <li>Đồng hồ đo thời gian, không đo được sự chú ý; ứng dụng không kiểm tra được chế độ Không làm phiền.</li>
                  <li>Dữ liệu trên website không có nhóm đối chứng, nên không chứng minh được hiệu quả.</li>
                  <li>Nhiệm vụ do ứng dụng soạn và mức độ khó chưa được nhóm nghiên cứu kiểm định.</li>
                  <li>Góp ý của AI có thể sai; dữ liệu trình duyệt có thể mất nếu xóa bộ nhớ.</li>
                </ul>
              </div>
            </div>
          </section>

          <details className="pj-tech" id="ky-thuat" tabIndex={-1}>
            <summary>
              Thông tin kỹ thuật: bản mô phỏng, thuật toán, dữ liệu và phiên bản
            </summary>
          <section className="pj-chapter" id="pj-demo" tabIndex={-1} aria-labelledby="pj-demo-title">
            <header className="pj-chapter-head" data-reveal="">
              <h2 id="pj-demo-title">Bộ chọn nhiệm vụ hoạt động thế nào?</h2>
              <p className="pj-lead">
                Chọn một hồ sơ mô phỏng hoặc kéo các thanh trượt. Kết quả do chính bộ quy tắc của ứng dụng tính ra, kèm từng điểm cộng trừ.
              </p>
            </header>
            <div className="pj-lab" data-reveal="">
              <SelectionDemo />
            </div>
          </section>

          <section id="thuat-toan" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-algo">
            <header className="pj-chapter-head" data-reveal="">
              <h2 id="pj-algo">Quy tắc chấm điểm nhiệm vụ</h2>
            </header>
            <div className="pj-two">
              <div className="pj-table-wrap" role="region" aria-label="Bảng điểm quy tắc" tabIndex={0} data-reveal="">
                <table className="pj-table">
                  <caption className="pj-sr">Điểm của từng quy tắc</caption>
                  <thead>
                    <tr>
                      <th scope="col">Quy tắc</th>
                      <th scope="col">Điểm</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>Rèn tiêu chí em tự chấm thấp nhất</td><td>+{WEIGHTS.weakest}</td></tr>
                    <tr><td>Rèn tiêu chí thấp thứ hai</td><td>+{WEIGHTS.secondWeakest}</td></tr>
                    <tr><td>Khớp tín hiệu từ Nhật ký Dấu chân số 7 ngày (đã đồng ý)</td><td>+{WEIGHTS.journalSignal}</td></tr>
                    <tr><td>Độ khó đúng mức hôm nay</td><td>+{WEIGHTS.levelMatch}</td></tr>
                    <tr><td>Độ khó chênh 2 bậc</td><td>{WEIGHTS.levelFar}</td></tr>
                    <tr><td>Đã làm trong 3 phiên gần nhất</td><td>{WEIGHTS.repeatTask}</td></tr>
                    <tr><td>Cùng dạng với phiên trước</td><td>{WEIGHTS.repeatType}</td></tr>
                    <tr><td>Thuộc bộ câu hỏi của nhóm nghiên cứu</td><td>+{WEIGHTS.reviewed}</td></tr>
                  </tbody>
                </table>
              </div>
              <ul className="pj-points-list" data-reveal="">
                <li>Độ khó hôm nay: năng lượng Thấp/Vừa/Cao → 1/2/3; phiên trước chưa xong → giảm 1 bậc; hai phiên gần nhất hoàn thành tốt (tự chấm ≥ 4) → tăng 1 bậc.</li>
                <li>Nếu học sinh đã đồng ý ghi Nhật ký Dấu chân số 7 ngày, các tín hiệu như thời lượng giải trí cao, lượt học có sao nhãng hoặc nhiệm vụ chưa hoàn thành sẽ cộng +1.5 cho nhiệm vụ rèn tiêu chí tương ứng.</li>
                <li>Chỉ xét nhiệm vụ phù hợp lớp của em. Điểm bằng nhau thì giữ thứ tự trong ngân hàng nhiệm vụ.</li>
                <li>
                  {`AI (${CHAT_MODEL}) chỉ được chọn trong 6 nhiệm vụ điểm cao nhất và phải trả lời đúng định dạng JSON. Sai định dạng, lỗi mạng hoặc quá ${AI_TIMEOUT_MS / 1000} giây thì dùng lại kết quả theo quy tắc.`}
                </li>
                <li>
                  {`Ngân hàng có ${TASK_BANK.length} nhiệm vụ: ${teamTasks} thử thách tình huống của nhóm nghiên cứu đã duyệt và ${appTasks} nhiệm vụ luyện tập bổ trợ (đọc hiểu, quan sát, trí nhớ, tư duy) tách riêng, đang chờ nhóm duyệt.`}
                </li>
              </ul>
            </div>
          </section>

          <section id="du-lieu" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-arch">
            <header className="pj-chapter-head" data-reveal="">
              <h2 id="pj-arch">Dữ liệu đi đâu?</h2>
            </header>
            <ol className="pj-arch reveal-stagger" data-reveal="">
              <li style={delay(0)}>
                <MonitorSmartphone size={20} aria-hidden="true" />
                <h3>Thiết bị của học sinh</h3>
                <ul>
                  <li>React + Vite, chạy cả khi ngoại tuyến</li>
                  <li>Tiến độ học tập lưu trên trình duyệt</li>
                  <li>Hồ sơ nghiên cứu: chỉ khi đồng ý, chỉ trên máy</li>
                  <li>Bộ chọn nhiệm vụ theo quy tắc (ngoại tuyến)</li>
                </ul>
              </li>
              <li style={delay(1)}>
                <Server size={20} aria-hidden="true" />
                <h3>Supabase</h3>
                <ul>
                  <li>Phiên khách ẩn danh, không cần email</li>
                  <li>Edge Function chat: xác thực, giới hạn lượt mỗi giờ, nguyên tắc an toàn</li>
                  <li>Edge Function moderate: kiểm duyệt phòng thảo luận</li>
                </ul>
              </li>
              <li style={delay(2)}>
                <Bot size={20} aria-hidden="true" />
                <h3>Groq</h3>
                <ul>
                  <li>{CHAT_MODEL}</li>
                  <li>Khóa API chỉ nằm trên máy chủ</li>
                  <li>Chỉ nhận dữ liệu tối thiểu, không có mã tham gia</li>
                </ul>
              </li>
            </ol>
            <p className="pj-note" data-reveal="">
              <Lock size={15} aria-hidden="true" />
              Dữ liệu nghiên cứu không đi qua máy chủ. Nó chỉ rời thiết bị khi học sinh tự xuất tệp CSV/JSON và gửi cho thầy cô phụ trách.
            </p>
          </section>

          <section id="phien-ban" tabIndex={-1} className="pj-chapter pj-transparency" aria-labelledby="pj-versions">
            <header className="pj-chapter-head" data-reveal="">
              <h2 id="pj-versions">Phiên bản và minh bạch</h2>
            </header>
            <dl className="pj-versions" data-reveal="">
              <div><dt>Can thiệp</dt><dd><code>{INTERVENTION_VERSION}</code></dd></div>
              <div><dt>Bộ chỉ số</dt><dd><code>{INSTRUMENT_VERSION}</code></dd></div>
              <div><dt>Nhật ký</dt><dd><code>{JOURNAL_VERSION}</code></dd></div>
              <div><dt>Mô hình AI</dt><dd><code>{CHAT_MODEL}</code></dd></div>
            </dl>
            <p data-reveal="">
              Bộ chỉ số Popcorn Brain, Nhật ký Dấu chân số, bộ câu hỏi thử thách và quy trình 5 giai đoạn do nhóm nghiên cứu xây dựng. Mã nguồn ứng dụng, bộ quy tắc chọn nhiệm vụ và các nhiệm vụ đang chờ duyệt được phát triển với sự hỗ trợ của trợ lý lập trình AI (Claude Code) và cần nhóm kiểm tra lại.
            </p>
          </section>
          </details>
        </div>
      </div>
    </div>
  );
}
