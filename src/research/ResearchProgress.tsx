import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { SPRING_LAYOUT } from "../foundation/motionTokens";
import { Fold } from "../ui/Fold";
import {
  changes,
  distractionChange,
  goldenSeries,
  goldenStats,
  goldenWeekly,
  indexSeries,
  isFullSession,
  PURPOSE_ORDER,
  usageByDay,
  usageTotals,
} from "./analysis";
import { countedWeeks, measuredDays, num, questions, two, type QuestionId } from "./answers";
import { Curve, MeasuredRows, PurposeDays, PurposeShare, SessionColumns, StarRows } from "./charts";
import { dm, dmy, PURPOSES, spellMinutes } from "./labels";
import { URGE_CURVE_ID } from "./paths";
import StepPicture, { type StepPictureId } from "./StepPicture";
import { CRITERIA, type ResearchData } from "./store";

const signed = (n: number, show = num) => (n > 0 ? "+" : n < 0 ? "−" : "") + show(Math.abs(n));
/** The scale of a curve starts at 0 and is never so short that one step fills it. */
const roof = (values: number[]) => Math.max(3, Math.ceil(Math.max(...values)));

/** What the picture shows, in one or two short lines. */
const Say = ({ lines }: { lines: (string | null | false)[] }) => (
  <p className="pg-full">
    {lines.filter(Boolean).map((line) => (
      <span key={String(line)}>{line} </span>
    ))}
  </p>
);

/** The formula and the numbers behind a picture, one tap away instead of in the way. */
const Working = ({ children }: { children: ReactNode }) => (
  <Fold title="Cách tính và bảng số liệu" className="pg-working">
    {children}
  </Fold>
);

function Table({ caption, head, rows, foot }: { caption: string; head: string[]; rows: ReactNode[][]; foot?: ReactNode[] }) {
  return (
    <div className="ui-table-wrap" tabIndex={0} role="group" aria-label={caption}>
      <table className="ui-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th scope="col" key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells], i) => (
            <tr key={i}>
              <th scope="row">{name}</th>
              {cells.map((cell, k) => (
                <td key={k}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
        {foot && (
          <tfoot>
            <tr>
              <th scope="row">{foot[0]}</th>
              {foot.slice(1).map((cell, k) => (
                <td key={k}>{cell}</td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

/** Whether distractions became fewer: every session, then the figures of the report's Table 2. */
function Distractions({ data }: { data: ResearchData }) {
  const sessions = goldenSeries(data);
  const change = distractionChange(data);
  const stats = goldenStats(data)!;
  const weeks = goldenWeekly(data);
  const rated = weeks.filter((w) => w.distractionRate !== null);
  const lines = !change
    ? ["Đây là phiên đầu tiên của em."]
    : change.each > 1
      ? [
          `${change.each} phiên đầu: trung bình ${num(change.from)} lần xao nhãng.`,
          `${change.each} phiên gần nhất: ${num(change.to)} lần.`,
        ]
      : [`Phiên đầu: ${num(change.from)} lần xao nhãng.`, `Phiên gần nhất: ${num(change.to)} lần.`];
  const facts: [string, string, string][] = [
    ["Số phiên đã lưu", num(stats.sessions), `${stats.endedEarly} phiên dừng sớm`],
    [
      "Phiên trọn vẹn",
      `${data.golden.filter(isFullSession).length} trên ${stats.sessions}`,
      "Đủ giờ, không dừng sớm, không xao nhãng lần nào",
    ],
    ["Phiên em ghi là hoàn thành", `${stats.completionRate}%`, "Số phiên em chọn “Hoàn thành” ÷ số phiên × 100%"],
    ["Số phút trung bình mỗi phiên", num(stats.avgFocusedMinutes), "Theo đồng hồ của app: tổng số phút ÷ số phiên"],
    [
      "Số lần xao nhãng trung bình mỗi phiên",
      num(stats.avgDistractions),
      "Theo số em tự ghi: tổng số lần ÷ số phiên",
    ],
    ["Mức tập trung em tự chấm", `${num(stats.avgFocusRating)} trên 5`, "Tổng điểm sau mỗi phiên ÷ số phiên"],
  ];
  return (
    <>
      <Say lines={lines} />
      <SessionColumns
        sessions={sessions.map((s) => ({
          id: s.id,
          n: s.n,
          date: s.date,
          minutes: s.focusedMinutes,
          planned: s.plannedMinutes,
          distractions: s.distractions,
        }))}
      />
      <Working>
        <p className="ui-p">
          Số phút lấy từ đồng hồ của app. Đồng hồ chạy không có nghĩa là em tập trung suốt thời gian đó. Số lần xao nhãng
          và mức tập trung là do em tự ghi.
        </p>
        <dl className="ui-facts">
          {facts.map(([name, value, how]) => (
            <div key={name}>
              <dt>
                {name}
                <small>{how}</small>
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {rated.length >= 2 && (
          <div className="pg-sub">
            <h4 className="ui-h4">Bao nhiêu phiên có xao nhãng, theo tuần</h4>
            <p className="ui-small">Số phiên có ít nhất một lần xao nhãng ÷ số phiên trong tuần × 100%.</p>
            <Curve
              label={`Tỷ lệ phiên có xao nhãng theo tuần, từ ${num(rated[0].distractionRate!)}% (tuần ${rated[0].week}) đến ${num(rated.at(-1)!.distractionRate!)}% (tuần ${rated.at(-1)!.week})`}
              hint="Chạm vào một điểm để đọc tuần đó."
              top={100}
              show={(v) => `${num(v)}%`}
              points={rated.map((w, i) => ({
                key: `w${w.week}`,
                at: w.week,
                value: w.distractionRate!,
                tick: i ? String(w.week) : `Tuần ${w.week}`,
                detail: `Tuần ${w.week}, ${w.sessions} phiên`,
              }))}
            />
          </div>
        )}
        <Table
          caption="Từng tuần của em"
          head={["Tuần", "Số phiên", "Trọn vẹn", "Có xao nhãng", "Phút mỗi phiên"]}
          rows={weeks.map((w) => [
            <>
              Tuần {w.week} <small>từ {dm(w.from)}</small>
            </>,
            w.sessions,
            w.full,
            w.distractionRate === null ? "0" : `${w.distracted} (${num(w.distractionRate)}%)`,
            w.avgFocusedMinutes === null ? "Không có" : num(w.avgFocusedMinutes),
          ])}
        />
        <p className="ui-small">Tuần 1 tính từ ngày em làm phiên đầu tiên.</p>
      </Working>
    </>
  );
}

/** The phone-urge tally from the sheet margin, averaged per week of this student's own sessions. */
function Urges({ data }: { data: ResearchData }) {
  const weeks = countedWeeks(data);
  const first = weeks[0];
  const last = weeks[weeks.length - 1];
  return (
    <>
      <Say
        lines={[
          `Tuần ${first.week}: em muốn cầm máy trung bình ${num(first.avgPhoneUrges!)} lần mỗi phiên.`,
          weeks.length > 1 && `Tuần ${last.week}: ${num(last.avgPhoneUrges!)} lần.`,
        ]}
      />
      {weeks.length > 1 && (
        <Curve
          label={`Số lần muốn cầm điện thoại trung bình mỗi phiên theo tuần, từ ${num(first.avgPhoneUrges!)} (tuần ${first.week}) đến ${num(last.avgPhoneUrges!)} (tuần ${last.week})`}
          hint="Đường đi xuống là em muốn cầm máy ít hơn. Chạm vào một điểm để đọc tuần đó."
          top={roof(weeks.map((w) => w.avgPhoneUrges!))}
          show={num}
          points={weeks.map((w, i) => ({
            key: `u${w.week}`,
            at: w.week,
            value: w.avgPhoneUrges!,
            tick: i ? String(w.week) : `Tuần ${w.week}`,
            detail: `Tuần ${w.week}, ${w.urgeSessions} phiên có đếm`,
          }))}
        />
      )}
      <Working>
        <p className="ui-p">
          Trung bình mỗi phiên = tổng số vạch “Muốn cầm điện thoại” ở lề phiếu ÷ số phiên có đếm trong tuần đó. Đây là số
          em tự đếm, không phải phép đo hay chẩn đoán.
        </p>
        <Table
          caption="Số vạch theo tuần"
          head={["Tuần", "Phiên có đếm", "Tổng số vạch", "Mỗi phiên"]}
          rows={weeks.map((w) => [
            <>
              Tuần {w.week} <small>từ {dm(w.from)}</small>
            </>,
            w.urgeSessions,
            w.urges,
            num(w.avgPhoneUrges!),
          ])}
        />
        <p className="ui-small">Tuần 1 tính từ ngày em làm phiên đầu tiên.</p>
      </Working>
    </>
  );
}

/** The five criteria the student scored, the first time against the latest. */
function SelfScores({ data }: { data: ResearchData }) {
  const series = indexSeries(data);
  const diff = changes(data);
  const first = series[0];
  const last = series[series.length - 1];
  const scores = data.assessments[0].scores;
  return (
    <>
      <Say
        lines={[
          `Lần đầu, ${dm(first.date)}: trung bình ${two(first.index)} sao.`,
          diff && `Gần nhất, ${dm(last.date)}: ${two(last.index)} sao.`,
        ]}
      />
      <StarRows
        once={!diff}
        rows={CRITERIA.map((c) => {
          const moved = diff?.criteria.find((x) => x.id === c.id);
          return { key: c.id, name: c.vi, from: moved?.baseline ?? scores[c.id], to: moved?.latest ?? scores[c.id] };
        })}
      />
      <Working>
        <p className="ui-p">
          Điểm trung bình = (Duy trì chú ý + Kiểm soát sao nhãng + Đọc sâu và ghi nhớ + Kiên trì hoàn thành nhiệm vụ + Tự
          kiểm soát thiết bị số) ÷ 5. Thang 1 đến 5, 1 thấp nhất và 5 cao nhất. Thay đổi = điểm lần gần nhất − điểm lần
          đầu.
        </p>
        {series.length > 2 && (
          <div className="pg-sub">
            <h4 className="ui-h4">Điểm trung bình qua {series.length} lần tự chấm</h4>
            <Curve
              label={`Điểm trung bình từ ${two(first.index)} (lần đầu) đến ${two(last.index)} (gần nhất), ${series.length} lần tự chấm`}
              hint="Chạm vào một điểm để đọc lần chấm đó."
              floor={1}
              top={5}
              show={two}
              points={series.map((p, i) => ({
                key: p.id,
                at: i,
                value: p.index,
                tick: dm(p.date),
                detail: `Ngày ${dmy(p.date)}${p.baseline ? ", lần đầu" : i === series.length - 1 ? ", gần nhất" : ""}`,
              }))}
            />
          </div>
        )}
        {diff && (
          <Table
            caption="Lần đầu so với lần gần nhất"
            head={["Tiêu chí", "Lần đầu", "Gần nhất", "Thay đổi"]}
            rows={diff.criteria.map((c) => [CRITERIA.find((x) => x.id === c.id)!.vi, c.baseline, c.latest, signed(c.change)])}
            foot={["Trung bình", two(diff.index.baseline), two(diff.index.latest), signed(diff.index.change, two)]}
          />
        )}
      </Working>
    </>
  );
}

/** What the logged minutes of the 7-day journal were for. */
function DeviceTime({ data }: { data: ResearchData }) {
  const days = usageByDay(data);
  const totals = usageTotals(days);
  return (
    <>
      <Say lines={[`Em đã ghi ${totals.loggedDays} trong 7 ngày.`, `Tổng ${spellMinutes(totals.total)} dùng máy.`]} />
      <PurposeShare minutes={totals.minutes} share={totals.share} />
      <PurposeDays days={days} />
      <Working>
        <p className="ui-p">
          Phút = giờ kết thúc − giờ bắt đầu (qua nửa đêm thì cộng 24 giờ). Tỷ lệ = phút của mục đích ÷ tổng phút đã ghi ×
          100%.
        </p>
        <Table
          caption="Số phút theo mục đích, từng ngày"
          head={["Ngày", ...PURPOSE_ORDER.map((p) => PURPOSES[p]), "Tổng"]}
          rows={days.map((d) => [dm(d.day), ...PURPOSE_ORDER.map((p) => num(d.minutes[p])), num(d.total)])}
          foot={["Cả 7 ngày", ...PURPOSE_ORDER.map((p) => num(totals.minutes[p])), num(totals.total)]}
        />
      </Working>
    </>
  );
}

/** Solution 4, step 5: journal minutes checked against a screen-time tool. */
function Measured({ data }: { data: ResearchData }) {
  const days = measuredDays(data);
  const sum = (pick: "logged" | "tool") => days.reduce((s, d) => s + d[pick], 0);
  return (
    <>
      <Say
        lines={[
          `${days.length} ngày em đã so: nhật ký có ${spellMinutes(sum("logged"))}.`,
          `Máy đo được ${spellMinutes(sum("tool"))}.`,
        ]}
      />
      <MeasuredRows days={days} />
      <Working>
        <p className="ui-p">
          Chênh lệch = số phút máy đo được − số phút em ghi. Chênh lệch lớn nghĩa là còn những lần dùng máy em chưa ghi
          lại.
        </p>
        <Table
          caption="Nhật ký và máy đo, tính bằng phút"
          head={["Ngày", "Nhật ký", "Máy đo", "Chênh lệch"]}
          rows={days.map((d) => [dm(d.day), num(d.logged), num(d.tool), signed(d.tool - d.logged)])}
        />
      </Working>
    </>
  );
}

const ANSWERS: Record<QuestionId, (props: { data: ResearchData }) => ReactNode> = {
  "xao-nhang": Distractions,
  [URGE_CURVE_ID]: Urges,
  "tu-cham": SelfScores,
  "dung-may": DeviceTime,
  "khop-may": Measured,
};
/** What each question is about, as a picture. */
const PICTURES: Record<QuestionId, StepPictureId> = {
  "xao-nhang": "golden",
  [URGE_CURVE_ID]: "tally",
  "tu-cham": "index",
  "dung-may": "journal",
  "khop-may": "screen",
};
/** Questions about the 20 minutes sit on the night desk, the rest on the colour of the record. */
const GROUND: Partial<Record<QuestionId, "night">> = { "xao-nhang": "night", [URGE_CURVE_ID]: "night" };

/**
 * Five questions a student would ask, each with a one-line answer from their
 * own record. The one that is open shows its picture, with the formula and the
 * table folded under it; a link such as /hanh-trinh#duong-cong-con-them opens
 * its own question.
 */
export default function ResearchProgress({ data }: { data: ResearchData }) {
  const { hash } = useLocation();
  const [picked, setPicked] = useState<QuestionId | null>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => setPicked(null), [hash]);
  const all = questions(data);
  const answered = all.filter((q) => q.said);
  const waiting = all.filter((q) => !q.said);
  const open =
    answered.find((q) => q.id === picked) ?? answered.find((q) => `#${q.id}` === hash) ?? (answered[0] as (typeof all)[number] | undefined);

  function pick(id: QuestionId, button: HTMLElement) {
    const before = button.getBoundingClientRect().top;
    flushSync(() => setPicked(id));
    // The picture that closes above must not carry the pressed question away.
    const scroller = button.closest("#main-content");
    if (scroller) scroller.scrollTop += button.getBoundingClientRect().top - before;
    const picture = list.current?.querySelector(".pg-picture");
    const stacked = picture && picture.getBoundingClientRect().top >= button.getBoundingClientRect().bottom - 2;
    if (stacked) button.parentElement?.scrollIntoView?.({ block: "start", behavior: prefersLessMotion() ? "auto" : "smooth" });
  }

  const rest = (
    <div className="pg-rest" data-first={!open || undefined}>
      {waiting.length > 0 && (
        <div className="pg-waiting">
          <h3 className="ui-h4">{open ? "Chưa trả lời được" : "Em sẽ trả lời được những câu này"}</h3>
          <ul>
            {waiting.map((q) => (
              <li key={q.id} id={q.id}>
                <Link className="pg-card" to={data.consent.granted ? q.to : "/nghien-cuu#tham-gia"}>
                  <StepPicture id={PICTURES[q.id]} />
                  <span>
                    <strong>{q.ask}</strong>
                    <small>
                      {q.missing}
                      <ArrowRight size={17} className="ui-go" aria-hidden="true" />
                    </small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="ui-small pg-caveat">
        Số liệu do chính em ghi trên thiết bị này, để em tự theo dõi. Chúng không dùng để chẩn đoán hay để kết luận Focus
        Buddy có hiệu quả. Kết quả nghiên cứu của nhóm nằm ở{" "}
        <Link className="ui-link" to="/gioi-thieu-du-an">
          trang Dự án
        </Link>
        .
      </p>
    </div>
  );
  if (!open) return rest;
  return (
    <div className="pg-questions" ref={list} data-lit={GROUND[open.id] ?? "deep"}>
      {answered.map((q) => {
        const on = q === open;
        const Answer = ANSWERS[q.id];
        return (
          <div className="pg-question" key={q.id}>
            <h3 id={q.id}>
              <button
                type="button"
                aria-expanded={on}
                aria-disabled={on || undefined}
                aria-controls={on ? `${q.id}-hinh` : undefined}
                onClick={(event) => !on && pick(q.id, event.currentTarget)}
              >
                {on && <motion.span className="pg-lit" layoutId="pg-lit" transition={SPRING_LAYOUT} aria-hidden="true" />}
                <StepPicture id={PICTURES[q.id]} />
                <span className="pg-ask">{q.ask}</span>
                <span className="pg-said">{q.said}</span>
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </h3>
            {on && (
              <div className="pg-picture" id={`${q.id}-hinh`} role="region" aria-labelledby={q.id} data-ground={GROUND[q.id] ?? "deep"} data-panel="">
                <div>
                  <Answer data={data} />
                </div>
              </div>
            )}
          </div>
        );
      })}
      {rest}
    </div>
  );
}
