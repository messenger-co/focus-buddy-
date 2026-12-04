import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  Check,
  CheckCircle2,
  ClipboardSignature,
  House,
  MessagesSquare,
  MonitorSmartphone,
  Users,
  X,
} from "lucide-react";
import { locale, tr } from "../foundation/language";
import { campaignImgProps } from "../foundation/campaignMedia";
import { CampaignFigureCard } from "../foundation/CampaignShowcase";
import { useHashTarget } from "../foundation/useHashTarget";
import JoinPrompt from "../research/JoinPrompt";
import {
  PLEDGE_PERIODS,
  SCREEN_TOOLS,
  setFamilyRules,
  setPledge,
  setScreenTools,
  type PledgePeriod,
  type ResearchData,
  type ScreenTool,
} from "../research/store";
import { useResearch } from "../research/useResearch";
import "../research/research.css";
import "../campaign/campaign.css";

type Pair = readonly [string, string];
const pair = (p: Pair) => tr(p[0], p[1]);
const date = (iso: string) => new Date(iso).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
const errorText = (reason: unknown) => (reason instanceof Error ? reason.message : String(reason));

/* Texts of the two forms in the report (Hình 4 and Hình 5), kept word for word. */
export const RULES_NO: Pair[] = [
  ["Không sử dụng điện thoại trong giờ học và khi làm việc cần tập trung.", "No phones during lessons or when you need to concentrate."],
  ["Không vừa ăn vừa xem điện thoại.", "No phone while eating."],
  ["Không lướt mạng xã hội, xem video ngắn quá lâu.", "No long sessions of social media or short videos."],
  ["Không sử dụng thiết bị điện tử trước giờ đi ngủ.", "No electronic devices before bedtime."],
  ["Không truy cập, chia sẻ nội dung độc hại hoặc thông tin cá nhân thiếu an toàn.", "No harmful content, and no unsafe sharing of personal information."],
];
export const RULES_YES: Pair[] = [
  ["Có thời gian biểu sử dụng thiết bị số hợp lí.", "A sensible timetable for digital devices."],
  ["Có mục đích rõ ràng khi sử dụng Internet (học tập, tra cứu, sáng tạo...).", "A clear purpose when using the Internet (study, research, creating...)."],
  ["Có thói quen đọc sách, vận động và vui chơi ngoài trời.", "A habit of reading, exercise and outdoor play."],
  ["Có thời gian trò chuyện, kết nối với các thành viên trong gia đình.", "Time to talk and connect with the family."],
  ["Có sự đồng hành, làm gương và nhắc nhở của cha mẹ.", "Parents who take part, set an example and give reminders."],
];
export const FAMILY_PLEDGE: Pair[] = [
  ["Sử dụng thiết bị số đúng mục đích, đúng thời gian.", "Use digital devices for the right purpose, at the right time."],
  ["Ưu tiên học tập, đọc sách và trải nghiệm thực tế.", "Put studying, reading and real experiences first."],
  ["Cùng nhau thực hiện Quy tắc gia đình số mỗi ngày.", "Follow the Family Digital Rules together every day."],
];
export const STUDENT_PLEDGE: Pair[] = [
  ["Học tập với tinh thần tập trung, chủ động, nghiêm túc.", "Study with focus, initiative and care."],
  ["Không sử dụng điện thoại, mạng xã hội khi học.", "No phone or social media while studying."],
  ["Quản lí thời gian hợp lí, đảm bảo học – nghỉ ngơi – vận động.", "Manage my time to balance study, rest and exercise."],
  ["Duy trì thói quen đọc sách, khám phá tri thức mới.", "Keep reading and exploring new knowledge."],
  ["Tăng cường vận động, tham gia hoạt động tập thể.", "Move more and join group activities."],
  ["Sử dụng thiết bị số đúng mục đích, phục vụ học tập và rèn luyện kỹ năng.", "Use digital devices on purpose, for learning and building skills."],
];
export const PLEDGE_GOALS: Pair[] = [
  ["Tăng khả năng tập trung.", "Focus better."],
  ["Học hiệu quả, nhớ lâu hơn.", "Learn more effectively and remember longer."],
  ["Hình thành thói quen số lành mạnh.", "Build healthy digital habits."],
  ["Cân bằng học tập – giải trí – sức khỏe.", "Balance study, fun and health."],
];
export const PLEDGE_PERIOD_LABELS: Record<PledgePeriod, Pair> = {
  daily: ["Hằng ngày", "Every day"],
  semester1: ["Trong học kì I", "During semester 1"],
  schoolYear: ["Trong cả năm học 2026 – 2027", "Throughout the 2026 – 2027 school year"],
};
/** General descriptions only: menu names differ between phone makers and system versions. */
export const SCREEN_TOOL_INFO: Record<ScreenTool, { name: string; vi: string; en: string }> = {
  digitalWellbeing: {
    name: "Digital Wellbeing",
    vi: "Có sẵn trong Cài đặt của nhiều điện thoại Android. Xem thời gian dùng từng ứng dụng mỗi ngày, đặt hẹn giờ cho ứng dụng và bật chế độ tập trung hoặc chế độ giờ đi ngủ.",
    en: "Built into Settings on many Android phones. Shows daily time per app, sets app timers and turns on focus or bedtime mode.",
  },
  screenTime: {
    name: "Screen Time",
    vi: "Mục “Thời gian sử dụng” trong Cài đặt của iPhone và iPad. Xem báo cáo thời gian dùng, đặt giới hạn cho ứng dụng và thời gian tạm ngừng.",
    en: "In Settings on iPhone and iPad. Shows usage reports, sets app limits and downtime.",
  },
  familyLink: {
    name: "Google Family Link",
    vi: "Ứng dụng của Google dành cho cha mẹ: xem con dùng thiết bị bao lâu, đặt giới hạn hằng ngày và giờ đi ngủ cho tài khoản Google và thiết bị Android của con.",
    en: "Google's app for parents: see how long a child uses their device and set daily limits and bedtime for the child's Google account and Android device.",
  },
  qustodio: {
    name: "Qustodio",
    vi: "Ứng dụng của bên thứ ba dành cho cha mẹ, có bản miễn phí và bản trả phí; theo dõi và giới hạn thời gian dùng thiết bị trên nhiều hệ điều hành.",
    en: "A third-party parental app with free and paid plans; tracks and limits device time across several operating systems.",
  },
};

function List({ items, className, icon }: { items: Pair[]; className?: string; icon?: "no" | "yes" }) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item[0]}>
          {icon && <span className="sr-only">{icon === "no" ? tr("Không: ", "Don't: ") : tr("Có: ", "Do: ")}</span>}
          {pair(item)}
        </li>
      ))}
    </ul>
  );
}

function RulesRecord({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const [error, setError] = useState("");
  const signed = data.family.rulesSignedAt;
  return (
    <div className="family-sign">
      <p>
        {tr(
          "Bản giấy có chữ ký của HỌC SINH và CHA MẸ (ký, ghi rõ họ tên), ngày … tháng … năm 2026. Ứng dụng không lưu chữ ký hay họ tên; em chỉ đánh dấu khi gia đình đã ký.",
          "The paper form is signed by the STUDENT and a PARENT (signature and full name), dated … 2026. The app keeps no signatures or names; just tick once your family has signed.",
        )}
      </p>
      <label className="campaign-check">
        <input
          type="checkbox"
          checked={Boolean(signed)}
          onChange={(e) => {
            try {
              update((old) => setFamilyRules(old, e.target.checked));
              setError("");
            } catch (reason) {
              setError(errorText(reason));
            }
          }}
        />
        {tr("Gia đình em đã ký bản giấy Quy tắc gia đình số", "My family signed the paper Family Digital Rules")}
      </label>
      {signed && (
        <p className="family-done">
          <CheckCircle2 size={15} aria-hidden="true" /> {tr("Đã ghi nhận lúc", "Recorded on")} {date(signed)}
        </p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

function PledgeRecord({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const [period, setPeriod] = useState<PledgePeriod | null>(data.family.pledgePeriod);
  const [error, setError] = useState("");
  const signed = data.family.pledgeSignedAt;
  function save(next: PledgePeriod | null, sign: boolean) {
    try {
      update((old) => setPledge(old, sign, next));
      setError("");
    } catch (reason) {
      setError(errorText(reason));
    }
  }
  return (
    <div className="family-sign">
      <fieldset className="campaign-choice stacked">
        <legend>{tr("Em sẽ thực hiện cam kết này:", "I will keep this pledge:")}</legend>
        {PLEDGE_PERIODS.map((p) => (
          <label key={p}>
            <input
              type="radio"
              name="pledge-period"
              checked={period === p}
              onChange={() => {
                setPeriod(p);
                if (signed) save(p, true);
              }}
            />
            {pair(PLEDGE_PERIOD_LABELS[p])}
          </label>
        ))}
      </fieldset>
      <p>
        {tr(
          "Trên bản giấy: “Học sinh cam kết” và “Giáo viên chủ nhiệm xác nhận” (ký và ghi rõ họ tên). Ứng dụng chỉ lưu ngày em ký và thời gian em chọn.",
          "On paper: “Student's pledge” and “Homeroom teacher's confirmation” (signature and full name). The app only keeps the date and the period you chose.",
        )}
      </p>
      {signed ? (
        <>
          <p className="family-done">
            <CheckCircle2 size={15} aria-hidden="true" /> {tr("Đã ghi nhận em ký cam kết lúc", "Pledge recorded on")} {date(signed)}
          </p>
          <button type="button" className="button secondary" onClick={() => save(null, false)}>
            {tr("Bỏ ghi nhận", "Remove the record")}
          </button>
        </>
      ) : (
        <button type="button" className="button primary" onClick={() => save(period, true)}>
          <ClipboardSignature size={15} aria-hidden="true" /> {tr("Em đã ký bản cam kết giấy", "I signed the paper pledge")}
        </button>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

function ToolsRecord({ data }: { data: ResearchData }) {
  const [, update] = useResearch();
  const [error, setError] = useState("");
  const used = data.family.tools;
  return (
    <>
      <ul className="family-tools">
        {SCREEN_TOOLS.map((tool) => {
          const info = SCREEN_TOOL_INFO[tool];
          return (
            <li key={tool}>
              <strong>{info.name}</strong>
              <p>{tr(info.vi, info.en)}</p>
              {data.consent.granted && (
                <label className="campaign-check">
                  <input
                    type="checkbox"
                    checked={used.includes(tool)}
                    onChange={(e) => {
                      try {
                        update((old) =>
                          setScreenTools(
                            old,
                            e.target.checked ? [...old.family.tools, tool] : old.family.tools.filter((t) => t !== tool),
                          ),
                        );
                        setError("");
                      } catch (reason) {
                        setError(errorText(reason));
                      }
                    }}
                  />
                  {tr("Gia đình em đang dùng", "My family uses this")}
                </label>
              )}
            </li>
          );
        })}
      </ul>
      {error && <p className="form-error" role="alert">{error}</p>}
    </>
  );
}

/** Solution 4 of the report: "Ba nhà đồng hành – Một hành trình tập trung số". */
export default function FamilyPage({ openChat }: { openChat?: () => void }) {
  const [data] = useResearch();
  useHashTarget();
  const joined = data.consent.granted;
  return (
    <div className="research-page campaign-page family-page">
      <header className="research-hero">
        <div>
          <span className="section-kicker">
            <House size={14} aria-hidden="true" /> {tr("GIẢI PHÁP 4 · MÔ HÌNH", "SOLUTION 4 · MODEL")}
          </span>
          <h1>{tr("Ba nhà đồng hành – Một hành trình tập trung số", "Three homes together – one digital focus journey")}</h1>
          <p>
            {tr(
              "Nhà trường, gia đình và học sinh phối hợp chặt chẽ để em hình thành thói quen dùng thiết bị số hợp lý, tự giác quản lý thời gian và dùng công nghệ để hỗ trợ việc học.",
              "School, family and student work closely together so you build sensible device habits, manage your own time and use technology to support learning.",
            )}
          </p>
        </div>
        <img
          {...campaignImgProps("poster-three-pillars.jpg", "(max-width: 640px) 300px, 320px")}
          alt={tr("Áp phích mô hình Ba nhà đồng hành", "Three-pillar partnership model poster")}
          fetchPriority="high"
        />
      </header>

      <section className="card research-section" aria-labelledby="family-model-title">
        <span className="section-kicker">
          <Users size={14} aria-hidden="true" /> {tr("BA CHỦ THỂ · NĂM BƯỚC", "THREE PARTNERS · FIVE STEPS")}
        </span>
        <h2 id="family-model-title">{tr("Mỗi người một vai", "Everyone has a role")}</h2>
        <div className="family-roles">
          <div>
            <strong>{tr("Nhà trường", "School")}</strong>
            <span>{tr("Định hướng, hướng dẫn và theo dõi học sinh trong quá trình rèn luyện.", "Guides, instructs and follows students as they practise.")}</span>
          </div>
          <div>
            <strong>{tr("Gia đình", "Family")}</strong>
            <span>{tr("Đồng hành cùng con, thiết lập quy tắc sử dụng thiết bị số và hỗ trợ con.", "Supports the child, sets rules for digital devices and helps along the way.")}</span>
          </div>
          <div>
            <strong>{tr("Học sinh", "Student")}</strong>
            <span>{tr("Tự lập kế hoạch, thực hiện đúng cam kết và tự đánh giá.", "Plans, keeps the pledge and self-assesses.")}</span>
          </div>
        </div>
        <ol className="family-steps">
          <li>
            <span>
              <b>{tr("Tuyên truyền, kết nối:", "Inform and connect:")}</b>{" "}
              {tr("Giới thiệu mô hình cho phụ huynh và học sinh, giúp mọi người hiểu rõ hơn về Popcorn Brain.", "Introduce the model to parents and students so everyone understands Popcorn Brain.")}{" "}
              <Link className="text-link" to="/popcorn-detox">{tr("Chiến dịch Popcorn Brain Detox", "The Popcorn Brain Detox campaign")}</Link>
            </span>
          </li>
          <li>
            <span>
              <b>{tr("Thống nhất quy tắc:", "Agree on rules:")}</b>{" "}
              {tr("Cùng nhau đặt ra quy tắc gia đình số, cam kết dành thời gian hợp lý cho việc học, giải trí và nghỉ ngơi.", "Set the family digital rules together and commit to sensible time for study, fun and rest.")}{" "}
              <Link className="text-link" to="/ba-nha-dong-hanh#quy-tac">{tr("Quy tắc gia đình số", "Family Digital Rules")}</Link>
              {" · "}
              <Link className="text-link" to="/ba-nha-dong-hanh#cam-ket">{tr("Cam kết học tập tập trung", "Focused Study Pledge")}</Link>
            </span>
          </li>
          <li>
            <span>
              <b>{tr("Hướng dẫn công nghệ:", "Technology guidance:")}</b>{" "}
              {tr("Hướng dẫn cách sử dụng công cụ quản lý thời gian màn hình và Chatbot AI để lập kế hoạch, thực hiện nhiệm vụ học tập.", "Learn to use screen-time tools and the AI chatbot to plan and carry out study tasks.")}{" "}
              <Link className="text-link" to="/ba-nha-dong-hanh#cong-cu">{tr("Công cụ quản lý thời gian màn hình", "Screen-time tools")}</Link>
            </span>
          </li>
          <li>
            <span>
              <b>{tr("Theo dõi, đồng hành:", "Follow and support:")}</b>{" "}
              {tr("Học sinh ghi nhật ký “Dấu chân số”.", "The student keeps the “Digital Footprint” journal.")}{" "}
              <Link className="text-link" to="/nghien-cuu">{tr("Nhật ký Dấu chân số", "Digital Footprint journal")}</Link>
            </span>
          </li>
          <li>
            <span>
              <b>{tr("Đánh giá, duy trì:", "Review and keep going:")}</b>{" "}
              {tr("Đối chiếu nhật ký, thời gian dùng thiết bị và nhận xét để xem học sinh tiến bộ đến đâu, cần điều chỉnh gì.", "Compare the journal with device time and feedback to see progress and what to adjust.")}{" "}
              <Link className="text-link" to="/nghien-cuu">{tr("So sánh nhật ký với công cụ", "Journal vs tool comparison")}</Link>
            </span>
          </li>
        </ol>
      </section>

      <section className="card research-section" id="quy-tac" aria-labelledby="family-rules-title">
        <span className="section-kicker">
          <House size={14} aria-hidden="true" /> {tr("GIA ĐÌNH CÙNG KÝ", "SIGNED BY THE FAMILY")}
        </span>
        <h2 id="family-rules-title">{tr("Quy tắc gia đình số", "Family Digital Rules")}</h2>
        <p className="muted">{tr("Cùng con sử dụng công nghệ thông minh", "Using technology wisely, together")}</p>
        <div className="family-form">
          <div className="family-text">
            <div className="family-lists">
              <section className="family-list no" aria-labelledby="rules-no">
                <h3 id="rules-no"><X size={16} aria-hidden="true" /> {tr("5 KHÔNG", "5 DON'TS")}</h3>
                <List items={RULES_NO} icon="no" />
              </section>
              <section className="family-list yes" aria-labelledby="rules-yes">
                <h3 id="rules-yes"><Check size={16} aria-hidden="true" /> {tr("5 CÓ", "5 DOS")}</h3>
                <List items={RULES_YES} icon="yes" />
              </section>
            </div>
            <section className="family-list" aria-labelledby="rules-pledge">
              <h3 id="rules-pledge">{tr("GIA ĐÌNH CÙNG CAM KẾT", "OUR FAMILY PLEDGES TO")}</h3>
              <List items={FAMILY_PLEDGE} />
            </section>
            <p className="family-message">
              {tr("THÔNG ĐIỆP: BỚT LƯỚT – TĂNG TẬP TRUNG – SỐNG TRỌN TỪNG KHOẢNH KHẮC!", "MESSAGE: LESS SCROLLING – MORE FOCUS – LIVE EVERY MOMENT!")}
            </p>
            {joined ? <RulesRecord data={data} /> : <JoinPrompt what={tr("việc gia đình đã ký", "that your family signed")} />}
          </div>
          <CampaignFigureCard assetId="family-digital-rules" compact imageSizes="(max-width: 640px) 300px, 320px" />
        </div>
      </section>

      <section className="card research-section" id="cam-ket" aria-labelledby="pledge-title">
        <span className="section-kicker">
          <ClipboardSignature size={14} aria-hidden="true" /> {tr("HỌC SINH KÝ · GIÁO VIÊN XÁC NHẬN", "SIGNED BY YOU · CONFIRMED BY YOUR TEACHER")}
        </span>
        <h2 id="pledge-title">{tr("Cam kết học tập tập trung", "Focused Study Pledge")}</h2>
        <p className="muted">{tr("Làm chủ sự chú ý – Học hiệu quả hơn – Phát triển bản thân mỗi ngày!", "Own your attention – Learn better – Grow every day!")}</p>
        <div className="family-form">
          <div className="family-text">
            <div className="family-lists">
              <section className="family-list" aria-labelledby="pledge-items">
                <h3 id="pledge-items">{tr("Em cam kết:", "I pledge to:")}</h3>
                <List items={STUDENT_PLEDGE} />
              </section>
              <section className="family-list" aria-labelledby="pledge-goals">
                <h3 id="pledge-goals">{tr("Mục tiêu", "Goals")}</h3>
                <List items={PLEDGE_GOALS} />
              </section>
            </div>
            {joined ? <PledgeRecord data={data} /> : <JoinPrompt what={tr("cam kết của em", "your pledge")} />}
          </div>
          <CampaignFigureCard assetId="focused-study-pledge" compact imageSizes="(max-width: 640px) 300px, 320px" />
        </div>
      </section>

      <section className="card research-section" id="cong-cu" aria-labelledby="tools-title">
        <span className="section-kicker">
          <MonitorSmartphone size={14} aria-hidden="true" /> {tr("HƯỚNG DẪN CÔNG NGHỆ", "TECHNOLOGY GUIDANCE")}
        </span>
        <h2 id="tools-title">{tr("Công cụ quản lý thời gian màn hình", "Screen-time tools")}</h2>
        <p className="muted">
          {tr(
            "Nhóm hướng dẫn học sinh và phụ huynh cài đặt Digital Wellbeing, Screen Time, Google Family Link hoặc Qustodio để theo dõi và kiểm soát thời gian dùng thiết bị số. Hãy cài cùng cha mẹ; tên các mục cài đặt có thể khác nhau tùy hãng điện thoại và phiên bản hệ điều hành.",
            "The team shows students and parents how to set up Digital Wellbeing, Screen Time, Google Family Link or Qustodio to track and manage device time. Set it up with a parent; menu names can differ between phone makers and system versions.",
          )}
        </p>
        <ToolsRecord data={data} />
        <p className="muted campaign-hint">
          {tr(
            "Mỗi ngày trong Nhật ký Dấu chân số, em có thể ghi số phút công cụ hiển thị để so sánh với thời gian em tự ghi.",
            "On each day of the Digital Footprint journal you can enter the minutes your tool shows, to compare with what you logged yourself.",
          )}{" "}
          <Link className="text-link" to="/nghien-cuu">{tr("Mở nhật ký", "Open the journal")}</Link>
        </p>
      </section>

      <section className="card research-section" aria-labelledby="support-title">
        <span className="section-kicker">
          <MessagesSquare size={14} aria-hidden="true" /> {tr("HỖ TRỢ", "SUPPORT")}
        </span>
        <h2 id="support-title">{tr("Lập kế hoạch và hỏi khi cần", "Plan ahead and ask for help")}</h2>
        <div className="campaign-activities">
          <article>
            <h3>{tr("Chatbot AI “Cứu trợ tập trung”", "The “Focus Rescue” AI chatbot")}</h3>
            <p>
              {tr(
                "Dùng Chatbot của Giải pháp 3 để lập kế hoạch, chia nhỏ nhiệm vụ và tự đánh giá.",
                "Use the Solution 3 chatbot to plan, break tasks into steps and self-assess.",
              )}
            </p>
            <div className="campaign-actions">
              {openChat && (
                <button type="button" className="button primary" onClick={openChat}>
                  <Bot size={15} aria-hidden="true" /> {tr("Lập kế hoạch với Chatbot", "Plan with the chatbot")}
                </button>
              )}
              <Link className="button secondary" to="/tap-trung-vang">
                {tr("20 phút tập trung vàng", "Golden 20 minutes")}
              </Link>
            </div>
          </article>
          <article>
            <h3>{tr("Kênh Zalo của lớp", "Class Zalo channel")}</h3>
            <p>
              {tr(
                "Nhóm lập kênh Zalo để giáo viên, phụ huynh và học sinh trao đổi, hỗ trợ nhau. Hỏi giáo viên chủ nhiệm để được thêm vào kênh.",
                "The team set up a Zalo channel where teachers, parents and students help each other. Ask your homeroom teacher to be added.",
              )}
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
