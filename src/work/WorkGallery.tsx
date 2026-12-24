import { useState } from "react";
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";
import { useSay } from "../foundation/reader";
import Modal from "../ui/Modal";
import { removePhoto, usePhotos } from "./photos";
import TakePhoto from "./TakePhoto";
import "./work.css";

const DAY = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", timeZone: "Asia/Ho_Chi_Minh" });

/** Every photo of finished work on this device, the newest first. */
export default function WorkGallery() {
  const say = useSay();
  const photos = usePhotos();
  const [seen, setSeen] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const open = photos.find((one) => one.id === seen);
  const close = () => {
    setSeen(null);
    setSure(false);
  };
  return (
    <section className="wg" id="bai-lam" aria-labelledby="wg-title">
      <div className="wg-head">
        <div>
          <h2 id="wg-title" className="ui-h3">
            {say("Bài làm của em")}
          </h2>
          <p>{photos.length ? `${photos.length} ảnh, chỉ lưu trên máy này.` : "Chụp trang giấy sau mỗi phiên để xem lại ở đây. Ảnh chỉ lưu trên máy này."}</p>
        </div>
        <TakePhoto title="Bài làm" kind="line" />
      </div>
      {photos.length > 0 && (
        <ul className="wg-wall">
          {photos.map((one) => (
            <li key={one.id}>
              <button type="button" onClick={() => setSeen(one.id)} aria-label={`Xem ảnh: ${one.title}, ngày ${DAY.format(new Date(one.at))}`}>
                <img src={one.url} alt="" loading="lazy" />
                <span>
                  <strong>{one.title}</strong>
                  <small>{DAY.format(new Date(one.at))}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open &&
        createPortal(
          <Modal title={open.title} close={close}>
            <img className="wg-full" src={open.url} alt={`Ảnh bài làm: ${open.title}`} />
            <div className="ui-actions">
              <button
                type="button"
                className="ui-btn"
                data-kind="line"
                onClick={() => {
                  if (!sure) return setSure(true);
                  close();
                  void removePhoto(open.id);
                }}
              >
                <Trash2 size={18} aria-hidden="true" />
                {sure ? "Bấm lần nữa để xóa hẳn" : "Xóa ảnh"}
              </button>
            </div>
          </Modal>,
          document.querySelector(".app") ?? document.body,
        )}
    </section>
  );
}
