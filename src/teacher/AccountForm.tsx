import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MailCheck } from "lucide-react";
import { cloudAddress } from "../cloudConfig";
import { CLASS_SCAN_PATH } from "../research/paths";
import { Fold } from "../ui/Fold";
import { Segmented } from "../ui/Segmented";
import { signInTeacher, signUpTeacher } from "./account";
import { PasswordField, TextField } from "./Fields";
import { LIMITS } from "./teacher";
import { useSend } from "./useSend";

export type Draft = { name: string; school: string };
type Mode = "up" | "in";

/** The sheet on the desk: make an account, or sign in. The name plate beside it reads along. */
export default function AccountForm({ draft, onDraft, onClosed }: { draft: Draft; onDraft: (next: Draft) => void; onClosed: () => void }) {
  const [mode, setMode] = useState<Mode>("up");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  /** The address that a confirmation was sent to, where the server asks for one. */
  const [mailed, setMailed] = useState("");
  const { busy, problem, send, clear, at, hold } = useSend();
  const turn = (next: Mode) => {
    setMode(next);
    setMailed("");
    clear();
  };
  const submit = () =>
    send(async () => {
      try {
        if (mode === "in") await signInTeacher({ email, password });
        else if ((await signUpTeacher({ ...draft, email, password })) === "confirm") setMailed(email.trim());
        // Signed in: the page notices by itself and lays out the desk.
      } catch (reason) {
        const { code } = reason as { code?: string };
        if (code === "email_provider_disabled" || code === "signup_disabled") onClosed();
        throw reason;
      }
    });

  if (mailed)
    return (
      <div className="tc-mailed" role="status">
        <MailCheck size={44} strokeWidth={1.6} aria-hidden="true" />
        <h2 className="ui-h3">Mở hộp thư để xác nhận</h2>
        <p>
          Thư xác nhận đã gửi tới <strong>{mailed}</strong>. Thầy cô bấm liên kết trong thư, rồi quay lại đây đăng nhập.
        </p>
        <button type="button" className="ui-btn" onClick={() => turn("in")}>
          Đăng nhập
        </button>
      </div>
    );

  return (
    <form
      noValidate
      className="tc-form"
      aria-label={mode === "up" ? "Tạo tài khoản" : "Đăng nhập"}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <Segmented
        label="Thầy cô đã có tài khoản chưa?"
        className="tc-turn"
        value={mode}
        options={[
          { id: "up", label: "Tạo tài khoản" },
          { id: "in", label: "Đăng nhập" },
        ]}
        onChange={turn}
      />
      {mode === "up" && (
        <>
          <TextField
            label="Họ và tên"
            name="name"
            autoComplete="name"
            maxLength={LIMITS.name}
            placeholder="Ví dụ: Cô Nguyễn Thị Hoa"
            value={draft.name}
            problem={at("name")}
            ref={hold("name")}
            onText={(name) => onDraft({ ...draft, name })}
          />
          <TextField
            label="Trường"
            aside="không bắt buộc"
            name="organization"
            autoComplete="organization"
            maxLength={LIMITS.school}
            value={draft.school}
            onText={(school) => onDraft({ ...draft, school })}
          />
        </>
      )}
      <TextField
        label="Email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete={mode === "up" ? "email" : "username"}
        maxLength={254}
        value={email}
        problem={at("email")}
        ref={hold("email")}
        onText={setEmail}
      />
      <PasswordField
        label="Mật khẩu"
        name="password"
        autoComplete={mode === "up" ? "new-password" : "current-password"}
        hint={mode === "up" ? "Ít nhất 8 ký tự." : undefined}
        value={password}
        problem={at("password")}
        ref={hold("password")}
        onText={setPassword}
      />
      {problem && !problem.field && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
      {problem?.code === "user_already_exists" && (
        <button type="button" className="ui-btn" data-kind="line" onClick={() => turn("in")}>
          Đăng nhập bằng email này
        </button>
      )}
      <button type="submit" className="ui-btn" data-kind="gold" data-size="lg" aria-busy={busy || undefined} disabled={busy}>
        {mode === "up" ? (busy ? "Đang tạo tài khoản…" : "Tạo tài khoản") : busy ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
      <p className="ui-small tc-foot">
        {mode === "up"
          ? "Tài khoản chỉ lưu tên, trường, email và tên các lớp. Kết quả của học sinh không gửi lên mạng."
          : "Quên mật khẩu? Thầy cô báo người phụ trách trang để được mở lại tài khoản."}
      </p>
    </form>
  );
}

/** Where the owner of the site opens accounts, on the site of the server itself. */
function ownerLink(): string | null {
  const project = /^https:\/\/([a-z0-9]{20})\.supabase\.co/.exec(cloudAddress.url)?.[1];
  return project ? `https://supabase.com/dashboard/project/${project}/auth/providers` : null;
}

/** Instead of the form while the server takes no accounts: what works without one, and how the owner opens it. */
export function AccountsClosed() {
  const link = ownerLink();
  return (
    <div className="tc-closed">
      <h2 className="ui-h3">Tài khoản thầy cô chưa mở</h2>
      <p>Người phụ trách trang cần bật một lần trên máy chủ. Trong lúc chờ, thầy cô vẫn nhận được kết quả của lớp, không cần tài khoản.</p>
      <Link className="ui-btn" data-kind="gold" data-size="lg" to={CLASS_SCAN_PATH}>
        Nhận kết quả của lớp
        <ArrowRight size={19} className="ui-go" aria-hidden="true" />
      </Link>
      <Fold title="Dành cho người phụ trách trang" note="Bật đăng nhập bằng email, một lần là xong">
        <ol className="tc-steps">
          <li>
            Trong Supabase, mở <strong>Authentication</strong>, rồi <strong>Sign In / Providers</strong>.
          </li>
          <li>
            Chọn <strong>Email</strong>, bật <strong>Enable Email provider</strong>, bấm <strong>Save</strong>.
          </li>
          <li>Tải lại trang này: mẫu tạo tài khoản sẽ hiện ra.</li>
        </ol>
        {link && (
          <a className="ui-link" href={link} target="_blank" rel="noreferrer">
            Mở đúng mục đó trong Supabase
            <ArrowRight size={17} className="ui-go" aria-hidden="true" />
          </a>
        )}
      </Fold>
    </div>
  );
}
