import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Check, Send, Trash2 } from "lucide-react";
import { useSend } from "../account/useSend";
import { jpegUrl, openWork, type SentWork } from "../streak/server";
import { recipient } from "./classes";
import { copiesOf, removePhoto, usePhotos, type Copy } from "./photos";
import SendTo from "./SendTo";
import TakePhoto from "./TakePhoto";
import { useSent } from "./useSent";
import WorkViewer from "./WorkViewer";
import "./work.css";

const DAY = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
export const WORK_ID = "bai-lam";

/** A photo of the gallery: kept on this device, sent to a teacher, or both. */
type Item = {
  key: string;
  title: string;
  at: string;
  /** The picture itself; missing for one sent from another device. */
  url: string | null;
  thumb: string;
  /** Its number on this device. */
  photo: string | null;
  copies: Copy[];
  seen: boolean;
};

const asCopy = ({ id, class: of, name, teacher }: SentWork): Copy => ({ id, class: of, name, teacher });

/** Every photo of finished work of this student, the newest first, and which of them a teacher has. */
export default function WorkGallery() {
  const photos = usePhotos();
  const known = useSent(photos);
  const [open, setOpen] = useState<string | null>(null);
  const items = useMemo<Item[]>(() => {
    const here = (photos ?? []).map(({ id, title, at, url, sent }) => {
      const copies = copiesOf(sent, known);
      return { key: id, title, at, url, thumb: url, photo: id, copies, seen: copies.some((copy) => known?.find((one) => one.id === copy.id)?.seen) };
    });
    const ours = new Set((photos ?? []).flatMap((one) => one.sent.map((copy) => copy.id)));
    const elsewhere = (known ?? [])
      .filter((one) => !ours.has(one.id) && one.thumb)
      .map((one) => ({ key: one.id, title: one.title, at: one.at, url: null, thumb: jpegUrl(one.thumb!), photo: null, copies: [asCopy(one)], seen: one.seen }));
    return [...here, ...elsewhere].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  }, [photos, known]);
  const at = items.findIndex((one) => one.key === open);
  const item = items[at];
  /** The server takes photos for teachers, or has taken some before. */
  const sends = known !== null || items.some((one) => one.copies.length > 0);
  // The photo that was open has been deleted.
  useEffect(() => {
    if (open && photos && at < 0) setOpen(null);
  }, [open, photos, at]);
  return (
    <section className="wg" id={WORK_ID} tabIndex={-1} aria-labelledby="wg-title">
      <div className="wg-head">
        <div>
          <h2 id="wg-title" className="ui-h3">
            Bộ sưu tập bài làm
          </h2>
          <p>
            {items.length
              ? `${items.length} ảnh. ${sends ? "Chỉ em thấy, trừ ảnh em gửi cho thầy cô." : "Chỉ em thấy, trên máy này."}`
              : "Hết mỗi phiên, thêm trang giấy của em vào đây để xem lại. Ảnh chưa gửi cho ai thì chỉ nằm trên máy này."}
          </p>
        </div>
        <TakePhoto title="Bài làm" kind="line" label="Thêm bài làm" />
      </div>
      {items.length > 0 && (
        <ul className="wg-wall">
          {items.map((one, i) => (
            <li key={one.key} style={{ "--n": Math.min(i, 9) } as CSSProperties}>
              <button type="button" onClick={() => setOpen(one.key)} aria-label={`Mở ảnh: ${one.title}, ngày ${DAY.format(new Date(one.at))}`}>
                <img src={one.thumb} alt="" loading="lazy" />
                <span>
                  <strong>{one.title}</strong>
                  <small>
                    {DAY.format(new Date(one.at))}
                    {one.copies.length > 0 && (
                      <b data-seen={one.seen || undefined}>
                        {one.seen ? <Check size={14} strokeWidth={2.8} aria-hidden="true" /> : <Send size={13} aria-hidden="true" />}
                        {one.seen ? "Thầy cô đã xem" : `Đã gửi lớp ${one.copies.map((copy) => copy.name).join(", ")}`}
                      </b>
                    )}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {item && (
        <Opened
          key={item.key}
          item={item}
          known={known}
          close={() => setOpen(null)}
          previous={at > 0 ? () => setOpen(items[at - 1].key) : undefined}
          next={at < items.length - 1 ? () => setOpen(items[at + 1].key) : undefined}
        />
      )}
    </section>
  );
}

function Opened({ item, known, close, previous, next }: { item: Item; known: SentWork[] | null; close: () => void; previous?: () => void; next?: () => void }) {
  const [fetched, setFetched] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const { busy, problem, send } = useSend();
  // A photo sent from another device is not here: the server still has the copy.
  const far = item.url === null ? item.copies[0]?.id : undefined;
  useEffect(() => {
    if (!far) return;
    let live = true;
    void send(async () => {
      const text = await openWork(far);
      if (live) setFetched(jpegUrl(text));
    });
    return () => {
      live = false;
    };
  }, [far]);
  const others = item.copies.map(recipient).join(" và ");
  return (
    <WorkViewer
      src={item.url ?? fetched}
      title={item.title}
      note={DAY.format(new Date(item.at))}
      problem={problem?.message}
      close={close}
      previous={previous}
      next={next}
    >
      <SendTo photo={item.photo} copies={item.copies} known={known} />
      {item.photo && (
        <button
          type="button"
          className="ui-btn"
          data-kind="line"
          disabled={busy}
          onClick={() => {
            if (!sure) return setSure(true);
            void send(() => removePhoto(item.photo!, item.copies.map((copy) => copy.id))).then((gone) => gone && close());
          }}
        >
          <Trash2 size={18} aria-hidden="true" />
          {!sure ? "Xóa ảnh" : item.copies.length ? `Xóa hẳn, cả ở ${others}` : "Bấm lần nữa để xóa hẳn"}
        </button>
      )}
      {problem && item.url && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
    </WorkViewer>
  );
}
