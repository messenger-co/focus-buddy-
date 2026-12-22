import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Hourglass, PenLine, QrCode, Sprout, Users } from "lucide-react";
import { decimal } from "../foundation/language";
import { useOnline } from "../foundation/useOnline";
import { goldenWeekly } from "../research/analysis";
import { summarize } from "../research/classSummary";
import { CLASS_SCAN_PATH, SUMMARY_QR_ID, URGE_CURVE_ID } from "../research/paths";
import { useResearch } from "../research/useResearch";
import { vietnamDay, type FocusSession } from "../state";
import { Fold } from "../ui/Fold";
import { readFlow } from "./flow";
import { paperScreenMinutes, useScreenTime } from "./PaperScreen";
import { FAMILY_GOLDEN_PATH, GOLDEN_TASK_PATH } from "./prefix";
import { SUPPORTS, supportsToday } from "./supports";
import "./hub.css";

const offFrom = (id: (typeof SUPPORTS)[number]["id"]) => SUPPORTS.find((s) => s.id === id)!.offFrom;
const one = (n: number) => decimal(n, Number.isInteger(n) ? 0 : 1);
/** Weeks count from the student's first session: "Tuần đầu", then "Tuần thứ 2", … */
const weekName = (week: number) => (week === 1 ? "Tuần đầu" : `Tuần thứ ${week}`);

/** One part of the session: where the student stands on the row, what it does inside. */
function Part({ icon, title, what, now, children }: { icon: ReactNode; title: string; what: string; now: ReactNode; children?: ReactNode }) {
  return (
    <Fold
      icon={
        <span className="ui-row-icon" aria-hidden="true">
          {icon}
        </span>
      }
      title={title}
      note={now}
    >
      <div className="gh-body">
        <p>{what}</p>
        {children && <div className="ui-actions">{children}</div>}
      </div>
    </Fold>
  );
}

/**
 * The countdown page's window onto the 5-step research session: what each of its parts
 * does and where this student stands in it, from data on this device only.
 */
export default function GoldenHub({ sessions, now }: { sessions: readonly FocusSession[]; now: number }) {
  const [research] = useResearch();
  // The support schedule's start and the student's own choices live in the 5-step flow.
  const [flow] = useState(readFlow);
  const online = useOnline();
  const today = vietnamDay(now);
  const { since, week, supports } = supportsToday(
    flow.since,
    research.golden.map((g) => g.date),
    flow.supportOverrides,
    today,
  );
  const supportsOn = SUPPORTS.filter((s) => supports[s.id]).map((s) => s.vi);
  const nextOff = SUPPORTS.find((s) => s.offFrom > week);

  const urgeWeeks = useMemo(
    () => goldenWeekly(research).filter((w) => w.avgPhoneUrges !== null),
    [research],
  );
  const firstUrge = urgeWeeks[0];
  const lastUrge = urgeWeeks[urgeWeeks.length - 1];
  const lastFelt = [...research.golden].reverse().find((g) => g.feltMinutes !== null);
  const minutes = paperScreenMinutes(sessions, now, useScreenTime(now));
  const qrReady = useMemo(() => summarize(research) !== null, [research]);

  return (
    <section className="gh" data-tone="golden" aria-labelledby="gh-title">
      <div className="gh-copy">
        <h2 id="gh-title" className="ui-h2">
          Muốn app dẫn từng bước?
        </h2>
        <p className="ui-p">
          Phiên 5 bước của đề tài: nhận nhiệm vụ, tắt thông báo, làm 20 phút trên giấy, tự đánh giá rồi nhận phản hồi.
          Sáu phần sau đây nằm trong phiên này. Số liệu là của em và chỉ lưu trên máy này.
        </p>
        <Link className="ui-btn" to={GOLDEN_TASK_PATH}>
          Bắt đầu phiên 5 bước
          <ArrowRight size={19} className="ui-go" aria-hidden="true" />
        </Link>
      </div>

      <div className="ui-folds">
        <Part
          icon={<PenLine size={22} />}
          title="Đếm cơn thèm"
          what="Mỗi lần muốn cầm điện thoại, em gạch một vạch ở lề phiếu. Xong phiên, em nhập số vạch."
          now={
            !firstUrge ? (
              "Chưa có phiên nào nhập số vạch."
            ) : firstUrge === lastUrge ? (
              <>
                {weekName(firstUrge.week)}: trung bình <strong>{one(firstUrge.avgPhoneUrges!)}</strong> lần muốn cầm
                điện thoại mỗi phiên.
              </>
            ) : (
              <>
                {weekName(firstUrge.week)}: trung bình <strong>{one(firstUrge.avgPhoneUrges!)}</strong> lần muốn cầm
                điện thoại mỗi phiên. {weekName(lastUrge.week)}: <strong>{one(lastUrge.avgPhoneUrges!)}</strong> lần.
              </>
            )
          }
        >
          {firstUrge && <Link className="ui-link" to={`/hanh-trinh#${URGE_CURVE_ID}`}>Xem biểu đồ theo tuần của em</Link>}
        </Part>

        <Part
          icon={<Sprout size={22} />}
          title="Buddy rút lui"
          what={`App bớt dần việc giúp em: Buddy thôi nhắc chuẩn bị từ tuần thứ ${offFrom("reminder")}, em tự canh giờ từ tuần thứ ${offFrom("clock")}, em tự chọn bài từ tuần thứ ${offFrom("suggestion")}.`}
          now={
            !since ? (
              "Lịch tính từ ngày em làm phiên đầu tiên. Lúc đầu app giúp đủ cả 3 việc."
            ) : (
              <>
                Em đang ở tuần thứ {week}.{" "}
                {supportsOn.length ? `App còn giúp: ${supportsOn.join(", ")}.` : "App không dẫn nữa, chỉ ghi lại."}
                {nextOff && ` Từ tuần thứ ${nextOff.offFrom}, “${nextOff.vi}” sẽ tắt.`}
              </>
            )
          }
        />

        <Part
          icon={<Hourglass size={22} />}
          title="Giấu đồng hồ"
          what="Trong phiên không có số đếm ngược. Cuối phiên em đoán đã bao lâu, rồi app đặt cạnh thời gian thật."
          now={
            lastFelt ? (
              <>
                Lần gần nhất: em đoán <strong>{lastFelt.feltMinutes}</strong> phút, đồng hồ đo{" "}
                <strong>{Math.round(lastFelt.focusedMinutes)}</strong> phút.
              </>
            ) : (
              "Chưa có lần đoán nào."
            )
          }
        />

        <Part
          icon={<Users size={22} />}
          title="Con canh giờ cho bố mẹ"
          what="Em tạo mã 4 số, bố mẹ nhập mã trên máy của bố mẹ, rồi cả nhà cùng cất điện thoại 20 phút."
          now={
            online
              ? "Tạo mã ở bước 2 “Không làm phiền” của phiên 5 bước."
              : "Cần mạng để tạo mã; máy đang ngoại tuyến."
          }
        >
          <Link className="ui-link" to={FAMILY_GOLDEN_PATH}>Trang bố mẹ nhập mã</Link>
        </Part>

        <Part
          icon={<BookOpen size={22} />}
          title="Giấy và màn hình"
          what="Phút trên giấy là các phiên 20 phút có nhiệm vụ. Phút trên màn hình là lúc em dùng Focus Buddy. Chỉ đo trên máy này."
          now={
            <>
              Hôm nay: <strong>{minutes.today.paper}</strong> phút trên giấy,{" "}
              <strong>{minutes.today.screen}</strong> phút trên màn hình. 7 ngày qua: {minutes.week.paper} phút giấy,{" "}
              {minutes.week.screen} phút màn hình.
            </>
          }
        />

        <Part
          icon={<QrCode size={22} />}
          title="Nộp bằng mã QR"
          what="Cuối đợt, máy em hiện mã QR tóm tắt ẩn danh. Thầy cô quét bằng camera điện thoại hoặc Zalo, kết quả hiện bằng lời và được gộp vào lớp."
          now={
            qrReady
              ? "Mã QR của em đã sẵn sàng."
              : "Mở sau khi em đồng ý tham gia và có Phiếu IVd của phụ huynh."
          }
        >
          <Link className="ui-link" to={`/nghien-cuu#${SUMMARY_QR_ID}`}>Mở mã QR của em</Link>
          <Link className="ui-link" to={CLASS_SCAN_PATH}>Trang quét của thầy cô</Link>
        </Part>
      </div>
    </section>
  );
}
