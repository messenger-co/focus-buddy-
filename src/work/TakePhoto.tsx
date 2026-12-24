import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { addPhoto } from "./photos";

/** Opens the camera of a phone, or the files of a computer, and keeps the photo in the gallery. */
export default function TakePhoto({ title, kind }: { title: string; kind?: "gold" | "line" }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [word, setWord] = useState("");
  return (
    <div className="wg-take">
      <button type="button" className="ui-btn" data-kind={kind} disabled={busy} onClick={() => input.current?.click()}>
        <Camera size={19} aria-hidden="true" />
        {busy ? "Đang lưu…" : "Chụp bài làm"}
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
          if (!file) return;
          setBusy(true);
          setWord("");
          addPhoto(file, title)
            .then(
              () => setWord("Đã lưu vào Bài làm của em."),
              (reason) => setWord(reason instanceof Error ? reason.message : "Chưa lưu được ảnh. Thử lại nhé."),
            )
            .finally(() => setBusy(false));
        }}
      />
      <p role="status">{word}</p>
    </div>
  );
}
