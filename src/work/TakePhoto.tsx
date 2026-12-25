import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import CameraShot from "./CameraShot";
import { addPhoto } from "./photos";

/** Puts a photo of the paper into the gallery: a phone opens its camera, a computer with a camera shows its picture, any other its files. */
export default function TakePhoto({
  title,
  kind,
  label = "Thêm vào bộ sưu tập",
  hint,
  onSaved,
}: {
  title: string;
  kind?: "gold" | "line";
  label?: string;
  /** What the press will ask for. */
  hint?: string;
  /** The photo is kept; `id` is its number on this device. */
  onSaved?: (id: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [word, setWord] = useState("");
  const [camera, setCamera] = useState(false);
  const [shooting, setShooting] = useState(false);
  useEffect(() => {
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return;
    let live = true;
    navigator.mediaDevices?.enumerateDevices?.().then(
      (all) => live && setCamera(all.some((one) => one.kind === "videoinput")),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  const add = (picture: Blob) => {
    setShooting(false);
    setBusy(true);
    setWord("");
    addPhoto(picture, title)
      .then(
        (id) => {
          setWord("Đã thêm vào bộ sưu tập.");
          onSaved?.(id);
        },
        (reason) => setWord(reason instanceof Error ? reason.message : "Chưa lưu được ảnh. Thử lại nhé."),
      )
      .finally(() => setBusy(false));
  };
  return (
    <div className="wg-take">
      <button type="button" className="ui-btn" data-kind={kind} data-size={hint ? "lg" : undefined} disabled={busy} onClick={() => (camera ? setShooting(true) : input.current?.click())}>
        <ImagePlus size={hint ? 24 : 19} aria-hidden="true" />
        <span>
          {busy ? "Đang thêm…" : label}
          {hint && <small>{hint}</small>}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        aria-label="Ảnh bài làm"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) add(file);
        }}
      />
      <p role="status">{word}</p>
      {shooting && (
        <CameraShot
          title={title}
          onShot={add}
          onPick={() => {
            setShooting(false);
            input.current?.click();
          }}
          close={() => setShooting(false)}
        />
      )}
    </div>
  );
}
