import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Mail, Trash2 } from "lucide-react";
import { useSend } from "../account/useSend";
import { letterDay } from "../streak/letterDay";
import { jpegUrl, openWork, readWorks, removeWork, type ClassWork, type CodedClass } from "../streak/server";
import WorkViewer from "../work/WorkViewer";
import { byName } from "./names";

/** The photos of work the students of a class have sent, the newest first. */
export default function ClassWorks({
  one,
  who,
  onWho,
  onWrite,
  onChanged,
}: {
  one: CodedClass;
  /** Only this student's; empty for the whole class. */
  who: string;
  onWho: (student: string) => void;
  /** A letter to the student about this work. */
  onWrite: (student: string, title: string) => void;
  onChanged: () => Promise<void>;
}) {
  const [rows, setRows] = useState<ClassWork[] | null>(null);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState("");
  const asked = useRef(0);
  const { works = 0 } = one;

  /** The newest photos, or those before the last one shown. Only the latest question counts. */
  const load = useCallback(
    (before: string | null) => {
      const turn = ++asked.current;
      setBusy(true);
      readWorks(one.id, who || null, before).then(
        (found) => {
          if (turn !== asked.current) return;
          const last = found.rows.at(-1)?.at ?? "";
          setTotal(found.total);
          setRows((old) => {
            if (before) return [...(old ?? []), ...found.rows];
            // What was laid out further down stays there.
            return [...found.rows, ...(found.rows.length < found.total ? (old ?? []).filter((row) => row.at < last) : [])];
          });
          setTrouble("");
          setBusy(false);
        },
        (reason: unknown) => {
          if (turn !== asked.current) return;
          setTrouble(reason instanceof Error ? reason.message : "Chưa mở được ảnh.");
          setBusy(false);
        },
      );
    },
    [one.id, who],
  );
  // Asked again when the number of photos changes: one has come in, or been taken back.
  useEffect(() => {
    load(null);
    return () => {
      asked.current++;
    };
  }, [load, works]);

  // Whoever is picked stays in the list, also when their last photo has just been taken back.
  const senders = one.students.filter((s) => s.works || s.id === who).sort(byName);
  const at = rows?.findIndex((row) => row.id === open) ?? -1;
  const row = rows?.[at];
  const drop = (id: string) => {
    setRows((old) => old?.filter((one) => one.id !== id) ?? null);
    setTotal((n) => Math.max(0, n - 1));
  };
  return (
    <>
      {(senders.length > 1 || who) && (
        <div className="cr-pick">
          <label htmlFor="cr-pick">Của</label>
          <select id="cr-pick" className="ui-select" value={who} onChange={(e) => onWho(e.target.value)}>
            <option value="">Cả lớp ({works} ảnh)</option>
            {senders.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.works ?? 0})
              </option>
            ))}
          </select>
        </div>
      )}
      {trouble && (
        <p className="ui-alert" role="alert">
          {trouble}{" "}
          <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => load(null)}>
            Thử lại
          </button>
        </p>
      )}
      {!rows ? (
        !trouble && (
          <p className="ui-p" role="status">
            Đang mở ảnh của các em…
          </p>
        )
      ) : rows.length === 0 ? (
        <div className="cr-none">
          <h3 className="ui-h3">Chưa có bài làm nào</h3>
          <p className="ui-p">
            Sau phiên 20 phút, em chụp trang giấy rồi bấm “Gửi” cho lớp {one.name}. Ảnh em chưa gửi thì chỉ em thấy.
          </p>
        </div>
      ) : (
        <>
          <ul className="cr-works">
            {rows.map((work, i) => (
              <li key={work.id} style={{ "--n": i % 24 } as CSSProperties}>
                <button type="button" onClick={() => setOpen(work.id)} aria-label={`Mở bài của ${work.name}: ${work.title}${work.seen ? "" : ", chưa xem"}`}>
                  <img src={jpegUrl(work.thumb)} alt="" loading="lazy" />
                  {!work.seen && <b>Mới</b>}
                  <span>
                    <strong>{work.name}</strong>
                    <small>{work.title}</small>
                    <small>{letterDay(work.at)}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {rows.length < total && (
            <button type="button" className="ui-btn cr-more" data-kind="line" disabled={busy} onClick={() => load(rows[rows.length - 1].at)}>
              {busy ? "Đang mở…" : `Xem thêm ${Math.min(24, total - rows.length)} ảnh`}
            </button>
          )}
          <p className="ui-small">Ảnh tự xóa sau 60 ngày. Em thu hồi hoặc rời lớp thì ảnh mất ngay.</p>
        </>
      )}
      {row && rows && (
        <Opened
          key={row.id}
          work={row}
          close={() => setOpen(null)}
          previous={at > 0 ? () => setOpen(rows[at - 1].id) : undefined}
          next={at < rows.length - 1 ? () => setOpen(rows[at + 1].id) : undefined}
          onSeen={() => {
            if (row.seen) return;
            setRows((old) => old?.map((one) => (one.id === row.id ? { ...one, seen: true } : one)) ?? null);
            void onChanged();
          }}
          onWrite={() => {
            setOpen(null);
            onWrite(row.student, row.title);
          }}
          onRemoved={() => {
            setOpen(rows[at + 1]?.id ?? rows[at - 1]?.id ?? null);
            drop(row.id);
            void onChanged();
          }}
        />
      )}
    </>
  );
}

function Opened({
  work,
  close,
  previous,
  next,
  onSeen,
  onWrite,
  onRemoved,
}: {
  work: ClassWork;
  close: () => void;
  previous?: () => void;
  next?: () => void;
  onSeen: () => void;
  onWrite: () => void;
  onRemoved: () => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const { busy, problem, send } = useSend();
  useEffect(() => {
    let live = true;
    void send(async () => {
      const text = await openWork(work.id);
      if (!live) return;
      setSrc(jpegUrl(text));
      onSeen();
    });
    return () => {
      live = false;
    };
  }, [work.id]);
  return (
    <WorkViewer src={src} title={work.name} note={`${work.title}, ${letterDay(work.at)}`} problem={problem?.message} close={close} previous={previous} next={next}>
      <button type="button" className="ui-btn" data-kind="gold" onClick={onWrite}>
        <Mail size={18} aria-hidden="true" />
        Viết thư cho {work.name}
      </button>
      <button
        type="button"
        className="ui-btn"
        data-kind="line"
        disabled={busy}
        onClick={() => {
          if (!sure) return setSure(true);
          void send(() => removeWork(work.id)).then((gone) => gone && onRemoved());
        }}
      >
        <Trash2 size={18} aria-hidden="true" />
        {sure ? "Bấm lần nữa để gỡ. Em vẫn giữ ảnh trên máy của em" : "Gỡ ảnh"}
      </button>
      {problem && src && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
    </WorkViewer>
  );
}
