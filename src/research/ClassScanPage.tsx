import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Download, ScanLine, Trash2 } from "lucide-react";
import { decimal, locale } from "../foundation/language";
import { downloadText } from "../foundation/download";
import QrScanner from "./QrScanner";
import {
  addScan,
  classCSV,
  classTotals,
  readClass,
  removeScan,
  saveClass,
  SUMMARY_PARAM,
  type ClassTotals,
  type ScannedStudent,
  type StudentSummary,
} from "./classSummary";
import { plainSummary } from "./plainSummary";
import { SURVEY_ANSWERS, SURVEY_ITEMS } from "./store";
import "./research.css";
import "./classScan.css";

type Status = { tone: "ok" | "warn"; text: string };

const num = (n: number | null, digits = 1) =>
  n === null ? "chưa có" : decimal(n, Number.isInteger(n) ? 0 : digits);
/** Same number of decimals down a table column. */
const fixed = (n: number | null, digits: number) => (n === null ? "chưa có" : decimal(n, digits));
const NOT_SAVED = " Trình duyệt không cho lưu: số liệu sẽ mất khi đóng trang, hãy tải CSV trước.";

/** Teacher's device: scan each student's summary QR code and add it to the class totals. */
export default function ClassScanPage() {
  const [list, setList] = useState<ScannedStudent[]>(() => readClass());
  const listRef = useRef(list);
  const [status, setStatus] = useState<Status | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  // The student whose code was read last, shown in plain sentences under the status.
  const [latest, setLatest] = useState<StudentSummary | null>(null);
  const totals = useMemo(() => classTotals(list), [list]);

  const commit = useCallback((next: ScannedStudent[]) => {
    listRef.current = next;
    setList(next);
    return saveClass(next);
  }, []);

  const accept = useCallback(
    (text: string) => {
      const result = addScan(listRef.current, text);
      if (result.outcome === "invalid") {
        setStatus({ tone: "warn", text: "Mã này không phải bản tóm tắt Focus Buddy, nên không được cộng." });
        return;
      }
      const { participant } = result;
      setLatest(result.list.find((s) => s.summary.participant === participant)?.summary ?? null);
      if (result.outcome === "same") {
        setStatus({ tone: "ok", text: `${participant} đã có trong lớp, số liệu không đổi.` });
        return;
      }
      const saved = commit(result.list);
      const done =
        result.outcome === "added"
          ? `Đã thêm ${participant}. Lớp có ${result.list.length} em.`
          : `Đã thay số liệu của ${participant} bằng bản mới hơn.`;
      setStatus({ tone: saved ? "ok" : "warn", text: done + (saved ? "" : NOT_SAVED) });
    },
    [commit],
  );

  // A teacher who scanned a student's code with the phone camera lands here with the summary
  // in the link: add it once, then drop it from the address so a reload does not repeat it.
  const [params, setParams] = useSearchParams();
  const linked = params.get(SUMMARY_PARAM);
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!linked || handled.current === linked) return;
    handled.current = linked;
    accept(linked);
    setParams({}, { replace: true });
  }, [linked, accept, setParams]);

  const remove = (participant: string) => {
    const saved = commit(removeScan(listRef.current, participant));
    setStatus({ tone: saved ? "ok" : "warn", text: `Đã bỏ ${participant} khỏi lớp.` + (saved ? "" : NOT_SAVED) });
  };

  const clear = () => {
    commit([]);
    setConfirmClear(false);
    setStatus({ tone: "ok", text: "Đã xóa số liệu đã quét trên máy này." });
  };

  const stamp = new Date().toISOString().slice(0, 10);
  return (
    <div className="research-page class-scan">
      <header className="class-scan-head">
        <h1>Gộp mã QR của lớp</h1>
        <p>
          Dành cho thầy cô. Quét mã QR trên máy của từng em bằng camera điện thoại, Zalo hoặc khung quét bên dưới: trang này ghi kết quả của em đó bằng lời và cộng vào số liệu cả lớp, chỉ trên máy này. Không cần tài khoản hay gửi tệp. Camera chỉ dùng để đọc mã, hình ảnh không được lưu.
        </p>
      </header>

      <section className="card research-section" aria-labelledby="class-scan-read">
        <h2 id="class-scan-read">
          <ScanLine size={18} aria-hidden="true" /> Quét mã
        </h2>
        <p className="muted">
          Mỗi em mở <Link to="/nghien-cuu">Hồ sơ nghiên cứu</Link>, mục Xuất dữ liệu ẩn danh, rồi bấm “Hiện mã QR cho thầy cô”. Mã chỉ mở khi em đã xác nhận Phiếu IVd. Quét lại cùng một em sẽ thay số liệu cũ, không cộng hai lần.
        </p>
        <QrScanner onText={accept} />
        <p className={`class-scan-status${status?.tone === "warn" ? " warn" : ""}`} role="status">
          {status?.text}
        </p>
        {latest && (
          <div className="class-scan-latest" aria-labelledby="class-scan-latest-title">
            <h3 id="class-scan-latest-title">Kết quả của {latest.participant}</h3>
            <ul>
              {plainSummary(latest).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {list.length === 0 ? (
        <section className="card research-section">
          <p className="muted">Chưa quét em nào. Số liệu của lớp hiện ở đây sau mã đầu tiên.</p>
        </section>
      ) : (
        <>
          <Overview totals={totals} />
          <IndexSection totals={totals} />
          <SurveySection totals={totals} />
          <GoldenSection totals={totals} />
          <OtherSection totals={totals} />
          <section className="card research-section" aria-labelledby="class-scan-list">
            <h2 id="class-scan-list">Các em đã quét</h2>
            <ul className="class-scan-students">
              {[...list].reverse().map(({ summary, scannedAt }) => (
                <li key={summary.participant}>
                  <span className="research-code">{summary.participant}</span>
                  <span className="muted">
                    Quét lúc {new Date(scannedAt).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" })}
                  </span>
                  <details className="class-scan-plain">
                    <summary>Xem kết quả</summary>
                    <ul>
                      {plainSummary(summary).map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </details>
                  <button
                    type="button"
                    className="text-link"
                    aria-label={`Bỏ ${summary.participant} khỏi lớp`}
                    onClick={() => remove(summary.participant)}
                  >
                    Bỏ khỏi lớp
                  </button>
                </li>
              ))}
            </ul>
            <div className="button-row">
              <button
                type="button"
                className="button secondary"
                onClick={() =>
                  setStatus(
                    downloadText(`focus-buddy-lop-${stamp}.csv`, classCSV(list), "text/csv;charset=utf-8")
                      ? { tone: "ok", text: "Đã tạo tệp CSV của lớp." }
                      : { tone: "warn", text: "Trình duyệt chưa hỗ trợ tải tệp." },
                  )
                }
              >
                <Download size={15} aria-hidden="true" /> Tải CSV của lớp
              </button>
            </div>
            <div className="research-delete">
              {!confirmClear ? (
                <button type="button" className="text-link" onClick={() => setConfirmClear(true)}>
                  <Trash2 size={14} aria-hidden="true" /> Xóa số liệu đã quét trên máy này
                </button>
              ) : (
                <div role="group" aria-label="Xác nhận xóa">
                  <p>
                    Xóa {list.length} bản tóm tắt khỏi máy này? Dữ liệu trên máy của các em không bị ảnh hưởng.
                  </p>
                  <div className="button-row">
                    <button type="button" className="button secondary" onClick={() => setConfirmClear(false)}>
                      Giữ lại
                    </button>
                    <button type="button" className="button primary" onClick={clear}>
                      Xóa trên máy này
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      <p className="muted class-scan-foot">
        Số liệu do học sinh tự báo cáo và chỉ mô tả các em đã quét; đây chưa phải kết luận về hiệu quả của giải pháp.
      </p>
    </div>
  );
}

function Overview({ totals }: { totals: ClassTotals }) {
  return (
    <section className="card research-section" aria-labelledby="class-scan-overview">
      <h2 id="class-scan-overview">Tổng quan</h2>
      <dl className="class-scan-stats">
        <div>
          <dt>Số em đã quét</dt>
          <dd>{totals.students}</dd>
        </div>
        <div>
          <dt>Phiên 20 phút</dt>
          <dd>{totals.golden.sessions}</dd>
          <dd className="muted">của {totals.golden.students} em</dd>
        </div>
        <div>
          <dt>Phiếu khảo sát lần 1 / lần 2</dt>
          <dd>
            {totals.survey.pre.students} / {totals.survey.post.students}
          </dd>
        </div>
      </dl>
      {totals.versions.length > 1 && (
        <p className="class-scan-status warn">
          Số liệu đến từ {totals.versions.length} phiên bản ứng dụng ({totals.versions.join(", ")}). Hãy tách theo phiên bản khi phân tích, cột intervention_version trong tệp CSV.
        </p>
      )}
    </section>
  );
}

function IndexSection({ totals }: { totals: ClassTotals }) {
  const t = totals.index;
  return (
    <section className="card research-section" aria-labelledby="class-scan-index">
      <h2 id="class-scan-index">Bộ chỉ số Popcorn Brain</h2>
      {t.pairedStudents === 0 ? (
        <p className="muted">
          Chưa em nào có 2 lần đánh giá.
          {t.baselineStudents > 0 &&
            ` Chỉ số lần đầu trung bình của ${t.baselineStudents} em: ${num(t.baselineMean, 2)}.`}
        </p>
      ) : (
        <>
          <p className="muted">
            Trung bình điểm 1–5 của {t.pairedStudents} em có ít nhất 2 lần đánh giá, so lần đầu với lần gần nhất. Chỉ số = trung bình 5 tiêu chí.
          </p>
          <div className="class-scan-table-wrap">
            <table className="class-scan-table numbers">
              <thead>
                <tr>
                  <th scope="col">Tiêu chí</th>
                  <th scope="col">Lần đầu</th>
                  <th scope="col">Gần nhất</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Chỉ số Popcorn Brain</th>
                  <td>{fixed(t.pairedBaselineMean, 2)}</td>
                  <td>{fixed(t.pairedLatestMean, 2)}</td>
                </tr>
                {t.criteria.map((c) => (
                  <tr key={c.id}>
                    <th scope="row">{c.name}</th>
                    <td>{fixed(c.baseline, 2)}</td>
                    <td>{fixed(c.latest, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function SurveySection({ totals }: { totals: ClassTotals }) {
  const { pre, post, helpful } = totals.survey;
  if (pre.students + post.students === 0)
    return (
      <section className="card research-section" aria-labelledby="class-scan-survey">
        <h2 id="class-scan-survey">Phiếu khảo sát</h2>
        <p className="muted">Chưa em nào làm phiếu khảo sát.</p>
      </section>
    );
  return (
    <section className="card research-section" aria-labelledby="class-scan-survey">
      <h2 id="class-scan-survey">Phiếu khảo sát</h2>
      <p className="muted">Số em chọn mỗi đáp án. Lần 1 trước tác động, lần 2 sau tác động.</p>
      {SURVEY_ITEMS.map((q) => (
        <div className="class-scan-question" key={q.id}>
          <div className="class-scan-table-wrap">
            <table className="class-scan-table numbers">
              <caption>{q.vi}</caption>
              <thead>
                <tr>
                  <th scope="col">Đáp án</th>
                  <th scope="col">Lần 1 ({pre.students} em)</th>
                  <th scope="col">Lần 2 ({post.students} em)</th>
                </tr>
              </thead>
              <tbody>
                {SURVEY_ANSWERS.map((letter, i) => (
                  <tr key={letter}>
                    <th scope="row">
                      {letter}. {q.options[i]}
                    </th>
                    <td>{pre.counts[q.id][letter]}</td>
                    <td>{post.counts[q.id][letter]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <dl className="class-scan-stats">
        <div>
          <dt>Điểm bài kiểm tra nhận thức, lần 1</dt>
          <dd>{num(pre.quizMean, 2)}</dd>
          <dd className="muted">trung bình của {pre.quizStudents} em</dd>
        </div>
        <div>
          <dt>Điểm bài kiểm tra nhận thức, lần 2</dt>
          <dd>{num(post.quizMean, 2)}</dd>
          <dd className="muted">trung bình của {post.quizStudents} em</dd>
        </div>
        <div>
          <dt>Chatbot giúp chia nhỏ nhiệm vụ</dt>
          <dd>
            Có {helpful.yes}, không {helpful.no}, chưa dùng {helpful.unused}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function GoldenSection({ totals }: { totals: ClassTotals }) {
  const g = totals.golden;
  return (
    <section className="card research-section" aria-labelledby="class-scan-golden">
      <h2 id="class-scan-golden">Phiên 20 phút tập trung vàng</h2>
      {g.sessions === 0 ? (
        <p className="muted">Chưa có phiên nào trong các bản đã quét.</p>
      ) : (
        <>
          <dl className="class-scan-stats">
            <div>
              <dt>Phiên trọn vẹn</dt>
              <dd>
                {g.full} / {g.sessions}
              </dd>
            </div>
            <div>
              <dt>Tự báo hoàn thành</dt>
              <dd>{num(g.completionRate)}%</dd>
            </div>
            <div>
              <dt>Phút tập trung mỗi phiên</dt>
              <dd>{num(g.avgFocusedMinutes)}</dd>
            </div>
            <div>
              <dt>Lần sao nhãng mỗi phiên</dt>
              <dd>{num(g.avgDistractions)}</dd>
            </div>
            <div>
              <dt>Tự đánh giá mức tập trung (1–5)</dt>
              <dd>{num(g.avgRating)}</dd>
            </div>
            <div>
              <dt>Lần muốn cầm điện thoại mỗi phiên</dt>
              <dd>{num(g.avgUrges)}</dd>
              <dd className="muted">trong {g.urgeSessions} phiên có đếm</dd>
            </div>
            <div>
              <dt>Phiên gia đình được tính</dt>
              <dd>{g.familyBothDone}</dd>
            </div>
          </dl>
          <details className="class-scan-formula">
            <summary>Cách tính</summary>
            <p>
              Phiên trọn vẹn: chạy đủ thời gian, không dừng sớm và không báo lần sao nhãng nào. Các số “mỗi phiên” lấy tổng của cả lớp chia cho số phiên, nên em làm nhiều phiên được tính nhiều hơn. Tuần 1 của mỗi em bắt đầu từ ngày em làm phiên đầu tiên.
            </p>
          </details>
          <div className="class-scan-table-wrap">
            <table className="class-scan-table numbers">
              <caption>Theo tuần</caption>
              <thead>
                <tr>
                  <th scope="col">Tuần</th>
                  <th scope="col">Số em</th>
                  <th scope="col">Số phiên</th>
                  <th scope="col">Trọn vẹn</th>
                  <th scope="col">Phiên bị sao nhãng</th>
                  <th scope="col">Muốn cầm điện thoại mỗi phiên</th>
                </tr>
              </thead>
              <tbody>
                {totals.weeks.map((w) => (
                  <tr key={w.week}>
                    <th scope="row">{w.week}</th>
                    <td>{w.students}</td>
                    <td>{w.sessions}</td>
                    <td>{w.full}</td>
                    <td>{w.distractionRate === null ? "chưa có" : `${fixed(w.distractionRate, 1)}%`}</td>
                    <td>{fixed(w.avgUrges, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function OtherSection({ totals }: { totals: ClassTotals }) {
  const j = totals.journal;
  return (
    <section className="card research-section" aria-labelledby="class-scan-other">
      <h2 id="class-scan-other">Nhật ký, Detox, đọc sâu và Ba nhà đồng hành</h2>
      <dl className="class-scan-stats">
        <div>
          <dt>Nhật ký Dấu chân số 7 ngày</dt>
          {j.students === 0 ? (
            <dd>chưa có</dd>
          ) : (
            <>
              <dd>{j.total} phút</dd>
              <dd className="muted">
                học tập {j.share.study}%, liên lạc {j.share.contact}%, giải trí {j.share.entertainment}%
              </dd>
            </>
          )}
          <dd className="muted">của {j.students} em</dd>
        </div>
        <div>
          <dt>Thử thách 24 giờ hoàn thành</dt>
          <dd>
            {totals.detox.done} / {totals.detox.recorded}
          </dd>
          <dd className="muted">của {totals.detox.students} em</dd>
        </div>
        <div>
          <dt>Phiếu đọc sâu</dt>
          <dd>{totals.reading.entries} phiếu</dd>
          <dd className="muted">
            {totals.reading.minutes} phút, của {totals.reading.students} em
          </dd>
        </div>
        <div>
          <dt>Đã ký bản cam kết</dt>
          <dd>{totals.family.pledge} em</dd>
        </div>
        <div>
          <dt>Đã ký nội quy gia đình</dt>
          <dd>{totals.family.rules} em</dd>
        </div>
        <div>
          <dt>Dùng công cụ quản lý thời gian</dt>
          <dd>{totals.family.tools} em</dd>
        </div>
      </dl>
    </section>
  );
}
