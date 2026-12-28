import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { TASK_BANK } from "../golden/taskBank";
import { SAMPLE_PATH, sampleRole } from "../sample/role";
import "./inside-site.css";

/** Pictures of the site itself (public/assets/app), taken from the look round with made-up data. */
type Shot = { file: string; alt: string };
type View = { id: string; title: string; text: string; phone?: boolean; shots: readonly Shot[] };
const VIEWS: readonly View[] = [
  {
    id: "hoc",
    title: "Một buổi học của học sinh",
    text: `Em chọn một trong ${TASK_BANK.length} việc làm trên giấy rồi úp máy xuống. Đủ 20 phút, chuông reo và đáp án mở ra để em tự so.`,
    phone: true,
    shots: [
      { file: "viec", alt: "Trang chọn việc trên điện thoại, mỗi việc là một thẻ có hình" },
      { file: "dong-ho", alt: "Đồng hồ 20 phút chạy toàn màn hình, bên dưới là các bước làm trên giấy" },
      { file: "dap-an", alt: "Hết giờ, đáp án tham khảo mở ra cùng một chiếc chìa khóa" },
    ],
  },
  {
    id: "chuyen",
    title: "Câu chuyện bảy tập",
    text: "Mỗi tập là một câu đố giải trên giấy. Đủ 20 phút thì em so kết quả và tập sau mở, nên hôm sau em có lí do quay lại.",
    shots: [{ file: "vu-an", alt: "Trang Quả chuông không người kéo: gác chuông ban đêm và bảy tập truyện, ba tập đầu đã mở" }],
  },
  {
    id: "cua",
    title: "Bảy cánh cửa",
    text: "Mỗi phiên trọn 20 phút cho em một chìa khóa. Sau mỗi cửa là một thí nghiệm ngắn, để em thấy sự chú ý của mình làm việc ra sao.",
    shots: [{ file: "cua", alt: "Trang bảy cánh cửa: ba cửa đã mở, cửa số 4 mở được, các cửa còn lại chưa thấy lỗ khóa" }],
  },
  {
    id: "co",
    title: "Góc thầy cô",
    text: "Thầy cô mở lớp bằng một mã sáu ký tự, xem ảnh bài làm các em gửi, rồi viết thư cho cả lớp hoặc cho từng em.",
    shots: [{ file: "bai-lam", alt: "Sổ lớp 8A của thầy cô, ở mục Bài làm có ảnh những trang giấy học sinh đã gửi" }],
  },
  {
    id: "lop",
    title: "Kết quả của cả lớp",
    text: "Thầy cô quét mã QR trên máy của từng em. Trang cộng số liệu của lớp và chỉ biết mã tham gia, không biết tên.",
    shots: [{ file: "ket-qua", alt: "Kết quả lớp 8A của 14 em: số phiên, số sao tự chấm, phiếu khảo sát và nhật ký" }],
  },
];
/** What cannot be seen on a picture. */
const FACTS = [
  "Việc nào cũng có hướng dẫn khi bí và đáp án để so",
  "Mở một lần khi có mạng, sau đó dùng được cả khi mất mạng",
  "Không có quảng cáo",
  "Hơn 800 phép thử tự động chạy trước mỗi lần cập nhật",
];

/** What the site looks like at work: pick a part, and its screen comes up beside it. */
export default function InsideSite() {
  const [picked, setPicked] = useState(0);
  const id = useId();
  const view = VIEWS[picked];
  return (
    <div className="ins">
      <div className="ins-list">
        {VIEWS.map((one, i) => (
          <div key={one.id} className="ins-one" data-on={i === picked || undefined}>
            <h3>
              <button type="button" aria-expanded={i === picked} aria-controls={`${id}-${one.id}`} onClick={() => setPicked(i)}>
                {one.title}
              </button>
            </h3>
            <div id={`${id}-${one.id}`} className="ins-text">
              <p>{one.text}</p>
            </div>
          </div>
        ))}
        {!sampleRole() && (
          <Link className="ui-btn ins-try" data-kind="gold" to={SAMPLE_PATH}>
            Tự bấm thử, không cần tài khoản
            <ArrowRight size={19} className="ui-go" aria-hidden="true" />
          </Link>
        )}
      </div>
      <figure className="ins-stage" data-ground="night" data-panel="">
        <div key={view.id} className="ins-shots" data-phone={view.phone || undefined}>
          {view.shots.map((shot) => (
            <img
              key={shot.file}
              src={`${import.meta.env.BASE_URL}assets/app/${shot.file}.webp`}
              alt={shot.alt}
              width={view.phone ? 560 : 1360}
              height={view.phone ? 1149 : 850}
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>
        <figcaption>Ảnh chụp màn hình thật, với dữ liệu mẫu</figcaption>
      </figure>
      <ul className="ins-facts">
        {FACTS.map((fact) => (
          <li key={fact}>
            <Check size={19} aria-hidden="true" />
            {fact}
          </li>
        ))}
      </ul>
    </div>
  );
}
