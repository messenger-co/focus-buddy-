import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpenCheck,
  Bot,
  Database,
  FlaskConical,
  GraduationCap,
  Lock,
  MonitorSmartphone,
  Scale,
  Server,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { CHAT_MODEL } from "../chat";
import { campaignUrl } from "../foundation/campaignMedia";
import { locale, tr } from "../foundation/language";
import { AI_TIMEOUT_MS } from "../golden/aiCoach";
import { WEIGHTS } from "../golden/select";
import { TASK_BANK } from "../golden/taskBank";
import { INSTRUMENT_VERSION, INTERVENTION_VERSION, JOURNAL_VERSION } from "../research/store";
import SelectionDemo from "./SelectionDemo";
import "./project.css";

/** Figures stated in the research team's report (historical, not app data). */
export const REPORTED = { weeks: 7, students: 360, before: 2.63, after: 3.86 } as const;
const fmt = (n: number, digits: number) =>
  n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });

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

export default function ProjectPage() {
  const change = REPORTED.after - REPORTED.before;
  const appTasks = TASK_BANK.filter((t) => !t.reviewed).length;
  const teamTasks = TASK_BANK.length - appTasks;
  return (
    <div className="pj-page">
      <header className="pj-hero">
        <div className="pj-hero-media">
          <img
            src={campaignUrl("students-library-reading.jpg")}
            alt={tr("Học sinh THCS Đồng Giao đọc sách trong thư viện", "Dong Giao students reading in the school library")}
          />
        </div>
        <div className="pj-hero-copy">
          <span className="pj-kicker">
            {tr("CUỘC THI KHOA HỌC KỸ THUẬT CẤP TỈNH · KHOA HỌC XÃ HỘI VÀ HÀNH VI", "PROVINCIAL SCIENCE AND ENGINEERING FAIR · SOCIAL AND BEHAVIOURAL SCIENCES")}
          </span>
          <h1>
            {tr(
              "Nghiên cứu hiện tượng Popcorn Brain ở học sinh THCS và xây dựng mô hình can thiệp có ứng dụng trí tuệ nhân tạo (AI) nhằm cải thiện khả năng tập trung trong học tập",
              "Studying the Popcorn Brain phenomenon in lower-secondary students and building an AI-assisted intervention model to improve concentration in learning",
            )}
          </h1>
          <p>
            {tr(
              "Focus Buddy là công cụ can thiệp số hỗ trợ nghiên cứu này. Tính năng chính: 20 phút tập trung vàng.",
              "Focus Buddy is the digital intervention tool supporting this research. Flagship feature: the Golden 20-minute focus.",
            )}
          </p>
          <div className="button-row">
            <Link className="button primary" to="/tap-trung-vang">
              <Sparkles size={16} /> {tr("Thử 20 phút tập trung vàng", "Try the Golden 20")}
            </Link>
            <button
              type="button"
              className="button secondary"
              onClick={() => document.getElementById("pj-demo")?.scrollIntoView({ behavior: "smooth" })}
            >
              <FlaskConical size={16} /> {tr("Xem bản mô phỏng", "See the simulation")}
            </button>
          </div>
        </div>
      </header>

      <section className="pj-section pj-problem" aria-labelledby="pj-problem">
        <div>
          <span className="pj-kicker">{tr("VẤN ĐỀ", "THE PROBLEM")}</span>
          <h2 id="pj-problem">{tr("“Não bỏng ngô” là gì?", "What is “Popcorn Brain”?")}</h2>
          <p>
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
        <div>
          <span className="pj-kicker">{tr("MỤC TIÊU", "OBJECTIVES")}</span>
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
      </section>

      <section className="pj-section pj-findings" aria-labelledby="pj-findings">
        <span className="pj-kicker">{tr("KẾT QUẢ ĐÃ BÁO CÁO · DỮ LIỆU LỊCH SỬ", "REPORTED RESULTS · HISTORICAL DATA")}</span>
        <h2 id="pj-findings">{tr("Theo báo cáo nghiên cứu của nhóm", "From the research team's report")}</h2>
        <div className="pj-figures">
          <div className="pj-figure">
            <strong>{REPORTED.weeks}</strong>
            <span>{tr("tuần can thiệp kết hợp", "weeks of combined intervention")}</span>
          </div>
          <div className="pj-figure">
            <strong>{REPORTED.students}</strong>
            <span>{tr("học sinh được theo dõi", "students monitored")}</span>
          </div>
          <div className="pj-figure wide">
            <strong>
              {fmt(REPORTED.before, 2)} <ArrowRight size={22} aria-hidden="true" />
              <span className="pj-sr">{tr("lên", "to")}</span> {fmt(REPORTED.after, 2)}
            </strong>
            <span>
              {tr("chỉ số trung bình (thang 1–5)", "average index (1–5 scale)")} · {fmt(REPORTED.after, 2)} − {fmt(REPORTED.before, 2)} ={" "}
              {fmt(change, 2)}
            </span>
          </div>
        </div>
        <ul className="pj-caveats">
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
            <BookOpenCheck size={15} aria-hidden="true" />
            {tr("Phương pháp, cách chọn mẫu và cách đo chi tiết: xem báo cáo nghiên cứu của nhóm.", "Methods, sampling and measurement details: see the team's research report.")}
          </li>
        </ul>
      </section>

      <section className="pj-section" aria-labelledby="pj-stages">
        <div className="pj-split">
          <div>
            <span className="pj-kicker">{tr("MÔ HÌNH CAN THIỆP", "INTERVENTION MODEL")}</span>
            <h2 id="pj-stages">{tr("Năm giai đoạn của 20 phút tập trung vàng", "The five stages of the Golden 20")}</h2>
            <ol className="pj-stages">
              {STAGES.map((s) => (
                <li key={s.no}>
                  <span className="pj-stage-no">{s.no}</span>
                  <div>
                    <h3>{tr(s.title[0], s.title[1])}</h3>
                    <p>{tr(s.text[0], s.text[1])}</p>
                    <span className="pj-data-tag">{tr(s.data[0], s.data[1])}</span>{" "}
                    <Link className="inline-link" to={s.to}>{tr("Mở", "Open")}</Link>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <figure className="pj-poster">
            <img src={campaignUrl("poster-20min-golden.jpg")} alt={tr("Áp phích 20 phút tập trung vàng", "Golden 20-minute focus poster")} loading="lazy" />
            <figcaption>{tr("Áp phích chiến dịch của nhóm nghiên cứu", "The research team's campaign poster")}</figcaption>
          </figure>
        </div>
      </section>

      <section className="pj-section" id="pj-demo" aria-labelledby="pj-demo-title">
        <span className="pj-kicker">{tr("TRẢI NGHIỆM NGHIÊN CỨU", "TRY THE RESEARCH")}</span>
        <h2 id="pj-demo-title">{tr("Bộ chọn nhiệm vụ hoạt động thế nào?", "How does the task selector work?")}</h2>
        <p className="pj-lead">
          {tr(
            "Chọn một hồ sơ mô phỏng hoặc kéo các thanh trượt. Kết quả do chính bộ quy tắc của ứng dụng tính ra, kèm từng điểm cộng trừ.",
            "Pick a simulated profile or move the sliders. The result comes from the app's real rules, with every point shown.",
          )}
        </p>
        <SelectionDemo />
      </section>

      <section className="pj-section" aria-labelledby="pj-algo">
        <span className="pj-kicker">{tr("THUẬT TOÁN GIẢI THÍCH ĐƯỢC", "EXPLAINABLE ALGORITHM")}</span>
        <h2 id="pj-algo">{tr("Quy tắc chấm điểm nhiệm vụ", "Task scoring rules")}</h2>
        <div className="pj-two">
          <div className="pj-table-wrap" role="region" aria-label={tr("Bảng điểm quy tắc", "Rule points table")} tabIndex={0}>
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
          <ul className="pj-points-list">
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

      <section className="pj-section" aria-labelledby="pj-arch">
        <span className="pj-kicker">{tr("KIẾN TRÚC KỸ THUẬT", "TECHNICAL ARCHITECTURE")}</span>
        <h2 id="pj-arch">{tr("Dữ liệu đi đâu?", "Where does the data go?")}</h2>
        <ol className="pj-arch">
          <li>
            <MonitorSmartphone size={20} aria-hidden="true" />
            <h3>{tr("Thiết bị của học sinh", "Student's device")}</h3>
            <ul>
              <li>{tr("React + Vite, chạy cả khi ngoại tuyến", "React + Vite, works offline")}</li>
              <li>{tr("Tiến độ học tập lưu trên trình duyệt", "Study progress stored in the browser")}</li>
              <li>{tr("Hồ sơ nghiên cứu: chỉ khi đồng ý, chỉ trên máy", "Research record: only with consent, only on the device")}</li>
              <li>{tr("Bộ chọn nhiệm vụ theo quy tắc (ngoại tuyến)", "Rule-based task selector (offline)")}</li>
            </ul>
          </li>
          <li>
            <Server size={20} aria-hidden="true" />
            <h3>Supabase</h3>
            <ul>
              <li>{tr("Phiên khách ẩn danh, không cần email", "Anonymous guest sessions, no email needed")}</li>
              <li>{tr("Edge Function chat: xác thực, giới hạn lượt mỗi giờ, nguyên tắc an toàn", "Chat Edge Function: auth, hourly limits, safety rules")}</li>
              <li>{tr("Edge Function moderate: kiểm duyệt phòng thảo luận", "Moderate Edge Function: discussion moderation")}</li>
            </ul>
          </li>
          <li>
            <Bot size={20} aria-hidden="true" />
            <h3>Groq</h3>
            <ul>
              <li>{CHAT_MODEL}</li>
              <li>{tr("Khóa API chỉ nằm trên máy chủ", "API key stays on the server")}</li>
              <li>{tr("Chỉ nhận dữ liệu tối thiểu, không có mã tham gia", "Receives minimal data, never the participant code")}</li>
            </ul>
          </li>
        </ol>
        <p className="pj-note">
          <Lock size={15} aria-hidden="true" />
          {tr(
            "Dữ liệu nghiên cứu không đi qua máy chủ. Nó chỉ rời thiết bị khi học sinh tự xuất tệp CSV/JSON và gửi cho thầy cô phụ trách.",
            "Research data never passes through the server. It leaves the device only when a student exports a CSV/JSON file and gives it to the supervising teacher.",
          )}
        </p>
      </section>

      <section className="pj-section pj-cols" aria-label={tr("Quyền riêng tư, ứng dụng và hạn chế", "Privacy, uses and limitations")}>
        <div>
          <h2><ShieldCheck size={19} /> {tr("Bảo vệ quyền riêng tư", "Privacy protections")}</h2>
          <ul>
            <li>{tr("Tham gia tự nguyện, có hộp đồng ý; rút lui và xóa toàn bộ bất cứ lúc nào.", "Voluntary, with an explicit consent box; withdraw and delete everything any time.")}</li>
            <li>{tr("Mã tham gia ngẫu nhiên (FB-XXXXXX) thay cho tên thật.", "A random participant code (FB-XXXXXX) replaces the real name.")}</li>
            <li>{tr("Số điện thoại, email trong ghi chú được ẩn khi xuất tệp và khi gửi cho AI.", "Phone numbers and emails in notes are hidden in exports and AI requests.")}</li>
            <li>{tr("Mỗi bản ghi lưu phiên bản công cụ để phân biệt kết quả giữa các phiên bản.", "Each record stores the tool version so results from different versions stay distinguishable.")}</li>
          </ul>
        </div>
        <div>
          <h2><GraduationCap size={19} /> {tr("Ứng dụng trong giáo dục", "Educational uses")}</h2>
          <ul>
            <li>{tr("Một phiên 20 phút tập trung vàng trong giờ học hoặc giờ tự học.", "A Golden 20 session during class or self-study time.")}</li>
            <li>{tr("Học sinh tự nhìn lại thói quen số qua Nhật ký Dấu chân số.", "Students reflect on digital habits with the Digital Footprint journal.")}</li>
            <li>{tr("Thầy cô nhận tệp ẩn danh để tổng hợp theo lớp.", "Teachers receive anonymous files to summarise by class.")}</li>
          </ul>
        </div>
        <div>
          <h2><TriangleAlert size={19} /> {tr("Hạn chế", "Limitations")}</h2>
          <ul>
            <li>{tr("Chỉ số, số lần xao nhãng và mức hoàn thành là tự báo cáo, có thể thiên lệch.", "The index, distraction counts and completion are self-reported and may be biased.")}</li>
            <li>{tr("Đồng hồ đo thời gian, không đo được sự chú ý; ứng dụng không kiểm tra được chế độ Không làm phiền.", "The timer measures time, not attention; the app cannot verify Do Not Disturb.")}</li>
            <li>{tr("Dữ liệu trên website không có nhóm đối chứng, nên không chứng minh được hiệu quả.", "Website data has no control group, so it cannot prove effectiveness.")}</li>
            <li>{tr("Nhiệm vụ do ứng dụng soạn và mức độ khó chưa được nhóm nghiên cứu kiểm định.", "App-written tasks and their difficulty levels are not yet validated by the research team.")}</li>
            <li>{tr("Góp ý của AI có thể sai; dữ liệu trình duyệt có thể mất nếu xóa bộ nhớ.", "AI comments can be wrong; browser data can be lost if storage is cleared.")}</li>
          </ul>
        </div>
      </section>

      <section className="pj-section pj-transparency" aria-labelledby="pj-versions">
        <h2 id="pj-versions">{tr("Phiên bản và minh bạch", "Versions and transparency")}</h2>
        <dl className="pj-versions">
          <div><dt>{tr("Can thiệp", "Intervention")}</dt><dd><code>{INTERVENTION_VERSION}</code></dd></div>
          <div><dt>{tr("Bộ chỉ số", "Index")}</dt><dd><code>{INSTRUMENT_VERSION}</code></dd></div>
          <div><dt>{tr("Nhật ký", "Journal")}</dt><dd><code>{JOURNAL_VERSION}</code></dd></div>
          <div><dt>{tr("Mô hình AI", "AI model")}</dt><dd><code>{CHAT_MODEL}</code></dd></div>
        </dl>
        <p>
          {tr(
            "Bộ chỉ số Popcorn Brain, Nhật ký Dấu chân số, bộ câu hỏi thử thách và quy trình 5 giai đoạn do nhóm nghiên cứu xây dựng. Mã nguồn ứng dụng, bộ quy tắc chọn nhiệm vụ và các nhiệm vụ đang chờ duyệt được phát triển với sự hỗ trợ của trợ lý lập trình AI (Claude Code) và cần nhóm kiểm tra lại.",
            "The Popcorn Brain index, the Digital Footprint journal, the challenge questions and the five-stage procedure were created by the research team. The app code, the task-selection rules and the tasks awaiting review were developed with an AI coding assistant (Claude Code) and need checking by the team.",
          )}
        </p>
      </section>
    </div>
  );
}
