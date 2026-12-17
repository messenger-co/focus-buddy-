import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  Check,
  CheckCircle2,
  ClipboardSignature,
  X,
} from "lucide-react";
import { locale } from "../foundation/language";
import { CampaignFigureCard, CampaignPosterLink } from "../foundation/CampaignShowcase";
import { useHashTarget } from "../foundation/useHashTarget";
import { FAMILY_GOLDEN_PATH } from "../golden/prefix";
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

const date = (iso: string) => new Date(iso).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
const errorText = (reason: unknown) => (reason instanceof Error ? reason.message : String(reason));

/* Texts of the two forms in the report (Hình 4 and Hình 5), kept word for word. */
export const RULES_NO: string[] = [
  "Không sử dụng điện thoại trong giờ học và khi làm việc cần tập trung.",
  "Không vừa ăn vừa xem điện thoại.",
  "Không lướt mạng xã hội, xem video ngắn quá lâu.",
  "Không sử dụng thiết bị điện tử trước giờ đi ngủ.",
  "Không truy cập, chia sẻ nội dung độc hại hoặc thông tin cá nhân thiếu an toàn.",
];
export const RULES_YES: string[] = [
  "Có thời gian biểu sử dụng thiết bị số hợp lí.",
  "Có mục đích rõ ràng khi sử dụng Internet (học tập, tra cứu, sáng tạo...).",
  "Có thói quen đọc sách, vận động và vui chơi ngoài trời.",
  "Có thời gian trò chuyện, kết nối với các thành viên trong gia đình.",
  "Có sự đồng hành, làm gương và nhắc nhở của cha mẹ.",
];
export const FAMILY_PLEDGE: string[] = [
  "Sử dụng thiết bị số đúng mục đích, đúng thời gian.",
  "Ưu tiên học tập, đọc sách và trải nghiệm thực tế.",
  "Cùng nhau thực hiện Quy tắc gia đình số mỗi ngày.",
];
export const STUDENT_PLEDGE: string[] = [
  "Học tập với tinh thần tập trung, chủ động, nghiêm túc.",
  "Không sử dụng điện thoại, mạng xã hội khi học.",
  "Quản lí thời gian hợp lí, đảm bảo học – nghỉ ngơi – vận động.",
  "Duy trì thói quen đọc sách, khám phá tri thức mới.",
  "Tăng cường vận động, tham gia hoạt động tập thể.",
  "Sử dụng thiết bị số đúng mục đích, phục vụ học tập và rèn luyện kỹ năng.",
];
export const PLEDGE_GOALS: string[] = [
  "Tăng khả năng tập trung.",
  "Học hiệu quả, nhớ lâu hơn.",
  "Hình thành thói quen số lành mạnh.",
  "Cân bằng học tập – giải trí – sức khỏe.",
];
export const PLEDGE_PERIOD_LABELS: Record<PledgePeriod, string> = {
  daily: "Hằng ngày",
  semester1: "Trong học kì I",
  schoolYear: "Trong cả năm học 2026 – 2027",
};
/** General descriptions only: menu names differ between phone makers and system versions. */
export const SCREEN_TOOL_INFO: Record<ScreenTool, { name: string; vi: string }> = {
  digitalWellbeing: {
    name: "Digital Wellbeing",
    vi: "Có sẵn trong Cài đặt của nhiều điện thoại Android. Xem thời gian dùng từng ứng dụng mỗi ngày, đặt hẹn giờ cho ứng dụng và bật chế độ tập trung hoặc chế độ giờ đi ngủ.",
  },
  screenTime: {
    name: "Screen Time",
    vi: "Mục “Thời gian sử dụng” trong Cài đặt của iPhone và iPad. Xem báo cáo thời gian dùng, đặt giới hạn cho ứng dụng và thời gian tạm ngừng.",
  },
  familyLink: {
    name: "Google Family Link",
    vi: "Ứng dụng của Google dành cho cha mẹ: xem con dùng thiết bị bao lâu, đặt giới hạn hằng ngày và giờ đi ngủ cho tài khoản Google và thiết bị Android của con.",
  },
  qustodio: {
    name: "Qustodio",
    vi: "Ứng dụng của bên thứ ba dành cho cha mẹ, có bản miễn phí và bản trả phí; theo dõi và giới hạn thời gian dùng thiết bị trên nhiều hệ điều hành.",
  },
};

function List({ items, className, icon }: { items: string[]; className?: string; icon?: "no" | "yes" }) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item}>
          {icon && <span className="sr-only">{icon === "no" ? "Không: " : "Có: "}</span>}
          {item}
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
        Bản giấy có chữ ký của học sinh và cha mẹ (ký, ghi rõ họ tên), ngày … tháng … năm 2026. Ứng dụng không lưu chữ ký hay họ tên; em chỉ đánh dấu khi gia đình đã ký.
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
        Gia đình em đã ký bản giấy Quy tắc gia đình số
      </label>
      {signed && (
        <p className="family-done">
          <CheckCircle2 size={15} aria-hidden="true" /> Đã ghi nhận lúc {date(signed)}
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
        <legend>Em sẽ thực hiện cam kết này:</legend>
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
            {PLEDGE_PERIOD_LABELS[p]}
          </label>
        ))}
      </fieldset>
      <p>
        Trên bản giấy: “Học sinh cam kết” và “Giáo viên chủ nhiệm xác nhận” (ký và ghi rõ họ tên). Ứng dụng chỉ lưu ngày em ký và thời gian em chọn.
      </p>
      {signed ? (
        <>
          <p className="family-done">
            <CheckCircle2 size={15} aria-hidden="true" /> Đã ghi nhận em ký cam kết lúc {date(signed)}
          </p>
          <button type="button" className="button secondary" onClick={() => save(null, false)}>
            Bỏ ghi nhận
          </button>
        </>
      ) : (
        <button type="button" className="button primary" onClick={() => save(period, true)}>
          <ClipboardSignature size={15} aria-hidden="true" /> Em đã ký bản cam kết giấy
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
              <p>{info.vi}</p>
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
                  Gia đình em đang dùng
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
      <header className="research-hero no-media">
        <div>
          <h1>Ba nhà đồng hành – Một hành trình tập trung số</h1>
          <p>
            Giải pháp 4 của đề tài: nhà trường, gia đình và học sinh phối hợp chặt chẽ để em hình thành thói quen dùng thiết bị số hợp lý, tự giác quản lý thời gian và dùng công nghệ để hỗ trợ việc học.
          </p>
          <CampaignPosterLink assetId="poster-three-pillars" />
        </div>
      </header>

      <section className="card research-section family-golden-link" aria-labelledby="family-golden-title">
        <h2 id="family-golden-title">Giờ vàng cùng con</h2>
        <p>
          Con tạo mã 4 số trên trang 20 phút tập trung vàng. Bố mẹ nhập mã trên máy của bố mẹ để vào cùng phiên; trong 20 phút, cả nhà cất điện thoại và con là người canh giờ. Phiên gia đình chỉ được tính khi cả hai cùng xong.
        </p>
        <p>
          <Link className="button primary" to={FAMILY_GOLDEN_PATH}>
            Nhập mã của con
          </Link>
        </p>
      </section>

      <section className="card research-section" aria-labelledby="family-model-title">
        <h2 id="family-model-title">Mỗi người một vai</h2>
        <div className="family-roles">
          <div>
            <strong>Nhà trường</strong>
            <span>Định hướng, hướng dẫn và theo dõi học sinh trong quá trình rèn luyện.</span>
          </div>
          <div>
            <strong>Gia đình</strong>
            <span>Đồng hành cùng con, thiết lập quy tắc sử dụng thiết bị số và hỗ trợ con.</span>
          </div>
          <div>
            <strong>Học sinh</strong>
            <span>Tự lập kế hoạch, thực hiện đúng cam kết và tự đánh giá.</span>
          </div>
        </div>
        <ol className="family-steps">
          <li>
            <span>
              <b>Tuyên truyền, kết nối:</b>{" "}
              Giới thiệu mô hình cho phụ huynh và học sinh, giúp mọi người hiểu rõ hơn về Popcorn Brain.{" "}
              <Link className="text-link" to="/popcorn-detox">Chiến dịch Popcorn Brain Detox</Link>
            </span>
          </li>
          <li>
            <span>
              <b>Thống nhất quy tắc:</b>{" "}
              Cùng nhau đặt ra quy tắc gia đình số, cam kết dành thời gian hợp lý cho việc học, giải trí và nghỉ ngơi.{" "}
              <Link className="text-link" to="/ba-nha-dong-hanh#quy-tac">Quy tắc gia đình số</Link>
              {" và "}
              <Link className="text-link" to="/ba-nha-dong-hanh#cam-ket">Cam kết học tập tập trung</Link>
            </span>
          </li>
          <li>
            <span>
              <b>Hướng dẫn công nghệ:</b>{" "}
              Hướng dẫn cách sử dụng công cụ quản lý thời gian màn hình và Chatbot AI để lập kế hoạch, thực hiện nhiệm vụ học tập.{" "}
              <Link className="text-link" to="/ba-nha-dong-hanh#cong-cu">Công cụ quản lý thời gian màn hình</Link>
            </span>
          </li>
          <li>
            <span>
              <b>Theo dõi, đồng hành:</b>{" "}
              Học sinh ghi nhật ký “Dấu chân số”.{" "}
              <Link className="text-link" to="/nghien-cuu">Nhật ký Dấu chân số</Link>
            </span>
          </li>
          <li>
            <span>
              <b>Đánh giá, duy trì:</b>{" "}
              Đối chiếu nhật ký, thời gian dùng thiết bị và nhận xét để xem học sinh tiến bộ đến đâu, cần điều chỉnh gì.{" "}
              <Link className="text-link" to="/nghien-cuu">So sánh nhật ký với công cụ</Link>
            </span>
          </li>
        </ol>
      </section>

      <section className="card research-section" id="quy-tac" aria-labelledby="family-rules-title">
        <h2 id="family-rules-title">Quy tắc gia đình số</h2>
        <p className="muted">Cùng con sử dụng công nghệ thông minh</p>
        <div className="family-form">
          <div className="family-text">
            <div className="family-lists">
              <section className="family-list no" aria-labelledby="rules-no">
                <h3 id="rules-no"><X size={16} aria-hidden="true" /> 5 KHÔNG</h3>
                <List items={RULES_NO} icon="no" />
              </section>
              <section className="family-list yes" aria-labelledby="rules-yes">
                <h3 id="rules-yes"><Check size={16} aria-hidden="true" /> 5 CÓ</h3>
                <List items={RULES_YES} icon="yes" />
              </section>
            </div>
            <section className="family-list" aria-labelledby="rules-pledge">
              <h3 id="rules-pledge">Gia đình cùng cam kết</h3>
              <List items={FAMILY_PLEDGE} />
            </section>
            <p className="family-message">
              Thông điệp: bớt lướt, tăng tập trung, sống trọn từng khoảnh khắc!
            </p>
            {joined ? <RulesRecord data={data} /> : <JoinPrompt what="việc gia đình đã ký" />}
          </div>
          <CampaignFigureCard assetId="family-digital-rules" compact imageSizes="(max-width: 640px) 300px, 320px" />
        </div>
      </section>

      <section className="card research-section" id="cam-ket" aria-labelledby="pledge-title">
        <h2 id="pledge-title">Cam kết học tập tập trung</h2>
        <p className="muted">Làm chủ sự chú ý – Học hiệu quả hơn – Phát triển bản thân mỗi ngày!</p>
        <div className="family-form">
          <div className="family-text">
            <div className="family-lists">
              <section className="family-list" aria-labelledby="pledge-items">
                <h3 id="pledge-items">Em cam kết:</h3>
                <List items={STUDENT_PLEDGE} />
              </section>
              <section className="family-list" aria-labelledby="pledge-goals">
                <h3 id="pledge-goals">Mục tiêu</h3>
                <List items={PLEDGE_GOALS} />
              </section>
            </div>
            {joined ? <PledgeRecord data={data} /> : <JoinPrompt what="cam kết của em" />}
          </div>
          <CampaignFigureCard assetId="focused-study-pledge" compact imageSizes="(max-width: 640px) 300px, 320px" />
        </div>
      </section>

      <section className="card research-section" id="cong-cu" aria-labelledby="tools-title">
        <h2 id="tools-title">Công cụ quản lý thời gian màn hình</h2>
        <p className="muted">
          Nhóm hướng dẫn học sinh và phụ huynh cài đặt Digital Wellbeing, Screen Time, Google Family Link hoặc Qustodio để theo dõi và kiểm soát thời gian dùng thiết bị số. Hãy cài cùng cha mẹ; tên các mục cài đặt có thể khác nhau tùy hãng điện thoại và phiên bản hệ điều hành.
        </p>
        <ToolsRecord data={data} />
        <p className="muted campaign-hint">
          Mỗi ngày trong Nhật ký Dấu chân số, em có thể ghi số phút công cụ hiển thị để so sánh với thời gian em tự ghi.{" "}
          <Link className="inline-link" to="/nghien-cuu">Mở nhật ký</Link>
        </p>
      </section>

      <section className="card research-section" aria-labelledby="support-title">
        <h2 id="support-title">Lập kế hoạch và hỏi khi cần</h2>
        <div className="campaign-activities">
          <article>
            <h3>Chatbot AI “Cứu trợ tập trung”</h3>
            <p>
              Dùng Chatbot của Giải pháp 3 để lập kế hoạch, chia nhỏ nhiệm vụ và tự đánh giá.
            </p>
            <div className="campaign-actions">
              {openChat && (
                <button type="button" className="button primary" onClick={openChat}>
                  <Bot size={15} aria-hidden="true" /> Lập kế hoạch với Chatbot
                </button>
              )}
              <Link className="button secondary" to="/tap-trung-vang">
                20 phút tập trung vàng
              </Link>
            </div>
          </article>
          <article>
            <h3>Kênh Zalo của lớp</h3>
            <p>
              Nhóm lập kênh Zalo để giáo viên, phụ huynh và học sinh trao đổi, hỗ trợ nhau. Hỏi giáo viên chủ nhiệm để được thêm vào kênh.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
