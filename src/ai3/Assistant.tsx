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
import { modes, type Language, type StudyMode } from "./modes";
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
export function sessionReportTemplate(lang: Language): string {
  return lang === "en"
    ? [
        "My 20-minute session report",
        "- Task: ",
        "- Time worked: ",
        "- Result (questions right or parts done): ",
        "- Finished the task: ",
        "- Distractions (how many, why): ",
      ].join("\n")
    : [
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
  const lang: Language = document.documentElement.lang.startsWith("en")
    ? "en"
    : "vi";
  const t = (vi: string, en: string) => (lang === "vi" ? vi : en);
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
    setNotice(t("Đã dừng trả lời.", "Response stopped."));
  }

  async function chooseFiles(incoming: FileList | File[]) {
    const files = Array.from(incoming);
    if (!files.length) return;
    if (!live) {
      setError(t(
        "Cần kết nối AI trực tuyến để gửi nội dung tệp.",
        "Connect to the online AI to send file contents.",
      ));
      return;
    }
    if (readingAttachment || busy) return;
    if (files.length + attachments.length > MAX_ATTACHMENTS) {
      setError(t("Tối đa 3 tệp cho mỗi câu hỏi.", "Maximum 3 files per message."));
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
      setNotice(t(
        "Đã đọc văn bản từ tệp trên thiết bị. Chỉ một đoạn trích sẽ được gửi cùng câu hỏi.",
        "Files read locally. Only a text excerpt will be sent with your question.",
      ));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message :
        t("Không đọc được tệp.", "Could not read this file."));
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
        setNotice(t("Đã trả lời xong.", "Answer complete."));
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
      setError(t("Chỉ gửi tệp khi AI đã kết nối.", "Attachments require a live AI connection."));
      return;
    }
    const personal = live ? findPersonalInfo(rawText) : null;
    if (personal && privacyOk.current !== rawText) {
      // Ask once; pressing Send again with the same text means "send anyway".
      privacyOk.current = rawText;
      setError(
        personal === "email"
          ? t(
              "Câu hỏi có vẻ chứa địa chỉ email. Hãy xóa thông tin cá nhân trước khi gửi cho AI, hoặc nhấn Gửi lần nữa nếu đó không phải email thật.",
              "Your question seems to include an email address. Remove personal details before sending, or press Send again if it isn't a real address.",
            )
          : t(
              "Câu hỏi có vẻ chứa số điện thoại. Hãy xóa thông tin cá nhân trước khi gửi cho AI, hoặc nhấn Gửi lần nữa nếu đó chỉ là con số trong bài.",
              "Your question seems to include a phone number. Remove personal details before sending, or press Send again if it's just a number from your exercise.",
            ),
      );
      inputEl.current?.focus();
      return;
    }
    privacyOk.current = "";
    const question = rawText.trim() || t(
      "Hãy giúp mình đọc và hiểu tài liệu đính kèm.",
      "Please help me understand the attached document.",
    );
    let attachmentPrompt = question;
    let partial = false;
    if (attachments.length) {
      try {
        const composed = composeAttachmentMessage(question, attachments);
        attachmentPrompt = composed.content;
        partial = composed.partial;
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : t(
          "Tệp đính kèm quá dài.", "Attachment is too long.",
        ));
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
      : detectDirectNavigationIntent(question, lang === "en", currentPath);
    const directChallenge =
      !submittedFiles.length && !isSessionReport ? matchChallengeBank(question) : null;
    if (!live || directNav || directChallenge) {
      const grounded = buildGroundedAssistantReply(question, lang === "en", currentPath);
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
          lang === "en"
            ? `Please answer in English as my ${modes[mode].en.toLowerCase()}.\n`
            : `Mình muốn dùng chế độ “${modes[mode].vi}”. Hãy trả lời bằng tiếng Việt.\n`;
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
        readiness?.studyModes ? { mode, language: lang } : undefined,
      );
      if (controller.current === req) {
        const end = response(false);
        update(end);
        saveHistory(end);
        setNotice(partial
          ? t("AI chỉ nhận một đoạn trích từ tài liệu. Muốn hỏi phần khác, hãy đính kèm lại tệp.", "The AI received only an excerpt. Reattach the file to ask about another section.")
          : submittedFiles.length
            ? t("Đã trả lời theo đoạn trích đính kèm. Hãy đính kèm lại khi hỏi tiếp về tệp.", "Answered using the attached excerpt. Reattach it for file-specific follow-ups.")
            : t("Đã trả lời xong.", "Answer complete."));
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
            ? t(`${seconds} giây`, `${seconds} seconds`)
            : t(
                `${Math.ceil(seconds / 60)} phút`,
                `${Math.ceil(seconds / 60)} min`,
              );
        setError(
          t(
            `Đã chạm hạn mức. Bạn có thể gửi tiếp sau khoảng ${wait}.`,
            `Rate limit reached. Try again in about ${wait}.`,
          ),
        );
      } else {
        // chat.ts messages are translated at build time; never show a
        // Vietnamese sentence on an English screen or vice versa.
        const message = cause instanceof Error ? cause.message.trim() : "";
        const vietnamese = /[à-ỹÀ-ỸđĐ]/u.test(message);
        setError(
          message && (lang === "vi") === vietnamese
            ? message
            : t(
                "Chưa kết nối được với trợ lý. Bạn kiểm tra mạng rồi thử lại nhé.",
                "The request did not finish. Check your connection and session, then try again.",
              ),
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
        t(
          "Trình duyệt chưa cho phép lưu lịch sử.",
          "This browser cannot save chat history.",
        ),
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
            {profile.buddy_name || t("Bạn đồng hành học tập", "Study buddy")}
          </strong>
          <p>
            {live
              ? "Groq · GPT-OSS 120B"
              : blocked
                ? readiness
                  ? t("AI chưa sẵn sàng", "AI unavailable")
                  : t("Đang kiểm tra kết nối…", "Checking connection…")
                : t(
                    "Gợi ý ngoại tuyến · Câu trả lời được soạn sẵn",
                    "Offline study examples · Prepared responses",
                  )}
          </p>
        </div>
        <div className="ai-header-actions">
          <button
            type="button"
            className={`ai-bank-toggle${bankOpen ? " is-active" : ""}`}
            aria-expanded={bankOpen}
            aria-label={t("Ngân hàng câu hỏi", "Question bank")}
            title={t("Ngân hàng câu hỏi & lối tắt", "Question bank & shortcuts")}
            onClick={() => setBankOpen((v) => !v)}
          >
            <Library size={15} aria-hidden="true" />
            <span>{t("Ngân hàng câu hỏi", "Question bank")}</span>
          </button>
          <button
            type="button"
            className={`ai-sound-toggle${soundOn ? " is-on" : ""}`}
            aria-pressed={soundOn}
            aria-label={
              soundOn
                ? t("Tắt âm thanh nói của trợ lý", "Mute assistant voice blips")
                : t("Bật âm thanh nói của trợ lý", "Unmute assistant voice blips")
            }
            title={
              soundOn
                ? t("Âm thanh đồng bộ theo chữ đang bật", "Text-synced voice blips on")
                : t("Âm thanh đang tắt", "Voice blips muted")
            }
            onClick={toggleSound}
          >
            {soundOn ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
          </button>
        </div>
      </header>
      {bankOpen && (
        <div className="ai-question-bank" role="region" aria-label={t("Ngân hàng câu hỏi và lối tắt", "Question bank and shortcuts")}>
          <div className="ai-bank-tabs" role="tablist">
            {(
              [
                ["subjects", t("Theo môn học", "Subjects")],
                ["focus", t("Tập trung & Popcorn", "Focus & Popcorn")],
                ["challenges", t("11 Thử thách 20p", "20-Min Challenges")],
                ["navigate", t("Mở nhanh trang", "Quick Navigate")],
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
                  const text = lang === "en" ? chip.promptEn : chip.promptVi;
                  void send(undefined, text);
                }}
              >
                {chip.route && <Compass size={13} aria-hidden="true" />}
                <span>{lang === "en" ? chip.labelEn : chip.labelVi}</span>
                {chip.route && <ArrowRight size={13} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="ai-options">
        {plannerOnly ? (
          <p className="ai-mode ai-mode-fixed">
            {t("Chế độ học", "Learning mode")}
            <strong>{modes.planner[lang]}</strong>
          </p>
        ) : (
          <label className="ai-mode">
            {t("Chế độ học", "Learning mode")}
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
                    {modes[id][lang]}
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
          {t("Lưu lịch sử trên máy này", "Save history on this device")}
        </label>
      </div>
      {blocked && (
        <div className="ai-status-panel" role="status">
          <p>
            {readiness
              ? lang === "vi"
                ? readiness.message
                : "The chat service is unavailable. You can use the offline examples."
              : t(
                  "Mình đang kiểm tra dịch vụ trả lời.",
                  "Checking the chat service.",
                )}
          </p>
          {readiness && (
            <div>
              <button type="button" onClick={() => setAttempt((v) => v + 1)}>
                {t("Kiểm tra lại", "Check again")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOffline(true);
                  setError("");
                  setNotice("");
                }}
              >
                {t("Dùng gợi ý ngoại tuyến", "Use offline examples")}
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
          {t("Kết nối lại AI", "Reconnect AI")}
        </button>
      )}
      <div
        className="ai-conversation"
        ref={log}
        aria-label={t("Hội thoại", "Conversation")}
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
              {t(
                "Bạn muốn học gì cùng mình hôm nay?",
                "What would you like to work on today?",
              )}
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
                    t("Giao cho mình một nhiệm vụ 20 phút", "Give me a 20-minute task"),
                  );
                }}
              >
                {t("Giao cho mình một nhiệm vụ 20 phút", "Give me a 20-minute task")}
              </button>
              <button
                type="button"
                className="ai-starter-chip"
                onClick={() => {
                  const report = sessionReportTemplate(lang);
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
                {t("Báo cáo kết quả sau 20 phút", "Report my 20-minute session")}
              </button>
              {[
                t(
                  "Làm sao tập trung khi học Ngữ văn?",
                  "How to focus when studying literature?",
                ),
                t(
                  "Cho mình làm Thử thách 12: Não bỏng ngô – Lấy lại sự tập trung",
                  "Give me Challenge 12: Decode Popcorn Brain & Reclaim Focus",
                ),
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
              ? extractSafeNavActions(prevUser, row.content, lang === "en", currentPath)
              : [];
          return (
            <article
              key={i}
              className={`ai-turn ai-${row.role}`}
              aria-label={
                row.role === "user"
                  ? t("Bạn", "You")
                  : t("Bạn đồng hành", "Buddy")
              }
            >
              <small>
                {row.role === "user"
                  ? t("Bạn", "You")
                  : row.curated
                    ? t("Ngân hàng Focus Buddy", "Focus Buddy Bank")
                    : live
                      ? "Buddy · Groq"
                      : t("Trợ lý học tập ngoại tuyến", "Offline study coach")}
              </small>
              {row.role === "user" ? (
                <p className="ai-question">{row.content}</p>
              ) : cleanContent ? (
                <Answer text={cleanContent} lang={lang} />
              ) : (
                <span>{t("Đang suy nghĩ…", "Thinking…")}</span>
              )}
              {navActions.length > 0 && (
                <div className="ai-nav-actions" role="group" aria-label={t("Chuyển nhanh tới trang liên quan", "Quick navigation")}>
                  {navActions.map((dest) => (
                    <button
                      key={dest.route}
                      type="button"
                      className="ai-nav-action"
                      onClick={() => onNavigate?.(dest.route)}
                    >
                      <Compass size={14} aria-hidden="true" />
                      <span>{lang === "en" ? dest.labelEn : dest.labelVi}</span>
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
                      <span>{t("Trả lời dở", "Partial answer")}</span>
                    )}
                    <CopyButton lang={lang} text={cleanContent} />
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
        <div className="ai-attachments" aria-label={t("Tệp đã chọn", "Selected files")}>
          {attachments.map((file) => (
            <div className="ai-attachment-chip" key={file.id}>
              <FileText size={16} />
              <span><strong>{file.name}</strong>
                <small>{file.totalCharacters > file.excerpt.length
                  ? t("Tài liệu dài · chỉ gửi đoạn trích", "Long file · excerpt only")
                  : t("Văn bản đã đọc", "Text extracted")}</small>
              </span>
              <button type="button" disabled={busy || readingAttachment}
                aria-label={t("Bỏ tệp ", "Remove file ") + file.name}
                onClick={() => setAttachments((current) => current.filter((entry) => entry.id !== file.id))}>
                <X size={15}/>
              </button>
            </div>
          ))}
        </div>
      )}
      {readingAttachment && <p className="ai-file-status" role="status"><LoaderCircle size={15} className="ai-spin"/> {t("Đang đọc tệp trên thiết bị…", "Reading files on your device…")}</p>}
      <form onSubmit={send} className="ai-composer"
        onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); }}
        onDrop={(event) => {
          if (!event.dataTransfer.files.length) return;
          event.preventDefault();
          void chooseFiles(event.dataTransfer.files);
        }}>
        <input ref={fileInput} type="file" className="ai-file-input"
          tabIndex={-1} accept={ACCEPTED_ATTACHMENTS} multiple
          aria-label={t("Chọn tệp tài liệu", "Choose document files")}
          disabled={!live || busy || readingAttachment || attachments.length >= MAX_ATTACHMENTS}
          onChange={(event) => { if (event.target.files) void chooseFiles(event.target.files); }}/>
        <button type="button" className="ai-attach-button"
          disabled={!live || busy || readingAttachment || attachments.length >= MAX_ATTACHMENTS}
          title={t("Đính kèm TXT, DOCX, MD, CSV, JSON hoặc mã nguồn", "Attach TXT, DOCX, MD, CSV, JSON or code")}
          aria-label={t("Đính kèm tài liệu", "Attach document")}
          onClick={() => fileInput.current?.click()}>
          <Paperclip size={19}/>
        </button>
        <textarea
          aria-label={t("Tin nhắn cho bạn đồng hành", "Message for Buddy")}
          ref={inputEl}
          value={input}
          disabled={blocked}
          rows={Math.min(6, Math.max(2, input.split("\n").length))}
          maxLength={4000}
          placeholder={t("Viết câu hỏi của bạn…", "Write your question…")}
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
            aria-label={t("Dừng trả lời", "Stop generation")}
            title={t("Dừng trả lời", "Stop generation")}
          >
            <Square fill="currentColor" size={16} />
          </button>
        ) : (
          <button
            type="submit"
            disabled={
              (!input.trim() && !attachments.length) || blocked || readingAttachment || (live && cooldown > Date.now())
            }
            aria-label={t("Gửi tin nhắn", "Send message")}
          >
            <ArrowUp size={19} />
          </button>
        )}
      </form>
      <p className="ai-attachment-help">{t(
        "📎 Tối đa 3 tệp, 2 MB/tệp: TXT, DOCX, MD, CSV, JSON, mã nguồn. PDF và ảnh chưa hỗ trợ; hãy chuyển thành văn bản. Chỉ trích đoạn được gửi tới Groq, không lưu tệp lên cloud.",
        "📎 Up to 3 files, 2 MB each: TXT, DOCX, MD, CSV, JSON, code. PDF/images are not supported yet; convert them to text. Only excerpts go to Groq; files are not stored in the cloud.",
      )}</p>
      <div className="ai-footer">
        <small>
          {live
            ? t(
                "Hãy đối chiếu những kiến thức quan trọng.",
                "Double-check important facts.",
              )
            : t(
                "Gợi ý mẫu hoạt động ngay trên thiết bị.",
                "Examples work on this device.",
              )}
        </small>
        {!!turns.length && !clear && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setClear(true)}
            className="ai-text-button"
          >
            <Trash2 size={13} />
            {t("Xóa hội thoại", "Clear chat")}
          </button>
        )}
        {clear && (
          <div className="ai-confirm">
            <span>
              {t("Xóa cả lịch sử đã lưu?", "Clear saved history too?")}
            </span>
            <button
              type="button"
              onClick={() => {
                clearHistory();
                update([]);
                setClear(false);
                setNotice(t("Đã xóa hội thoại.", "Chat cleared."));
              }}
            >
              {t("Xóa", "Clear")}
            </button>
            <button type="button" onClick={() => setClear(false)}>
              {t("Giữ lại", "Keep")}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
