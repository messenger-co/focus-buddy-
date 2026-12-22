import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, CameraOff, ImageUp } from "lucide-react";
import { DoneMark } from "../ui/DoneMark";
import { decodeImageFile, scanVideo } from "./qrScan";

type CameraState = "off" | "starting" | "on" | "denied" | "missing" | "error";

const CAMERA_NOTE: Record<CameraState, string> = {
  off: "",
  starting: "Đang mở camera…",
  on: "Đưa mã QR trên máy của em vào giữa khung. Mã được đọc ngay khi rõ nét.",
  denied: "Trình duyệt chưa cho dùng camera. Hãy cho phép camera trong cài đặt của trang, hoặc chọn ảnh mã QR.",
  missing: "Không mở được camera trên máy này. Hãy chụp hoặc chọn ảnh mã QR.",
  error: "Camera không phản hồi. Hãy thử lại, hoặc chọn ảnh mã QR.",
};

// The three corner marks every QR code has, plus a few loose dots: enough to say "QR code".
const FINDERS = [
  [0, 0],
  [50, 0],
  [0, 50],
];
const DOTS = [
  [32, 2],
  [40, 10],
  [32, 18],
  [2, 32],
  [14, 36],
  [28, 30],
  [38, 34],
  [50, 32],
  [62, 36],
  [30, 44],
  [44, 46],
  [56, 48],
  [66, 54],
  [32, 58],
  [42, 64],
  [54, 62],
  [64, 66],
];

/** While the camera is off: a phone held up to the frame, and the frame reading its code. */
function HeldUp() {
  return (
    <svg className="cs-held" viewBox="0 0 220 220" aria-hidden="true">
      <g className="cs-held-phone">
        <rect className="cs-held-body" x="52" y="26" width="116" height="210" rx="20" />
        <rect className="cs-held-screen" x="60" y="40" width="100" height="196" rx="10" />
        <g transform="translate(75 78)">
          {FINDERS.map(([x, y]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
              <rect className="cs-held-ring" x="2" y="2" width="16" height="16" rx="3" />
              <rect x="7" y="7" width="6" height="6" rx="1" />
            </g>
          ))}
          {DOTS.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="6" height="6" rx="1" />
          ))}
        </g>
      </g>
    </svg>
  );
}

/** Camera scanning with a photo fallback; each code read is passed to onText. */
export default function QrScanner({
  onText,
  read,
}: {
  onText: (text: string) => void;
  /** How many codes were accepted so far: each new one flashes a tick over the frame. */
  read: number;
}) {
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
  const note = photoNote || CAMERA_NOTE[camera];
  return (
    <div className="cs-reader">
      <div className="cs-frame" data-live={live || undefined}>
        <div className="cs-view">
          <video ref={videoRef} hidden={!live} playsInline muted aria-label="Hình từ camera" />
          {!live && <HeldUp />}
          <i className="cs-beam" aria-hidden="true" />
          {read > 0 && (
            <span className="cs-hit" key={read} aria-hidden="true">
              <DoneMark />
            </span>
          )}
        </div>
      </div>
      <div className="cs-buttons">
        {live ? (
          <button type="button" className="ui-btn" data-kind="on-tone" onClick={stop}>
            <CameraOff size={19} aria-hidden="true" />
            Tắt camera
          </button>
        ) : (
          <button type="button" className="ui-btn" data-kind="gold" onClick={() => void start()}>
            <Camera size={19} aria-hidden="true" />
            Bật camera để quét
          </button>
        )}
        <label className="ui-btn cs-photo" data-kind="on-tone">
          <ImageUp size={19} aria-hidden="true" />
          Chụp hoặc chọn ảnh mã QR
          <input type="file" accept="image/*" className="ui-sr" onChange={(e) => void readPhoto(e)} />
        </label>
      </div>
      {note && (
        <p className="cs-note" role={live ? undefined : "status"}>
          {note}
        </p>
      )}
    </div>
  );
}
