import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import { Shuffle } from "lucide-react";
import { Segmented } from "../ui/Segmented";
import Avatar, { AVATARS } from "./Avatar";
import { CLASS_OPTIONS, type StudentPresence } from "./discordTypes";
import type { StudentProfile } from "./useDiscordDiscussion";
import { useSay } from "../foundation/reader";

const NAMES = [
  "Minh Anh", "Gia Bảo", "Khánh Vy", "Hoàng Nam", "Bảo Ngọc", "Tuấn Kiệt", "Phương Linh", "Đức Huy",
  "Thảo Nhi", "Quang Minh", "Hà My", "Nhật Minh", "Thanh Trúc", "Anh Khoa", "Ngọc Hân", "Đăng Khôi",
];

/** A name nobody in the room is using yet. */
export function suggestName(className: string, taken: Set<string>, not = ""): string {
  const ending = className === "THCS" ? "" : ` ${className}`;
  const pool = [...NAMES].sort(() => Math.random() - 0.5).map((name) => name + ending);
  return (
    pool.find((name) => name !== not && !taken.has(name.toLowerCase())) ?? `${pool[0]} ${Math.floor(10 + Math.random() * 89)}`
  );
}

/** What a student is called in the room, and the picture beside the name. */
export default function NameForm({
  profile,
  others,
  joining,
  onSave,
  onCancel,
}: {
  profile: StudentProfile;
  others: StudentPresence[];
  /** The first time: only what is needed to start writing. */
  joining: boolean;
  onSave: (next: StudentProfile) => { ok: boolean; error?: string };
  onCancel: () => void;
}) {
  const say = useSay();
  const id = useId();
  const used = useMemo(() => new Set(others.map((m) => m.buddy)), [others]);
  const names = useMemo(() => new Set(others.map((m) => m.alias.trim().toLowerCase())), [others]);
  const [draft, setDraft] = useState<StudentProfile>(profile);
  const [picked, setPicked] = useState(!joining);
  const [error, setError] = useState("");
  const change = (next: Partial<StudentProfile>) => {
    setDraft((old) => ({ ...old, ...next }));
    setError("");
  };

  // Offer a picture nobody has, until the student picks one.
  useEffect(() => {
    if (picked) return;
    setDraft((old) => {
      const free = used.has(old.buddy) ? AVATARS.find((a) => !used.has(a.id)) : undefined;
      return free ? { ...old, buddy: free.id } : old;
    });
  }, [picked, used]);

  function save(event: FormEvent) {
    event.preventDefault();
    const result = onSave(draft);
    if (!result.ok) setError(result.error || say("Em viết tên gọi vào ô trên nhé."));
  }

  return (
    <form className="tl-name" onSubmit={save} aria-labelledby={`${id}-title`}>
      <h3 className="ui-h4" id={`${id}-title`}>
        {joining ? say("Các bạn gọi em là gì?") : say("Tên và hình của em")}
      </h3>
      <div className="tl-name-words">
        <div className="tl-name-row">
          <label className="ui-field">
            Tên gọi
            <input
              className="ui-input"
              type="text"
              autoFocus
              autoComplete="off"
              maxLength={28}
              value={draft.alias}
              placeholder="Ví dụ: Minh 8A"
              aria-describedby={joining ? `${id}-hint` : undefined}
              aria-invalid={error ? true : undefined}
              onChange={(e) => change({ alias: e.target.value })}
            />
          </label>
          <button
            type="button"
            className="ui-btn"
            data-kind="soft"
            onClick={() => change({ alias: suggestName(draft.className, names, draft.alias) })}
          >
            <Shuffle size={18} aria-hidden="true" />
            Gợi ý tên
          </button>
        </div>
        {error ? (
          <p className="ui-alert" role="alert">
            {error}
          </p>
        ) : null}
        {joining && (
          <p className="ui-small" id={`${id}-hint`}>
            Tên gọi là đủ. Đừng ghi họ tên đầy đủ hay số điện thoại.
          </p>
        )}
        <label className="ui-field tl-class">
          Lớp
          <select className="ui-select" value={draft.className} onChange={(e) => change({ className: e.target.value })}>
            {CLASS_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c === "THCS" ? "Không ghi lớp" : c}
              </option>
            ))}
          </select>
        </label>
        {!joining && (
          <div className="ui-field">
            <span>{say("Em đang")}</span>
            <Segmented
              label={say("Em đang")}
              value={draft.status}
              options={[
                { id: "focusing", label: "Tập trung" },
                { id: "solving", label: "Giải bài" },
                { id: "break", label: "Nghỉ" },
              ]}
              onChange={(status) => change({ status })}
            />
          </div>
        )}
      </div>
      <fieldset className="tl-faces">
        <legend>{say("Hình của em")}</legend>
        <div>
          {AVATARS.map((a) => (
            <label key={a.id} data-on={draft.buddy === a.id || undefined}>
              <input
                type="radio"
                name={`${id}-face`}
                checked={draft.buddy === a.id}
                onChange={() => {
                  setPicked(true);
                  change({ buddy: a.id });
                }}
              />
              <Avatar id={a.id} size={48} />
              <span className="ui-sr">{a.name}</span>
            </label>
          ))}
        </div>
        {used.has(draft.buddy) && <small>{say("Có bạn trong phòng đang dùng hình này. Em vẫn chọn được.")}</small>}
      </fieldset>
      <div className="ui-actions">
        <button type="submit" className="ui-btn">
          {joining ? "Vào phòng" : "Lưu"}
        </button>
        <button type="button" className="ui-btn" data-kind="line" onClick={onCancel}>
          {joining ? "Để sau" : "Hủy"}
        </button>
      </div>
    </form>
  );
}
