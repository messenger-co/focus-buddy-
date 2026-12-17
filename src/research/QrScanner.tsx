import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, CameraOff, ImageUp } from "lucide-react";
import { decodeImageFile, scanVideo } from "./qrScan";

type CameraState = "off" | "starting" | "on" | "denied" | "missing" | "error";

const CAMERA_NOTE: Record<CameraState, string> = {
  off: "",
  starting: "Đang mở camera…",
  on: "Đưa mã QR trên máy của em vào giữa khung hình. Mã được đọc ngay khi rõ nét.",
  denied: "Trình duyệt chưa cho dùng camera. Hãy cho phép camera trong cài đặt của trang, hoặc chụp ảnh mã QR bên dưới.",
  missing: "Không mở được camera trên máy này. Hãy chụp hoặc chọn ảnh mã QR bên dưới.",
  error: "Camera không phản hồi. Hãy thử lại, hoặc chụp ảnh mã QR bên dưới.",
};

/** Camera scanning with a photo fallback; each code read is passed to onText. */
export default function QrScanner({ onText }: { onText: (text: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopRef = useRef<() => void>(() => {});
  const runRef = useRef(0);
  const onTextRef = useRef(onText);
  const [camera, setCamera] = useState<CameraState>("off");
  const [photoNote, setPhotoNote] = useState("");

  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);
  useEffect(
    () => () => {
      runRef.current += 1;
      stopRef.current();
    },
    [],
  );

  function stop() {
    runRef.current += 1;
    stopRef.current();
    stopRef.current = () => {};
    setCamera("off");
  }

  async function start() {
    const media = navigator.mediaDevices;
    if (!media?.getUserMedia) {
      setCamera("missing");
      return;
    }
    const run = ++runRef.current;
    setCamera("starting");
    let stream: MediaStream | null = null;
    const release = () => stream?.getTracks().forEach((t) => t.stop());
    try {
      stream = await media.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      const video = videoRef.current;
      if (run !== runRef.current || !video) return release();
      video.srcObject = stream;
      await video.play();
      if (run !== runRef.current) return release();
      const stopScan = scanVideo(video, (text) => onTextRef.current(text));
      stopRef.current = () => {
        stopScan();
        release();
        video.srcObject = null;
      };
      setCamera("on");
    } catch (error) {
      release();
      if (run !== runRef.current) return;
      const name = error instanceof DOMException ? error.name : "";
      setCamera(
        name === "NotAllowedError" || name === "SecurityError"
          ? "denied"
          : name === "NotFoundError" || name === "OverconstrainedError" || name === "NotReadableError"
            ? "missing"
            : "error",
      );
    }
  }

  async function readPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoNote("Đang đọc ảnh…");
    try {
      const text = await decodeImageFile(file);
      if (text) {
        setPhotoNote("");
        onTextRef.current(text);
      } else {
        setPhotoNote("Không thấy mã QR trong ảnh. Hãy chụp gần hơn, đủ sáng, để cả mã nằm trong ảnh.");
      }
    } catch {
      setPhotoNote("Không mở được ảnh này. Hãy thử ảnh khác.");
    }
  }

  const live = camera === "on" || camera === "starting";
  return (
    <div className="class-scan-reader">
      <div className="class-scan-frame" hidden={!live}>
        <video ref={videoRef} className="class-scan-video" playsInline muted aria-label="Hình từ camera" />
      </div>
      <div className="button-row">
        {live ? (
          <button type="button" className="button secondary" onClick={stop}>
            <CameraOff size={15} aria-hidden="true" /> Tắt camera
          </button>
        ) : (
          <button type="button" className="button primary" onClick={() => void start()}>
            <Camera size={15} aria-hidden="true" /> Bật camera để quét
          </button>
        )}
        <label className="button secondary class-scan-photo">
          <ImageUp size={15} aria-hidden="true" /> Chụp hoặc chọn ảnh mã QR
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => void readPhoto(e)} />
        </label>
      </div>
      {CAMERA_NOTE[camera] && <p className="muted class-scan-note">{CAMERA_NOTE[camera]}</p>}
      {photoNote && <p className="muted class-scan-note">{photoNote}</p>}
    </div>
  );
}
