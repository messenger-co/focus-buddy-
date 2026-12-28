import { useContext, useMemo, useRef, useState } from "react";
import { ReaderContext } from "../foundation/reader";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { decimal } from "../foundation/language";
import { useReveal } from "../foundation/motion";
import { useOnline } from "../foundation/useOnline";
import { goldenWeekly } from "../research/analysis";
import { summarize } from "../research/classSummary";
import { CLASS_SCAN_PATH, SUMMARY_QR_ID, URGE_CURVE_ID } from "../research/paths";
import { useResearch } from "../research/useResearch";
import { vietnamDay, type FocusSession } from "../state";
import { readFlow } from "./flow";
import IdeaCard from "./ideas/IdeaCard";
import { BalanceScene, HalfLineScene, HandInScene, HiddenClockScene, StepBackScene, TogetherScene, UrgeScene } from "./ideas/scenes";
import { useOpenLine, waitingLine } from "./openLine";
import { paperScreenMinutes, useScreenTime } from "./PaperScreen";
import { FAMILY_GOLDEN_PATH, GOLDEN_TASK_PATH } from "./prefix";
import { SUPPORTS, supportsToday } from "./supports";
import "./ideas/ideas.css";
import "./hub.css";

const offFrom = (id: (typeof SUPPORTS)[number]["id"]) => SUPPORTS.find((s) => s.id === id)!.offFrom;
const one = (n: number) => decimal(n, Number.isInteger(n) ? 0 : 1);
/** Weeks count from the student's first session: "Tuần đầu", then "Tuần thứ 2", … */
const weekName = (week: number) => (week === 1 ? "Tuần đầu" : `Tuần thứ ${week}`);

/** What each press on a scene shows. */
const HALF_LINE = ["Bấm xem cách làm", "Hết giờ: dừng bút giữa câu", "Hôm sau: mở ra đúng câu đó", "Viết tiếp luôn"] as const;
const STEP_BACK = ["Bấm xem từng tuần", "Tuần 3: thôi nhắc chuẩn bị", "Tuần 5: em tự canh giờ", "Tuần 7: em tự chọn bài"] as const;
const TOGETHER = ["Bấm thử tạo mã", "Máy con hiện mã 4 số", "Bố mẹ nhập đúng mã", "Cả nhà cùng cất máy"] as const;
/** The strokes that fit in the margin of the drawn sheet. */
const MOST_STROKES = 15;

/**
 * The countdown page's window onto the 5-step research session: its seven ideas, each one
 * a scene to try, and where this student stands in it, from data on this device only.
 */
export default function GoldenHub({ sessions, now }: { sessions: readonly FocusSession[]; now: number }) {
  const teaching = useContext(ReaderContext) === "teacher";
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
  const waiting = waitingLine(useOpenLine(), sessions);

  // What the student tried on the scenes. It is play: nothing here is saved.
  const [half, setHalf] = useState(0);
  const [strokes, setStrokes] = useState(0);
  const [backStep, setBackStep] = useState(0);
  const [clockOpen, setClockOpen] = useState(false);
  const [together, setTogether] = useState(0);
  const [span, setSpan] = useState<"today" | "week">("today");
  const [read, setRead] = useState(false);
  const root = useRef<HTMLElement>(null);
  useReveal(root);

  return (
    <section ref={root} className="gh" data-tone="golden" aria-labelledby="gh-title">
      <div className="gh-copy">
        <div>
          <h2 id="gh-title" className="ui-h2">
            Muốn app dẫn từng bước?
          </h2>
          <p className="ui-p">
            Phiên 5 bước của đề tài: nhận nhiệm vụ, tắt thông báo, làm 20 phút trên giấy, tự đánh giá rồi nhận phản hồi.
            Trong phiên có bảy ý tưởng dưới đây. Bấm vào từng hình để thử, app không lưu gì.
          </p>
        </div>
        <Link className="ui-btn" data-size="lg" to={GOLDEN_TASK_PATH}>
          Bắt đầu phiên 5 bước
          <ArrowRight size={19} className="ui-go" aria-hidden="true" />
        </Link>
      </div>

      <ul className="idea" data-reveal="open">
        <li data-wide="">
          <IdeaCard
            title="Dừng giữa câu"
            scene={<HalfLineScene step={half} />}
            say={HALF_LINE[half]}
            tried={half > 0}
            onTry={() => setHalf((n) => (n + 1) % HALF_LINE.length)}
            what="Hết 20 phút, em để câu cuối viết dở và gõ lại mấy chữ đầu của nó. Phiên sau mở ra đúng câu đó, nên em biết ngay phải viết gì."
            mine={
              waiting ? (
                <>
                  Câu đang chờ em: <strong>“{waiting.words}…”</strong>
                </>
              ) : (
                "Chưa có câu nào đang chờ. Em để dành được một câu khi hết phiên."
              )
            }
          />
        </li>

        <li>
          <IdeaCard
            title="Đếm cơn thèm"
            scene={<UrgeScene count={strokes} />}
            say={strokes ? `${strokes} vạch ở lề phiếu` : "Bấm thử gạch một vạch"}
            tried={strokes > 0}
            onTry={() => setStrokes((n) => (n >= MOST_STROKES ? 0 : n + 1))}
            what="Mỗi lần muốn cầm điện thoại, em gạch một vạch ở lề phiếu. Xong phiên, em nhập số vạch."
            mine={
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
            {firstUrge && (
              <Link className="ui-link" to={`/hanh-trinh#${URGE_CURVE_ID}`}>
                Xem biểu đồ theo tuần của em
              </Link>
            )}
          </IdeaCard>
        </li>

        <li>
          <IdeaCard
            title="Buddy rút lui"
            scene={<StepBackScene stage={backStep} />}
            say={STEP_BACK[backStep]}
            tried={backStep > 0}
            onTry={() => setBackStep((n) => (n + 1) % STEP_BACK.length)}
            what={`App bớt dần việc giúp em: Buddy thôi nhắc chuẩn bị từ tuần thứ ${offFrom("reminder")}, em tự canh giờ từ tuần thứ ${offFrom("clock")}, em tự chọn bài từ tuần thứ ${offFrom("suggestion")}.`}
            mine={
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
        </li>

        <li>
          <IdeaCard
            title="Giấu đồng hồ"
            scene={<HiddenClockScene open={clockOpen} />}
            say={clockOpen ? "Đủ 20 phút rồi" : "Bấm mở xem giờ"}
            tried={clockOpen}
            onTry={() => setClockOpen((v) => !v)}
            what="Trong phiên không có số đếm ngược. Cuối phiên em đoán đã bao lâu, rồi app đặt cạnh thời gian thật."
            mine={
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
        </li>

        <li>
          <IdeaCard
            title="Con canh giờ cho bố mẹ"
            scene={<TogetherScene step={together} />}
            say={TOGETHER[together]}
            tried={together > 0}
            onTry={() => setTogether((n) => (n + 1) % TOGETHER.length)}
            what="Em tạo mã 4 số, bố mẹ nhập mã trên máy của bố mẹ, rồi cả nhà cùng cất điện thoại 20 phút."
            mine={
              online
                ? "Tạo mã ở bước 2 “Cất điện thoại” của phiên 5 bước."
                : "Cần mạng để tạo mã; máy đang ngoại tuyến."
            }
          >
            <Link className="ui-link" to={FAMILY_GOLDEN_PATH}>
              Trang bố mẹ nhập mã
            </Link>
          </IdeaCard>
        </li>

        <li>
          <IdeaCard
            title="Giấy và màn hình"
            scene={<BalanceScene paper={minutes[span].paper} screen={minutes[span].screen} />}
            say={span === "today" ? "Bấm xem 7 ngày qua" : "Bấm xem hôm nay"}
            tried={false}
            onTry={() => setSpan((v) => (v === "today" ? "week" : "today"))}
            what="Phút trên giấy là các phiên 20 phút có nhiệm vụ. Phút trên màn hình là lúc em dùng Focus Buddy. Chỉ đo trên máy này."
            mine={
              span === "today" ? (
                <>
                  Hôm nay: <strong>{minutes.today.paper}</strong> phút trên giấy,{" "}
                  <strong>{minutes.today.screen}</strong> phút trên màn hình.
                </>
              ) : (
                <>
                  7 ngày qua: <strong>{minutes.week.paper}</strong> phút trên giấy,{" "}
                  <strong>{minutes.week.screen}</strong> phút trên màn hình.
                </>
              )
            }
          />
        </li>

        <li data-wide="late">
          <IdeaCard
            title="Nộp bằng mã QR"
            scene={<HandInScene read={read} />}
            say={read ? "Kết quả hiện bằng lời" : "Bấm thử quét mã"}
            tried={read}
            onTry={() => setRead((v) => !v)}
            what="Cuối đợt, máy em hiện một mã QR ẩn danh. Thầy cô quét bằng camera hoặc Zalo, kết quả hiện bằng lời và gộp vào lớp."
            mine={qrReady ? "Mã QR của em đã sẵn sàng." : "Mở sau khi em đồng ý tham gia và có Phiếu IVd của phụ huynh."}
          >
            {teaching ? (
              <Link className="ui-link" to={CLASS_SCAN_PATH}>
                Trang quét của thầy cô
              </Link>
            ) : (
              <Link className="ui-link" to={`/nghien-cuu#${SUMMARY_QR_ID}`}>
                Mở mã QR của em
              </Link>
            )}
          </IdeaCard>
        </li>
      </ul>
    </section>
  );
}
