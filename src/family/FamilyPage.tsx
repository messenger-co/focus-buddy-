import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Bot, MessagesSquare, Timer } from "lucide-react";
import { useResearch } from "../research/useResearch";
import { Poster } from "../ui/Poster";
import { SegmentedLinks } from "../ui/Segmented";
import FamilyPledge from "./FamilyPledge";
import FamilyRules from "./FamilyRules";
import FamilyTools from "./FamilyTools";
import StepArt from "./StepArt";
import Street from "./Street";
import Together from "./Together";
import "./family.css";

const PATH = "/ba-nha-dong-hanh";
const TABS = [
  { to: PATH, label: "Ba nhà" },
  { to: `${PATH}#quy-tac`, label: "Quy tắc" },
  { to: `${PATH}#cam-ket`, label: "Cam kết" },
  { to: `${PATH}#cong-cu`, label: "Công cụ" },
] as const;

const STEPS = [
  {
    title: "Tuyên truyền, kết nối",
    text: "Giới thiệu mô hình cho phụ huynh và học sinh, giúp mọi người hiểu rõ hơn về Popcorn Brain.",
    links: [["/popcorn-detox", "Chiến dịch Popcorn Brain Detox"]],
  },
  {
    title: "Thống nhất quy tắc",
    text: "Cùng nhau đặt ra quy tắc gia đình số, cam kết dành thời gian hợp lý cho việc học, giải trí và nghỉ ngơi.",
    links: [
      [`${PATH}#quy-tac`, "Quy tắc gia đình số"],
      [`${PATH}#cam-ket`, "Cam kết học tập tập trung"],
    ],
  },
  {
    title: "Hướng dẫn công nghệ",
    text: "Hướng dẫn cách sử dụng công cụ quản lý thời gian màn hình và Chatbot AI để lập kế hoạch, thực hiện nhiệm vụ học tập.",
    links: [[`${PATH}#cong-cu`, "Công cụ quản lý thời gian màn hình"]],
  },
  {
    title: "Theo dõi, đồng hành",
    text: "Học sinh ghi nhật ký “Dấu chân số”.",
    links: [["/nghien-cuu#nhat-ky", "Nhật ký Dấu chân số"]],
  },
  {
    title: "Đánh giá, duy trì",
    text: "Đối chiếu nhật ký, thời gian dùng thiết bị và nhận xét để xem học sinh tiến bộ đến đâu, cần điều chỉnh gì.",
    links: [["/nghien-cuu#nhat-ky", "So sánh nhật ký với công cụ"]],
  },
] as const;

function Overview({ openChat }: { openChat?: () => void }) {
  return (
    <>
      <Street />
      <Together />
      <section className="fh-steps" aria-labelledby="fh-steps">
        <Poster id="poster-three-pillars" sizes="(max-width: 899px) 88vw, 420px" />
        <div>
          <h2 id="fh-steps" className="ui-h2">
            Ba nhà cùng làm năm bước
          </h2>
          <ol>
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <b aria-hidden="true">{i + 1}</b>
                <div>
                  <h3 className="ui-h4">{s.title}</h3>
                  <p>{s.text}</p>
                  {s.links.map(([to, label]) => (
                    <Link key={label} className="ui-link" to={to}>
                      {label}
                    </Link>
                  ))}
                </div>
                <StepArt step={i} />
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="fh-ask" aria-labelledby="fh-ask">
        <h2 id="fh-ask" className="ui-h2">
          Cần giúp thì hỏi ở đâu?
        </h2>
        <ul className="ui-rows">
          {openChat && (
            <li>
              <button type="button" className="ui-row" onClick={openChat}>
                <span className="ui-row-icon" aria-hidden="true">
                  <Bot size={23} />
                </span>
                <span className="ui-row-text">
                  <strong>Lập kế hoạch với Chatbot</strong>
                  <small>Chatbot AI “Cứu trợ tập trung” giúp chia nhỏ nhiệm vụ và tự đánh giá.</small>
                </span>
                <ArrowRight size={20} className="ui-go" aria-hidden="true" />
              </button>
            </li>
          )}
          <li>
            <Link className="ui-row" to="/tap-trung-vang">
              <span className="ui-row-icon" aria-hidden="true">
                <Timer size={23} />
              </span>
              <span className="ui-row-text">
                <strong>20 phút tập trung vàng</strong>
                <small>Cất điện thoại, làm một việc trên giấy trong 20 phút.</small>
              </span>
              <ArrowRight size={20} className="ui-go" aria-hidden="true" />
            </Link>
          </li>
          <li className="fh-zalo">
            <span className="ui-row-icon" aria-hidden="true">
              <MessagesSquare size={23} />
            </span>
            <p className="ui-row-text">
              <strong>Kênh Zalo của lớp</strong>
              <small>
                Để giáo viên, phụ huynh và học sinh trao đổi, hỗ trợ nhau. Hỏi giáo viên chủ nhiệm để được thêm vào kênh.
              </small>
            </p>
          </li>
        </ul>
      </section>
    </>
  );
}

/** Solution 4 of the report: "Ba nhà đồng hành – Một hành trình tập trung số". One page per thing a family does. */
export default function FamilyPage({ openChat }: { openChat?: () => void }) {
  const [data] = useResearch();
  const { hash } = useLocation();
  const at = Math.max(
    0,
    TABS.findIndex((t) => hash && t.to.endsWith(hash)),
  );
  return (
    <div className="ui-page fh" data-tone="family" data-no-reveal="" id={at ? hash.slice(1) : undefined}>
      <header className="ui-top">
        <h1 className="ui-h1">Ba nhà đồng hành</h1>
        <SegmentedLinks label="Ba nhà đồng hành" current={TABS[at].to} options={TABS} />
      </header>
      <div className="fh-tab" key={at}>
        {at === 0 && <Overview openChat={openChat} />}
        {at === 1 && <FamilyRules data={data} />}
        {at === 2 && <FamilyPledge data={data} />}
        {at === 3 && <FamilyTools data={data} />}
      </div>
    </div>
  );
}
