import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Check, ImageUp, Monitor, Smartphone } from "lucide-react";
import { errorText, spellMinutes } from "../research/labels";
import { setScreenTime } from "../research/store";
import { useResearch } from "../research/useResearch";
import { vietnamDay } from "../state";
import { Fold } from "../ui/Fold";
import type { Reading } from "./durations";
import { readParts, sumOf, writeParts, type Parts } from "./parts";
import { allowPcTime, canCount, isPhone, stopPcTime, usePcTime } from "./pcTime";
import "./screentime.css";

const DAY_LENGTH = 1440;

/**
 * How long the machines say they were used on a day: the phone's own number, read from a picture of
 * its screen-time page, this computer's count, or a number typed in. It stands beside what the
 * student wrote down, so that the two can be compared.
 */
export default function MachineMinutes({ day, saved, written }: { day: string; saved: number | null; written: number }) {
  const [, update] = useResearch();
  const [parts, setParts] = useState<Parts>(() => readParts(day));
  const [value, setValue] = useState(saved === null ? "" : String(saved));
  const [error, setError] = useState("");
  const [told, setTold] = useState("");
  const most = Math.max(written, saved ?? 0, 1);

  const store = (minutes: number | null) => {
    update((old) => setScreenTime(old, day, minutes));
    setValue(minutes === null ? "" : String(minutes));
    setError("");
    setTold(minutes === null ? "Đã xóa số phút." : `Đã lưu ${spellMinutes(minutes)}.`);
  };
  const take = (part: Parts) => {
    try {
      const next = { ...parts, ...part };
      store(sumOf(next));
      writeParts(day, next);
      setParts(next);
    } catch (reason) {
      setError(errorText(reason));
    }
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    try {
      const minutes = value.trim() === "" ? null : Number(value);
      if (minutes !== null && !Number.isInteger(minutes)) throw new Error("Hãy nhập số phút nguyên.");
      store(minutes);
      // Typed by hand: from here on it is no longer the sum of the two.
      writeParts(day, {});
      setParts({});
    } catch (reason) {
      setTold("");
      setError(errorText(reason));
    }
  };

  return (
    <section className="mm" aria-labelledby="mm-title">
      <h2 id="mm-title" className="ui-h3">
        Máy của em đếm được bao nhiêu phút?
      </h2>
      <div className="mm-cards">
        <PhoneCard taken={parts.phone} onTake={(phone) => take({ phone })} />
        {!isPhone() && <PcCard day={day} taken={parts.pc} onTake={(pc) => take({ pc })} />}
      </div>
      <form className="mm-total" onSubmit={save}>
        <label>
          {parts.phone !== undefined && parts.pc !== undefined ? "Cả hai máy" : "Tổng trong ngày"}
          <input
            type="number"
            className="ui-input"
            inputMode="numeric"
            min={0}
            max={DAY_LENGTH}
            step={1}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setTold("");
            }}
          />
          phút
        </label>
        <button type="submit" className="ui-btn" data-size="sm" data-kind="soft">
          Lưu
        </button>
        <p role="status">{told}</p>
      </form>
      {error && (
        <p className="ui-alert" role="alert">
          {error}
        </p>
      )}
      {saved !== null && (
        <dl className="jn-compare">
          {(
            [
              ["Em ghi", written],
              ["Máy đếm", saved],
            ] as const
          ).map(([who, minutes]) => (
            <div key={who}>
              <dt>{who}</dt>
              <dd>
                <i style={{ width: `${(minutes / most) * 100}%` }} />
                {spellMinutes(minutes)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function Card({ icon, title, taken, children }: { icon: ReactNode; title: string; taken?: number; children: ReactNode }) {
  return (
    <section className="mm-card" aria-label={title}>
      <header>
        <span className="mm-icon" aria-hidden="true">
          {icon}
        </span>
        <h3 className="ui-h4">{title}</h3>
        {taken !== undefined && (
          <span className="mm-taken">
            <Check size={16} aria-hidden="true" />
            {spellMinutes(taken)}
          </span>
        )}
      </header>
      {children}
    </section>
  );
}

type Shot = { url: string; share: number; reading: Reading | null; problem: string };

function PhoneCard({ taken, onTake }: { taken?: number; onTake: (minutes: number) => void }) {
  const [shot, setShot] = useState<Shot | null>(null);
  const [pick, setPick] = useState(0);
  const turn = useRef(0);
  const url = shot?.url;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const read = async (file: File) => {
    const mine = ++turn.current;
    const show = (change: Partial<Shot>) => mine === turn.current && setShot((old) => old && { ...old, ...change });
    setShot({ url: URL.createObjectURL(file), share: 0, reading: null, problem: "" });
    try {
      const { readShot } = await import("./readShot");
      const reading = await readShot(file, (share) => show({ share }));
      setPick(reading.totals[0] ?? 0);
      show({
        reading,
        share: 1,
        problem: reading.average
          ? "Ảnh này là số trung bình của cả tuần. Em mở mục “Ngày” rồi chụp lại nhé."
          : reading.totals.length
            ? ""
            : "Chưa thấy số giờ nào trong ảnh. Em chụp lại cả màn hình, hoặc gõ số phút vào ô dưới.",
      });
    } catch (reason) {
      show({ share: 1, problem: reason instanceof Error && /[à-ỹ]/iu.test(reason.message) ? reason.message : "Chưa đọc được ảnh này. Em gõ số phút vào ô dưới nhé." });
    }
  };
  const busy = shot !== null && !shot.reading && !shot.problem;
  const good = shot?.reading && !shot.problem ? shot.reading : null;

  return (
    <Card icon={<Smartphone size={24} />} title="Điện thoại" taken={taken}>
      {!shot && <p>Chụp màn hình trang Thời gian sử dụng, rồi chọn ảnh ở đây. Máy này tự đọc số giờ, ảnh không gửi đi đâu.</p>}
      {shot && (
        <div className="mm-shot" data-busy={busy || undefined}>
          <span>
            <img src={shot.url} alt="Ảnh em vừa chọn" />
          </span>
          <div role="status">
            {busy && (
              <>
                <p>Đang đọc ảnh…</p>
                <i className="mm-bar" aria-hidden="true">
                  <i style={{ scale: `${Math.max(0.03, shot.share)} 1` }} />
                </i>
              </>
            )}
            {shot.problem && <p>{shot.problem}</p>}
            {good && (
              <>
                <p>Trong ảnh ghi</p>
                <strong>{spellMinutes(pick)}</strong>
              </>
            )}
          </div>
        </div>
      )}
      {good && good.totals.length > 1 && (
        <div className="mm-others">
          <p>Không đúng? Trong ảnh còn có:</p>
          <div className="ui-pills">
            {good.totals
              .filter((minutes) => minutes !== pick)
              .map((minutes) => (
                <button key={minutes} type="button" onClick={() => setPick(minutes)}>
                  {spellMinutes(minutes)}
                </button>
              ))}
          </div>
        </div>
      )}
      <div className="mm-do">
        {good && (
          <button
            type="button"
            className="ui-btn"
            onClick={() => {
              onTake(pick);
              setShot(null);
            }}
          >
            Đúng rồi, dùng số này
          </button>
        )}
        {!busy && (
          <label className="ui-btn" data-kind={good ? "line" : undefined}>
            <ImageUp size={19} aria-hidden="true" />
            {shot || taken !== undefined ? "Chọn ảnh khác" : "Chọn ảnh chụp"}
            <input
              type="file"
              accept="image/*"
              className="ui-sr"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void read(file);
              }}
            />
          </label>
        )}
      </div>
      <Fold title="Trang đó nằm ở đâu?">
        <ul className="ui-list">
          <li>iPhone: Cài đặt, Thời gian sử dụng, Xem tất cả hoạt động, rồi chọn “Ngày”.</li>
          <li>Android: Cài đặt, tìm “Digital Wellbeing”. Số giờ trong ngày nằm ngay trên đầu.</li>
        </ul>
      </Fold>
    </Card>
  );
}

function PcCard({ day, taken, onTake }: { day: string; taken?: number; onTake: (minutes: number) => void }) {
  const { choice, days, counting, blocked } = usePcTime();
  const [busy, setBusy] = useState(false);
  const minutes = Math.floor((days[day] ?? 0) / 60_000);
  const today = day === vietnamDay();
  const on = choice === "on" && !blocked;
  const allow = () => {
    setBusy(true);
    void allowPcTime().finally(() => setBusy(false));
  };
  return (
    <Card icon={<Monitor size={24} />} title="Máy tính này" taken={taken}>
      {!canCount() ? (
        <p>Trình duyệt này không cho trang đếm. Em mở trang bằng Chrome hoặc Edge nhé.</p>
      ) : (
        <>
          {on || minutes > 0 ? (
            <p className="mm-count">
              <strong>{spellMinutes(minutes)}</strong>
              {on && today && (
                <span data-on={counting || undefined}>
                  <i aria-hidden="true" />
                  {counting ? "Đang đếm" : "Đang đếm ở thẻ khác"}
                </span>
              )}
            </p>
          ) : null}
          <p>
            {blocked
              ? "Trình duyệt đang chặn. Bấm biểu tượng bên trái địa chỉ trang, cho phép phát hiện lúc máy không dùng, rồi thử lại."
              : on
                ? "Trang đếm khi còn mở, kể cả lúc em ở cửa sổ khác. Năm phút không chạm chuột hay bàn phím thì ngừng đếm."
                : "Em cho phép thì trang biết lúc nào máy đang được dùng và cộng số phút. Trang không biết em mở gì."}
          </p>
          <div className="mm-do">
            {!on && (
              <button type="button" className="ui-btn" disabled={busy} onClick={allow}>
                {blocked ? "Thử lại" : "Cho phép đếm"}
              </button>
            )}
            {minutes > 0 && (
              <button type="button" className="ui-btn" onClick={() => onTake(minutes)}>
                Dùng số này
              </button>
            )}
            {on && (
              <button type="button" className="ui-btn" data-kind="line" onClick={stopPcTime}>
                Dừng đếm
              </button>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
