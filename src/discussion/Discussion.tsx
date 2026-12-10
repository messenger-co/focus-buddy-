import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flag,
  Hash,
  Menu,
  Pin,
  Reply,
  Search,
  Send,
  Settings2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { buddies } from "./catalog";
import {
  CHANNEL_CATEGORIES,
  CLASS_OPTIONS,
  REACTION_EMOJIS,
  STUDENT_STATUS_LABELS,
  type DiscordMessage,
  type StudentPresence,
} from "./discordTypes";
import { MAX_DISCUSSION_MESSAGE_LENGTH } from "./moderation";
import { english, locale } from "../foundation/language";
import {
  useDiscordDiscussion,
  type StudentProfile,
} from "./useDiscordDiscussion";
import { campaignImgProps, getCampaignAsset } from "../foundation/campaignMedia";
import {
  CampaignImage,
  CampaignLightbox,
} from "../foundation/CampaignShowcase";
import "./discussion.css";

/** Rendered width of a gallery tile, for picking the right file from srcset. */
const PHOTO_SIZES = "(max-width: 640px) 92vw, 380px";

const COMMUNITY_PHOTOS = [
  "students-library-reading",
  "students-library-wisdom",
  "students-standee-1",
  "students-standee-4",
  "students-standee-2",
  "students-standee-3",
].map(getCampaignAsset);

const timeFormatter = new Intl.DateTimeFormat(locale, {
  hour: "2-digit",
  minute: "2-digit",
});

const CATEGORY_LABELS: Record<string, string> = {
  safe: "Hợp lệ",
  profanity: "Ngôn từ chưa phù hợp",
  harassment: "Thiếu tôn trọng",
  personal_info: "Thông tin cá nhân",
  external_link: "Liên kết ngoài",
  spam: "Spam / Lặp nội dung",
  unsafe_content: "Nội dung không an toàn",
};

/** Local wording per category, used when a server reason is in the other language. */
const CATEGORY_HELP: Record<string, string> = {
  profanity:
    "Nội dung có từ ngữ thô tục hoặc thiếu lịch sự. Hãy diễn đạt lại văn minh hơn.",
  harassment:
    "Nội dung chứa lời lẽ thù ghét, xúc phạm hoặc miệt thị. Hãy giữ thái độ tôn trọng bạn học.",
  personal_info:
    "Vui lòng không chia sẻ số điện thoại, email hoặc thông tin liên hệ cá nhân trong nhóm.",
  external_link:
    "Vì an toàn học đường, phòng thảo luận không cho phép gửi đường dẫn hoặc liên kết ngoài.",
  spam: "Tin nhắn có quá nhiều ký tự lặp lại liên tiếp. Hãy viết rõ ý câu hỏi của bạn.",
  unsafe_content:
    "Groq AI AutoMod đánh giá nội dung chưa phù hợp với môi trường học đường.",
};
function rejectionText(reason: string, category: string): string {
  if (!english || !/[à-ỹÀ-ỸđĐ]/u.test(reason)) return reason;
  return CATEGORY_HELP[category] ?? "Tin nhắn chưa phù hợp với quy tắc cộng đồng.";
}

function formatClock(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : timeFormatter.format(date);
}

function avatarTone(buddyKey: string): string {
  const tones: Record<string, string> = {
    fox: "tone-amber",
    owl: "tone-emerald",
    cat: "tone-rose",
    rabbit: "tone-sky",
    panda: "tone-slate",
    dragon: "tone-indigo",
    axolotl: "tone-teal",
    penguin: "tone-cyan",
  };
  return tones[buddyKey] || "tone-emerald";
}

const SUGGESTED_STUDENT_NAMES = [
  "Minh Anh",
  "Gia Bảo",
  "Khánh Vy",
  "Hoàng Nam",
  "Bảo Ngọc",
  "Tuấn Kiệt",
  "Phương Linh",
  "Đức Huy",
  "Thảo Nhi",
  "Quang Minh",
  "Hà My",
  "Nhật Minh",
  "Thanh Trúc",
  "Anh Khoa",
  "Ngọc Hân",
  "Đăng Khôi",
];

function suggestUniqueAlias(
  className: string,
  takenAliases: Set<string>,
): string {
  const shuffled = [...SUGGESTED_STUDENT_NAMES].sort(() => Math.random() - 0.5);
  for (const base of shuffled) {
    const candidate = `${base} ${className}`;
    if (!takenAliases.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  const suffix = Math.floor(10 + Math.random() * 89);
  return `${shuffled[0]} ${className} #${suffix}`;
}

function EntryProfileGate({
  initialProfile,
  otherMembers,
  onlineCount,
  onComplete,
}: {
  initialProfile: StudentProfile;
  otherMembers: StudentPresence[];
  onlineCount: number;
  onComplete: (next: StudentProfile) => { ok: boolean; error?: string };
}) {
  const takenAvatars = useMemo(
    () => new Set(otherMembers.map((m) => m.buddy)),
    [otherMembers],
  );
  const takenAliases = useMemo(
    () => new Set(otherMembers.map((m) => m.alias.trim().toLowerCase())),
    [otherMembers],
  );

  const [draft, setDraft] = useState<StudentProfile>(() => {
    const unusedBuddy = Object.keys(buddies).find((k) => !takenAvatars.has(k));
    return {
      ...initialProfile,
      buddy: unusedBuddy || initialProfile.buddy || "fox",
    };
  });
  const [userPickedBuddy, setUserPickedBuddy] = useState(false);
  const [error, setError] = useState<string>("");

  // Auto-switch to an unused avatar as live peer presence arrives, unless user already picked one
  useEffect(() => {
    if (userPickedBuddy) return;
    if (!takenAvatars.has(draft.buddy)) return;
    const unused = Object.keys(buddies).find((k) => !takenAvatars.has(k));
    if (unused) {
      setDraft((prev) => ({ ...prev, buddy: unused }));
    }
  }, [takenAvatars, draft.buddy, userPickedBuddy]);

  const avatarConflict =
    takenAvatars.has(draft.buddy) &&
    takenAvatars.size < Object.keys(buddies).length;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = onComplete(draft);
    if (!res.ok) {
      setError(res.error || "Vui lòng nhập tên hiển thị hợp lệ.");
      return;
    }
    setError("");
  }

  return (
    <div
      className="dc-entry-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dc-entry-title"
    >
      <div className="dc-entry-card">
        <div className="dc-entry-head">
          <div className="dc-entry-badge">
            <UserCheck size={16} aria-hidden="true" />
            <span>THCS Đồng Giao · {onlineCount} trực tuyến</span>
          </div>
          <h2 id="dc-entry-title">Chọn tên & ảnh đại diện trước khi vào phòng</h2>
          <p>
            Đặt tên hiển thị và biểu tượng riêng để các bạn dễ nhận ra, tránh
            trùng tên hoặc trùng ảnh đại diện trong nhóm thảo luận.
          </p>
        </div>

        <div className="dc-entry-preview">
          <div className={`dc-avatar dc-avatar-lg ${avatarTone(draft.buddy)}`}>
            <span aria-hidden="true">{buddies[draft.buddy] || "🦊"}</span>
          </div>
          <div className="dc-entry-preview-meta">
            <strong>{draft.alias.trim() || "Tên hiển thị của bạn"}</strong>
            <span>
              Lớp {draft.className} · {STUDENT_STATUS_LABELS[draft.status]}
            </span>
          </div>
        </div>

        <form className="dc-entry-form" onSubmit={handleSubmit}>
          <div className="dc-entry-name-field">
            <label htmlFor="dc-entry-alias">Tên hiển thị</label>
            <div className="dc-entry-name-row">
              <input
                id="dc-entry-alias"
                type="text"
                autoFocus
                maxLength={28}
                value={draft.alias}
                placeholder="Ví dụ: Minh 8A, Lan Anh 7B…"
                onChange={(e) => {
                  setDraft({ ...draft, alias: e.target.value });
                  if (error) setError("");
                }}
              />
              <button
                type="button"
                className="dc-suggest-btn"
                onClick={() => {
                  const suggested = suggestUniqueAlias(
                    draft.className,
                    takenAliases,
                  );
                  setDraft((prev) => ({ ...prev, alias: suggested }));
                  setError("");
                }}
              >
                <Shuffle size={14} aria-hidden="true" />
                <span>Gợi ý tên</span>
              </button>
            </div>
          </div>

          <div className="dc-profile-row">
            <label>
              Lớp
              <select
                value={draft.className}
                onChange={(e) =>
                  setDraft({ ...draft, className: e.target.value })
                }
              >
                {CLASS_OPTIONS.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Trạng thái học tập
              <select
                value={draft.status}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    status: e.target.value as StudentPresence["status"],
                  })
                }
              >
                {(
                  Object.entries(STUDENT_STATUS_LABELS) as [
                    StudentPresence["status"],
                    string,
                  ][]
                ).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <fieldset className="dc-buddy-picker">
            <legend>Ảnh đại diện (chọn biểu tượng chưa trùng)</legend>
            <div className="dc-buddy-grid">
              {Object.entries(buddies).map(([key, icon]) => {
                const taken = takenAvatars.has(key);
                const selected = draft.buddy === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={`Chọn ảnh đại diện ${key}${taken ? " (đang có bạn dùng)" : ""}`}
                    aria-pressed={selected}
                    className={`dc-buddy-choice${selected ? " active" : ""}${taken ? " is-taken" : ""}`}
                    onClick={() => {
                      setUserPickedBuddy(true);
                      setDraft({ ...draft, buddy: key });
                    }}
                  >
                    <span>{icon}</span>
                    {taken && (
                      <span
                        className="dc-buddy-taken-dot"
                        title="Đang có bạn khác dùng biểu tượng này"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            {avatarConflict && (
              <p className="dc-entry-tip">
                Biểu tượng này đang có bạn khác trong phòng sử dụng — bạn có thể
                chọn một biểu tượng chưa có chấm cam để dễ phân biệt.
              </p>
            )}
          </fieldset>

          {error && (
            <div className="dc-entry-error" role="alert">
              <AlertTriangle size={15} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="button primary dc-entry-submit">
            <span>Vào phòng thảo luận</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}

function ProfilePopover({
  profile,
  otherMembers,
  onSave,
  onClose,
}: {
  profile: StudentProfile;
  otherMembers: StudentPresence[];
  onSave: (next: StudentProfile) => { ok: boolean; error?: string };
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<StudentProfile>(profile);
  const [error, setError] = useState<string>("");
  const takenAvatars = useMemo(
    () => new Set(otherMembers.map((m) => m.buddy)),
    [otherMembers],
  );

  return (
    <div
      className="dc-profile-popover"
      role="dialog"
      aria-label="Chỉnh sửa hồ sơ thành viên"
    >
      <div className="dc-popover-head">
        <strong>Hồ sơ thành viên</strong>
        <button
          type="button"
          className="dc-icon-btn"
          aria-label="Đóng chỉnh sửa hồ sơ"
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </div>
      <form
        className="dc-profile-form"
        onSubmit={(e) => {
          e.preventDefault();
          const res = onSave(draft);
          if (!res.ok) {
            setError(res.error || "Tên hiển thị không hợp lệ.");
            return;
          }
          setError("");
          onClose();
        }}
      >
        <label>
          Tên hiển thị
          <input
            type="text"
            value={draft.alias}
            maxLength={28}
            placeholder="Ví dụ: Minh 8A"
            onChange={(e) => {
              setDraft({ ...draft, alias: e.target.value });
              if (error) setError("");
            }}
          />
        </label>
        <div className="dc-profile-row">
          <label>
            Lớp
            <select
              value={draft.className}
              onChange={(e) =>
                setDraft({ ...draft, className: e.target.value })
              }
            >
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </label>
          <label>
            Trạng thái
            <select
              value={draft.status}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  status: e.target.value as StudentPresence["status"],
                })
              }
            >
              {(
                Object.entries(STUDENT_STATUS_LABELS) as [
                  StudentPresence["status"],
                  string,
                ][]
              ).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <fieldset className="dc-buddy-picker">
          <legend>Biểu tượng đại diện</legend>
          <div className="dc-buddy-grid">
            {Object.entries(buddies).map(([key, icon]) => {
              const taken = takenAvatars.has(key);
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={`Chọn biểu tượng ${key}`}
                  aria-pressed={draft.buddy === key}
                  className={`dc-buddy-choice${draft.buddy === key ? " active" : ""}${taken ? " is-taken" : ""}`}
                  onClick={() => setDraft({ ...draft, buddy: key })}
                >
                  <span>{icon}</span>
                  {taken && (
                    <span className="dc-buddy-taken-dot" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>
        {error && (
          <div className="dc-entry-error" role="alert">
            <AlertTriangle size={14} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        <div className="dc-popover-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className="button primary">
            Lưu hồ sơ
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Discussion({
  openAccount,
}: {
  openAccount: () => void;
}) {
  const {
    channels,
    activeChannel,
    activeChannelId,
    messages,
    channelCounts,
    profile,
    profileConfigured,
    clientId,
    members,
    onlineCount,
    connectionState,
    moderationStatus,
    moderationLog,
    typingNames,
    rejection,
    notice,
    sending,
    switchChannel,
    updateProfile,
    sendTyping,
    sendMessage,
    toggleReaction,
    togglePin,
    deleteMessage,
    reportMessage,
    undoHide,
    canUndoHide,
    mutedCount,
    unmuteAll,
    clearRejection,
    clearNotice,
  } = useDiscordDiscussion();

  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [replyTo, setReplyTo] = useState<DiscordMessage | null>(null);
  const [showPins, setShowPins] = useState(false);
  const [rightTab, setRightTab] = useState<"members" | "automod">("members");
  const [rightOpen, setRightOpen] = useState(
    () => (typeof window !== "undefined" ? window.innerWidth >= 1120 : true),
  );
  const [mobileChannelsOpen, setMobileChannelsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<
    Record<string, boolean>
  >({});
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);

  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const prevMsgCountRef = useRef(messages.length);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.body.toLowerCase().includes(q) ||
        m.alias.toLowerCase().includes(q),
    );
  }, [messages, search]);

  const pinnedMessages = useMemo(
    () => messages.filter((m) => m.pinned),
    [messages],
  );

  const studentMembers = useMemo(
    () => members.filter((m) => !m.isBot && m.clientId !== "system-automod"),
    [members],
  );
  const otherOnlineMembers = useMemo(
    () => studentMembers.filter((m) => m.clientId !== clientId),
    [studentMembers, clientId],
  );

  useEffect(() => {
    const el = feedContainerRef.current;
    if (!el || search) {
      prevMsgCountRef.current = messages.length;
      return;
    }
    if (messages.length > prevMsgCountRef.current) {
      el.scrollTop = el.scrollHeight;
    }
    prevMsgCountRef.current = messages.length;
  }, [messages.length, activeChannelId, search]);

  async function handleSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!draft.trim() || sending) return;
    const textToSend = draft;
    const ok = await sendMessage(textToSend, replyTo);
    if (ok) {
      setDraft("");
      setReplyTo(null);
    }
  }

  function toggleCategory(catId: string) {
    setCollapsedCategories((prev) => ({ ...prev, [catId]: !prev[catId] }));
  }

  function handleSelectChannel(id: string) {
    switchChannel(id);
    setReplyTo(null);
    setShowPins(false);
    setSearch("");
    setMobileChannelsOpen(false);
  }

  const connectionLabel =
    connectionState === "live"
      ? "Kết nối trực tuyến"
      : connectionState === "connecting"
        ? "Đang kết nối…"
        : "Chế độ ngoại tuyến";

  const automodLabel = moderationStatus.groqConfigured
    ? `Groq AI · ${moderationStatus.model}`
    : "Kiểm duyệt tự động · Sẵn sàng khóa Groq riêng";

  return (
    <div className="discussion-page dc-page">
      {/* Discord-style 3-pane Study Community Workspace */}
      <section
        className={`dc-shell${rightOpen ? "" : " dc-right-collapsed"}`}
        aria-label="Nhóm thảo luận học tập kiểu Discord"
      >
        {/* Pre-entry student profile gate to prevent duplicate names and avatars */}
        {!profileConfigured && (
          <EntryProfileGate
            initialProfile={profile}
            otherMembers={otherOnlineMembers}
            onlineCount={onlineCount}
            onComplete={(next) => {
              const res = updateProfile(next);
              if (res.ok) {
                setTimeout(() => inputRef.current?.focus(), 60);
              }
              return res;
            }}
          />
        )}

        {/* Mobile drawer backdrop */}
        {mobileChannelsOpen && (
          <button
            type="button"
            className="dc-mobile-backdrop"
            aria-label="Đóng danh sách kênh"
            onClick={() => setMobileChannelsOpen(false)}
          />
        )}

        {/* LEFT RAIL: Server header + Categorized Channels + User Profile Dock */}
        <aside
          className={`dc-sidebar${mobileChannelsOpen ? " is-open" : ""}`}
          aria-label="Danh sách kênh thảo luận"
        >
          <div className="dc-server-head">
            <div className="dc-server-title">
              <h1>THCS Đồng Giao</h1>
              <p>
                <span>Nhóm học tập</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{onlineCount} trực tuyến</span>
              </p>
            </div>
            <button
              type="button"
              className="dc-icon-btn dc-mobile-only"
              aria-label="Đóng bảng kênh"
              onClick={() => setMobileChannelsOpen(false)}
            >
              <X size={18} />
            </button>
          </div>

          <div className="dc-server-status">
            <span
              className={`dc-conn-indicator ${connectionState === "live" ? "is-live" : "is-local"}`}
              aria-hidden="true"
            />
            <span>{connectionLabel}</span>
          </div>

          <nav className="dc-channel-list" aria-label="Các kênh thảo luận">
            {CHANNEL_CATEGORIES.map((category) => {
              const catChannels = channels.filter(
                (c) => c.category === category.id,
              );
              const isCollapsed = Boolean(collapsedCategories[category.id]);
              return (
                <div key={category.id} className="dc-category-group">
                  <button
                    type="button"
                    className="dc-category-toggle"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleCategory(category.id)}
                  >
                    {isCollapsed ? (
                      <ChevronRight size={13} />
                    ) : (
                      <ChevronDown size={13} />
                    )}
                    <span>{category.label}</span>
                  </button>
                  {!isCollapsed && (
                    <ul className="dc-channels">
                      {catChannels.map((ch) => {
                        const isActive = ch.id === activeChannelId;
                        const count = channelCounts[ch.id] ?? 0;
                        return (
                          <li key={ch.id}>
                            <button
                              type="button"
                              className={`dc-channel-btn${isActive ? " is-active" : ""}`}
                              aria-current={isActive ? "page" : undefined}
                              onClick={() => handleSelectChannel(ch.id)}
                            >
                              <Hash size={15} className="dc-hash" />
                              <span className="dc-channel-slug">{ch.slug}</span>
                              {count > 0 && (
                                <span className="dc-channel-count tabular-nums">
                                  {count}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </nav>

          {/* AutoMod quick shortcut */}
          <div className="dc-sidebar-automod">
            <button
              type="button"
              className="dc-automod-btn"
              onClick={() => {
                setRightOpen(true);
                setRightTab("automod");
                setMobileChannelsOpen(false);
              }}
            >
              <ShieldCheck size={15} />
              <span>Kiểm duyệt Groq AI</span>
              <span className="dc-automod-stat tabular-nums">
                {moderationStatus.checkedCount}
              </span>
            </button>
          </div>

          {/* Bottom-left Discord-style Profile Dock */}
          <div className="dc-user-dock">
            <div className={`dc-avatar ${avatarTone(profile.buddy)}`}>
              <span aria-hidden="true">{buddies[profile.buddy] || "🦊"}</span>
            </div>
            <div className="dc-user-meta">
              <strong>{profile.alias || "Chưa đặt tên"}</strong>
              <span>
                {profile.className} · {STUDENT_STATUS_LABELS[profile.status]}
              </span>
            </div>
            <button
              type="button"
              className="dc-icon-btn"
              aria-label="Chỉnh sửa hồ sơ thành viên"
              onClick={() => setProfileOpen((v) => !v)}
            >
              <Settings2 size={16} />
            </button>

            {profileOpen && (
              <ProfilePopover
                profile={profile}
                otherMembers={otherOnlineMembers}
                onSave={updateProfile}
                onClose={() => setProfileOpen(false)}
              />
            )}
          </div>
        </aside>

        {/* CENTER PANE: Channel Header + Pinned Bar + Live Message Stream + Composer */}
        <div className="dc-main">
          <header className="dc-channel-header">
            <div className="dc-channel-header-left">
              <button
                type="button"
                className="dc-icon-btn dc-mobile-only"
                aria-label="Mở danh sách kênh"
                onClick={() => setMobileChannelsOpen(true)}
              >
                <Menu size={18} />
              </button>
              <Hash size={19} className="dc-header-hash" />
              <div className="dc-channel-heading-copy">
                <h2>{activeChannel.slug}</h2>
                <p>{activeChannel.topic}</p>
              </div>
            </div>

            <div className="dc-channel-header-tools">
              <label className="dc-search-box">
                <Search size={14} aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm tin nhắn…"
                  aria-label="Tìm tin nhắn trong kênh"
                />
              </label>

              <button
                type="button"
                className={`dc-tool-btn${showPins ? " is-active" : ""}`}
                aria-label={`Tin đã ghim (${pinnedMessages.length})`}
                aria-pressed={showPins}
                onClick={() => setShowPins((v) => !v)}
              >
                <Pin size={15} />
                <span className="tabular-nums">{pinnedMessages.length}</span>
              </button>

              <button
                type="button"
                className={`dc-tool-btn${rightOpen && rightTab === "automod" ? " is-active" : ""}`}
                aria-label="Mở bảng kiểm duyệt Groq AI"
                onClick={() => {
                  if (rightOpen && rightTab === "automod") {
                    setRightOpen(false);
                  } else {
                    setRightOpen(true);
                    setRightTab("automod");
                  }
                }}
              >
                <Shield size={15} />
                <span className="dc-tool-label">Groq Mod</span>
              </button>

              <button
                type="button"
                className={`dc-tool-btn${rightOpen && rightTab === "members" ? " is-active" : ""}`}
                aria-label="Bật tắt danh sách thành viên"
                onClick={() => {
                  if (rightOpen && rightTab === "members") {
                    setRightOpen(false);
                  } else {
                    setRightOpen(true);
                    setRightTab("members");
                  }
                }}
              >
                <Users size={15} />
                <span className="tabular-nums">{onlineCount}</span>
              </button>
            </div>
          </header>

          {/* Pinned Messages Panel */}
          {showPins && (
            <div className="dc-pins-drawer" role="region" aria-label="Tin nhắn đã ghim">
              <div className="dc-pins-head">
                <strong>Tin đã ghim trong #{activeChannel.slug}</strong>
                <button
                  type="button"
                  className="dc-icon-btn"
                  aria-label="Đóng tin đã ghim"
                  onClick={() => setShowPins(false)}
                >
                  <X size={15} />
                </button>
              </div>
              {pinnedMessages.length === 0 ? (
                <p className="dc-pins-empty">
                  Chưa có tin nhắn nào được ghim trong kênh này.
                </p>
              ) : (
                <ul className="dc-pins-list">
                  {pinnedMessages.map((pm) => (
                    <li key={pm.id} className="dc-pin-item">
                      <div className="dc-pin-meta">
                        <strong>{pm.alias}</strong>
                        <span>{formatClock(pm.createdAt)}</span>
                        <button
                          type="button"
                          className="dc-text-action"
                          onClick={() => togglePin(pm.id)}
                        >
                          Bỏ ghim
                        </button>
                      </div>
                      <p>{pm.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Scrollable Message Stream */}
          <div
            ref={feedContainerRef}
            className="dc-feed"
            role="log"
            aria-live="polite"
            aria-label={`Tin nhắn kênh ${activeChannel.name}`}
          >
            {/* Discord-style Channel Welcome Header */}
            <div className="dc-welcome">
              <div className="dc-welcome-icon" aria-hidden="true">
                <Hash size={26} />
              </div>
              <h3>Chào mừng đến với #{activeChannel.slug}</h3>
              <p>{activeChannel.topic}</p>
              <div className="dc-welcome-prompt">
                <span>Gợi ý mở đầu:</span> {activeChannel.prompt}
              </div>
            </div>

            {filteredMessages.length === 0 ? (
              <div className="dc-empty-state">
                <p>
                  {search
                    ? `Không tìm thấy tin nhắn nào khớp với "${search}".`
                    : "Chưa có tin nhắn nào trong kênh này. Hãy bắt đầu câu hỏi đầu tiên!"}
                </p>
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const isOwn = msg.authorId === clientId;
                const isSystem = msg.authorId.startsWith("system-");
                const reactionEntries = Object.entries(msg.reactions).filter(
                  ([, users]) => users.length > 0,
                );
                return (
                  <article
                    key={msg.id}
                    className={`dc-msg${msg.pinned ? " is-pinned" : ""}${isSystem ? " is-system" : ""}`}
                  >
                    {msg.replyTo && (
                      <div className="dc-msg-reply-ref">
                        <Reply size={13} aria-hidden="true" />
                        <strong>{msg.replyTo.alias}</strong>
                        <span>{msg.replyTo.excerpt}</span>
                      </div>
                    )}

                    <div className="dc-msg-row">
                      <div
                        className={`dc-avatar ${avatarTone(msg.buddy)}`}
                        aria-hidden="true"
                      >
                        {buddies[msg.buddy] || "🦊"}
                      </div>

                      <div className="dc-msg-content">
                        <header className="dc-msg-header">
                          <strong className="dc-msg-author">{msg.alias}</strong>
                          <span className="dc-msg-meta-text">
                            {msg.roleLabel || `Lớp ${msg.className}`}
                          </span>
                          <span aria-hidden="true" className="dc-dot-sep">
                            ·
                          </span>
                          <time
                            dateTime={msg.createdAt}
                            className="dc-msg-time tabular-nums"
                          >
                            {formatClock(msg.createdAt)}
                          </time>
                          {msg.pinned && (
                            <>
                              <span aria-hidden="true" className="dc-dot-sep">
                                ·
                              </span>
                              <span className="dc-msg-pinned-label">
                                <Pin size={11} /> Đã ghim
                              </span>
                            </>
                          )}
                          {msg.moderation.engine === "groq" && (
                            <>
                              <span aria-hidden="true" className="dc-dot-sep">
                                ·
                              </span>
                              <span className="dc-msg-mod-label">
                                <CheckCircle2 size={11} /> Groq AI duyệt
                              </span>
                            </>
                          )}
                        </header>

                        <p className="dc-msg-body">{msg.body}</p>

                        {reactionEntries.length > 0 && (
                          <div className="dc-reactions">
                            {reactionEntries.map(([emoji, userIds]) => {
                              const active = userIds.includes(clientId);
                              return (
                                <button
                                  key={emoji}
                                  type="button"
                                  className={`dc-reaction-btn${active ? " is-active" : ""}`}
                                  aria-pressed={active}
                                  aria-label={`Bày tỏ ${emoji} (${userIds.length})`}
                                  onClick={() => toggleReaction(msg.id, emoji)}
                                >
                                  <span>{emoji}</span>
                                  <span className="tabular-nums">
                                    {userIds.length}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Discord-style hover action bar */}
                      <div
                        className="dc-msg-actions"
                        role="toolbar"
                        aria-label={`Thao tác với tin nhắn của ${msg.alias}`}
                      >
                        {REACTION_EMOJIS.slice(0, 3).map((em) => (
                          <button
                            key={em}
                            type="button"
                            className="dc-action-btn"
                            aria-label={`Thả ${em} vào tin của ${msg.alias}`}
                            onClick={() => toggleReaction(msg.id, em)}
                          >
                            {em}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="dc-action-btn"
                          aria-label={`Trả lời ${msg.alias}`}
                          onClick={() => {
                            setReplyTo(msg);
                            inputRef.current?.focus();
                          }}
                        >
                          <Reply size={14} />
                        </button>
                        <button
                          type="button"
                          className="dc-action-btn"
                          aria-label={
                            msg.pinned
                              ? `Bỏ ghim tin của ${msg.alias}`
                              : `Ghim tin của ${msg.alias}`
                          }
                          onClick={() => togglePin(msg.id)}
                        >
                          <Pin size={14} />
                        </button>
                        {!isOwn && !isSystem && (
                          <button
                            type="button"
                            className="dc-action-btn"
                            aria-label={`Báo cáo và ẩn tin của ${msg.alias}`}
                            title="Báo cáo và ẩn bạn này trên thiết bị của bạn"
                            onClick={() => reportMessage(msg.id)}
                          >
                            <Flag size={14} />
                          </button>
                        )}
                        {isOwn && (
                          <button
                            type="button"
                            className="dc-action-btn is-danger"
                            aria-label="Xóa tin nhắn của tôi"
                            onClick={() => deleteMessage(msg.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Typing indicator */}
          {typingNames.length > 0 && (
            <div className="dc-typing-bar" role="status">
              <span>
                {typingNames.slice(0, 2).join(", ")} đang nhập tin nhắn…
              </span>
            </div>
          )}

          {/* Groq AutoMod rejection feedback banner */}
          {rejection && (
            <div className="dc-mod-alert" role="alert" data-buddy-avoid="">
              <ShieldAlert size={18} className="dc-mod-alert-icon" />
              <div className="dc-mod-alert-body">
                <strong>
                  {rejection.engine === "groq"
                    ? "Groq AI AutoMod đã chặn tin nhắn"
                    : "Bộ lọc an toàn đã chặn tin nhắn"}{" "}
                  · {CATEGORY_LABELS[rejection.category] || "Vi phạm nội quy"}
                </strong>
                <p>{rejectionText(rejection.reason, rejection.category)}</p>
              </div>
              <button
                type="button"
                className="dc-icon-btn"
                aria-label="Đóng thông báo kiểm duyệt"
                onClick={clearRejection}
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* General status notice */}
          {notice && !rejection && (
            <div className="dc-notice-bar" role="status" data-buddy-avoid="">
              <span>{notice}</span>
              {canUndoHide && (
                <button
                  type="button"
                  className="dc-notice-action"
                  onClick={undoHide}
                >
                  Hoàn tác
                </button>
              )}
              {!canUndoHide && mutedCount > 0 && (
                <button
                  type="button"
                  className="dc-notice-action"
                  onClick={unmuteAll}
                >
                  Hiện lại {mutedCount} bạn đã ẩn
                </button>
              )}
              <button
                type="button"
                className="dc-icon-btn"
                aria-label="Đóng thông báo"
                onClick={clearNotice}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Discord-style Composer */}
          <form
            className="dc-composer-wrap"
            data-buddy-avoid=""
            onSubmit={(e) => void handleSubmit(e)}
          >
            {replyTo && (
              <div className="dc-reply-banner">
                <span>
                  Đang trả lời <strong>{replyTo.alias}</strong>:{" "}
                  {replyTo.body.slice(0, 72)}
                </span>
                <button
                  type="button"
                  className="dc-icon-btn"
                  aria-label="Hủy trả lời"
                  onClick={() => setReplyTo(null)}
                >
                  <X size={14} />
                </button>
              </div>
            )}

            <div className="dc-composer-box">
              <label htmlFor="dc-message-input" className="sr-only">
                Nhắn tin vào kênh {activeChannel.name}
              </label>
              <textarea
                ref={inputRef}
                id="dc-message-input"
                rows={1}
                maxLength={MAX_DISCUSSION_MESSAGE_LENGTH}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (rejection) clearRejection();
                  sendTyping();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmit();
                  }
                }}
                placeholder={`Nhắn tin vào #${activeChannel.slug}… (Enter để gửi)`}
                disabled={sending || !profileConfigured}
              />
              <span className="dc-char-count tabular-nums">
                {draft.length}/{MAX_DISCUSSION_MESSAGE_LENGTH}
              </span>
              <button
                type="submit"
                className="button primary dc-send-btn"
                disabled={sending || !profileConfigured || !draft.trim()}
              >
                <Send size={15} />
                <span>{sending ? "Đang duyệt…" : "Gửi"}</span>
              </button>
            </div>

            <div className="dc-composer-foot">
              <span>
                <ShieldCheck size={13} aria-hidden="true" /> {automodLabel}
              </span>
              <span>
                Không gửi SĐT, mật khẩu hoặc liên kết ngoài
              </span>
            </div>
          </form>
        </div>

        {/* RIGHT PANE: Online Members + Groq AutoMod Live Panel */}
        {rightOpen && (
          <aside
            className="dc-right-rail"
            aria-label="Thành viên và kiểm duyệt Groq"
          >
            <div className="dc-right-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "members"}
                className={rightTab === "members" ? "is-active" : ""}
                onClick={() => setRightTab("members")}
              >
                Thành viên
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "automod"}
                className={rightTab === "automod" ? "is-active" : ""}
                onClick={() => setRightTab("automod")}
              >
                Groq Mod
              </button>
              <button
                type="button"
                className="dc-icon-btn dc-right-close"
                aria-label="Đóng bảng bên phải"
                onClick={() => setRightOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {rightTab === "members" ? (
              <div className="dc-members-pane">
                <div className="dc-member-group">
                  <h3>HỌC SINH TRỰC TUYẾN — {studentMembers.length}</h3>
                  {studentMembers.length === 0 ? (
                    <p className="dc-member-empty">
                      Chưa có bạn nào trong phòng. Hãy chọn tên để bắt đầu trao đổi!
                    </p>
                  ) : (
                    studentMembers.map((m) => {
                      const isSelf = m.clientId === clientId;
                      const ch = channels.find((c) => c.id === m.channelId);
                      return (
                        <div key={m.clientId} className="dc-member-item">
                          <div
                            className={`dc-avatar ${avatarTone(m.buddy)}`}
                            aria-hidden="true"
                          >
                            {buddies[m.buddy] || "🦊"}
                          </div>
                          <div className="dc-member-info">
                            <strong>
                              {m.alias}
                              {isSelf ? " (Bạn)" : ""}
                            </strong>
                            <span>
                              {m.className} · {STUDENT_STATUS_LABELS[m.status]}
                            </span>
                            {ch && <small>#{ch.slug}</small>}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="dc-automod-pane">
                <div className="dc-automod-card">
                  <div className="dc-automod-card-head">
                    <ShieldCheck size={18} />
                    <div>
                      <strong>Kiểm duyệt Groq AI</strong>
                      <span>
                        {moderationStatus.groqConfigured
                          ? `Đang chạy · ${moderationStatus.model}`
                          : "Quy tắc an toàn đang bật"}
                      </span>
                    </div>
                  </div>
                  <p className="dc-automod-desc">
                    Sử dụng khóa Groq riêng biệt (<code>GROQ_MODERATION_API_KEY</code>)
                    tách rời khỏi Trợ lý AI để kiểm duyệt mọi tin nhắn trước khi phát
                    tới các thành viên.
                  </p>
                  {!moderationStatus.groqConfigured && (
                    <div className="dc-automod-hint">
                      <AlertTriangle
                        size={14}
                        className="dc-automod-hint-icon"
                        aria-hidden="true"
                      />
                      <span>
                        Bộ lọc quy tắc đang bảo vệ ngay lập tức; thêm khóa{" "}
                        <code>GROQ_MODERATION_API_KEY</code> trên máy chủ để
                        kích hoạt chấm điểm ngữ cảnh bằng Groq AI.
                      </span>
                    </div>
                  )}
                  <div className="dc-automod-metrics">
                    <div>
                      <strong className="tabular-nums">
                        {moderationStatus.checkedCount}
                      </strong>
                      <span>Đã rà soát</span>
                    </div>
                    <div>
                      <strong className="tabular-nums">
                        {moderationStatus.blockedCount}
                      </strong>
                      <span>Đã chặn</span>
                    </div>
                  </div>
                </div>

                <div className="dc-automod-log">
                  <h3>NHẬT KÝ KIỂM DUYỆT GẦN ĐÂY</h3>
                  {moderationLog.length === 0 ? (
                    <p className="dc-log-empty">
                      Chưa có lượt kiểm duyệt mới trong phiên này. Thử gửi tin nhắn
                      để xem kết quả kiểm duyệt theo thời gian thực.
                    </p>
                  ) : (
                    <ul>
                      {moderationLog.map((entry) => (
                        <li
                          key={entry.id}
                          className={`dc-log-item is-${entry.decision}`}
                        >
                          <div className="dc-log-head">
                            <strong>
                              {entry.decision === "block" ? "Đã chặn" : "Đã duyệt"}
                            </strong>
                            <span>
                              #{entry.channelId} · {formatClock(entry.createdAt)}
                            </span>
                          </div>
                          <p>{entry.reason}</p>
                          <small>
                            {entry.alias} ·{" "}
                            {entry.engine === "groq" ? "Groq AI" : "Quy tắc an toàn"}
                          </small>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <button
                  type="button"
                  className="dc-account-link"
                  onClick={openAccount}
                >
                  Cài đặt tài khoản & quản trị <ArrowRight size={14} />
                </button>
              </div>
            )}
          </aside>
        )}
      </section>

      {/* Community Campaign Photo Strip */}
      <section
        className="discussion-community-showcase card"
        aria-label="Hoạt động cộng đồng Popcorn Brain Reset"
      >
        <div className="section-heading">
          <div>
            <span className="section-kicker">
              CỘNG ĐỒNG HỌC SINH THCS ĐỒNG GIAO
            </span>
            <h2>Lan tỏa thói quen đọc sâu & học tập trung</h2>
          </div>
          <button
            type="button"
            className="text-link"
            onClick={() => setGalleryIndex(0)}
          >
            Xem toàn bộ ảnh <ArrowRight size={14} />
          </button>
        </div>
        <div className="discussion-photo-grid">
          {COMMUNITY_PHOTOS.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              className={`discussion-photo-tile${idx === 0 ? " featured" : ""}`}
              onClick={() => setGalleryIndex(idx)}
            >
              <span className="discussion-photo-frame">
                {/* A soft blurred copy fills the frame around portrait photos; same srcset, so no extra download. */}
                <img
                  {...campaignImgProps(photo.file, PHOTO_SIZES)}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="discussion-photo-backdrop"
                />
                <CampaignImage asset={photo} className="discussion-photo-img" sizes={PHOTO_SIZES} />
              </span>
              <div className="discussion-photo-caption">
                <strong>{photo.titleVi}</strong>
                <span>{photo.captionVi}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {galleryIndex !== null && (
        <CampaignLightbox
          items={COMMUNITY_PHOTOS}
          index={galleryIndex}
          onClose={() => setGalleryIndex(null)}
          onIndex={setGalleryIndex}
        />
      )}
    </div>
  );
}
