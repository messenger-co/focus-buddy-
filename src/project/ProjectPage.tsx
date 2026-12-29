import { lazy, Suspense, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, Bot, Lock, MonitorSmartphone, Printer, Server } from "lucide-react";
import { CHAT_MODEL } from "../chat";
import { CampaignPosterLink } from "../foundation/CampaignShowcase";
import { campaignImgProps } from "../foundation/campaignMedia";
import { CountUp, usePointerLight, useReveal } from "../foundation/motion";
import { prefersLessMotion, useHashTarget } from "../foundation/useHashTarget";
import { AI_TIMEOUT_MS } from "../golden/aiCoach";
import { WEIGHTS } from "../golden/select";
import { TASK_BANK } from "../golden/taskBank";
import { REPORTED_SHARES } from "../research/findings";
import { INSTRUMENT_VERSION, INTERVENTION_VERSION, JOURNAL_VERSION } from "../research/store";
import { SAMPLE_PATH, sampleRole } from "../sample/role";
import { Fold } from "../ui/Fold";
import { GatherText } from "../ui/GatherText";
import HoldGather from "../ui/gather/HoldGather";
import SmallArt, { type SmallArtId } from "../ui/scene/SmallArt";
import ChapterRail from "./ChapterRail";
import ClassOf100 from "./ClassOf100";
import Closing from "./Closing";
import HeroField from "./HeroField";
import InsideSite from "./InsideSite";
import PopcornDemo from "./PopcornDemo";
import Promises from "./Promises";
import SchoolWall from "./SchoolWall";
import SelectionDemo from "./SelectionDemo";
import SessionStory from "./SessionStory";
import SolutionPanels from "./SolutionPanels";
import StudyPath from "./StudyPath";
import { DESIGN, fmt, INDEX_SD, INDEX_TABLE, int, msd, pct, REPORTED, solutions, STAGES, STUDY_STEPS } from "./report";
import { useSay } from "../foundation/reader";
import "./project.css";

/** Below the first screen, so it comes after the page. Its place is kept in project.css. */
const NightFeedBand = lazy(() => import("../feed/NightFeedBand"));

/** The picture of each solution, in its own colour. */
const SOLUTION_ART: readonly SmallArtId[] = ["fanpage", "steps", "dial", "group"];

export { REPORTED } from "./report";

/** The project's registered title, in full. */
export const OFFICIAL_TITLE =
  "Nghiên cứu hiện tượng Popcorn Brain ở học sinh THCS và xây dựng mô hình can thiệp có ứng dụng trí tuệ nhân tạo (AI) nhằm cải thiện khả năng tập trung trong học tập";


/**
 * Before and after on the index's 1–5 scale. Decorative: every number it
 * draws is also written in the text and the tables beside it.
 */
function Dumbbell({ before, after }: { before: number; after: number }) {
  const at = (v: number) => `${((v - 1) / 4) * 100}%`;
  return (
    <span className="pj-db" aria-hidden="true" style={{ "--a": at(before), "--b": at(after) } as CSSProperties}>
      <i />
      <b />
      <b />
    </span>
  );
}

function scrollToId(id: string) {
  const target = document.getElementById(id);
  target?.scrollIntoView({ behavior: prefersLessMotion() ? "auto" : "smooth", block: "start" });
  target?.focus({ preventScroll: true });
}

/**
 * The page the site opens on. It answers, in this order: what "não bỏng ngô"
 * is (by letting the visitor hold it together), what the project does about
 * it, what changed, how it was studied, what it looked like at school. Every
 * table, test and definition from the report is on the page too, folded under
 * the plain version it belongs to.
 */
export default function ProjectPage() {
  const say = useSay();
  const page = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLElement>(null);
  const [called, setCalled] = useState(false);
  const change = REPORTED.after - REPORTED.before;
  const appTasks = TASK_BANK.filter((t) => !t.reviewed).length;
  const teamTasks = TASK_BANK.length - appTasks;
  useReveal(page);
  usePointerLight(hero, { x: 44, y: 22 });
  useHashTarget();
  // Reaching for the start button gathers the kernels behind it.
  const call = { onPointerEnter: () => setCalled(true), onPointerLeave: () => setCalled(false), onFocus: () => setCalled(true), onBlur: () => setCalled(false) };

  return (
    <div className="ui-page pj" ref={page} data-no-reveal="" data-ends="night">
      <header className="pj-hero" ref={hero} data-ground="night" data-bleed="">
        <img
          className="pj-hero-photo"
          data-tilt=""
          {...campaignImgProps("desk-night-banner.webp", "(max-width: 900px) 150vw, 90vw")}
          alt="Các hạt bỏng ngô tản mát tụ lại thành một dải sáng, dẫn tới quyển vở mở dưới ánh đèn bàn, điện thoại úp trong khay gỗ"
          fetchPriority="high"
          decoding="async"
        />
        <HeroField called={called} />
        <div className="ui-wrap">
          <span className="pj-hero-people" data-gather-clear="" aria-hidden="true" />
          <div className="pj-hero-copy" data-gather-clear="">
            <h1 className="ui-h1" data-still="">
              <GatherText text="Gom sự chú ý về một việc" />
            </h1>
            <p className="ui-lead">
              Focus Buddy giúp học sinh THCS luyện tập trung: mỗi ngày 20 phút học trên giấy, cất điện thoại sang một bên.
            </p>
            <div className="ui-actions">
              <Link className="ui-btn" data-kind="gold" data-size="lg" to="/tap-trung-vang" {...call}>
                Thử 20 phút tập trung vàng
                <ArrowRight size={20} className="ui-go" aria-hidden="true" />
              </Link>
              <button type="button" className="ui-btn" data-kind="line" data-size="lg" onClick={() => scrollToId("ket-qua")}>
                Xem kết quả
                <ArrowDown size={19} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="ui-wrap pj-official">
        <p>
          <span>Tên đề tài</span>
          {OFFICIAL_TITLE}
        </p>
        <dl>
          <div>
            <dd className="ui-num">3</dd>
            <dt>trường THCS ở Ninh Bình</dt>
          </div>
          <div>
            <dd className="ui-num">
              <CountUp value={1338} />
            </dd>
            <dt>học sinh trong khảo sát đầu vào</dt>
          </div>
          <div>
            <dd className="ui-num">{REPORTED.weeks}</dd>
            <dt>tuần can thiệp, tháng 10⁠–⁠11/2026</dt>
          </div>
        </dl>
      </div>

      <nav className="ui-wrap pj-quick" aria-label="Xem nhanh">
        {!sampleRole() && (
          <Link to={SAMPLE_PATH}>
            <SmallArt id="device" />
            <strong>Xem thử trang web</strong>
            <span>Dữ liệu mẫu, 3 phút, không cần tài khoản</span>
            <ArrowRight size={19} aria-hidden="true" />
          </Link>
        )}
        <button type="button" onClick={() => scrollToId("ket-qua")}>
          <SmallArt id="table" />
          <strong>Kết quả sau {REPORTED.weeks} tuần</strong>
          <span>
            Tự thấy tập trung tốt: {pct(REPORTED_SHARES[0].before, 1)} lên {pct(REPORTED_SHARES[0].after, 1)}
          </span>
          <ArrowDown size={19} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => scrollToId("thiet-ke")}>
          <SmallArt id="lens" />
          <strong>Cách nghiên cứu</strong>
          <span>So sánh trước và sau ở 3 trường, kèm những hạn chế</span>
          <ArrowDown size={19} aria-hidden="true" />
        </button>
      </nav>
      <p className="ui-wrap pj-a4">
        <a className="ui-link" href={`${import.meta.env.BASE_URL}assets/to-gioi-thieu.pdf`} target="_blank" rel="noreferrer">
          <Printer size={18} aria-hidden="true" />
          Tờ giới thiệu một trang A4 để in (PDF)
        </a>
      </p>

      <ChapterRail />

      <section id="van-de" tabIndex={-1} className="ui-sec" aria-labelledby="pj-problem">
        <div className="ui-wrap">
          <header className="ui-head" data-reveal="">
            <h2 id="pj-problem" className="ui-h2">
              “Não bỏng ngô” là gì?
            </h2>
            <p className="ui-lead">
              Popcorn Brain (não bỏng ngô) là khi tâm trí liên tục “nhảy” giữa thông báo, video ngắn và mạng xã hội, nên khó ở lại với việc chậm và sâu như đọc sách hay giải bài.
            </p>
          </header>
          <div data-reveal="open">
            <HoldGather />
          </div>
          <dl className="pj-base" data-reveal="">
            <div>
              <dd>
                <CountUp value={70.9} digits={1} suffix="%" />
                <i style={{ "--v": 0.709 } as CSSProperties} />
              </dd>
              <dt>chưa hiểu rõ hiện tượng Popcorn Brain</dt>
            </div>
            <div>
              <dd>
                <CountUp value={39.5} digits={1} suffix="%" />
                <i style={{ "--v": 0.395 } as CSSProperties} />
              </dd>
              <dt>tự thấy khả năng tập trung tốt hoặc rất tốt</dt>
            </div>
            <div>
              <dd>
                <CountUp value={13.5} digits={1} suffix="%" />
                <i style={{ "--v": 0.135 } as CSSProperties} />
              </dd>
              <dt>giải trí trên thiết bị số từ 2 giờ mỗi ngày trở lên</dt>
            </div>
          </dl>
          <p className="ui-small">Khảo sát đầu vào với 1.338 học sinh, tháng 9/2026.</p>
          <div className="ui-folds pj-folds">
            <Fold icon={<SmallArt id="video" />} title="Video ngắn và khả năng tập trung liên quan thế nào?">
              <p className="ui-p">
                Trong khảo sát, em nào xem video ngắn càng lâu thì thường tự thấy mình tập trung càng kém. Mức liên hệ là{" "}
                <span className="pj-r">r = −0,46</span> (p &lt; 0,001). Con số này cho biết hai điều đi cùng nhau, chưa cho biết điều nào gây ra điều nào.
              </p>
            </Fold>
            <Fold icon={<SmallArt id="shield" />} title="Đây có phải là một loại bệnh không?">
              <p className="ui-p">
                Không. Trong dự án, Popcorn Brain là một khái niệm hành vi để nghiên cứu, không phải chẩn đoán y khoa. Ứng dụng không xếp loại hay gắn nhãn học sinh.
              </p>
            </Fold>
            <Fold icon={<SmallArt id="summit" />} title="Đề tài muốn đạt được điều gì?">
              <ol className="pj-list">
                <li>Tìm hiểu hiện tượng Popcorn Brain ở học sinh THCS.</li>
                <li>Xây dựng mô hình can thiệp có ứng dụng AI nhằm cải thiện khả năng tập trung trong học tập.</li>
              </ol>
            </Fold>
          </div>
        </div>
      </section>

      <div className="ui-sec pj-night">
        <div className="ui-wrap">
          <Suspense fallback={null}>
            <NightFeedBand />
          </Suspense>
        </div>
      </div>

      <section className="ui-sec" data-field="" aria-labelledby="pd-title">
        <div className="ui-wrap">
          <PopcornDemo />
        </div>
      </section>

      <SessionStory />

      <section id="giai-phap" tabIndex={-1} className="ui-sec pj-solutions" aria-labelledby="pj-solutions">
        <div className="ui-wrap">
          <header className="ui-head" data-reveal="">
            <h2 id="pj-solutions" className="ui-h2">
              Bốn cách giúp học sinh tập trung hơn
            </h2>
            <p className="ui-lead">Bấm vào từng màu. Con số lấy từ báo cáo của nhóm, không phải dữ liệu thu từ website.</p>
          </header>
          <div data-reveal="">
            <SolutionPanels />
          </div>
          <div className="ui-folds pj-folds">
            {solutions().map((s) => (
              <Fold key={s.no} icon={<SmallArt id={SOLUTION_ART[s.no - 1]} />} title={s.short} note={`Giải pháp ${s.no}, cách làm và kết quả theo báo cáo`}>
                <div className="pj-sol">
                  <div>
                    <p className="ui-h4">{s.title}</p>
                    <p className="ui-p">{s.about}</p>
                    {s.process && (
                      <ol className="pj-list" aria-label="Quy trình bán tự động">
                        {s.process.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    )}
                    {s.note && <p className="ui-small">{s.note}</p>}
                    <p className="ui-p pj-in-app">{s.inApp}</p>
                  </div>
                  <div className="pj-sol-results">
                    <h4 className="ui-h4">Kết quả theo báo cáo</h4>
                    <ul className="pj-list">
                      {s.results.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                    {s.source && <p className="ui-small">{s.source}</p>}
                  </div>
                </div>
              </Fold>
            ))}
          </div>
        </div>
      </section>

      <section id="trang-web" tabIndex={-1} className="ui-sec" aria-labelledby="pj-inside">
        <div className="ui-wrap">
          <header className="ui-head" data-reveal="">
            <h2 id="pj-inside" className="ui-h2">
              Bên trong trang web
            </h2>
          </header>
          <InsideSite />
        </div>
      </section>

      <section id="ket-qua" tabIndex={-1} className="ui-sec pj-findings" data-ground="night" aria-labelledby="pj-findings">
        <div className="ui-wrap">
          <header className="ui-head" data-reveal="">
            <h2 id="pj-findings" className="ui-h2">
              Sau 7 tuần, điều gì thay đổi?
            </h2>
            <p className="ui-lead">
              Theo báo cáo nghiên cứu của nhóm: 1.338 em trả lời trước, 1.332 em trả lời sau, trong đó {int(REPORTED.students)} em được theo dõi kỹ hơn.
            </p>
          </header>
          <div data-reveal="">
            <ClassOf100 />
          </div>
          <p className="pj-honest">
            Bảy tuần ấy có nhiều hoạt động cùng lúc và chưa có nhóm học sinh khác để đối chiếu, nên mức thay đổi này không thể quy riêng cho Focus Buddy.
          </p>
          <div className="ui-folds pj-folds">
            <Fold icon={<SmallArt id="table" />} title="Bảng số liệu và phép kiểm định" note="Hai bảng trong báo cáo, kèm cách đọc từng ký hiệu">
              <div className="pj-tables">
              <div className="pj-table-block">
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
              <div className="pj-table-block">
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
              <h4 className="ui-h4">Cách đọc các ký hiệu</h4>
              <dl className="pj-legend">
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
            </Fold>
            <Fold icon={<SmallArt id="lens" />} title="Hiểu các con số này thế nào cho đúng?">
              <ul className="pj-list">
                <li>
                  Bộ chỉ số trung bình (thang 1–5) tăng {fmt(REPORTED.after, 2)} − {fmt(REPORTED.before, 2)} = {fmt(change, 2)} điểm.
                </li>
                <li>Đây không phải dữ liệu thu từ website. Dữ liệu mới trên website nằm riêng trên thiết bị của từng học sinh và không được gộp vào các con số này.</li>
                <li>
                  Báo cáo tự nêu hạn chế: thiết kế một nhóm, chưa có nhóm đối chứng độc lập; chưa phân tích theo khối lớp hay giới tính; dữ liệu tự báo cáo có thể bị thiên lệch theo mong muốn xã hội; 7 tuần chưa đủ để biết kết quả có bền qua nhiều học kỳ.
                </li>
                <li>Phương pháp, cách chọn mẫu và cách đo chi tiết: xem báo cáo nghiên cứu của nhóm.</li>
              </ul>
            </Fold>
          </div>
        </div>
      </section>

      <section id="thiet-ke" tabIndex={-1} className="ui-sec pj-method" aria-labelledby="pj-design">
        <div className="ui-wrap">
          <header className="ui-head" data-reveal="">
            <h2 id="pj-design" className="ui-h2">
              Nghiên cứu được tiến hành thế nào?
            </h2>
            <p className="ui-lead">Năm bước, từ tháng 9 đến tháng 11/2026. Tham gia là tự nguyện và cần cha mẹ đồng ý bằng văn bản.</p>
          </header>
          <StudyPath />
          <div className="ui-folds pj-folds">
            <Fold icon={<SmallArt id="survey" />} title="Thiết kế, mẫu và công cụ đo" note="Phần phương pháp trong báo cáo">
              <dl className="pj-legend">
                {DESIGN.map((d) => (
                  <div key={d.term}>
                    <dt>{d.term}</dt>
                    <dd>{d.detail}</dd>
                  </div>
                ))}
              </dl>
              <h4 className="ui-h4">Năm bước, như trong báo cáo</h4>
              <dl className="pj-legend">
                {STUDY_STEPS.map((s) => (
                  <div key={s.dates}>
                    <dt>{s.dates}</dt>
                    <dd>{s.text}</dd>
                  </div>
                ))}
              </dl>
              <p className="ui-p">
                Ứng dụng làm theo cùng nguyên tắc. Phiếu khảo sát 4 câu trước và sau tác động nằm ở trang Hồ sơ nghiên cứu.{" "}
                <Link className="ui-link" to="/nghien-cuu#khao-sat">
                  Mở phiếu khảo sát
                </Link>
              </p>
            </Fold>
            <Fold id="giai-doan" icon={<SmallArt id="dial" />} title="Cách tiến hành 20 phút tập trung vàng" note="Năm bước trong báo cáo và chỗ của từng bước trong ứng dụng">
              <p className="ui-p">
                Mục đích: rèn luyện khả năng duy trì chú ý, hạn chế sao nhãng trong học tập; hình thành thói quen học tập chủ động, kiên trì, biết kiểm soát sự phân tán chú ý và hoàn thành nhiệm vụ; ứng dụng Chatbot AI để cá nhân hóa nhiệm vụ, hướng dẫn thực hành và phản hồi kết quả rèn luyện.
              </p>
              <ol className="pj-stages">
                {STAGES.map((s) => (
                  <li key={s.no}>
                    <h4 className="ui-h4">{s.title}</h4>
                    <p className="ui-p">{s.text}</p>
                    <p className="ui-small">
                      {s.data}.{" "}
                      <Link className="ui-link" to={s.to}>
                        Mở trong ứng dụng
                      </Link>
                    </p>
                  </li>
                ))}
              </ol>
              <CampaignPosterLink assetId="poster-20min-golden" />
            </Fold>
          </div>
        </div>
      </section>

      <section id="o-truong" tabIndex={-1} className="ui-sec" data-field="" aria-labelledby="pj-school">
        <div className="ui-wrap">
          <header className="ui-head" data-reveal="">
            <h2 id="pj-school" className="ui-h2">
              Popcorn Brain Reset ở trường
            </h2>
            <p className="ui-lead">Ảnh, áp phích và phiếu của chiến dịch tại THCS Đồng Giao. Bấm vào ảnh để xem lớn.</p>
          </header>
        </div>
        <SchoolWall />
      </section>

      <section id="rieng-tu" tabIndex={-1} className="ui-sec" aria-labelledby="pj-ethics">
        <div className="ui-wrap">
          <header className="ui-head" data-reveal="">
            <h2 id="pj-ethics" className="ui-h2">
              {say("Dữ liệu của em là của em")}
            </h2>
            <p className="ui-lead">{say("Ba điều luôn đúng khi em ghi chép cho nghiên cứu.")}</p>
          </header>
          <Promises />
          <div className="ui-folds pj-folds">
            <Fold icon={<SmallArt id="locked" />} title="Bảo vệ quyền riêng tư">
              <ul className="pj-list">
                <li>Tham gia tự nguyện, có hộp đồng ý; rút lui và xóa toàn bộ bất cứ lúc nào.</li>
                <li>Chỉ tham gia khi cha mẹ hoặc người giám hộ đã ký Phiếu đồng ý (Phiếu IVd), như báo cáo yêu cầu.</li>
                <li>Mã tham gia ngẫu nhiên (FB-XXXXXX) thay cho tên thật.</li>
                <li>Số điện thoại, email trong ghi chú được ẩn khi xuất tệp và khi gửi cho AI.</li>
                <li>Mỗi bản ghi lưu phiên bản công cụ để phân biệt kết quả giữa các phiên bản.</li>
              </ul>
            </Fold>
            <Fold icon={<SmallArt id="teacher" />} title="Dùng trong lớp học thế nào?">
              <ul className="pj-list">
                <li>Một phiên 20 phút tập trung vàng trong giờ học hoặc giờ tự học.</li>
                <li>Học sinh tự nhìn lại thói quen số qua Nhật ký Dấu chân số.</li>
                <li>Thầy cô mở lớp trên trang, đưa mã cho học sinh, xem ảnh bài làm các em gửi và viết thư trả lời.</li>
                <li>Kết quả nghiên cứu tới tay thầy cô bằng mã QR hoặc tệp, chỉ có mã tham gia, không có tên.</li>
              </ul>
            </Fold>
            <Fold icon={<SmallArt id="lens" />} title="Hạn chế của ứng dụng">
              <ul className="pj-list">
                <li>Chỉ số, số lần xao nhãng và mức hoàn thành là tự báo cáo, có thể thiên lệch.</li>
                <li>Đồng hồ đo thời gian, không đo được sự chú ý; ứng dụng không kiểm tra được chế độ Không làm phiền.</li>
                <li>Dữ liệu trên website không có nhóm đối chứng, nên không chứng minh được hiệu quả.</li>
                <li>Nhiệm vụ do ứng dụng soạn và mức độ khó chưa được nhóm nghiên cứu kiểm định.</li>
                <li>Góp ý của AI có thể sai; dữ liệu trình duyệt có thể mất nếu xóa bộ nhớ.</li>
              </ul>
            </Fold>
            <Fold
              id="ky-thuat"
              className="pj-tech"
              icon={<SmallArt id="device" />}
              title="Thông tin kỹ thuật"
              note="Bản mô phỏng, quy tắc chọn bài, đường đi của dữ liệu và phiên bản"
            >
              <section id="pj-demo" tabIndex={-1} aria-labelledby="pj-demo-title">
                <h3 id="pj-demo-title" className="ui-h3">
                  Bộ chọn nhiệm vụ hoạt động thế nào?
                </h3>
                <p className="ui-p">
                  Chọn một hồ sơ mô phỏng hoặc kéo các thanh trượt. Kết quả do chính bộ quy tắc của ứng dụng tính ra, kèm từng điểm cộng trừ.
                </p>
                <SelectionDemo />
              </section>
              <section id="thuat-toan" tabIndex={-1} aria-labelledby="pj-algo">
                <h3 id="pj-algo" className="ui-h3">
                  Quy tắc chấm điểm nhiệm vụ
                </h3>
            <div className="pj-two">
              <div className="pj-table-wrap" role="region" aria-label="Bảng điểm quy tắc" tabIndex={0}>
                <table className="pj-table">
                  <caption className="ui-sr">Điểm của từng quy tắc</caption>
                  <thead>
                    <tr>
                      <th scope="col">Quy tắc</th>
                      <th scope="col">Điểm</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>{say("Rèn tiêu chí em tự chấm thấp nhất")}</td><td>+{WEIGHTS.weakest}</td></tr>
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
              <ul className="pj-points-list">
                <li>Độ khó hôm nay: năng lượng Thấp/Vừa/Cao → 1/2/3; phiên trước chưa xong → giảm 1 bậc; hai phiên gần nhất hoàn thành tốt (tự chấm ≥ 4) → tăng 1 bậc.</li>
                <li>Nếu học sinh đã đồng ý ghi Nhật ký Dấu chân số 7 ngày, các tín hiệu như thời lượng giải trí cao, lượt học có sao nhãng hoặc nhiệm vụ chưa hoàn thành sẽ cộng +1.5 cho nhiệm vụ rèn tiêu chí tương ứng.</li>
                <li>{say("Chỉ xét nhiệm vụ phù hợp lớp của em. Điểm bằng nhau thì nhiệm vụ em làm ít lần hơn đứng trước, rồi mới theo thứ tự trong ngân hàng.")}</li>
                <li>
                  {`AI (${CHAT_MODEL}) chỉ được chọn trong 6 nhiệm vụ điểm cao nhất (nếu em ghi môn học, bài của môn đó được xếp trước) và phải trả lời đúng định dạng JSON. Sai định dạng, lỗi mạng hoặc quá ${AI_TIMEOUT_MS / 1000} giây thì dùng lại kết quả theo quy tắc.`}
                </li>
                <li>
                  {`Ngân hàng có ${TASK_BANK.length} nhiệm vụ: ${teamTasks} thử thách tình huống của nhóm nghiên cứu đã duyệt và ${appTasks} nhiệm vụ luyện tập bổ trợ (đọc hiểu, quan sát, ghi nhớ, tư duy và học tập theo môn) tách riêng, đang chờ nhóm duyệt.`}
                </li>
              </ul>
            </div>
              </section>
              <section id="du-lieu" tabIndex={-1} aria-labelledby="pj-arch">
                <h3 id="pj-arch" className="ui-h3">
                  Dữ liệu đi đâu?
                </h3>
            <ol className="pj-arch">
              <li>
                <MonitorSmartphone size={20} aria-hidden="true" />
                <h3>Thiết bị của học sinh</h3>
                <ul>
                  <li>React + Vite, chạy cả khi ngoại tuyến</li>
                  <li>Tiến độ học tập lưu trên trình duyệt</li>
                  <li>Hồ sơ nghiên cứu: chỉ khi đồng ý, chỉ trên máy</li>
                  <li>Bộ chọn nhiệm vụ theo quy tắc (ngoại tuyến)</li>
                </ul>
              </li>
              <li>
                <Server size={20} aria-hidden="true" />
                <h3>Supabase</h3>
                <ul>
                  <li>Tài khoản học sinh: chỉ tên đăng nhập và tên gọi, không cần email</li>
                  <li>Tài khoản thầy cô: chỉ tên, trường, email và tên các lớp</li>
                  <li>Lớp học: em nào đã nhập mã lớp, thư của thầy cô, ảnh bài làm em tự gửi (tự xóa sau 60 ngày)</li>
                  <li>Bức tranh của lớp: lúc em đang ngồi 20 phút (xóa khi hết phiên), và ngày giờ mỗi phiên trọn vẹn. Lớp chỉ thấy tổng số</li>
                  <li>Bảng xếp hạng: họ tên và lớp của em nào tự ghi</li>
                  <li>Edge Function chat: xác thực, giới hạn lượt mỗi giờ, nguyên tắc an toàn</li>
                  <li>Edge Function moderate: kiểm duyệt phòng thảo luận</li>
                </ul>
              </li>
              <li>
                <Bot size={20} aria-hidden="true" />
                <h3>Google và Groq</h3>
                <ul>
                  <li>gemini-3.5-flash-lite trả lời trước</li>
                  <li>{CHAT_MODEL} trả lời khi Gemini hết lượt</li>
                  <li>Khóa API chỉ nằm trên máy chủ</li>
                  <li>Chỉ nhận dữ liệu tối thiểu, không có mã tham gia</li>
                </ul>
              </li>
            </ol>
            <p className="ui-p pj-lock">
              <Lock size={18} aria-hidden="true" />
              Dữ liệu nghiên cứu không đi qua máy chủ. Nó chỉ rời thiết bị khi học sinh tự đưa mã QR cho thầy cô quét, hoặc tự xuất tệp CSV/JSON và gửi đi.
            </p>
              </section>
              <section id="phien-ban" tabIndex={-1} aria-labelledby="pj-versions">
                <h3 id="pj-versions" className="ui-h3">
                  Phiên bản và minh bạch
                </h3>
            <dl className="pj-versions">
              <div><dt>Can thiệp</dt><dd><code>{INTERVENTION_VERSION}</code></dd></div>
              <div><dt>Bộ chỉ số</dt><dd><code>{INSTRUMENT_VERSION}</code></dd></div>
              <div><dt>Nhật ký</dt><dd><code>{JOURNAL_VERSION}</code></dd></div>
              <div><dt>Mô hình AI</dt><dd><code>{CHAT_MODEL}</code></dd></div>
            </dl>
            <p>
              Bộ chỉ số Popcorn Brain, Nhật ký Dấu chân số, bộ câu hỏi thử thách và quy trình 5 giai đoạn do nhóm nghiên cứu xây dựng. Mã nguồn ứng dụng, bộ quy tắc chọn nhiệm vụ và các nhiệm vụ đang chờ duyệt được phát triển với sự hỗ trợ của trợ lý lập trình AI (Claude Code) và cần nhóm kiểm tra lại.
            </p>
              </section>
            </Fold>
          </div>
        </div>
      </section>

      <Closing />
    </div>
  );
}
