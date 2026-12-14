import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  ChevronDown,
  Compass,
  FileText,
  Library,
  LoaderCircle,
  Paperclip,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { streamChat, getChatReadiness, ChatRateLimitError } from "../chat";
import type { Profile } from "../state";
import {
  clearHistory,
  keepsHistory,
  readHistory,
  saveHistory,
  setHistoryPreference,
  type Turn,
} from "./history";
import { modes, type StudyMode } from "./modes";
import {
  ACCEPTED_ATTACHMENTS, MAX_ATTACHMENTS, composeAttachmentMessage,
  readTextAttachment, type TextAttachment,
} from "./attachments";
import { Answer, CopyButton } from "./Answer";
import { findPersonalInfo } from "./privacy";
import {
  CURATED_QUESTION_BANK_CHIPS,
  buildGroundedAssistantReply,
  detectDirectNavigationIntent,
  extractSafeNavActions,
  isRouteAvailable,
  matchChallengeBank,
  stripNavMarkers,
  type QuestionCategory,
} from "../buddy2/questionBank";
import { StreamingTextBlipSync, buddyBlipSynth } from "../buddy2/blipAudio";
import "./assistant.css";

const ASSISTANT_SOUND_KEY = "focus-buddy-assistant-sound-v1";
function readSoundEnabled(): boolean {
  try {
    return localStorage.getItem(ASSISTANT_SOUND_KEY) !== "0";
  } catch {
    return true;
  }
}

const Companion = lazy(() => import("../components/Companion"));

/**
 * The report a student brings back to the chatbot after the 20 minutes: the
 * task, time, result, completion and self-reported distractions.
 */
export function sessionReportTemplate(): string {
  return [
        "Báo cáo phiên 20 phút của mình",
        "- Nhiệm vụ: ",
        "- Thời gian làm: ",
        "- Kết quả (số câu đúng hoặc phần làm xong): ",
        "- Hoàn thành nhiệm vụ: ",
        "- Xao nhãng (mấy lần, vì sao): ",
      ].join("\n");
}
export default function Assistant({
  configured,
  profile,
  plannerOnly = false,
  currentPath = "/",
  onNavigate,
}: {
  configured: boolean;
  profile: Profile;
  /**
   * Keep only the use the report gives the chatbot ("Cứu trợ tập trung"):
   * planning and breaking study tasks down. The other modes are a beta feature.
   */
  plannerOnly?: boolean;
  currentPath?: string;
  onNavigate?: (route: string) => void;
}) {
  const [mode, setMode] = useState<StudyMode>(plannerOnly ? "planner" : "tutor"),
    [turns, setTurns] = useState<Turn[]>(readHistory),
    [save, setSave] = useState(keepsHistory);
  const [input, setInput] = useState(""),
    [attachments, setAttachments] = useState<TextAttachment[]>([]),
    [readingAttachment, setReadingAttachment] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [offline, setOffline] = useState(false),
    [attempt, setAttempt] = useState(0),
    [clear, setClear] = useState(false),
    [cooldown, setCooldown] = useState(0);
  const [soundOn, setSoundOn] = useState<boolean>(readSoundEnabled);
  const [bankOpen, setBankOpen] = useState<boolean>(false);
  const [bankTab, setBankTab] = useState<QuestionCategory>("subjects");
  const [readiness, setReadiness] = useState<Awaited<
    ReturnType<typeof getChatReadiness>
  > | null>(null);
  // Text the student confirmed sending despite a privacy warning.
  const privacyOk = useRef("");
  const controller = useRef<AbortController | null>(null),
    revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null),
    blipSync = useRef<StreamingTextBlipSync | null>(null),
    soundOnRef = useRef<boolean>(soundOn),
    inputEl = useRef<HTMLTextAreaElement>(null),
    fileInput = useRef<HTMLInputElement>(null),
    attachmentIndex = useRef(0),
    log = useRef<HTMLDivElement>(null),
    nearBottom = useRef(true);
  const latest = useRef(turns);
  soundOnRef.current = soundOn;
  if (!blipSync.current) {
    blipSync.current = new StreamingTextBlipSync(buddyBlipSynth, "normal");
  }
  function update(rows: Turn[]) {
    latest.current = rows;
    setTurns(rows);
  }
  function toggleSound() {
    const nextVal = !soundOn;
    setSoundOn(nextVal);
    soundOnRef.current = nextVal;
    try {
      localStorage.setItem(ASSISTANT_SOUND_KEY, nextVal ? "1" : "0");
    } catch {
      /* ignore storage failure */
    }
    if (!nextVal) {
      blipSync.current?.stop();
    } else {
      buddyBlipSynth.setMuted(false);
      buddyBlipSynth.unlock();
    }
  }
  function clearLocalReveal() {
    if (revealTimer.current) {
      clearTimeout(revealTimer.current);
      revealTimer.current = null;
    }
  }
  useEffect(() => {
    if (!configured || offline) return;
    let active = true;
    setReadiness(null);
    getChatReadiness().then((result) => {
      if (active) setReadiness(result);
    });
    return () => {
      active = false;
    };
  }, [configured, attempt, offline]);
  useEffect(
    () => () => {
      const request = controller.current;
      controller.current = null;
      request?.abort();
      clearLocalReveal();
      blipSync.current?.stop();
    },
    [],
  );
  useEffect(() => {
    const area = log.current;
    if (area && nearBottom.current) area.scrollTop = area.scrollHeight;
  }, [turns, busy]);
  useEffect(() => {
    if (!cooldown) return;
    const timeout = setTimeout(
      () => setCooldown(0),
      Math.max(0, cooldown - Date.now()),
    );
    return () => clearTimeout(timeout);
  }, [cooldown]);
  const wantsAI = configured && !offline,
    live = wantsAI && readiness?.ready === true,
    blocked = wantsAI && !live;
  const source = live || wantsAI ? "live" : "sample";
  const displayed = turns.filter((r) => r.source === source);
  function stop() {
    clearLocalReveal();
    blipSync.current?.stop();
    const request = controller.current;
    controller.current = null;
    request?.abort();
    setBusy(false);
    const rows = latest.current.filter((row) => row.content.trim());
    update(rows);
    saveHistory(rows);
    setNotice("Đã dừng trả lời.");
  }

  async function chooseFiles(incoming: FileList | File[]) {
    const files = Array.from(incoming);
    if (!files.length) return;
    if (!live) {
      setError("Cần kết nối AI trực tuyến để gửi nội dung tệp.");
      return;
    }
    if (readingAttachment || busy) return;
    if (files.length + attachments.length > MAX_ATTACHMENTS) {
      setError("Tối đa 3 tệp cho mỗi câu hỏi.");
      return;
    }
    setReadingAttachment(true);
    setError("");
    try {
      const loaded: TextAttachment[] = [];
      for (const file of files) {
        attachmentIndex.current++;
        loaded.push(await readTextAttachment(file, String(attachmentIndex.current)));
      }
      setAttachments((current) => [...current, ...loaded].slice(0, MAX_ATTACHMENTS));
      setNotice("Đã đọc văn bản từ tệp trên thiết bị. Chỉ một đoạn trích sẽ được gửi cùng câu hỏi.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message :
        "Không đọc được tệp.");
    } finally {
      setReadingAttachment(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }
  function revealGroundedReply(nextTurns: Turn[], fullText: string, replySource: "live" | "sample") {
    clearLocalReveal();
    blipSync.current?.stop();
    const reduced =
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || fullText.length <= 24) {
      const end: Turn[] = [
        ...nextTurns,
        {
          role: "assistant",
          source: replySource,
          content: fullText,
          ...(replySource === "live" ? { curated: true } : {}),
        },
      ];
      update(end);
      saveHistory(end);
      return;
    }
    setBusy(true);
    let shown = 0;
    const chunkSize = 26;
    const tick = () => {
      const slice = fullText.slice(shown, shown + chunkSize);
      shown += slice.length;
      if (soundOnRef.current && slice) {
        blipSync.current?.feed(slice);
      }
      const done = shown >= fullText.length;
      const rows: Turn[] = [
        ...nextTurns,
        {
          role: "assistant",
          source: replySource,
          content: fullText.slice(0, shown),
          incomplete: !done,
          ...(replySource === "live" ? { curated: true } : {}),
        },
      ];
      update(rows);
      if (done) {
        revealTimer.current = null;
        setBusy(false);
        saveHistory(rows);
        setNotice("Đã trả lời xong.");
        return;
      }
      const tail = slice.slice(-1);
      const delay = /[.!?…\n]/.test(tail) ? 165 : /[,;:]/.test(tail) ? 115 : 72;
      revealTimer.current = setTimeout(tick, delay);
    };
    tick();
  }

  async function send(e?: FormEvent, overrideText?: string) {
    e?.preventDefault();
    const rawText = overrideText !== undefined ? overrideText : input;
    const activeBlocked = blocked && overrideText === undefined;
    if (
      (!rawText.trim() && !attachments.length) ||
      busy ||
      readingAttachment ||
      controller.current ||
      activeBlocked ||
      (live && cooldown > Date.now())
    ) return;
    if (blocked && overrideText !== undefined) {
      setOffline(true);
    }
    if (soundOnRef.current) {
      buddyBlipSynth.setMuted(false);
      buddyBlipSynth.unlock();
    }
    if (attachments.length && !live) {
      setError("Chỉ gửi tệp khi AI đã kết nối.");
      return;
    }
    const personal = live ? findPersonalInfo(rawText) : null;
    if (personal && privacyOk.current !== rawText) {
      // Ask once; pressing Send again with the same text means "send anyway".
      privacyOk.current = rawText;
      setError(
        personal === "email"
          ? "Câu hỏi có vẻ chứa địa chỉ email. Hãy xóa thông tin cá nhân trước khi gửi cho AI, hoặc nhấn Gửi lần nữa nếu đó không phải email thật."
          : "Câu hỏi có vẻ chứa số điện thoại. Hãy xóa thông tin cá nhân trước khi gửi cho AI, hoặc nhấn Gửi lần nữa nếu đó chỉ là con số trong bài.",
      );
      inputEl.current?.focus();
      return;
    }
    privacyOk.current = "";
    const question = rawText.trim() || "Hãy giúp mình đọc và hiểu tài liệu đính kèm.";
    let attachmentPrompt = question;
    let partial = false;
    if (attachments.length) {
      try {
        const composed = composeAttachmentMessage(question, attachments);
        attachmentPrompt = composed.content;
        partial = composed.partial;
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Tệp đính kèm quá dài.");
        return;
      }
    }
    // Display and (optionally) save only filenames, NEVER extracted file text.
    const visibleQuestion = question + (attachments.length
      ? "\n\n📎 " + attachments.map((file) => file.name).join(", ")
      : "");
    const submittedFiles = attachments;
    const replySource: "live" | "sample" =
      live && !(blocked && overrideText !== undefined) ? "live" : "sample";
    const next = [
      ...turns,
      { role: "user" as const, content: visibleQuestion, source: replySource } as Turn,
    ].slice(-38);
    nearBottom.current = true;
    setInput("");
    setAttachments([]);
    setError("");
    setNotice("");
    setClear(false);
    setBankOpen(false);

    const isSessionReport =
      /^(?:báo\s*cáo\s*phiên\s*20\s*phút|my\s*20-minute\s*session\s*report)/i.test(question);
    const directNav = isSessionReport
      ? null
      : detectDirectNavigationIntent(question, currentPath);
    const directChallenge =
      !submittedFiles.length && !isSessionReport ? matchChallengeBank(question) : null;
    if (!live || directNav || directChallenge) {
      const grounded = buildGroundedAssistantReply(question, currentPath);
      revealGroundedReply(next, grounded.content, replySource);
      return;
    }
    const req = new AbortController();
    controller.current = req;
    blipSync.current?.stop();
    setBusy(true);
    let reply = "";
    const response = (incomplete: boolean): Turn[] => [
      ...next,
      { role: "assistant", source: "live", content: reply, incomplete },
    ];
    update(response(true));
    try {
      // Các tin soạn sẵn ngoại tuyến không được chuyển sang cuộc trò chuyện trực tuyến.
      const context = next
        .filter((row) => row.source === "live" && !row.incomplete)
        .map(({ role, content }) => ({ role, content }));
      if (submittedFiles.length && context.length)
        context[context.length - 1].content = attachmentPrompt;
      // Hàm cũ chỉ đọc danh sách tin nhắn. Gửi lựa chọn như một yêu cầu của học sinh.
      if (!readiness?.studyModes && context.length) {
        const last = context[context.length - 1];
        const prompt =
          `Mình muốn dùng chế độ “${modes[mode].vi}”. Hãy trả lời bằng tiếng Việt.\n`;
        if (prompt.length + last.content.length <= 4000)
          last.content = prompt + last.content;
        else
          context.splice(context.length - 1, 0, {
            role: "user",
            content: prompt,
          });
      }
      await streamChat(
        context,
        (part) => {
          if (controller.current !== req) return;
          reply += part;
          if (soundOnRef.current) {
            const spokenPart = part.replace(/\[\[NAV:[^\]]*\]\]/gi, "");
            if (spokenPart) blipSync.current?.feed(spokenPart);
          }
          update(response(true));
        },
        req.signal,
        readiness?.studyModes ? { mode } : undefined,
      );
      if (controller.current === req) {
        const end = response(false);
        update(end);
        saveHistory(end);
        setNotice(partial
          ? "AI chỉ nhận một đoạn trích từ tài liệu. Muốn hỏi phần khác, hãy đính kèm lại tệp."
          : submittedFiles.length
            ? "Đã trả lời theo đoạn trích đính kèm. Hãy đính kèm lại khi hỏi tiếp về tệp."
            : "Đã trả lời xong.");
      }
    } catch (cause) {
      if (controller.current !== req || req.signal.aborted) return;
      const end = reply ? response(true) : next;
      update(end);
      saveHistory(end);
      if (cause instanceof ChatRateLimitError) {
        const seconds = cause.retryAfter;
        setCooldown(Date.now() + seconds * 1000);
        const wait =
          seconds < 60
            ? `${seconds} giây`
            : `${Math.ceil(seconds / 60)} phút`;
        setError(
          `Đã chạm hạn mức. Bạn có thể gửi tiếp sau khoảng ${wait}.`,
        );
      } else {
        // Show the server's own explanation only when it is in Vietnamese.
        const message = cause instanceof Error ? cause.message.trim() : "";
        const vietnamese = /[à-ỹÀ-ỸđĐ]/u.test(message);
        setError(
          message && vietnamese
            ? message
            : "Chưa kết nối được với trợ lý. Bạn kiểm tra mạng rồi thử lại nhé.",
        );
      }
      if (!reply) { setInput(input); setAttachments(submittedFiles); }
    } finally {
      if (controller.current === req) {
        controller.current = null;
        setBusy(false);
      }
    }
  }
  function switchHistory(checked: boolean) {
    if (!setHistoryPreference(checked)) {
      setError(
        "Trình duyệt chưa cho phép lưu lịch sử.",
      );
      return;
    }
    setSave(checked);
    if (checked) saveHistory(latest.current);
  }
  const recent = displayed.at(-1);
  return (
    <section className="ai-desk">
      <header className="ai-buddy-line">
        <div className="ai-live-art">
          <Suspense fallback={<BookOpen size={28} />}>
            <Companion
              kind={profile.companion}
              color={profile.color}
              accessory={profile.accessory}
              size={76}
              reaction={
                busy ? "wave" : recent?.role === "assistant" ? "happy" : "idle"
              }
            />
          </Suspense>
        </div>
        <div>
          <strong>
            {profile.buddy_name || "Bạn đồng hành học tập"}
          </strong>
          <p>
            {live
              ? "Groq · GPT-OSS 120B"
              : blocked
                ? readiness
                  ? "AI chưa sẵn sàng"
                  : "Đang kiểm tra kết nối…"
                : "Gợi ý ngoại tuyến · Câu trả lời được soạn sẵn"}
          </p>
        </div>
        <div className="ai-header-actions">
          <button
            type="button"
            className={`ai-bank-toggle${bankOpen ? " is-active" : ""}`}
            aria-expanded={bankOpen}
            aria-label="Ngân hàng câu hỏi"
            title="Ngân hàng câu hỏi & lối tắt"
            onClick={() => setBankOpen((v) => !v)}
          >
            <Library size={15} aria-hidden="true" />
            <span>Ngân hàng câu hỏi</span>
          </button>
          <button
            type="button"
            className={`ai-sound-toggle${soundOn ? " is-on" : ""}`}
            aria-pressed={soundOn}
            aria-label={
              soundOn
                ? "Tắt âm thanh nói của trợ lý"
                : "Bật âm thanh nói của trợ lý"
            }
            title={
              soundOn
                ? "Âm thanh đồng bộ theo chữ đang bật"
                : "Âm thanh đang tắt"
            }
            onClick={toggleSound}
          >
            {soundOn ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
          </button>
        </div>
      </header>
      {bankOpen && (
        <div className="ai-question-bank" role="region" aria-label="Ngân hàng câu hỏi và lối tắt">
          <div className="ai-bank-tabs" role="tablist">
            {(
              [
                ["subjects", "Theo môn học"],
                ["focus", "Tập trung & Popcorn"],
                ["challenges", "11 Thử thách 20p"],
                ["navigate", "Mở nhanh trang"],
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={bankTab === cat}
                className={`ai-bank-tab${bankTab === cat ? " is-active" : ""}`}
                onClick={() => setBankTab(cat)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="ai-bank-list">
            {CURATED_QUESTION_BANK_CHIPS.filter(
              (chip) =>
                chip.category === bankTab &&
                (!chip.route || isRouteAvailable(chip.route)),
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                className={`ai-bank-chip${chip.route ? " is-nav" : ""}`}
                disabled={busy}
                onClick={() => {
                  if (chip.route && onNavigate) {
                    onNavigate(chip.route);
                    return;
                  }
                  const text = chip.promptVi;
                  void send(undefined, text);
                }}
              >
                {chip.route && <Compass size={13} aria-hidden="true" />}
                <span>{chip.labelVi}</span>
                {chip.route && <ArrowRight size={13} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="ai-options">
        {plannerOnly ? (
          <p className="ai-mode ai-mode-fixed">
            Chế độ học
            <strong>{modes.planner.vi}</strong>
          </p>
        ) : (
          <label className="ai-mode">
            Chế độ học
            <span>
              <select
                value={mode}
                disabled={busy}
                onChange={(e) => {
                  setMode(e.target.value as StudyMode);
                  setNotice("");
                }}
              >
                {(Object.keys(modes) as StudyMode[]).map((id) => (
                  <option key={id} value={id}>
                    {modes[id].vi}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </span>
          </label>
        )}
        <label className="ai-history">
          <input
            type="checkbox"
            checked={save}
            onChange={(e) => switchHistory(e.target.checked)}
          />
          Lưu lịch sử trên máy này
        </label>
      </div>
      {blocked && (
        <div className="ai-status-panel" role="status">
          <p>
            {readiness
              ? readiness.message
              : "Mình đang kiểm tra dịch vụ trả lời."}
          </p>
          {readiness && (
            <div>
              <button type="button" onClick={() => setAttempt((v) => v + 1)}>
                Kiểm tra lại
              </button>
              <button
                type="button"
                onClick={() => {
                  setOffline(true);
                  setError("");
                  setNotice("");
                }}
              >
                Dùng gợi ý ngoại tuyến
              </button>
            </div>
          )}
        </div>
      )}
      {offline && configured && (
        <button
          type="button"
          className="ai-text-button"
          onClick={() => {
            setReadiness(null);
            setOffline(false);
            setError("");
            setNotice("");
          }}
        >
          Kết nối lại AI
        </button>
      )}
      <div
        className="ai-conversation"
        ref={log}
        aria-label="Hội thoại"
        role="region"
        tabIndex={0}
        onScroll={() => {
          const box = log.current;
          if (box)
            nearBottom.current =
              box.scrollHeight - box.scrollTop - box.clientHeight < 70;
        }}
      >
        {!displayed.length && (
          <div className="ai-start">
            <BookOpen size={22} />
            <p>
              Bạn muốn học gì cùng mình hôm nay?
            </p>
            <div className="ai-starter-grid">
              {/* "Ngắt nhiễu trước – AI kích hoạt – Tự tập trung": the chatbot
                  gives the task before the 20 minutes and takes the report after. */}
              <button
                type="button"
                className="ai-starter-chip"
                onClick={() => {
                  void send(
                    undefined,
                    "Giao cho mình một nhiệm vụ 20 phút",
                  );
                }}
              >
                Giao cho mình một nhiệm vụ 20 phút
              </button>
              <button
                type="button"
                className="ai-starter-chip"
                onClick={() => {
                  const report = sessionReportTemplate();
                  setInput(report);
                  requestAnimationFrame(() => {
                    const box = inputEl.current;
                    if (!box) return;
                    // Cursor after "Nhiệm vụ: " so the student starts typing there.
                    const at = report.indexOf(": ") + 2;
                    box.focus();
                    box.setSelectionRange(at, at);
                  });
                }}
              >
                Báo cáo kết quả sau 20 phút
              </button>
              {[
                "Làm sao tập trung khi học Ngữ văn?",
                "Cho mình làm Thử thách 12: Não bỏng ngô – Lấy lại sự tập trung",
              ].map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  className="ai-starter-chip"
                  onClick={() => {
                    void send(undefined, promptText);
                  }}
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>
        )}
        {displayed.map((row, i) => {
          const prevUser = i > 0 && displayed[i - 1]?.role === "user" ? displayed[i - 1].content : "";
          const cleanContent = row.role === "assistant" ? stripNavMarkers(row.content) : row.content;
          const navActions =
            row.role === "assistant" && cleanContent && onNavigate && (!busy || i < displayed.length - 1)
              ? extractSafeNavActions(prevUser, row.content, currentPath)
              : [];
          return (
            <article
              key={i}
              className={`ai-turn ai-${row.role}`}
              aria-label={
                row.role === "user"
                  ? "Bạn"
                  : "Bạn đồng hành"
              }
            >
              <small>
                {row.role === "user"
                  ? "Bạn"
                  : row.curated
                    ? "Ngân hàng Focus Buddy"
                    : live
                      ? "Buddy · Groq"
                      : "Trợ lý học tập ngoại tuyến"}
              </small>
              {row.role === "user" ? (
                <p className="ai-question">{row.content}</p>
              ) : cleanContent ? (
                <Answer text={cleanContent} />
              ) : (
                <span>Đang suy nghĩ…</span>
              )}
              {navActions.length > 0 && (
                <div className="ai-nav-actions" role="group" aria-label="Chuyển nhanh tới trang liên quan">
                  {navActions.map((dest) => (
                    <button
                      key={dest.route}
                      type="button"
                      className="ai-nav-action"
                      onClick={() => onNavigate?.(dest.route)}
                    >
                      <Compass size={14} aria-hidden="true" />
                      <span>{dest.labelVi}</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
              {row.role === "assistant" &&
                cleanContent &&
                (!busy || i < displayed.length - 1) && (
                  <div className="ai-turn-tools">
                    {row.incomplete && (
                      <span>Trả lời dở</span>
                    )}
                    <CopyButton text={cleanContent} />
                  </div>
                )}
            </article>
          );
        })}
      </div>
      <div role="status" className="ai-notice">
        {notice}
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {!!attachments.length && (
        <div className="ai-attachments" aria-label="Tệp đã chọn">
          {attachments.map((file) => (
            <div className="ai-attachment-chip" key={file.id}>
              <FileText size={16} />
              <span><strong>{file.name}</strong>
                <small>{file.totalCharacters > file.excerpt.length
                  ? "Tài liệu dài · chỉ gửi đoạn trích"
                  : "Văn bản đã đọc"}</small>
              </span>
              <button type="button" disabled={busy || readingAttachment}
                aria-label={"Bỏ tệp " + file.name}
                onClick={() => setAttachments((current) => current.filter((entry) => entry.id !== file.id))}>
                <X size={15}/>
              </button>
            </div>
          ))}
        </div>
      )}
      {readingAttachment && <p className="ai-file-status" role="status"><LoaderCircle size={15} className="ai-spin"/> Đang đọc tệp trên thiết bị…</p>}
      <form onSubmit={send} className="ai-composer"
        onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); }}
        onDrop={(event) => {
          if (!event.dataTransfer.files.length) return;
          event.preventDefault();
          void chooseFiles(event.dataTransfer.files);
        }}>
        <input ref={fileInput} type="file" className="ai-file-input"
          tabIndex={-1} accept={ACCEPTED_ATTACHMENTS} multiple
          aria-label="Chọn tệp tài liệu"
          disabled={!live || busy || readingAttachment || attachments.length >= MAX_ATTACHMENTS}
          onChange={(event) => { if (event.target.files) void chooseFiles(event.target.files); }}/>
        <button type="button" className="ai-attach-button"
          disabled={!live || busy || readingAttachment || attachments.length >= MAX_ATTACHMENTS}
          title="Đính kèm TXT, DOCX, MD, CSV, JSON hoặc mã nguồn"
          aria-label="Đính kèm tài liệu"
          onClick={() => fileInput.current?.click()}>
          <Paperclip size={19}/>
        </button>
        <textarea
          aria-label="Tin nhắn cho bạn đồng hành"
          ref={inputEl}
          value={input}
          disabled={blocked}
          rows={Math.min(6, Math.max(2, input.split("\n").length))}
          maxLength={4000}
          placeholder="Viết câu hỏi của bạn…"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              void send();
            }
          }}
        />
        {busy ? (
          <button
            type="button"
            onClick={stop}
            aria-label="Dừng trả lời"
            title="Dừng trả lời"
          >
            <Square fill="currentColor" size={16} />
          </button>
        ) : (
          <button
            type="submit"
            disabled={
              (!input.trim() && !attachments.length) || blocked || readingAttachment || (live && cooldown > Date.now())
            }
            aria-label="Gửi tin nhắn"
          >
            <ArrowUp size={19} />
          </button>
        )}
      </form>
      <p className="ai-attachment-help">📎 Tối đa 3 tệp, 2 MB/tệp: TXT, DOCX, MD, CSV, JSON, mã nguồn. PDF và ảnh chưa hỗ trợ; hãy chuyển thành văn bản. Chỉ trích đoạn được gửi tới Groq, không lưu tệp lên cloud.</p>
      <div className="ai-footer">
        <small>
          {live
            ? "Không nhập họ tên, số điện thoại, địa chỉ hay thông tin riêng tư. Phản hồi AI có thể chưa đúng: hãy đối chiếu những kiến thức quan trọng."
            : "Gợi ý mẫu hoạt động ngay trên thiết bị."}
        </small>
        {!!turns.length && !clear && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setClear(true)}
            className="ai-text-button"
          >
            <Trash2 size={13} />
            Xóa hội thoại
          </button>
        )}
        {clear && (
          <div className="ai-confirm">
            <span>
              Xóa cả lịch sử đã lưu?
            </span>
            <button
              type="button"
              onClick={() => {
                clearHistory();
                update([]);
                setClear(false);
                setNotice("Đã xóa hội thoại.");
              }}
            >
              Xóa
            </button>
            <button type="button" onClick={() => setClear(false)}>
              Giữ lại
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
