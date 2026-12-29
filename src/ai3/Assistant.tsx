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
  FileText,
  Library,
  LoaderCircle,
  Paperclip,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
  SlidersHorizontal,
} from "lucide-react";
import BrandMark from "../shell/BrandMark";
import PageArt, { hasPageArt } from "../shell/PageArt";
import { SplitTask, StarterArt, type StarterId } from "./StartScene";
import "./assistant-sheet.css";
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
import { prefersLessMotion } from "../foundation/useHashTarget";
import { useSay } from "../foundation/reader";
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

/** Said to screen readers only: the answer itself is on screen. */
const ANSWERED = "Đã trả lời xong.";

/** Four ways to begin. The report puts a form in the message box; the others are sent as they are. */
const STARTERS: readonly { art: StarterId; text: string; label?: string }[] = [
  { art: "task", text: "Giao cho mình một nhiệm vụ 20 phút" },
  { art: "report", text: "Báo cáo kết quả sau 20 phút" },
  { art: "read", text: "Làm sao tập trung khi học Ngữ văn?" },
  {
    art: "corn",
    text: "Cho mình làm Thử thách 12: Não bỏng ngô – Lấy lại sự tập trung",
    label: "Làm thử thách Não bỏng ngô",
  },
];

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
  const say = useSay();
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
  const [more, setMore] = useState(false);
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
    // Before the first question the page starts at its top.
    if (area && nearBottom.current && turns.length) area.scrollTop = area.scrollHeight;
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
      prefersLessMotion();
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
        setNotice(ANSWERED);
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
            : ANSWERED);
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
  const writeReport = () => {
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
  };
  return (
    <section className="as" data-tone="trace">
      <div className="as-bar">
        <p className="as-state" data-on={live || undefined}>
          {live
            ? "AI trực tuyến"
            : blocked
              ? readiness
                ? "AI chưa sẵn sàng"
                : "Đang kết nối…"
              : "Không dùng AI"}
        </p>
        <button
          type="button"
          className="as-tool"
          aria-expanded={bankOpen}
          onClick={() => {
            setBankOpen((v) => !v);
            setMore(false);
          }}
        >
          <Library size={19} aria-hidden="true" />
          Câu hỏi mẫu
        </button>
        <button
          type="button"
          className="as-tool"
          aria-pressed={soundOn}
          aria-label={soundOn ? "Tắt âm thanh của trợ lý" : "Bật âm thanh của trợ lý"}
          title={soundOn ? "Đang bật âm thanh theo chữ" : "Đang tắt âm thanh"}
          onClick={toggleSound}
        >
          {soundOn ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
        </button>
        <button
          type="button"
          className="as-tool"
          aria-expanded={more}
          aria-label="Tuỳ chọn"
          title="Tuỳ chọn"
          onClick={() => {
            setMore((v) => !v);
            setBankOpen(false);
          }}
        >
          <SlidersHorizontal size={20} aria-hidden="true" />
        </button>
      </div>

      {bankOpen && (
        <div className="as-drop" role="region" aria-label="Câu hỏi mẫu">
          <div className="ui-pills" role="group" aria-label="Chủ đề">
            {(
              [
                ["subjects", "Môn học"],
                ["focus", "Tập trung"],
                ["challenges", "Thử thách"],
                ["navigate", "Mở trang"],
              ] as const
            ).map(([cat, label]) => (
              <button key={cat} type="button" aria-pressed={bankTab === cat} onClick={() => setBankTab(cat)}>
                {label}
              </button>
            ))}
          </div>
          <div className="as-bank" key={bankTab}>
            {CURATED_QUESTION_BANK_CHIPS.filter(
              (chip) => chip.category === bankTab && (!chip.route || isRouteAvailable(chip.route)),
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                className="as-ask"
                disabled={busy}
                onClick={() => {
                  if (chip.route && onNavigate) {
                    onNavigate(chip.route);
                    return;
                  }
                  setBankOpen(false);
                  void send(undefined, chip.promptVi);
                }}
              >
                <span>{chip.labelVi}</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}

      {more && (
        <div className="as-drop" role="region" aria-label="Tuỳ chọn">
          {plannerOnly ? (
            <p className="as-line">
              <span>{say("Trợ lý giúp em")}</span>
              <strong>{modes.planner.vi}</strong>
            </p>
          ) : (
            <label className="as-line">
              <span>{say("Trợ lý giúp em")}</span>
              <select
                className="ui-select"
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
            </label>
          )}
          <label className="as-line">
            <span>Lưu hội thoại trên máy này</span>
            <input
              type="checkbox"
              className="ui-tick"
              checked={save}
              onChange={(e) => switchHistory(e.target.checked)}
            />
          </label>
          {offline && configured && (
            <button
              type="button"
              className="ui-btn"
              data-kind="line"
              data-size="sm"
              onClick={() => {
                setReadiness(null);
                setOffline(false);
                setError("");
                setNotice("");
                setMore(false);
              }}
            >
              Kết nối lại AI
            </button>
          )}
          {!!turns.length && !clear && (
            <button
              type="button"
              className="ui-btn"
              data-kind="line"
              data-size="sm"
              disabled={busy}
              onClick={() => setClear(true)}
            >
              <Trash2 size={16} />
              Xóa hội thoại
            </button>
          )}
          {clear && (
            <div className="as-sure" role="group" aria-label="Xác nhận xóa hội thoại">
              <p>Xóa cả hội thoại đã lưu?</p>
              <button
                type="button"
                className="ui-btn ui-erase"
                data-size="sm"
                onClick={() => {
                  clearHistory();
                  update([]);
                  setClear(false);
                  setMore(false);
                  setNotice("Đã xóa hội thoại.");
                }}
              >
                Xóa
              </button>
              <button type="button" className="ui-btn" data-kind="line" data-size="sm" onClick={() => setClear(false)}>
                Giữ lại
              </button>
            </div>
          )}
          <p className="as-fine">
            {live && "AI trả lời bằng Gemini 3.5 Flash-Lite của Google, hoặc GPT-OSS 120B chạy trên Groq. Google có thể giữ lại nội dung, nên đừng viết tên thật hay chuyện riêng. "}
            Gửi kèm được 3 tệp, mỗi tệp 2 MB: TXT, DOCX, MD, CSV, JSON hoặc mã nguồn. Chưa đọc được PDF và ảnh. Chỉ đoạn
            trích được gửi đi, tệp không lưu trên mạng.
          </p>
        </div>
      )}

      {blocked && (
        <div className="as-blocked" role="status">
          <p>{readiness ? readiness.message : say("Trợ lý đang kết nối, em đợi một chút nhé.")}</p>
          {readiness && (
            <div className="ui-actions">
              <button type="button" className="ui-btn" data-size="sm" onClick={() => setAttempt((v) => v + 1)}>
                Thử lại
              </button>
              <button
                type="button"
                className="ui-btn"
                data-kind="line"
                data-size="sm"
                onClick={() => {
                  setOffline(true);
                  setError("");
                  setNotice("");
                }}
              >
                Dùng câu trả lời soạn sẵn
              </button>
            </div>
          )}
        </div>
      )}

      <div
        className="as-log"
        ref={log}
        aria-label="Hội thoại"
        role="region"
        tabIndex={0}
        onScroll={() => {
          const box = log.current;
          if (box) nearBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 70;
        }}
      >
        {!displayed.length && (
          <div className="as-start">
            <div className="as-desk" data-ground="night">
              <h3>{plannerOnly ? say("Em cần chia nhỏ việc gì?") : say("Em muốn làm gì hôm nay?")}</h3>
              <p>
                {plannerOnly
                  ? say("Cứu trợ tập trung: trợ lý giúp em lập kế hoạch và chia nhỏ nhiệm vụ.")
                  : say("Chạm một dòng bên dưới, hoặc viết câu hỏi của em.")}
              </p>
              <SplitTask />
              <Suspense fallback={null}>
                <span className="as-fox">
                  <Companion
                    kind={profile.companion}
                    color={profile.color}
                    accessory={profile.accessory}
                    size={126}
                    sprite
                    reaction={busy ? "wave" : "happy"}
                  />
                </span>
              </Suspense>
            </div>
            {/* "Ngắt nhiễu trước – AI kích hoạt – Tự tập trung": the chatbot
                gives the task before the 20 minutes and takes the report after. */}
            {STARTERS.map(({ art, text, label }) => (
              <button
                key={art}
                type="button"
                className="as-ask"
                onClick={() => {
                  if (art === "report") writeReport();
                  else void send(undefined, text);
                }}
              >
                <StarterArt id={art} />
                <span>{label ?? text}</span>
                <ArrowRight size={19} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        {displayed.map((row, i) => {
          const prevUser = i > 0 && displayed[i - 1]?.role === "user" ? displayed[i - 1].content : "";
          const cleanContent = row.role === "assistant" ? stripNavMarkers(row.content) : row.content;
          const settled = !busy || i < displayed.length - 1;
          const navActions =
            row.role === "assistant" && cleanContent && onNavigate && settled
              ? extractSafeNavActions(prevUser, row.content, currentPath)
              : [];
          return (
            <article
              key={i}
              className="as-turn"
              data-who={row.role}
              aria-label={row.role === "user" ? "Bạn" : "Bạn đồng hành"}
            >
              {row.role === "user" ? (
                <p className="as-said">{row.content}</p>
              ) : (
                <>
                  <small className="as-by">
                    <BrandMark size={26} />
                    {live && !row.curated ? "Trợ lý AI" : "Câu trả lời soạn sẵn"}
                  </small>
                  {cleanContent ? (
                    <Answer text={cleanContent} />
                  ) : (
                    <p className="as-wait">
                      <i />
                      <i />
                      <i />
                      <span className="ui-sr">Đang suy nghĩ…</span>
                    </p>
                  )}
                </>
              )}
              {navActions.length > 0 && (
                <div className="as-go" role="group" aria-label="Mở trang liên quan">
                  {navActions.map((dest) => (
                    <button key={dest.route} type="button" className="as-page" onClick={() => onNavigate?.(dest.route)}>
                      {hasPageArt(dest.route) && <PageArt to={dest.route} />}
                      <span>{dest.labelVi}</span>
                      <ArrowRight size={18} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
              {row.role === "assistant" && cleanContent && settled && (
                <div className="as-after">
                  {row.incomplete && <span>Trả lời dở</span>}
                  <CopyButton text={cleanContent} />
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div role="status" className={notice === ANSWERED ? "ui-sr" : "as-notice"}>
        {notice}
      </div>
      {error && (
        <p role="alert" className="as-error">
          {error}
        </p>
      )}
      {!!attachments.length && (
        <div className="as-files" aria-label="Tệp đã chọn">
          {attachments.map((file) => (
            <div key={file.id}>
              <FileText size={18} />
              <span>
                <strong>{file.name}</strong>
                <small>
                  {file.totalCharacters > file.excerpt.length ? "Tệp dài, chỉ gửi đoạn trích" : "Đã đọc xong"}
                </small>
              </span>
              <button
                type="button"
                disabled={busy || readingAttachment}
                aria-label={"Bỏ tệp " + file.name}
                onClick={() => setAttachments((current) => current.filter((entry) => entry.id !== file.id))}
              >
                <X size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
      {readingAttachment && (
        <p className="as-reading" role="status">
          <LoaderCircle size={17} className="ai-spin" /> Đang đọc tệp trên máy…
        </p>
      )}
      <form
        onSubmit={send}
        className="as-form"
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes("Files")) event.preventDefault();
        }}
        onDrop={(event) => {
          if (!event.dataTransfer.files.length) return;
          event.preventDefault();
          void chooseFiles(event.dataTransfer.files);
        }}
      >
        <input
          ref={fileInput}
          type="file"
          hidden
          tabIndex={-1}
          accept={ACCEPTED_ATTACHMENTS}
          multiple
          aria-label="Chọn tệp tài liệu"
          disabled={!live || busy || readingAttachment || attachments.length >= MAX_ATTACHMENTS}
          onChange={(event) => {
            if (event.target.files) void chooseFiles(event.target.files);
          }}
        />
        {live && (
          <button
            type="button"
            className="as-round"
            disabled={busy || readingAttachment || attachments.length >= MAX_ATTACHMENTS}
            title="Gửi kèm tệp TXT, DOCX, MD, CSV, JSON hoặc mã nguồn"
            aria-label="Đính kèm tài liệu"
            onClick={() => fileInput.current?.click()}
          >
            <Paperclip size={21} />
          </button>
        )}
        <textarea
          className="ui-bare"
          aria-label="Tin nhắn cho bạn đồng hành"
          ref={inputEl}
          value={input}
          disabled={blocked}
          rows={Math.min(6, input.split("\n").length)}
          maxLength={4000}
          placeholder={say("Viết câu hỏi của em…")}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
        />
        {busy ? (
          <button type="button" className="as-round" data-send="" onClick={stop} aria-label="Dừng trả lời" title="Dừng trả lời">
            <Square fill="currentColor" size={16} />
          </button>
        ) : (
          <button
            type="submit"
            className="as-round"
            data-send=""
            disabled={
              (!input.trim() && !attachments.length) || blocked || readingAttachment || (live && cooldown > Date.now())
            }
            aria-label="Gửi tin nhắn"
          >
            <ArrowUp size={22} />
          </button>
        )}
      </form>
      <p className="as-fine as-foot">
        {live
          ? say("AI có thể trả lời sai, em kiểm tra lại điều quan trọng. Đừng viết họ tên, số điện thoại hay địa chỉ.")
          : "Các câu trả lời này soạn sẵn trên máy, không phải AI viết."}
      </p>
    </section>
  );
}
