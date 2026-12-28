import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ALargeSmall, Cloud, Download, Keyboard, KeyRound, RefreshCw, ShieldCheck, SunMoon, Waves } from "lucide-react";
import AccountCard from "../account/AccountCard";
import NewPassword from "../account/NewPassword";
import { Fold } from "../ui/Fold";
import { Segmented } from "../ui/Segmented";
import { TEACHER_PATH } from "../teacher/teacher";
import NameLabel from "./NameLabel";
import { updateAppearance, useAppearance } from "../foundation/appearance";
import { install, useInstalling } from "../foundation/install";
import { hasNickname } from "../foundation/language";
import { wantsLess } from "../foundation/systemMotion";
import LocalBackup from "../foundation/LocalBackup";
import { checkSupabaseConnection, cloudCheckText, type CloudCheck } from "../cloudHealth";
import type { BetaFlags } from "../foundation/beta";
import { BetaSettings } from "../foundation/BetaControls";
import type { Buddy } from "../state";
import ClassAsk from "../streak/ClassAsk";
import type { Day } from "../streak/server";
import { useSay } from "../foundation/reader";

/** What stands in the dialog "Cài đặt". */
export default function SettingsPanel({
  buddy,
  beta,
  dark,
  onTheme,
  onSignIn,
  day = null,
  onDayChanged,
}: {
  buddy: Buddy;
  beta: BetaFlags;
  dark: boolean;
  onTheme: () => void;
  onSignIn: () => void;
  /** The student's day; without a class yet, the code is asked for here too. */
  day?: Day | null;
  onDayChanged?: () => Promise<void>;
}) {
  const say = useSay();
  const appearance = useAppearance();
  const { motion } = appearance;
  const still = wantsLess(motion);
  const nickname = buddy.progress.profile.display_name;
  /** The name of the account stands on the notebook until its owner picks a nickname. */
  const accountName = buddy.student?.name ?? "";
  const [name, setName] = useState(accountName && !hasNickname(nickname) ? "" : nickname);
  const [savedName, setSavedName] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  // Good news steps aside after a moment; a problem stays until something else is tried.
  useEffect(() => {
    if (!message || failed) return;
    const timer = window.setTimeout(() => setMessage(""), 5000);
    return () => window.clearTimeout(timer);
  }, [message, failed]);
  const installing = useInstalling();
  const [connection, setConnection] = useState<CloudCheck | null>(null);
  const [checkingCloud, setCheckingCloud] = useState(false);
  const connectionInProgress = useRef(false);
  const reconnectCloud = async () => {
    if (connectionInProgress.current) return;
    connectionInProgress.current = true;
    setCheckingCloud(true);
    try {
      const result = await checkSupabaseConnection({
        checkAi: true,
        repairGuest: true,
      });
      setConnection(result);
      buddy.setCloudConnected(result.serverReachable);
    } finally {
      connectionInProgress.current = false;
      setCheckingCloud(false);
    }
  };
  const run = async (fn: () => Promise<unknown>, text: string) => {
    setBusy(true);
    setMessage("");
    setFailed(false);
    try {
      await fn();
      setMessage(text);
    } catch (e) {
      setFailed(true);
      setMessage(e instanceof Error ? e.message : "Chưa hoàn tất. Bạn thử lại nhé.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {buddy.cloudConfigured && (
        <AccountCard student={buddy.student} teacher={buddy.teacher} onSignIn={onSignIn} onSignOut={buddy.signOut} />
      )}
      {onDayChanged && day && (
        <div className="st-class">
          <ClassAsk day={day} onChanged={onDayChanged} />
        </div>
      )}
      {!buddy.teacher && (
        <form
          noValidate
          className="st-name"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const wanted = name.trim();
              await buddy.savePreferences({ ...buddy.progress.profile, display_name: wanted });
              setSavedName(wanted);
            }, "Đã lưu biệt danh.");
          }}
        >
          <NameLabel name={name.trim() || accountName} saved={savedName !== null && savedName === name.trim()} />
          <label htmlFor="nickname">Biệt danh của em</label>
          <div>
            <input
              id="nickname"
              className="ui-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={3}
              maxLength={24}
              required
              aria-describedby="nickname-hint"
              placeholder="Ví dụ: Minh Anh 8A"
            />
            <button className="ui-btn" disabled={busy || name.trim().length < 3}>
              Lưu biệt danh
            </button>
          </div>
          <p id="nickname-hint">Từ 3 đến 24 ký tự. Em không cần dùng tên thật.</p>
        </form>
      )}

      <div className="st-look">
        <div>
          <SunMoon size={21} aria-hidden="true" />
          <span>Nền trang</span>
          <Segmented
            label="Nền trang"
            value={dark ? "dark" : "light"}
            options={[
              { id: "light", label: "Sáng" },
              { id: "dark", label: "Tối" },
            ]}
            onChange={(next) => {
              if ((next === "dark") !== dark) onTheme();
            }}
          />
        </div>
        <div>
          <ALargeSmall size={22} aria-hidden="true" />
          <span>Cỡ chữ</span>
          <Segmented
            label="Cỡ chữ"
            value={appearance.fontScale}
            options={[
              { id: "compact", label: "Nhỏ" },
              { id: "normal", label: "Vừa" },
              { id: "large", label: "Lớn" },
            ]}
            onChange={(fontScale) => updateAppearance({ fontScale })}
          />
        </div>
        <div>
          <Waves size={21} aria-hidden="true" />
          <span>Chuyển động</span>
          <Segmented
            label="Chuyển động"
            value={still ? "less" : "full"}
            options={[
              { id: "full", label: "Đủ" },
              { id: "less", label: "Ít" },
            ]}
            onChange={(next) => updateAppearance({ motion: next === "less" ? "minimal" : "normal" })}
          />
        </div>
      </div>

      <div className="ui-folds">
        {buddy.student && buddy.userEmail && (
          <Fold title="Đổi mật khẩu" icon={<KeyRound size={21} />}>
            <NewPassword email={buddy.userEmail} shown={buddy.student.username} role="student" />
          </Fold>
        )}
        <Fold title="Trợ lý và kết nối mạng" icon={<Cloud size={21} />}>
          <div className="st-part">
            <p>
              {buddy.apiConfigured
                ? say("Trợ lý AI đang bật: em hỏi được ngay.")
                : say("Trợ lý AI trên mạng chưa bật. Em vẫn dùng được các câu trả lời soạn sẵn.")}
            </p>
            <button
              type="button"
              className="ui-btn"
              data-kind="line"
              disabled={busy || checkingCloud}
              onClick={() => {
                void reconnectCloud();
              }}
            >
              <RefreshCw size={17} className={checkingCloud ? "cloud-check-spinning" : undefined} />
              {checkingCloud ? "Đang kiểm tra…" : "Kiểm tra kết nối"}
            </button>
            {connection && (
              <div className="st-result" data-ok={connection.serverReachable || undefined} role="status">
                <strong>{connection.serverReachable ? "Đã kết nối" : "Chưa kết nối được"}</strong>
                <p>{cloudCheckText(connection)}</p>
              </div>
            )}
          </div>
        </Fold>
        <LocalBackup />
        <Fold title="Cài lên máy và cập nhật" icon={<RefreshCw size={21} />}>
          <div className="st-part">
            {installing === "ready" && (
              <>
                <p>{say("Đưa Focus Buddy ra màn hình chính như một ứng dụng. Em mở nhanh hơn, và trang không còn thanh địa chỉ.")}</p>
                <button type="button" className="ui-btn" data-kind="gold" onClick={() => void install()}>
                  <Download size={17} aria-hidden="true" />
                  Cài lên màn hình chính
                </button>
              </>
            )}
            {installing === "by-hand" && <p>{say("Trên iPhone, iPad: bấm nút Chia sẻ của Safari, rồi chọn “Thêm vào Màn hình chính”.")}</p>}
            <p>{say("Mở một lần khi có mạng, sau đó em dùng được cả khi mất mạng. Cập nhật không làm mất dữ liệu đã lưu.")}</p>
            <button
              type="button"
              className="ui-btn"
              data-kind="line"
              disabled={busy}
              onClick={() => {
                void run(async () => {
                  if (!("serviceWorker" in navigator))
                    throw new Error("Trình duyệt này chưa hỗ trợ dùng khi mất mạng.");
                  const registration = await navigator.serviceWorker.getRegistration();
                  if (!registration)
                    throw new Error(say("Trang chưa được lưu trên máy. Em tải lại trang khi có mạng nhé."));
                  await registration.update();
                }, say("Đã kiểm tra. Nếu có bản mới, trang sẽ hỏi em trước khi tải lại."));
              }}
            >
              Kiểm tra cập nhật
            </button>
          </div>
        </Fold>
        <Fold title="Phím tắt" icon={<Keyboard size={21} />}>
          <div className="st-part">
            <ul className="st-keys">
              {beta.focusTimer && (
                <>
                  <li>
                    <kbd>Space</kbd> <span>Bắt đầu hoặc tạm dừng đồng hồ tập trung</span>
                  </li>
                  <li>
                    <kbd>F</kbd> <span>Mở hoặc thoát chế độ toàn màn hình</span>
                  </li>
                </>
              )}
              <li>
                <kbd>Esc</kbd> <span>Đóng hộp thoại hoặc trình đơn</span>
              </li>
            </ul>
          </div>
        </Fold>
        {!buddy.student && (
        <Fold title="Dành cho người điều hành" icon={<ShieldCheck size={21} />}>
          <div className="st-part">
            <p>
              Thầy cô xem các lớp ở trang{" "}
              <Link className="ui-link" to={TEACHER_PATH}>
                Góc thầy cô
              </Link>
              .
            </p>
            {!buddy.cloudConfigured ? (
              <p>
                Trang chưa nối máy chủ. Trong GitHub: Settings → Secrets and variables → Actions → Variables, đặt
                VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY rồi triển khai lại Pages. Không đưa khóa service_role
                vào mã giao diện.
              </p>
            ) : (
              !buddy.userEmail && <form
                className="st-mail"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!email.trim() || busy) return;
                  void run(
                    () => buddy.signIn(email),
                    "Kiểm tra hộp thư và mở liên kết trên trình duyệt này để xác minh.",
                  );
                }}
              >
                <label htmlFor="room-email">Email người điều hành</label>
                <input
                  id="room-email"
                  className="ui-input"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  aria-describedby="room-email-info"
                  placeholder="ban@example.com"
                  onChange={(e) => setEmail(e.target.value)}
                />
                <p id="room-email-info">Máy chủ chỉ gửi được vài thư mỗi giờ. Chưa thấy thư thì đợi một lát rồi thử lại.</p>
                <button type="submit" className="ui-btn" data-kind="line" disabled={busy || !email.trim()}>
                  Gửi liên kết đăng nhập
                </button>
              </form>
            )}
          </div>
        </Fold>
        )}
        <BetaSettings />
      </div>
      {message && (
        <p className="st-msg" data-bad={failed || undefined} role="status">
          {message}
        </p>
      )}
    </>
  );
}
