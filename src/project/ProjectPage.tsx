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
import { locale, tr } from "../foundation/language";
import { CountUp, usePointerLight, useReveal } from "../foundation/motion";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { AI_TIMEOUT_MS } from "../golden/aiCoach";
import { WEIGHTS } from "../golden/select";
import { TASK_BANK } from "../golden/taskBank";
import { INSTRUMENT_VERSION, INTERVENTION_VERSION, JOURNAL_VERSION } from "../research/store";
import ChapterRail from "./ChapterRail";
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
type Pair = readonly [string, string];
const pair = (p: Pair) => tr(p[0], p[1]);

/** Section III of the report: design, sample, measures and ethics. */
const DESIGN: { term: Pair; detail: Pair }[] = [
  {
    term: ["Thiết kế", "Design"],
    detail: [
      "Tiền thực nghiệm một nhóm, đo trước và sau tác động (One-group Pre-test – Post-test Design).",
      "Pre-experimental, one group, measured before and after the intervention (one-group pre-test – post-test design).",
    ],
  },
  {
    term: ["Đối tượng", "Participants"],
    detail: [
      "Học sinh khối 6–9 (11–15 tuổi) của 3 trường THCS Đồng Giao, Tây Sơn, Quang Trung, thuộc phường Tam Điệp và phường Quang Trung, tỉnh Ninh Bình.",
      "Grade 6–9 students (aged 11–15) at Đồng Giao, Tây Sơn and Quang Trung lower-secondary schools, in Tam Điệp and Quang Trung wards, Ninh Bình province.",
    ],
  },
  {
    term: ["Cỡ mẫu", "Sample"],
    detail: [
      "Khảo sát trước tác động N = 1.338; sau tác động N = 1.332; theo dõi chuyên sâu n = 360 (120 học sinh mỗi trường).",
      "Pre-test N = 1,338; post-test N = 1,332; followed closely n = 360 (120 students per school).",
    ],
  },
  {
    term: ["Công cụ đo", "Measures"],
    detail: [
      "Phiếu hỏi Google Forms; Bộ chỉ số Popcorn Brain 5 tiêu chí, thang 1–5 (khảo sát thử trên 30 học sinh, Cronbach's α = 0,84); bài kiểm tra nhận thức; quan sát 36 tiết học và hoạt động tập thể; phỏng vấn sâu 45 học sinh, 18 giáo viên, 30 phụ huynh.",
      "Google Forms questionnaires; the 5-criterion Popcorn Brain index on a 1–5 scale (piloted with 30 students, Cronbach's α = 0.84); an awareness test; observation of 36 lessons and group activities; in-depth interviews with 45 students, 18 teachers and 30 parents.",
    ],
  },
  {
    term: ["Xử lý số liệu", "Analysis"],
    detail: [
      "Microsoft Excel: tần số, tỷ lệ %, điểm trung bình M, độ lệch chuẩn SD, tương quan hạng Spearman, kiểm định χ² và T-test ghép cặp; mức ý nghĩa p < 0,001.",
      "Microsoft Excel: frequencies, percentages, mean M, standard deviation SD, Spearman rank correlation, χ² tests and paired t-tests; significance level p < 0.001.",
    ],
  },
  {
    term: ["Đạo đức nghiên cứu", "Research ethics"],
    detail: [
      "Theo Điều 4 Thông tư 84/2026/TT-BGDĐT về nghiên cứu trên người chưa thành niên: nhà trường xem xét sơ bộ mức độ an toàn; cha mẹ hoặc người giám hộ đồng ý bằng văn bản (Phiếu IVd); 100% dữ liệu được mã hóa ẩn danh.",
      "Following Article 4 of Circular 84/2026/TT-BGDĐT on research with minors: the schools reviewed safety; parents or guardians gave written consent (Phiếu IVd); all data were coded anonymously.",
    ],
  },
];

/** The report's five steps, September to November 2026. */
const STUDY_STEPS: { dates: Pair; title: Pair; text: Pair }[] = [
  {
    dates: ["01/09 – 15/09/2026", "1–15 Sep 2026"],
    title: ["Khảo sát thực trạng", "Baseline survey"],
    text: [
      "Khảo sát đầu vào (Pre-test) 1.338 học sinh qua Google Forms, kèm phỏng vấn và quan sát.",
      "Pre-test survey of 1,338 students on Google Forms, with interviews and observation.",
    ],
  },
  {
    dates: ["16/09 – 30/09/2026", "16–30 Sep 2026"],
    title: ["Chuẩn bị và xin đồng ý", "Preparation and consent"],
    text: [
      "Chọn khách thể ở 3 trường, kiểm định thang đo Bộ chỉ số (α = 0,84), nhà trường thẩm định sơ bộ mức độ an toàn và duyệt kế hoạch, thu Phiếu đồng ý của phụ huynh (Phiếu IVd).",
      "Participants chosen at the 3 schools, the index scale checked (α = 0.84), the schools reviewed safety and approved the plan, and parents' consent forms (Phiếu IVd) were collected.",
    ],
  },
  {
    dates: ["01/10 – 20/11/2026", "1 Oct – 20 Nov 2026"],
    title: ["Triển khai bốn giải pháp", "The four solutions in action"],
    text: [
      "Bốn giải pháp chạy cùng lúc trong 7 tuần ở cả 3 trường; riêng 360 học sinh được theo dõi kỹ hơn.",
      "The four solutions ran together for 7 weeks at all 3 schools; 360 students were followed more closely.",
    ],
  },
  {
    dates: ["21/11 – 23/11/2026", "21–23 Nov 2026"],
    title: ["Đánh giá sau tác động", "Post-test"],
    text: [
      "Khảo sát sau tác động (Post-test) 1.332 học sinh, bài kiểm tra nhận thức, đo lại Bộ chỉ số (n = 360), xuất dữ liệu vận hành Chatbot, phỏng vấn sâu và kiểm định thống kê.",
      "Post-test survey of 1,332 students, the awareness test, the index measured again (n = 360), chatbot usage data exported, in-depth interviews and statistical tests.",
    ],
  },
  {
    dates: ["24/11 – 25/11/2026", "24–25 Nov 2026"],
    title: ["Báo cáo", "Reporting"],
    text: [
      "Hoàn thiện báo cáo, nhật ký nghiên cứu, phiếu khai báo sử dụng công nghệ số và AI, và poster dự thi.",
      "The report, the research log, the declaration of digital technology and AI use, and the fair poster were completed.",
    ],
  },
];

/** Table 1 of the report: the index before and after (n = 360, 1–5 scale, paired t-test p < 0.001 for each). */
const INDEX_TABLE: { name: Pair; before: readonly [number, number]; after: readonly [number, number] }[] = [
  { name: ["Duy trì sự chú ý vào nhiệm vụ học tập liên tục", "Keeping attention on study tasks"], before: [2.67, 0.6], after: [3.92, 0.55] },
  { name: ["Kiểm soát sao nhãng trước thông báo/thiết bị số", "Resisting distraction from notifications and devices"], before: [2.42, 0.64], after: [3.79, 0.58] },
  { name: ["Đọc sâu và ghi nhớ văn bản dài", "Deep reading and recall of long texts"], before: [2.74, 0.59], after: [3.86, 0.54] },
  { name: ["Tính kiên trì hoàn thành bài tập/nhiệm vụ khó", "Persistence with hard exercises and tasks"], before: [2.8, 0.61], after: [3.9, 0.56] },
  { name: ["Tự kiểm soát thời gian sử dụng thiết bị giải trí", "Self-control of entertainment screen time"], before: [2.52, 0.66], after: [3.83, 0.59] },
];
const INDEX_SD = { before: 0.46, after: 0.41, t: 42.8 } as const;

const STAGES = [
  {
    no: 1,
    title: ["Đánh giá ban đầu", "Baseline assessment"],
    text: [
      "Học sinh tự chấm Bộ chỉ số Popcorn Brain (5 tiêu chí, mỗi tiêu chí 1–5) và ghi Nhật ký Dấu chân số 7 ngày.",
      "Students rate the Popcorn Brain index (5 criteria, 1–5 each) and keep the 7-day Digital Footprint journal.",
    ],
    data: ["Tự báo cáo", "Self-report"],
    to: "/nghien-cuu",
  },
  {
    no: 2,
    title: ["Chọn nhiệm vụ cá nhân hóa", "Personalised task"],
    text: [
      "Trong 1–2 phút, Cứu trợ tập trung gợi ý nhiệm vụ theo quy tắc giải thích được; AI chỉ tham gia khi học sinh yêu cầu.",
      "Within 1–2 minutes, Focus Rescue suggests a task with explainable rules; AI helps only when the student asks.",
    ],
    data: ["Quy tắc + AI tùy chọn", "Rules + optional AI"],
    to: "/tap-trung-vang",
  },
  {
    no: 3,
    title: ["20 phút tập trung vàng", "Golden 20 minutes"],
    text: [
      "Bật Không làm phiền, để thiết bị ngoài tầm mắt và làm nhiệm vụ trên giấy. Đồng hồ chạy theo mốc thời gian thực.",
      "Turn on Do Not Disturb, put devices out of sight and work on paper. The timer runs on real timestamps.",
    ],
    data: ["Đo được", "Measured"],
    to: "/tap-trung-vang",
  },
  {
    no: 4,
    title: ["Tự đánh giá và phản hồi", "Self-assessment and feedback"],
    text: [
      "Học sinh báo cáo mức hoàn thành, số lần xao nhãng, mức tập trung; nhận phản hồi theo quy tắc và góp ý AI (tùy chọn).",
      "Students report completion, distractions and focus, then get rule-based feedback and optional AI comments.",
    ],
    data: ["Tự báo cáo + AI có nhãn", "Self-report + labelled AI"],
    to: "/tap-trung-vang",
  },
  {
    no: 5,
    title: ["Theo dõi tiến bộ", "Track progress"],
    text: [
      "So với lần đánh giá ban đầu bằng biểu đồ có công thức; xuất CSV/JSON ẩn danh cho nhóm nghiên cứu.",
      "Compare with the baseline in charts with formulas; export anonymous CSV/JSON for the research team.",
    ],
    data: ["Tổng hợp minh bạch", "Transparent summaries"],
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
      title: tr("Chiến dịch “POPCORN BRAIN DETOX”", "The “POPCORN BRAIN DETOX” campaign"),
      about: tr(
        "Thử thách “24 giờ không Bỏng ngô”, đọc sâu hằng tuần ở thư viện “POPCORN BRAIN RESET” với phiếu Deep Reading Journal, cuộc thi truyện tranh và fanpage của chiến dịch.",
        "The “24 hours without popcorn” challenge, weekly deep reading in the library (“POPCORN BRAIN RESET”) with the Deep Reading Journal, a comic contest and the campaign fanpage.",
      ),
      results: [
        tr(
          `Thử thách 24 giờ: ${int(2487)}/${total} học sinh tham gia (${pct(73.38, 2)}); ${int(1873)} em hoàn thành trọn vẹn (${pct(75.31, 2)} số tham gia).`,
          `24-hour challenge: ${int(2487)}/${total} students took part (${pct(73.38, 2)}); ${int(1873)} completed it fully (${pct(75.31, 2)} of those taking part).`,
        ),
        tr(
          `Đọc sâu ở thư viện: ${int(2436)}/${total} học sinh tham gia (${pct(71.88, 2)}); thời lượng đọc sâu liên tục trung bình tăng từ ${fmt(11.5, 1)} lên ${fmt(27, 1)} phút mỗi phiên.`,
          `Library deep reading: ${int(2436)}/${total} students took part (${pct(71.88, 2)}); the average unbroken reading time rose from ${fmt(11.5, 1)} to ${fmt(27, 1)} minutes per session.`,
        ),
        tr("Cuộc thi truyện tranh “Bản tin Popcorn Brain”: 186 sản phẩm, 30 sản phẩm đạt giải.", "“Bản tin Popcorn Brain” comic contest: 186 entries, 30 prizes."),
      ],
      source: null,
      inApp: tr("Trong ứng dụng: đăng ký và ghi lại thử thách 24 giờ, Deep Reading Journal.", "In the app: sign up for and record the 24-hour challenge, and keep the Deep Reading Journal."),
      to: "/popcorn-detox",
      action: tr("Mở chiến dịch", "Open the campaign"),
    },
    {
      no: 2,
      icon: BookOpen,
      title: tr("Bộ chỉ số Popcorn Brain và Nhật ký “Dấu chân số”", "The Popcorn Brain index and the “Digital Footprint” journal"),
      about: tr(
        "Học sinh tự đánh giá 5 tiêu chí (thang 1–5) và ghi lại việc dùng thiết bị số để tự theo dõi.",
        "Students rate themselves on 5 criteria (1–5 scale) and log their device use to follow their own habits.",
      ),
      results: [
        tr(
          `n = 360: điểm trung bình chung tăng từ ${msd([REPORTED.before, INDEX_SD.before])} lên ${msd([REPORTED.after, INDEX_SD.after])} (t = ${fmt(INDEX_SD.t, 1)}; p < ${fmt(0.001, 3)}); cả 5 tiêu chí đều tăng (bảng bên dưới).`,
          `n = 360: the overall mean rose from ${msd([REPORTED.before, INDEX_SD.before])} to ${msd([REPORTED.after, INDEX_SD.after])} (t = ${fmt(INDEX_SD.t, 1)}; p < ${fmt(0.001, 3)}); all 5 criteria rose (table below).`,
        ),
      ],
      source: null,
      inApp: tr("Trong ứng dụng: tự đánh giá, Nhật ký Dấu chân số 7 ngày và biểu đồ tiến bộ.", "In the app: self-assessment, the 7-day Digital Footprint journal and progress charts."),
      to: "/nghien-cuu",
      action: tr("Mở hồ sơ nghiên cứu", "Open my research record"),
    },
    {
      no: 3,
      icon: Timer,
      title: tr("“20 phút tập trung vàng” cùng Chatbot AI “Cứu trợ tập trung”", "The “Golden 20 minutes” with the “Focus Rescue” AI chatbot"),
      about: tr(
        "Chatbot giúp lập kế hoạch và chia nhỏ nhiệm vụ; học sinh làm thử thách 20 phút rồi tự đánh giá.",
        "The chatbot helps plan and break tasks down; students do a 20-minute challenge, then reflect.",
      ),
      results: [
        tr(
          `${int(328)}/360 học sinh kích hoạt và sử dụng (${pct(91.1, 1)}); ${int(7644)} phiên 20 phút, trung bình ${fmt(3.3, 1)} phiên mỗi em mỗi tuần.`,
          `${int(328)}/360 students activated and used it (${pct(91.1, 1)}); ${int(7644)} 20-minute sessions, ${fmt(3.3, 1)} per student per week on average.`,
        ),
        tr(
          `${int(6543)} phiên hoàn thành trọn vẹn (${pct(85.6, 1)}); tỷ lệ sao nhãng giảm từ ${pct(27.8, 1)} (tuần 1) xuống ${pct(5.6, 1)} (tuần 7).`,
          `${int(6543)} sessions completed in full (${pct(85.6, 1)}); the distraction rate fell from ${pct(27.8, 1)} (week 1) to ${pct(5.6, 1)} (week 7).`,
        ),
        tr(
          `Thời gian tập trung liên tục trung bình tăng từ ${fmt(12.4, 1)} phút (tuần 1) lên ${fmt(19.3, 1)} phút (tuần 7).`,
          `Average unbroken focus time rose from ${fmt(12.4, 1)} minutes (week 1) to ${fmt(19.3, 1)} minutes (week 7).`,
        ),
        tr(
          `${pct(89.3, 1)} (293/328) học sinh thấy Chatbot hữu ích trong việc chia nhỏ nhiệm vụ.`,
          `${pct(89.3, 1)} (293/328) of students found the chatbot useful for breaking tasks down.`,
        ),
      ],
      source: tr("Nguồn: Bảng 2 của báo cáo, theo nhật ký phiên trên nền tảng Coze.", "Source: Table 2 of the report, from session logs on the Coze platform."),
      inApp: tr("Trong ứng dụng: 20 phút tập trung vàng và Chatbot lập kế hoạch.", "In the app: the Golden 20 minutes and the planning chatbot."),
      to: "/tap-trung-vang",
      action: tr("Bắt đầu 20 phút", "Start 20 minutes"),
    },
    {
      no: 4,
      icon: House,
      title: tr("Mô hình “Ba nhà đồng hành – Một hành trình tập trung số”", "The “Three homes together” model"),
      about: tr(
        "Nhà trường định hướng và theo dõi, gia đình đồng hành và đặt quy tắc dùng thiết bị số, học sinh tự lập kế hoạch, giữ cam kết và tự đánh giá.",
        "The school guides and follows up, the family sets device rules and supports, and the student plans, keeps the pledge and self-assesses.",
      ),
      results: [
        tr(
          `${int(3047)}/${total} học sinh (${pct(89.91, 2)}) ký “Cam kết học tập tập trung”.`,
          `${int(3047)}/${total} students (${pct(89.91, 2)}) signed the Focused Study Pledge.`,
        ),
        tr(
          `${int(1837)} gia đình ký “Quy tắc gia đình số”; ${int(513)} gia đình cài đặt và dùng ứng dụng quản lý thời gian màn hình.`,
          `${int(1837)} families signed the Family Digital Rules; ${int(513)} families installed and used screen-time apps.`,
        ),
      ],
      source: null,
      inApp: tr(
        "Trong ứng dụng: đọc quy tắc và cam kết, ghi nhận bản giấy đã ký và công cụ gia đình đang dùng.",
        "In the app: read the rules and the pledge, and record the signed paper forms and the tools your family uses.",
      ),
      to: "/ba-nha-dong-hanh",
      action: tr("Mở mô hình", "Open the model"),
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
  usePointerLight(cover);
  usePointerLight(figures, { x: 0, y: 0 });

  const showSolutions = () => {
    const demo = document.getElementById("giai-phap");
    demo?.scrollIntoView({ behavior: prefersLessMotion() ? "auto" : "smooth", block: "start" });
    demo?.focus({ preventScroll: true });
  };

  return (
    <div className="pj-page" ref={page}>
      <header className="pj-head">
        <div className="pj-cover" ref={cover}>
          <div className="pj-cover-drift">
            <div className="pj-cover-tilt" data-tilt="">
              <img
                className="pj-cover-img"
                {...campaignImgProps("popcorn-brain-keyvisual.webp", "100vw")}
                alt={tr(
                  "Minh họa: bộ não “bỏng ngô” bị thông báo kéo đi chuyển thành bộ não kết nối, bên cạnh học sinh đang làm bài trên giấy",
                  "Illustration: a “popcorn” brain pulled at by notifications becomes a connected brain, beside students working on paper",
                )}
                fetchPriority="high"
                decoding="async"
              />
            </div>
          </div>
          <span className="pj-cover-light" data-light="" aria-hidden="true" />
        </div>
        <div className="pj-intro">
          <div className="pj-intro-main" data-reveal="">
            <span className="pj-kicker">
              {tr("CUỘC THI KHOA HỌC KỸ THUẬT CẤP TỈNH · KHOA HỌC XÃ HỘI VÀ HÀNH VI", "PROVINCIAL SCIENCE AND ENGINEERING FAIR · SOCIAL AND BEHAVIOURAL SCIENCES")}
            </span>
            <h1>
              {tr(
                "Nghiên cứu hiện tượng Popcorn Brain ở học sinh THCS và xây dựng mô hình can thiệp có ứng dụng trí tuệ nhân tạo (AI) nhằm cải thiện khả năng tập trung trong học tập",
                "Studying the Popcorn Brain phenomenon in lower-secondary students and building an AI-assisted intervention model to improve concentration in learning",
              )}
            </h1>
          </div>
          <div className="pj-intro-side" data-reveal="" style={delay(2)}>
            <p className="pj-intro-lead">
              {tr(
                "Focus Buddy là ứng dụng đi cùng đề tài, giúp học sinh THCS luyện tập trung: mỗi ngày 20 phút học trên giấy, cất điện thoại sang một bên.",
                "Focus Buddy is the app that goes with this project. It helps lower-secondary students practise focus: 20 minutes a day on paper, with the phone put away.",
              )}
            </p>
            <div className="pj-intro-actions">
              <Link className="button primary" to="/tap-trung-vang">
                <Sparkles size={16} aria-hidden="true" /> {tr("Thử 20 phút tập trung vàng", "Try the Golden 20")}
              </Link>
              <button type="button" className="button secondary" onClick={showSolutions}>
                <ListChecks size={16} aria-hidden="true" /> {tr("Xem bốn giải pháp", "See the four solutions")}
              </button>
            </div>
            <dl className="pj-intro-facts">
              <div>
                <dt>{tr("trường THCS ở Ninh Bình", "lower-secondary schools in Ninh Bình")}</dt>
                <dd>3</dd>
              </div>
              <div>
                <dt>{tr("học sinh trong khảo sát đầu vào", "students in the baseline survey")}</dt>
                <dd>
                  <CountUp value={1338} />
                </dd>
              </div>
              <div>
                <dt>{tr("tuần can thiệp, tháng 10–11/2026", "weeks of intervention, Oct–Nov 2026")}</dt>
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
              <span className="pj-kicker">{tr("VẤN ĐỀ", "THE PROBLEM")}</span>
              <h2 id="pj-problem">{tr("“Não bỏng ngô” là gì?", "What is “Popcorn Brain”?")}</h2>
            </header>
            <div className="pj-problem-grid">
              <div className="pj-problem-text" data-reveal="">
                <p className="pj-lead">
                  {tr(
                    "Popcorn Brain (não bỏng ngô) là cách gọi hiện tượng tâm trí liên tục “nhảy” giữa các kích thích số như thông báo, video ngắn, mạng xã hội, khiến khó tập trung vào những việc chậm và sâu như đọc sách hay giải bài.",
                    "Popcorn Brain describes a mind that keeps “popping” between digital stimuli such as notifications, short videos and social media, making slow, deep work like reading or problem-solving harder.",
                  )}
                </p>
                <p className="pj-note">
                  <ShieldCheck size={15} aria-hidden="true" />
                  {tr(
                    "Trong dự án, Popcorn Brain là một khái niệm hành vi để nghiên cứu, không phải chẩn đoán y khoa. Ứng dụng không xếp loại hay gắn nhãn học sinh.",
                    "In this project Popcorn Brain is a behavioural research concept, not a medical diagnosis. The app does not grade or label students.",
                  )}
                </p>
              </div>
              <div className="pj-goals-block" data-reveal="" style={delay(1)}>
                <h3 className="pj-label">{tr("Mục tiêu", "Objectives")}</h3>
                <ol className="pj-goals">
                  <li>{tr("Tìm hiểu hiện tượng Popcorn Brain ở học sinh THCS.", "Study the Popcorn Brain phenomenon in lower-secondary students.")}</li>
                  <li>
                    {tr(
                      "Xây dựng mô hình can thiệp có ứng dụng AI nhằm cải thiện khả năng tập trung trong học tập.",
                      "Build an AI-assisted intervention model to improve concentration in learning.",
                    )}
                  </li>
                </ol>
              </div>
            </div>
            <div className="pj-baseline">
              <h3 className="pj-label" data-reveal="">
                {tr("Khảo sát đầu vào · 1.338 học sinh · tháng 9/2026", "Baseline survey · 1,338 students · September 2026")}
              </h3>
              <dl className="pj-baseline-figures reveal-stagger" data-reveal="">
                <div style={delay(0)}>
                  <dt>{tr("chưa hiểu rõ hiện tượng Popcorn Brain", "did not clearly understand Popcorn Brain")}</dt>
                  <dd>
                    <CountUp value={70.9} digits={1} suffix="%" />
                  </dd>
                </div>
                <div style={delay(1)}>
                  <dt>{tr("giải trí trên thiết bị số từ 2 giờ mỗi ngày trở lên", "spent 2 hours or more a day on screen entertainment")}</dt>
                  <dd>
                    <CountUp value={13.5} digits={1} suffix="%" />
                  </dd>
                </div>
                <div style={delay(2)}>
                  <dt>{tr("tự đánh giá khả năng tập trung tốt hoặc rất tốt", "rated their focus good or very good")}</dt>
                  <dd>
                    <CountUp value={39.5} digits={1} suffix="%" />
                  </dd>
                </div>
                <div style={delay(3)}>
                  <dt>
                    {tr(
                      "tương quan giữa thời gian xem video ngắn và khả năng tập trung trong học tập (p < 0,001)",
                      "correlation between time on short videos and focus in learning (p < 0.001)",
                    )}
                  </dt>
                  <dd className="pj-r">{tr("r = −0,46", "r = −0.46")}</dd>
                </div>
              </dl>
            </div>
          </section>

          <section id="thiet-ke" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-design">
            <header className="pj-chapter-head" data-reveal="">
              <span className="pj-kicker">{tr("CÁCH NGHIÊN CỨU", "HOW WE STUDIED IT")}</span>
              <h2 id="pj-design">{tr("Nghiên cứu được tiến hành thế nào?", "How was the study done?")}</h2>
            </header>
            <dl className="pj-facts" data-reveal="">
              {DESIGN.map((d) => (
                <div key={d.term[0]}>
                  <dt>{pair(d.term)}</dt>
                  <dd>{pair(d.detail)}</dd>
                </div>
              ))}
            </dl>
            <h3 className="pj-subhead" data-reveal="">
              {tr("Năm bước, từ tháng 9 đến tháng 11/2026", "Five steps, September to November 2026")}
            </h3>
            <ol className="pj-timeline reveal-stagger" data-reveal="">
              {STUDY_STEPS.map((s, i) => (
                <li key={s.dates[0]} className={i === 2 ? "is-main" : undefined} style={delay(i)}>
                  <span className="pj-date">
                    {tr("Bước", "Step")} {i + 1} · {pair(s.dates)}
                  </span>
                  <h4>{pair(s.title)}</h4>
                  <p>{pair(s.text)}</p>
                </li>
              ))}
            </ol>
            <p className="pj-note" data-reveal="">
              <ClipboardList size={15} aria-hidden="true" />
              <span>
                {tr(
                  "Ứng dụng làm theo cùng nguyên tắc: tham gia là tự nguyện và cần Phiếu IVd của cha mẹ, mỗi em có một mã ẩn danh, dữ liệu chỉ lưu trên thiết bị. Phiếu khảo sát 4 câu trước và sau tác động, kèm điểm bài kiểm tra nhận thức, nằm ở trang Nghiên cứu.",
                  "The app follows the same rules: taking part is voluntary and needs the parent's Phiếu IVd, each student gets an anonymous code, and data stays on the device. The four-question before/after survey, with the awareness test score, is on the Research page.",
                )}{" "}
                <Link className="inline-link" to="/nghien-cuu#khao-sat">
                  {tr("Mở phiếu khảo sát", "Open the survey")}
                </Link>
              </span>
            </p>
          </section>

          <section id="giai-phap" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-solutions">
            <header className="pj-chapter-head" data-reveal="">
              <span className="pj-kicker">{tr("BỐN GIẢI PHÁP", "FOUR SOLUTIONS")}</span>
              <h2 id="pj-solutions">{tr("Bốn cách giúp học sinh tập trung hơn", "Four ways to help students focus")}</h2>
              <p className="pj-lead">
                {tr(
                  "Mỗi giải pháp kèm kết quả nhóm đã ghi trong báo cáo (không phải dữ liệu thu từ website) và nơi thực hành ngay trong ứng dụng.",
                  "Each solution shows the result the team recorded in its report (not data collected by this website) and where to practise it in the app.",
                )}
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
                        <span className="pj-solution-kicker">
                          <Icon size={14} aria-hidden="true" /> {tr(`Giải pháp ${s.no}`, `Solution ${s.no}`)}
                        </span>
                        {s.title}
                      </h3>
                      <p>{s.about}</p>
                      <p className="pj-in-app">{s.inApp}</p>
                      <Link className="pj-solution-link" to={s.to} aria-describedby={`pj-solution-${s.no}`}>
                        {s.action} <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                    <div className="pj-results">
                      <strong>{tr("Kết quả theo báo cáo", "Results in the report")}</strong>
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
                            alt={tr("Lễ phát động chiến dịch Popcorn Brain Reset trên sân trường THCS Đồng Giao", "The Popcorn Brain Reset launch assembly in the Dong Giao Secondary schoolyard")}
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                        <figcaption>{tr(library.titleVi, library.titleEn)}</figcaption>
                      </figure>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          <section id="ket-qua" tabIndex={-1} className="pj-chapter pj-findings" aria-labelledby="pj-findings">
            <header className="pj-chapter-head" data-reveal="">
              <span className="pj-kicker">{tr("KẾT QUẢ", "RESULTS")}</span>
              <h2 id="pj-findings">{tr("Theo báo cáo nghiên cứu của nhóm", "From the research team's report")}</h2>
            </header>
            <div className="pj-figures" ref={figures} data-reveal="">
              <span className="pj-figures-light" data-light="" aria-hidden="true" />
              <div className="pj-figure">
                <strong>{REPORTED.weeks}</strong>
                <span>{tr("tuần can thiệp kết hợp", "weeks of combined intervention")}</span>
              </div>
              <div className="pj-figure">
                <strong>
                  <CountUp value={REPORTED.students} />
                </strong>
                <span>{tr("học sinh được theo dõi", "students monitored")}</span>
              </div>
              <div className="pj-figure wide">
                <strong>
                  {fmt(REPORTED.before, 2)} <ArrowRight size={22} aria-hidden="true" />
                  <span className="pj-sr">{tr("lên", "to")}</span>{" "}
                  <CountUp value={REPORTED.after} from={REPORTED.before} digits={2} />
                </strong>
                <span>
                  {tr("chỉ số trung bình (thang 1–5)", "average index (1–5 scale)")} · {fmt(REPORTED.after, 2)} − {fmt(REPORTED.before, 2)} ={" "}
                  {fmt(change, 2)}
                </span>
                <Dumbbell before={REPORTED.before} after={REPORTED.after} scale />
              </div>
            </div>
            <div className="pj-tables">
              <div className="pj-table-block" data-reveal="">
                {/* Titles sit outside the scrolling area so they wrap on a phone instead of being cut off. */}
                <h3 id="pj-survey-caption" className="pj-caption">
                  {tr(
                    "Khảo sát và kiểm tra nhận thức trước, sau tác động (N = 1.338 trước; N = 1.332 sau)",
                    "Survey and awareness test before and after (N = 1,338 before; N = 1,332 after)",
                  )}
                </h3>
                <div className="pj-table-wrap" role="region" aria-labelledby="pj-survey-caption" tabIndex={0}>
                  <table className="pj-table pj-compare" aria-labelledby="pj-survey-caption">
                    <thead>
                      <tr>
                        <th scope="col">{tr("Chỉ số", "Indicator")}</th>
                        <th scope="col">{tr("Trước", "Before")}</th>
                        <th scope="col">{tr("Sau", "After")}</th>
                        <th scope="col">{tr("Kiểm định", "Test")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th scope="row">{tr("Điểm bài kiểm tra nhận thức (M ± SD, thang 10)", "Awareness test score (M ± SD, out of 10)")}</th>
                        <td>{msd([4.62, 1.4])}</td>
                        <td className="pj-after">{msd([8.72, 1.18])}</td>
                        <td>t = {fmt(80.2, 1)}; p &lt; {fmt(0.001, 3)}</td>
                      </tr>
                      <tr>
                        <th scope="row">{tr("Học sinh đạt từ 7 điểm trở lên", "Students scoring 7 or more")}</th>
                        <td>{tr("không nêu", "not stated")}</td>
                        <td className="pj-after">{pct(88.44, 2)}</td>
                        <td>—</td>
                      </tr>
                      <tr>
                        <th scope="row">{tr("Giải trí trên thiết bị số dưới 1 giờ/ngày", "Screen entertainment under 1 h a day")}</th>
                        <td>{pct(46.8, 1)}</td>
                        <td className="pj-after">{pct(59.83, 2)}</td>
                        <td rowSpan={2}>χ² = {fmt(68.4, 1)}; p &lt; {fmt(0.001, 3)}</td>
                      </tr>
                      <tr>
                        <th scope="row">{tr("Giải trí trên thiết bị số từ 2 giờ/ngày trở lên", "Screen entertainment 2 h a day or more")}</th>
                        <td>{pct(13.5, 1)}</td>
                        <td className="pj-after">{pct(5.03, 2)}</td>
                      </tr>
                      <tr>
                        <th scope="row">{tr("Tự đánh giá tập trung tốt và rất tốt", "Rate their focus good or very good")}</th>
                        <td>{pct(39.5, 1)}</td>
                        <td className="pj-after">{pct(67.5, 1)}</td>
                        <td>χ² = {fmt(214.6, 1)}; p &lt; {fmt(0.001, 3)}</td>
                      </tr>
                      <tr>
                        <th scope="row">{tr("Thường xuyên chủ động thực hiện biện pháp phòng tránh", "Regularly take steps against Popcorn Brain")}</th>
                        <td>{pct(29.7, 1)}</td>
                        <td className="pj-after">{pct(48.8, 1)}</td>
                        <td>—</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="pj-table-block" data-reveal="" style={delay(1)}>
                <h3 id="pj-index-caption" className="pj-caption">
                  {tr(
                    "Bộ chỉ số Popcorn Brain, n = 360 (Bảng 1, thang 1–5, M ± SD)",
                    "Popcorn Brain index, n = 360 (Table 1, 1–5 scale, M ± SD)",
                  )}
                </h3>
                <div className="pj-table-wrap" role="region" aria-labelledby="pj-index-caption" tabIndex={0}>
                  <table className="pj-table pj-compare pj-index" aria-labelledby="pj-index-caption">
                    <thead>
                      <tr>
                        <th scope="col">{tr("Tiêu chí", "Criterion")}</th>
                        <th scope="col">
                          <span className="pj-key pj-key-before" aria-hidden="true" />
                          {tr("Trước", "Before")}
                        </th>
                        <th scope="col">
                          <span className="pj-key pj-key-after" aria-hidden="true" />
                          {tr("Sau", "After")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {INDEX_TABLE.map((row) => (
                        <tr key={row.name[0]}>
                          <th scope="row">
                            {pair(row.name)}
                            <Dumbbell before={row.before[0]} after={row.after[0]} />
                          </th>
                          <td>{msd(row.before)}</td>
                          <td className="pj-after">{msd(row.after)}</td>
                        </tr>
                      ))}
                      <tr className="pj-total">
                        <th scope="row">{tr("Điểm trung bình chung", "Overall mean")}</th>
                        <td>{msd([REPORTED.before, INDEX_SD.before])}</td>
                        <td className="pj-after">{msd([REPORTED.after, INDEX_SD.after])}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="pj-table-note">
                  {tr(
                    `T-test ghép cặp: p < ${fmt(0.001, 3)} ở cả 5 tiêu chí; điểm chung t = ${fmt(INDEX_SD.t, 1)}.`,
                    `Paired t-test: p < ${fmt(0.001, 3)} for all 5 criteria; overall t = ${fmt(INDEX_SD.t, 1)}.`,
                  )}
                </p>
              </div>
            </div>
            <ul className="pj-caveats" data-reveal="">
              <li>
                <Scale size={15} aria-hidden="true" />
                {tr(
                  "Đây là kết quả của một can thiệp kết hợp nhiều hoạt động trong 7 tuần. Mức thay đổi này không thể quy riêng cho Focus Buddy.",
                  "These results come from a 7-week intervention combining several activities. The change cannot be attributed to Focus Buddy alone.",
                )}
              </li>
              <li>
                <Database size={15} aria-hidden="true" />
                {tr(
                  "Đây không phải dữ liệu thu từ website. Dữ liệu mới trên website nằm riêng trên thiết bị của từng học sinh và không được gộp vào các con số này.",
                  "This is not data collected by the website. New website data stays on each student's device and is not merged into these figures.",
                )}
              </li>
              <li>
                <TriangleAlert size={15} aria-hidden="true" />
                {tr(
                  "Báo cáo tự nêu hạn chế: thiết kế một nhóm, chưa có nhóm đối chứng độc lập; chưa phân tích theo khối lớp hay giới tính; dữ liệu tự báo cáo có thể bị thiên lệch theo mong muốn xã hội; 7 tuần chưa đủ để biết kết quả có bền qua nhiều học kỳ.",
                  "Limitations the report states: a one-group design without an independent control group; no breakdown by grade or gender; self-reported data may carry social-desirability bias; 7 weeks is too short to know whether the results last across terms.",
                )}
              </li>
              <li>
                <BookOpenCheck size={15} aria-hidden="true" />
                {tr("Phương pháp, cách chọn mẫu và cách đo chi tiết: xem báo cáo nghiên cứu của nhóm.", "Methods, sampling and measurement details: see the team's research report.")}
              </li>
            </ul>
          </section>

          <section id="giai-doan" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-stages">
            <header className="pj-chapter-head" data-reveal="">
              <span className="pj-kicker">{tr("CÁCH LÀM", "HOW IT WORKS")}</span>
              <h2 id="pj-stages">{tr("Năm giai đoạn của 20 phút tập trung vàng", "The five stages of the Golden 20")}</h2>
            </header>
            <div className="pj-split">
              <div>
                <ol className="pj-stages">
                  {STAGES.map((s) => (
                    <li key={s.no} data-reveal="">
                      <span className="pj-stage-no">{s.no}</span>
                      <div>
                        <h3>{tr(s.title[0], s.title[1])}</h3>
                        <p>{tr(s.text[0], s.text[1])}</p>
                        <span className="pj-data-tag">{tr(s.data[0], s.data[1])}</span>{" "}
                        <Link className="inline-link" to={s.to}>
                          {tr("Mở", "Open")}
                        </Link>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <figure className="pj-poster pj-poster-photo" data-reveal="" style={delay(2)}>
                <div className="pj-photo-frame">
                  <img
                    {...campaignImgProps(routine.file, "(max-width: 640px) 80vw, 360px")}
                    alt={tr(
                      "Một học sinh viết vào vở, điện thoại úp trong khay gỗ, đồng hồ đặt trên bàn",
                      "A student writing in a notebook, with the phone face-down in a wooden tray and a clock on the desk",
                    )}
                    loading="lazy"
                    decoding="async"
                    style={{ "--campaign-focus": routine.focus } as CSSProperties}
                  />
                </div>
                <figcaption>
                  {tr(routine.captionVi, routine.captionEn)}{" "}
                  <CampaignPosterLink assetId="poster-20min-golden" />
                </figcaption>
              </figure>
            </div>
          </section>

          <section id="rieng-tu" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-ethics">
            <header className="pj-chapter-head" data-reveal="">
              <span className="pj-kicker">{tr("AN TOÀN VÀ RIÊNG TƯ", "SAFETY AND PRIVACY")}</span>
              <h2 id="pj-ethics">{tr("Quyền riêng tư, ứng dụng và hạn chế", "Privacy, uses and limitations")}</h2>
            </header>
            <div className="pj-cols">
              <div data-reveal="" style={delay(0)}>
                <h3>
                  <ShieldCheck size={17} aria-hidden="true" /> {tr("Bảo vệ quyền riêng tư", "Privacy protections")}
                </h3>
                <ul>
                  <li>{tr("Tham gia tự nguyện, có hộp đồng ý; rút lui và xóa toàn bộ bất cứ lúc nào.", "Voluntary, with an explicit consent box; withdraw and delete everything any time.")}</li>
                  <li>{tr("Chỉ tham gia khi cha mẹ hoặc người giám hộ đã ký Phiếu đồng ý (Phiếu IVd), như báo cáo yêu cầu.", "Students join only once a parent or guardian has signed the consent form (Phiếu IVd), as the report requires.")}</li>
                  <li>{tr("Mã tham gia ngẫu nhiên (FB-XXXXXX) thay cho tên thật.", "A random participant code (FB-XXXXXX) replaces the real name.")}</li>
                  <li>{tr("Số điện thoại, email trong ghi chú được ẩn khi xuất tệp và khi gửi cho AI.", "Phone numbers and emails in notes are hidden in exports and AI requests.")}</li>
                  <li>{tr("Mỗi bản ghi lưu phiên bản công cụ để phân biệt kết quả giữa các phiên bản.", "Each record stores the tool version so results from different versions stay distinguishable.")}</li>
                </ul>
              </div>
              <div data-reveal="" style={delay(1)}>
                <h3>
                  <GraduationCap size={17} aria-hidden="true" /> {tr("Ứng dụng trong giáo dục", "Educational uses")}
                </h3>
                <ul>
                  <li>{tr("Một phiên 20 phút tập trung vàng trong giờ học hoặc giờ tự học.", "A Golden 20 session during class or self-study time.")}</li>
                  <li>{tr("Học sinh tự nhìn lại thói quen số qua Nhật ký Dấu chân số.", "Students reflect on digital habits with the Digital Footprint journal.")}</li>
                  <li>{tr("Thầy cô nhận tệp ẩn danh để tổng hợp theo lớp.", "Teachers receive anonymous files to summarise by class.")}</li>
                </ul>
              </div>
              <div data-reveal="" style={delay(2)}>
                <h3>
                  <TriangleAlert size={17} aria-hidden="true" /> {tr("Hạn chế", "Limitations")}
                </h3>
                <ul>
                  <li>{tr("Chỉ số, số lần xao nhãng và mức hoàn thành là tự báo cáo, có thể thiên lệch.", "The index, distraction counts and completion are self-reported and may be biased.")}</li>
                  <li>{tr("Đồng hồ đo thời gian, không đo được sự chú ý; ứng dụng không kiểm tra được chế độ Không làm phiền.", "The timer measures time, not attention; the app cannot verify Do Not Disturb.")}</li>
                  <li>{tr("Dữ liệu trên website không có nhóm đối chứng, nên không chứng minh được hiệu quả.", "Website data has no control group, so it cannot prove effectiveness.")}</li>
                  <li>{tr("Nhiệm vụ do ứng dụng soạn và mức độ khó chưa được nhóm nghiên cứu kiểm định.", "App-written tasks and their difficulty levels are not yet validated by the research team.")}</li>
                  <li>{tr("Góp ý của AI có thể sai; dữ liệu trình duyệt có thể mất nếu xóa bộ nhớ.", "AI comments can be wrong; browser data can be lost if storage is cleared.")}</li>
                </ul>
              </div>
            </div>
          </section>

          <details className="pj-tech" id="ky-thuat" tabIndex={-1}>
            <summary>
              {tr("Thông tin kỹ thuật: bản mô phỏng, thuật toán, dữ liệu và phiên bản", "Technical details: simulation, algorithm, data and versions")}
            </summary>
          <section className="pj-chapter" id="pj-demo" tabIndex={-1} aria-labelledby="pj-demo-title">
            <header className="pj-chapter-head" data-reveal="">
              <span className="pj-kicker">{tr("TRẢI NGHIỆM NGHIÊN CỨU", "TRY THE RESEARCH")}</span>
              <h2 id="pj-demo-title">{tr("Bộ chọn nhiệm vụ hoạt động thế nào?", "How does the task selector work?")}</h2>
              <p className="pj-lead">
                {tr(
                  "Chọn một hồ sơ mô phỏng hoặc kéo các thanh trượt. Kết quả do chính bộ quy tắc của ứng dụng tính ra, kèm từng điểm cộng trừ.",
                  "Pick a simulated profile or move the sliders. The result comes from the app's real rules, with every point shown.",
                )}
              </p>
            </header>
            <div className="pj-lab" data-reveal="">
              <SelectionDemo />
            </div>
          </section>

          <section id="thuat-toan" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-algo">
            <header className="pj-chapter-head" data-reveal="">
              <span className="pj-kicker">{tr("THUẬT TOÁN GIẢI THÍCH ĐƯỢC", "EXPLAINABLE ALGORITHM")}</span>
              <h2 id="pj-algo">{tr("Quy tắc chấm điểm nhiệm vụ", "Task scoring rules")}</h2>
            </header>
            <div className="pj-two">
              <div className="pj-table-wrap" role="region" aria-label={tr("Bảng điểm quy tắc", "Rule points table")} tabIndex={0} data-reveal="">
                <table className="pj-table">
                  <caption className="pj-sr">{tr("Điểm của từng quy tắc", "Points per rule")}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{tr("Quy tắc", "Rule")}</th>
                      <th scope="col">{tr("Điểm", "Points")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>{tr("Rèn tiêu chí em tự chấm thấp nhất", "Trains the lowest self-rated criterion")}</td><td>+{WEIGHTS.weakest}</td></tr>
                    <tr><td>{tr("Rèn tiêu chí thấp thứ hai", "Trains the second-lowest criterion")}</td><td>+{WEIGHTS.secondWeakest}</td></tr>
                    <tr><td>{tr("Khớp tín hiệu từ Nhật ký Dấu chân số 7 ngày (đã đồng ý)", "Matches a signal from the approved 7-day Digital Footprint journal")}</td><td>+{WEIGHTS.journalSignal}</td></tr>
                    <tr><td>{tr("Độ khó đúng mức hôm nay", "Difficulty matches today's level")}</td><td>+{WEIGHTS.levelMatch}</td></tr>
                    <tr><td>{tr("Độ khó chênh 2 bậc", "Difficulty two levels away")}</td><td>{WEIGHTS.levelFar}</td></tr>
                    <tr><td>{tr("Đã làm trong 3 phiên gần nhất", "Done in the last 3 sessions")}</td><td>{WEIGHTS.repeatTask}</td></tr>
                    <tr><td>{tr("Cùng dạng với phiên trước", "Same type as last session")}</td><td>{WEIGHTS.repeatType}</td></tr>
                    <tr><td>{tr("Thuộc bộ câu hỏi của nhóm nghiên cứu", "From the research team's question set")}</td><td>+{WEIGHTS.reviewed}</td></tr>
                  </tbody>
                </table>
              </div>
              <ul className="pj-points-list" data-reveal="" style={delay(1)}>
                <li>{tr("Độ khó hôm nay: năng lượng Thấp/Vừa/Cao → 1/2/3; phiên trước chưa xong → giảm 1 bậc; hai phiên gần nhất hoàn thành tốt (tự chấm ≥ 4) → tăng 1 bậc.", "Today's level: energy Low/Medium/High → 1/2/3; last session unfinished → one level easier; last two sessions done well (rating ≥ 4) → one level harder.")}</li>
                <li>{tr("Nếu học sinh đã đồng ý ghi Nhật ký Dấu chân số 7 ngày, các tín hiệu như thời lượng giải trí cao, lượt học có sao nhãng hoặc nhiệm vụ chưa hoàn thành sẽ cộng +1.5 cho nhiệm vụ rèn tiêu chí tương ứng.", "When a student consents to the 7-day Digital Footprint journal, logged signals such as high entertainment share, distracted study logs or unfinished tasks add +1.5 to tasks training that criterion.")}</li>
                <li>{tr("Chỉ xét nhiệm vụ phù hợp lớp của em. Điểm bằng nhau thì giữ thứ tự trong ngân hàng nhiệm vụ.", "Only tasks for the student's grade count. Ties keep task-bank order.")}</li>
                <li>
                  {tr(
                    `AI (${CHAT_MODEL}) chỉ được chọn trong 6 nhiệm vụ điểm cao nhất và phải trả lời đúng định dạng JSON. Sai định dạng, lỗi mạng hoặc quá ${AI_TIMEOUT_MS / 1000} giây thì dùng lại kết quả theo quy tắc.`,
                    `The AI (${CHAT_MODEL}) may only choose among the top 6 tasks and must reply in valid JSON. Invalid replies, network errors or more than ${AI_TIMEOUT_MS / 1000} seconds fall back to the rules.`,
                  )}
                </li>
                <li>
                  {tr(
                    `Ngân hàng có ${TASK_BANK.length} nhiệm vụ: ${teamTasks} thử thách tình huống của nhóm nghiên cứu đã duyệt và ${appTasks} nhiệm vụ luyện tập bổ trợ (đọc hiểu, quan sát, trí nhớ, tư duy) tách riêng, đang chờ nhóm duyệt.`,
                    `The bank has ${TASK_BANK.length} tasks: ${teamTasks} approved research-team scenarios and ${appTasks} supplementary reading, observation, memory and reasoning practice tasks shown separately while awaiting review.`,
                  )}
                </li>
              </ul>
            </div>
          </section>

          <section id="du-lieu" tabIndex={-1} className="pj-chapter" aria-labelledby="pj-arch">
            <header className="pj-chapter-head" data-reveal="">
              <span className="pj-kicker">{tr("KIẾN TRÚC KỸ THUẬT", "TECHNICAL ARCHITECTURE")}</span>
              <h2 id="pj-arch">{tr("Dữ liệu đi đâu?", "Where does the data go?")}</h2>
            </header>
            <ol className="pj-arch reveal-stagger" data-reveal="">
              <li style={delay(0)}>
                <MonitorSmartphone size={20} aria-hidden="true" />
                <h3>{tr("Thiết bị của học sinh", "Student's device")}</h3>
                <ul>
                  <li>{tr("React + Vite, chạy cả khi ngoại tuyến", "React + Vite, works offline")}</li>
                  <li>{tr("Tiến độ học tập lưu trên trình duyệt", "Study progress stored in the browser")}</li>
                  <li>{tr("Hồ sơ nghiên cứu: chỉ khi đồng ý, chỉ trên máy", "Research record: only with consent, only on the device")}</li>
                  <li>{tr("Bộ chọn nhiệm vụ theo quy tắc (ngoại tuyến)", "Rule-based task selector (offline)")}</li>
                </ul>
              </li>
              <li style={delay(1)}>
                <Server size={20} aria-hidden="true" />
                <h3>Supabase</h3>
                <ul>
                  <li>{tr("Phiên khách ẩn danh, không cần email", "Anonymous guest sessions, no email needed")}</li>
                  <li>{tr("Edge Function chat: xác thực, giới hạn lượt mỗi giờ, nguyên tắc an toàn", "Chat Edge Function: auth, hourly limits, safety rules")}</li>
                  <li>{tr("Edge Function moderate: kiểm duyệt phòng thảo luận", "Moderate Edge Function: discussion moderation")}</li>
                </ul>
              </li>
              <li style={delay(2)}>
                <Bot size={20} aria-hidden="true" />
                <h3>Groq</h3>
                <ul>
                  <li>{CHAT_MODEL}</li>
                  <li>{tr("Khóa API chỉ nằm trên máy chủ", "API key stays on the server")}</li>
                  <li>{tr("Chỉ nhận dữ liệu tối thiểu, không có mã tham gia", "Receives minimal data, never the participant code")}</li>
                </ul>
              </li>
            </ol>
            <p className="pj-note" data-reveal="">
              <Lock size={15} aria-hidden="true" />
              {tr(
                "Dữ liệu nghiên cứu không đi qua máy chủ. Nó chỉ rời thiết bị khi học sinh tự xuất tệp CSV/JSON và gửi cho thầy cô phụ trách.",
                "Research data never passes through the server. It leaves the device only when a student exports a CSV/JSON file and gives it to the supervising teacher.",
              )}
            </p>
          </section>

          <section id="phien-ban" tabIndex={-1} className="pj-chapter pj-transparency" aria-labelledby="pj-versions">
            <header className="pj-chapter-head" data-reveal="">
              <span className="pj-kicker">{tr("PHỤ LỤC KỸ THUẬT", "TECHNICAL APPENDIX")}</span>
              <h2 id="pj-versions">{tr("Phiên bản và minh bạch", "Versions and transparency")}</h2>
            </header>
            <dl className="pj-versions" data-reveal="">
              <div><dt>{tr("Can thiệp", "Intervention")}</dt><dd><code>{INTERVENTION_VERSION}</code></dd></div>
              <div><dt>{tr("Bộ chỉ số", "Index")}</dt><dd><code>{INSTRUMENT_VERSION}</code></dd></div>
              <div><dt>{tr("Nhật ký", "Journal")}</dt><dd><code>{JOURNAL_VERSION}</code></dd></div>
              <div><dt>{tr("Mô hình AI", "AI model")}</dt><dd><code>{CHAT_MODEL}</code></dd></div>
            </dl>
            <p data-reveal="">
              {tr(
                "Bộ chỉ số Popcorn Brain, Nhật ký Dấu chân số, bộ câu hỏi thử thách và quy trình 5 giai đoạn do nhóm nghiên cứu xây dựng. Mã nguồn ứng dụng, bộ quy tắc chọn nhiệm vụ và các nhiệm vụ đang chờ duyệt được phát triển với sự hỗ trợ của trợ lý lập trình AI (Claude Code) và cần nhóm kiểm tra lại.",
                "The Popcorn Brain index, the Digital Footprint journal, the challenge questions and the five-stage procedure were created by the research team. The app code, the task-selection rules and the tasks awaiting review were developed with an AI coding assistant (Claude Code) and need checking by the team.",
              )}
            </p>
          </section>
          </details>
        </div>
      </div>
    </div>
  );
}
