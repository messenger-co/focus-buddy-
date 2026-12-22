import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, ArrowRight, GraduationCap, ListChecks, TrendingUp, UserRound } from "lucide-react";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { Pick } from "../ui/Pick";
import { Poster } from "../ui/Poster";
import { nextStep, type NextStep } from "./nextStep";
import { CLASS_SCAN_PATH, SUMMARY_QR_ID } from "./paths";
import StepPicture, { type StepPictureId } from "./StepPicture";
import { confirmGuardianForm, grantConsent, type ResearchData } from "./store";
import { TrailArt, TrailList, trailPhases } from "./Trail";
import { useResearch } from "./useResearch";

/** The task on the trail that the suggested next step belongs to. */
export const ON_TRAIL: Partial<Record<NextStep["id"], StepPictureId>> = {
  survey: "pre",
  assess: "index",
  "journal-start": "journal",
  "journal-today": "journal",
  "survey-again": "post",
  "assess-again": "index-again",
  golden: "golden",
  reading: "reading",
};
/** Opens the survey on the round that is due. */
export const roundOf = ({ id }: NextStep) =>
  id === "survey" ? { round: "pre" } : id === "survey-again" ? { round: "post" } : undefined;

/** The anonymous code, one letter to a tile, so it is easy to read out or copy. */
export function CodeTiles({ code }: { code: string }) {
  return (
    <p className="rx-code">
      <span className="ui-sr">{code}</span>
      {[...code].map((c, i) =>
        c === "-" ? (
          <i key={i} aria-hidden="true" />
        ) : (
          <b key={i} aria-hidden="true" style={{ animationDelay: `${i * 60}ms` }}>
            {c}
          </b>
        ),
      )}
    </p>
  );
}

const PROMISES = [
  { picture: "here", text: "Chỉ lưu khi em đồng ý, và chỉ trên thiết bị này. Không gửi lên máy chủ." },
  { picture: "badge", text: "Không cần tên thật: ứng dụng tạo một mã ẩn danh ngẫu nhiên." },
  { picture: "erase", text: "Em có thể dừng và xóa toàn bộ dữ liệu bất cứ lúc nào." },
] as const;

/** What joining means, and the two things that have to be true before it. */
function Join({ onJoined }: { onJoined: () => void }) {
  const [, update] = useResearch();
  const [agreed, setAgreed] = useState(false);
  const [guardian, setGuardian] = useState(false);
  return (
    <section className="rx-join" id="tham-gia" aria-labelledby="rx-join">
      <div>
        <h2 id="rx-join" className="ui-h2">
          Trước khi tham gia
        </h2>
        <ul className="rx-promises">
          {PROMISES.map(({ picture, text }) => (
            <li key={text}>
              <StepPicture id={picture} />
              {text}
            </li>
          ))}
        </ul>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!agreed || !guardian) return;
          update((old) => grantConsent(old, Date.now(), { guardianForm: true }));
          onJoined();
        }}
      >
        <fieldset className="ui-picks">
          <legend>Tham gia là tự nguyện. Em đánh dấu cả hai dòng nhé:</legend>
          <Pick
            title="Em đã đọc thông tin trên, đã hỏi ý kiến bố mẹ hoặc thầy cô và tự nguyện tham gia."
            on={agreed}
            onChange={setAgreed}
          />
          <Pick
            title="Cha mẹ hoặc người giám hộ của em đã ký Phiếu đồng ý (Phiếu IVd) và nộp cho thầy cô."
            on={guardian}
            onChange={setGuardian}
          />
        </fieldset>
        <button type="submit" className="ui-btn" data-size="lg" disabled={!agreed || !guardian}>
          Tham gia nghiên cứu
          <ArrowRight size={20} className="ui-go" aria-hidden="true" />
        </button>
        <p className="ui-small">
          Nghiên cứu thực hiện theo Điều 4 Thông tư 84/2026/TT-BGDĐT về nghiên cứu trên người chưa thành niên: nhà trường
          đã xem xét mức độ an toàn và cha mẹ đồng ý bằng văn bản (Phiếu IVd).
        </p>
      </form>
    </section>
  );
}

/** The student's record on one page: what to do next, the whole walk, and where the rest is kept. */
export default function Hub({ data, now, notice }: { data: ResearchData; now: number; notice?: string }) {
  const [, update] = useResearch();
  const [hot, setHot] = useState<string | null>(null);
  const [fresh, setFresh] = useState(false);
  const navigate = useNavigate();
  const top = useRef<HTMLHeadingElement>(null);
  const joined = data.consent.granted;
  const phases = trailPhases(data);
  const steps = phases.flatMap((p) => p.steps);
  const done = steps.filter((s) => s.state === "done").length;
  const next = nextStep(data, now);
  const waiting = joined ? ON_TRAIL[next.id] : "pre";
  const told = steps.find((s) => s.id === hot);
  // Both rounds are in: the one thing left is to hand them in.
  const finished = steps.every((s) => s.state === "done" || !["pre", "index", "post", "index-again"].includes(s.id));
  return (
    <>
      <header className="ui-top">
        <h1 className="ui-h1">Hồ sơ nghiên cứu của em</h1>
      </header>
      {notice && (
        <p className="ui-note" role="status">
          {notice}
        </p>
      )}
      <section className="rx-hero" data-ground="deep" aria-labelledby="rx-hero" key={joined ? "in" : "out"}>
        <div className="rx-hero-copy">
          {joined ? (
            <>
              {fresh && data.participant && (
                <div className="rx-welcome" role="status">
                  <p>Em đã tham gia. Đây là mã ẩn danh của em, dùng thay cho tên thật:</p>
                  <CodeTiles code={data.participant} />
                </div>
              )}
              <h2 id="rx-hero" className="ui-h2" ref={top} tabIndex={-1}>
                {next.id === "rest" ? next.title : `Việc tiếp theo: ${next.title.charAt(0).toLowerCase()}${next.title.slice(1)}`}
              </h2>
              <p className="ui-lead">{next.why}</p>
              <div className="ui-actions">
                <Link className="ui-btn" data-size="lg" to={next.to} state={roundOf(next)}>
                  {next.action}
                  <ArrowRight size={20} className="ui-go" aria-hidden="true" />
                </Link>
                {finished && (
                  <Link className="ui-btn" data-kind="line" data-size="lg" to={`/nghien-cuu#${SUMMARY_QR_ID}`}>
                    Nộp cho thầy cô
                  </Link>
                )}
              </div>
            </>
          ) : (
            <>
              <h2 id="rx-hero" className="ui-h2">
                Bảy tuần nhìn lại thói quen của chính em
              </h2>
              <p className="ui-lead">
                Em trả lời vài câu hỏi ngắn, ghi lại những lần dùng máy và làm các phiên 20 phút. Cuối đợt, em so với chính
                mình lúc đầu.
              </p>
              <div className="ui-actions">
                <button
                  type="button"
                  className="ui-btn"
                  data-size="lg"
                  onClick={() =>
                    document
                      .getElementById("tham-gia")
                      ?.scrollIntoView?.({ behavior: prefersLessMotion() ? "auto" : "smooth", block: "start" })
                  }
                >
                  Tham gia
                  <ArrowDown size={20} aria-hidden="true" />
                </button>
                <Link className="ui-btn" data-kind="line" data-size="lg" to="/nghien-cuu#bo-chi-so">
                  Tự chấm thử trước
                </Link>
              </div>
            </>
          )}
        </div>
        <div className="rx-hero-art">
          <TrailArt
            steps={steps}
            next={waiting}
            hot={hot}
            onHot={setHot}
            onOpen={(step) => navigate(step.to, { state: step.round ? { round: step.round } : undefined })}
          />
          <p aria-hidden={told ? true : undefined}>
            {told ? (
              <>
                <strong>{told.title}</strong>
                {told.note}
              </>
            ) : joined ? (
              <>
                <strong>
                  Em đã làm {done} trong {steps.length} việc
                </strong>
                Mỗi dấu chân là một việc
              </>
            ) : (
              <>
                <strong>{steps.length} việc trong 7 tuần</strong>
                Mỗi dấu chân là một việc
              </>
            )}
          </p>
        </div>
      </section>

      {joined && !data.consent.guardianFormAt && (
        <div className="ui-note" role="group" aria-label="Phiếu đồng ý của cha mẹ">
          <p>
            Theo kế hoạch nghiên cứu, cha mẹ hoặc người giám hộ cần ký Phiếu đồng ý (Phiếu IVd) trước khi em tham gia. Hãy
            xác nhận khi phiếu đã được ký và nộp cho thầy cô.
          </p>
          <button type="button" className="ui-btn" data-size="sm" onClick={() => update((old) => confirmGuardianForm(old))}>
            Cha mẹ em đã ký Phiếu IVd
          </button>
        </div>
      )}

      <section className="rx-walk" aria-labelledby="rx-walk">
        <h2 id="rx-walk" className="ui-h2">
          {joined ? "Các việc trong 7 tuần" : "Em sẽ làm gì?"}
        </h2>
        <TrailList phases={phases} joined={joined} next={joined ? waiting : undefined} onHot={setHot} />
      </section>

      {!joined && (
        <Join
          onJoined={() => {
            setFresh(true);
            requestAnimationFrame(() => {
              top.current?.focus({ preventScroll: true });
              document.documentElement.scrollTop = 0;
            });
          }}
        />
      )}

      <section className="rx-side" aria-labelledby="rx-side">
        <Poster id="poster-digital-footprint" sizes="(max-width: 899px) 88vw, 340px" />
        <div>
          <h2 id="rx-side" className="ui-h2">
            Xem lại và quản lý
          </h2>
          <ul className="ui-rows">
            {joined && (
              <>
                <li>
                  <Link className="ui-row" to="/nghien-cuu#cac-phien">
                    <span className="ui-row-icon" aria-hidden="true">
                      <ListChecks size={23} />
                    </span>
                    <span className="ui-row-text">
                      <strong>Các phiên 20 phút đã lưu</strong>
                      <small>{data.golden.length ? `${data.golden.length} phiên` : "Chưa có phiên nào"}</small>
                    </span>
                    <ArrowRight size={20} className="ui-go" aria-hidden="true" />
                  </Link>
                </li>
                <li>
                  <Link className="ui-row" to="/nghien-cuu#du-lieu">
                    <span className="ui-row-icon" aria-hidden="true">
                      <UserRound size={23} />
                    </span>
                    <span className="ui-row-text">
                      <strong>Mã ẩn danh và dữ liệu của em</strong>
                      <small>Xem, tải về hoặc xóa</small>
                    </span>
                    <ArrowRight size={20} className="ui-go" aria-hidden="true" />
                  </Link>
                </li>
              </>
            )}
            <li>
              <Link className="ui-row" to="/hanh-trinh">
                <span className="ui-row-icon" aria-hidden="true">
                  <TrendingUp size={23} />
                </span>
                <span className="ui-row-text">
                  <strong>Tiến trình của em</strong>
                  <small>Biểu đồ từ chính số liệu em ghi</small>
                </span>
                <ArrowRight size={20} className="ui-go" aria-hidden="true" />
              </Link>
            </li>
            <li>
              <Link className="ui-row" to={CLASS_SCAN_PATH}>
                <span className="ui-row-icon" aria-hidden="true">
                  <GraduationCap size={23} />
                </span>
                <span className="ui-row-text">
                  <strong>Dành cho thầy cô</strong>
                  <small>Quét mã QR của từng em, gộp thành số liệu của lớp</small>
                </span>
                <ArrowRight size={20} className="ui-go" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
