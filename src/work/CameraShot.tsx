import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, ImageUp, ImagePlus, RotateCcw, X } from "lucide-react";
import { useModalFocus } from "../ui/useModalFocus";
import "./viewer.css";

/** Both hands hold the page, so the picture is taken a little after the press. */
const COUNT = 3;
type State = "starting" | "on" | "denied" | "missing";

const TROUBLE: Record<"denied" | "missing", string> = {
  denied: "Trình duyệt chưa cho dùng camera. Cho phép camera trong cài đặt của trang, hoặc chọn một ảnh có sẵn.",
  missing: "Không mở được camera trên máy này. Chọn một ảnh có sẵn nhé.",
};

/** The camera of a computer, over the whole screen: hold the page up, press, keep still. Phones open their own camera, which sees better. */
export default function CameraShot({ title, onShot, onPick, close }: { title: string; onShot: (picture: Blob) => void; onPick: () => void; close: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<State>("starting");
  const [left, setLeft] = useState(0);
  const [shot, setShot] = useState<{ picture: Blob; url: string } | null>(null);
  useModalFocus(box, close);

  useEffect(() => {
    let live = true;
    let stream: MediaStream | null = null;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1440 }, facingMode: { ideal: "environment" } }, audio: false });
        if (!live || !video.current) return stop();
        video.current.srcObject = stream;
        await video.current.play();
        if (live) setState("on");
      } catch (reason) {
        stop();
        if (live) setState(["NotAllowedError", "SecurityError"].includes((reason as DOMException).name) ? "denied" : "missing");
      }
    };
    void start();
    return () => {
      live = false;
      stop();
    };
  }, []);
  useEffect(() => () => void (shot && URL.revokeObjectURL(shot.url)), [shot]);
  useEffect(() => {
    if (!left) return;
    const timer = window.setTimeout(() => {
      setLeft(left - 1);
      if (left > 1 || !video.current) return;
      const canvas = document.createElement("canvas");
      canvas.width = video.current.videoWidth;
      canvas.height = video.current.videoHeight;
      canvas.getContext("2d")!.drawImage(video.current, 0, 0);
      canvas.toBlob((picture) => picture && setShot({ picture, url: URL.createObjectURL(picture) }), "image/jpeg", 0.92);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [left]);

  const pick = (
    <button type="button" className="ui-btn" data-kind="line" onClick={onPick}>
      <ImageUp size={18} aria-hidden="true" />
      Chọn ảnh có sẵn
    </button>
  );
  return createPortal(
    <div className="wv" role="dialog" aria-modal="true" aria-label="Chụp trang giấy" tabIndex={-1} ref={box} data-ground="night">
      <header className="wv-head">
        <div>
          <h2>Chụp trang giấy</h2>
          <p>{title}</p>
        </div>
        <button type="button" className="wv-round" aria-label="Đóng camera" onClick={close}>
          <X size={22} aria-hidden="true" />
        </button>
      </header>
      <div className="wv-stage">
        {state === "denied" || state === "missing" ? (
          <p className="wv-wait" role="alert">
            {TROUBLE[state]}
          </p>
        ) : (
          <div className="wv-live" data-shot={shot ? "" : undefined}>
            <video ref={video} playsInline muted aria-label="Hình từ camera" />
            {shot && <img src={shot.url} alt="Ảnh vừa chụp" />}
            {left > 0 && (
              <b key={left} aria-hidden="true">
                {left}
              </b>
            )}
            {state === "starting" && (
              <p className="wv-wait" role="status">
                Đang mở camera…
              </p>
            )}
          </div>
        )}
      </div>
      <footer className="wv-foot">
        {state === "denied" || state === "missing" ? (
          pick
        ) : shot ? (
          <>
            <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={() => onShot(shot.picture)}>
              <ImagePlus size={20} aria-hidden="true" />
              Thêm vào bộ sưu tập
            </button>
            <button type="button" className="ui-btn" data-kind="line" onClick={() => setShot(null)}>
              <RotateCcw size={18} aria-hidden="true" />
              Chụp lại
            </button>
          </>
        ) : (
          <>
            <button type="button" className="ui-btn" data-kind="gold" data-size="lg" disabled={state !== "on" || left > 0} onClick={() => setLeft(COUNT)}>
              <Camera size={20} aria-hidden="true" />
              {left > 0 ? "Giữ yên…" : "Chụp sau 3 giây"}
            </button>
            {pick}
          </>
        )}
        <p className="wv-tip" role="status">
          {shot ? "Đọc được chữ thì thêm vào, chưa rõ thì chụp lại." : state === "on" ? "Đưa trang giấy lại gần camera, vừa đủ cả trang trong khung." : ""}
        </p>
      </footer>
    </div>,
    document.querySelector(".app") ?? document.body,
  );
}
