import { Link, useLocation } from "react-router-dom";
import { ArrowRight, BookOpen, Hourglass, Smartphone } from "lucide-react";
import { NIGHT_FEED_PATH } from "../feed/paths";
import { useResearch } from "../research/useResearch";
import { Fold } from "../ui/Fold";
import { Poster } from "../ui/Poster";
import { SegmentedLinks } from "../ui/Segmented";
import SmallArt, { type SmallArtId } from "../ui/scene/SmallArt";
import DetoxDay from "./DetoxDay";
import ReadingBook from "./ReadingBook";
import "./detox.css";

const PATH = "/popcorn-detox";
const TABS = [
  { to: PATH, label: "Thử thách 24 giờ" },
  { to: `${PATH}#doc-sau`, label: "Đọc sâu" },
] as const;

const OTHER_WAYS: { art: SmallArtId; title: string; note: string; text: string }[] = [
  {
    art: "fanpage",
    title: "Fanpage “Popcorn Brain Reset”",
    note: "Mẹo tập trung và bài của học sinh",
    text: "Nhóm nghiên cứu lập và quản trị fanpage, đăng kiến thức về Popcorn Brain, cảnh báo tác hại khi lạm dụng thiết bị số, mẹo rèn sự tập trung và sản phẩm sáng tạo của học sinh. Hỏi thầy cô để có đường dẫn fanpage của trường.",
  },
  {
    art: "comic",
    title: "Bản tin “Popcorn Brain”",
    note: "Thi sáng tác truyện tranh",
    text: "Chủ đề “Popcorn Brain – Tắt nhịp sao nhãng, bật tư duy sâu”. Bài tiêu biểu được trưng bày ở thư viện và đăng lên fanpage.",
  },
  {
    art: "dance",
    title: "Vận động tập thể theo nhịp điệu",
    note: "Dân vũ “Wavin' Flag”",
    text: "Nhóm đề xuất dân vũ “Wavin' Flag” để cơ thể giải phóng dopamine và endorphin một cách tự nhiên, thay cho kích thích từ video ngắn.",
  },
  {
    art: "device",
    title: "Dùng thiết bị số chủ động",
    note: "Mở máy là có việc cần làm",
    text: "Chuyển từ lướt vô thức sang dùng có mục tiêu học tập rõ ràng và giới hạn thời gian hợp lý, ví dụ tham gia sân chơi học thuật IOE, Violympic.",
  },
];

/**
 * Solution 1 of the report, the POPCORN BRAIN DETOX campaign: its two activities
 * a student does in the app, one at a time, then what else the campaign holds.
 */
export default function DetoxPage() {
  const [data] = useResearch();
  const reading = useLocation().hash === "#doc-sau";
  return (
    <div className="ui-page dx" data-tone="detox" data-no-reveal="" id={reading ? "doc-sau" : "thu-thach-24h"}>
      <header className="ui-top">
        <h1 className="ui-h1">Popcorn Brain Detox</h1>
        <SegmentedLinks label="Hoạt động của chiến dịch" current={TABS[reading ? 1 : 0].to} options={TABS} />
      </header>

      <div className="dx-tab" key={reading ? "read" : "day"} data-from={reading ? "right" : "left"}>
        {reading ? <ReadingBook data={data} /> : <DetoxDay data={data} />}
      </div>

      <section className="dx-more" aria-labelledby="dx-more">
        <div className="dx-more-list">
          <h2 id="dx-more" className="ui-h2">
            Chiến dịch còn có gì?
          </h2>
          <p className="ui-lead">Khẩu hiệu: “Giảm lướt vô thức – Tăng trải nghiệm – Rèn luyện tập trung”.</p>
          <div className="ui-folds">
            {OTHER_WAYS.map(({ art, title, note, text }) => (
              <Fold
                key={title}
                icon={<SmallArt id={art} />}
                title={title}
                note={note}
              >
                <p className="ui-p">{text}</p>
              </Fold>
            ))}
          </div>
          <Link className="ui-link" to={TABS[reading ? 0 : 1].to}>
            {reading ? <Hourglass size={19} aria-hidden="true" /> : <BookOpen size={19} aria-hidden="true" />}
            {reading ? "Thử thách 24 giờ không Bỏng ngô" : "Nhật ký đọc sâu mỗi tuần"}
            <ArrowRight size={18} className="ui-go" aria-hidden="true" />
          </Link>
          <Link className="ui-link" to={NIGHT_FEED_PATH}>
            <Smartphone size={19} aria-hidden="true" />
            Vì sao mình cứ lướt mãi? Thử làm bảng tin một đêm
            <ArrowRight size={18} className="ui-go" aria-hidden="true" />
          </Link>
        </div>
        <div className="dx-posters">
          <Poster id="poster-detox" sizes="(max-width: 899px) 46vw, 270px" />
          <Poster id="poster-fanpage-launch" sizes="(max-width: 899px) 46vw, 270px" />
        </div>
      </section>
    </div>
  );
}
