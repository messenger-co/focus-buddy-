import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import DataView from "./DataView";
import Hub, { ON_TRAIL, roundOf } from "./Hub";
import IndexCard from "./IndexCard";
import Journal7 from "./Journal7";
import JoinPrompt from "./JoinPrompt";
import { nextStep } from "./nextStep";
import { SUMMARY_QR_ID } from "./paths";
import Sessions from "./Sessions";
import StepPicture, { type StepPictureId } from "./StepPicture";
import type { ResearchData } from "./store";
import SummaryQR from "./SummaryQR";
import Survey from "./Survey";
import { useResearch } from "./useResearch";
import "./record.css";

const PATH = "/nghien-cuu";

type View = {
  title: string;
  /** The picture the task had on its card in the hub. */
  picture: StepPictureId;
  lead: string;
  /** Said in "Để lưu …, em cần tham gia" before the student has joined; without it the page is open to everyone. */
  needs?: string;
  /** Ends with the next task once this one is done. */
  leadsOn?: boolean;
  body: (data: ResearchData, leave: () => void) => ReactNode;
};

/** One thing to do per screen; each has its own address, so other pages can link to it. */
const VIEWS: Record<string, View> = {
  "khao-sat": {
    title: "Phiếu khảo sát",
    picture: "form",
    lead: "Bốn câu hỏi ngắn về Popcorn Brain. Em làm lần 1 khi bắt đầu và lần 2 khi kết thúc đợt nghiên cứu.",
    needs: "phiếu khảo sát",
    leadsOn: true,
    body: (data) => <Survey data={data} />,
  },
  "bo-chi-so": {
    title: "Tự chấm 5 tiêu chí",
    picture: "index",
    lead: "Đây là Bộ chỉ số Popcorn Brain. Em chấm trung thực: 1 sao là thấp nhất, 5 sao là cao nhất.",
    leadsOn: true,
    body: (data) => <IndexCard data={data} />,
  },
  "nhat-ky": {
    title: "Nhật ký Dấu chân số",
    picture: "journal",
    lead: "Trong 7 ngày liên tiếp, em ghi lại mỗi lần dùng thiết bị số, kể cả để giải trí. Ghi trung thực, không cần hoàn hảo.",
    needs: "nhật ký",
    leadsOn: true,
    body: (data) => <Journal7 data={data} />,
  },
  "cac-phien": {
    title: "Các phiên 20 phút",
    picture: "golden",
    lead: "Mỗi chiếc đèn là một phiên em đã làm. Đèn sáng hết cỡ là đủ 20 phút.",
    needs: "các phiên",
    body: (data) => <Sessions data={data} />,
  },
  [SUMMARY_QR_ID]: {
    title: "Nộp cho thầy cô",
    picture: "send",
    lead: "Cuối đợt, thầy cô quét một mã QR trên máy của em là xong. Không cần gửi tệp, không cần tài khoản.",
    needs: "và nộp kết quả",
    body: (data) => <SummaryQR data={data} />,
  },
  "du-lieu": {
    title: "Dữ liệu của em",
    picture: "here",
    lead: "Mọi thứ em ghi chỉ nằm trên thiết bị này. Em xem, tải về hoặc xóa lúc nào cũng được.",
    needs: "dữ liệu",
    body: (data, leave) => <DataView data={data} onDeleted={leave} />,
  },
};

/** What comes after the task on this screen, once it is done. */
function NextUp({ data, here }: { data: ResearchData; here: string }) {
  const next = nextStep(data, Date.now());
  if (next.to === here || next.id === "join") return null;
  const picture = ON_TRAIL[next.id];
  return (
    <section className="rx-next" aria-labelledby="rx-next">
      {picture && <StepPicture id={picture} />}
      <div>
        <h2 id="rx-next" className="ui-h3">
          {next.id === "rest" ? next.title : `Việc tiếp theo: ${next.title.charAt(0).toLowerCase()}${next.title.slice(1)}`}
        </h2>
        <p className="ui-p">{next.why}</p>
      </div>
      <Link className="ui-btn" to={next.to} state={roundOf(next)}>
        {next.action}
        <ArrowRight size={19} className="ui-go" aria-hidden="true" />
      </Link>
    </section>
  );
}

/** The top of a task's screen. Its picture moves once as the screen opens, then rests. */
function Head({ view }: { view: View }) {
  const [live, setLive] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLive(false), 2600);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <header className="rx-head">
      <Link className="ui-link" to={PATH}>
        <ArrowLeft size={19} aria-hidden="true" />
        Hồ sơ của em
      </Link>
      <div>
        <h1 className="ui-h1">{view.title}</h1>
        <p className="ui-lead">{view.lead}</p>
      </div>
      <span className="rx-picture" data-live={live || undefined}>
        <StepPicture id={view.picture} />
      </span>
    </header>
  );
}

/**
 * The student's own research record. The plain address shows the whole walk and
 * the one thing to do next; every task opens on a screen of its own.
 */
export default function ResearchPage() {
  const [data] = useResearch();
  const [now] = useState(() => Date.now());
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();
  const id = decodeURIComponent(useLocation().hash.slice(1));
  const view = VIEWS[id];
  if (!view)
    return (
      <div className="ui-page rx" data-tone="trace" data-no-reveal="">
        <div className="rx-view" key="hub">
          <Hub data={data} now={now} notice={notice} />
        </div>
      </div>
    );
  return (
    <div className="ui-page rx" data-tone="trace" data-no-reveal="" id={id}>
      <div className="rx-view" key={id} data-at={id}>
        <Head view={view} />
        {view.needs && !data.consent.granted ? (
          <JoinPrompt what={view.needs} />
        ) : (
          view.body(data, () => {
            setNotice("Đã xóa dữ liệu nghiên cứu.");
            navigate(PATH);
          })
        )}
        {view.leadsOn && data.consent.granted && <NextUp data={data} here={`${PATH}#${id}`} />}
      </div>
    </div>
  );
}
