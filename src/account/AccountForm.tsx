import { useEffect, useRef, useState } from "react";
import { ArrowRight, MailCheck } from "lucide-react";
import { cloudAddress } from "../cloudConfig";
import { Fold } from "../ui/Fold";
import { Segmented } from "../ui/Segmented";
import { PasswordField, TextField } from "./Fields";
import { useStayAwake } from "../foundation/awake";
import { inTurn } from "./inTurn";
import { cleanEmail, signInStudent, signInTeacher, signUpStudent, signUpTeacher, type Role } from "./server";
import { bringAlong } from "./shelf";
import { cleanUsername, STUDENT_LIMITS } from "./student";
import { useSend } from "./useSend";

export type Mode = "up" | "in";
/** After this long the site should have opened; the button can then be pressed again. */
const OPENING_MS = 8000;
/** Why nobody can sign in just now: the server takes no accounts, or it does not answer. */
export type Trouble = "closed" | "unreachable";

const FOOT: Record<Role, Record<Mode, string>> = {
  student: {
    up: "Em nhớ kỹ mật khẩu nhé, trang không gửi lại được.",
    in: "Quên mật khẩu thì em báo thầy cô phụ trách trang. Kết quả luyện tập nằm trên máy em đã dùng.",
  },
  teacher: {
    up: "Kết quả quét từ mã của các em chỉ nằm trên máy, không gửi lên mạng.",
    in: "Quên mật khẩu thì thầy cô báo người phụ trách trang.",
  },
};

/**
 * Make an account or sign in. Students need a username, a name and a password; teachers an e-mail
 * address and a password. A student may also go on as a guest.
 */
export default function AccountForm({
  role,
  onRole,
  first,
  keep,
  onGuest,
  stopped,
  onReady,
  onTrouble,
}: {
  role: Role;
  onRole: (role: Role) => void;
  /** What the form opens on. */
  first: Mode;
  /** A guest has worked here, so a new account can take it along: whether that is ticked at first. Null when there is nothing to take. */
  keep: boolean | null;
  onGuest?: () => void;
  /** Signed in, but the site did not open: the screen says why. */
  stopped: boolean;
  /** Every line has something on it. */
  onReady: (ready: boolean) => void;
  onTrouble: (trouble: Trouble) => void;
}) {
  const [mode, setMode] = useState(first);
  const [taking, setTaking] = useState(keep ?? false);
  const [typed, setTyped] = useState({ username: "", name: "", email: "", password: "" });
  /** The address a confirmation was sent to, where the server asks a teacher for one. */
  const [mailed, setMailed] = useState("");
  /** Signed in: the site opens in a moment, so the button does not go back to asking. */
  const [through, setThrough] = useState(false);
  const { busy, problem, send, clear, at, hold } = useSend();
  /** The server takes only so many at once from one school: this one waits for a turn. */
  const [queued, setQueued] = useState(false);
  const waiting = useRef<AbortController | null>(null);
  useEffect(() => () => waiting.current?.abort(), []);
  useStayAwake(queued);
  const student = role === "student";
  const making = mode === "up";
  const write = (part: Partial<typeof typed>) => setTyped((now) => ({ ...now, ...part }));
  const turn = (next: Mode) => {
    waiting.current?.abort();
    setMode(next);
    setMailed("");
    clear();
  };

  const ready = Boolean(typed.password.trim() && (student ? typed.username.trim() && (!making || typed.name.trim()) : typed.email.trim()));
  useEffect(() => onReady(ready || busy || through), [onReady, ready, busy, through]);
  useEffect(() => {
    if (!through) return;
    const back = window.setTimeout(() => setThrough(false), stopped ? 0 : OPENING_MS);
    return () => window.clearTimeout(back);
  }, [through, stopped]);

  // What will be asked for the next time, not what the keyboard made of it. An address is left alone: it gets an answer of its own.
  const username = typed.username.includes("@") ? typed.username : cleanUsername(typed.username);
  const submit = () => {
    write({ username });
    const { signal } = (waiting.current = new AbortController());
    const take = <T,>(work: () => Promise<T>) => inTurn(work, () => setQueued(true), signal);
    return send(async () => {
      try {
        // Taking a guest's work along is for the request itself, not for the time in line.
        if (student) await take(() => (making ? bringAlong(taking, () => signUpStudent(typed)) : signInStudent(typed)));
        else if (!making) await take(() => signInTeacher(typed));
        else if ((await take(() => signUpTeacher(typed))) === "confirm") return setMailed(cleanEmail(typed.email));
        setThrough(true);
      } catch (reason) {
        // Left the line, for the other form or for the guests' door: nothing went wrong.
        if (signal.aborted) return;
        const { code } = reason as { code?: string };
        if (code === "email_provider_disabled" || code === "signup_disabled") onTrouble("closed");
        if (code === "offline") onTrouble("unreachable");
        throw reason;
      } finally {
        setQueued(false);
      }
    });
  };

  if (mailed)
    return (
      <div className="ac-mailed" role="status">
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

  const title = making ? "Tạo tài khoản" : "Đăng nhập";
  return (
    <form
      noValidate
      className="ac-form"
      aria-label={title}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="ac-head">
        <h2 className="ui-h2">{title}</h2>
        <p className="ac-turn">
          <span>{making ? "Đã có? " : "Chưa có? "}</span>
          <button type="button" onClick={() => turn(making ? "in" : "up")}>
            {making ? "Đăng nhập" : "Tạo tài khoản"}
          </button>
        </p>
      </div>
      <Segmented
        label="Bạn là học sinh hay thầy cô?"
        className="ac-role"
        value={role}
        options={[
          { id: "student", label: "Học sinh" },
          { id: "teacher", label: "Thầy cô" },
        ]}
        onChange={(next) => {
          onRole(next);
          clear();
        }}
      />
      {student ? (
        <TextField
          key="username"
          label="Tên đăng nhập"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={STUDENT_LIMITS.username * 2}
          aside={making ? "ví dụ minhanh8a" : undefined}
          hint={
            username &&
            username !== typed.username.trim() && (
              <>
                Em sẽ đăng nhập bằng <b>{username}</b>
              </>
            )
          }
          value={typed.username}
          problem={at("username")}
          ref={hold("username")}
          onText={(text) => write({ username: text })}
          onBlur={() => write({ username })}
        />
      ) : (
        <TextField
          key="email"
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete={making ? "email" : "username"}
          maxLength={254}
          value={typed.email}
          problem={at("email")}
          ref={hold("email")}
          onText={(email) => write({ email })}
        />
      )}
      {student && making && (
        <TextField
          label="Tên của em"
          name="name"
          autoComplete="nickname"
          maxLength={STUDENT_LIMITS.name}
          aside="tên gọi là đủ"
          value={typed.name}
          problem={at("name")}
          ref={hold("name")}
          onText={(name) => write({ name })}
        />
      )}
      <PasswordField
        label="Mật khẩu"
        name="password"
        autoComplete={making ? "new-password" : "current-password"}
        aside={making ? "ít nhất 8 ký tự" : undefined}
        value={typed.password}
        problem={at("password")}
        ref={hold("password")}
        onText={(password) => write({ password })}
      />
      {student && making && keep !== null && (
        <label className="ac-keep">
          <input type="checkbox" className="ui-tick" checked={taking} onChange={(e) => setTaking(e.target.checked)} />
          Mang theo kết quả lúc em là khách
        </label>
      )}
      {problem && !problem.field && (
        <p className="ui-alert" role="alert">
          {problem.message}
        </p>
      )}
      {making && (problem?.code === "user_already_exists" || problem?.code === "email_exists") && (
        <button type="button" className="ui-btn" data-kind="line" onClick={() => turn("in")}>
          {student ? "Đây là tài khoản của em? Đăng nhập" : "Đăng nhập bằng email này"}
        </button>
      )}
      {queued && (
        <p className="ui-note" role="status">
          {student ? "Nhiều bạn" : "Nhiều người"} đang vào cùng lúc nên phải chờ lượt, có thể vài phút. {student ? "Em" : "Thầy cô"} để
          yên trang này, trang tự thử lại.
        </p>
      )}
      <button type="submit" className="ui-btn" data-kind="gold" data-size="lg" aria-busy={busy || through || undefined} disabled={busy || through}>
        {through ? "Đang mở trang…" : queued ? "Đang chờ lượt…" : busy ? (making ? "Đang tạo tài khoản…" : "Đang đăng nhập…") : title}
      </button>
      <p className="ui-small ac-foot">{FOOT[role][mode]}</p>
      {student && onGuest && (
        <button
          type="button"
          className="ac-guest"
          disabled={(busy && !queued) || through}
          onClick={() => {
            waiting.current?.abort();
            onGuest();
          }}
        >
          <span>
            <strong>Vào với tư cách khách</strong>
            <small>Vào lớp thì cần đăng nhập</small>
          </span>
          <ArrowRight size={20} className="ui-go" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}

/** Where the owner of the site opens accounts, on the site of the server itself. */
function ownerLink(): string | null {
  const project = /^https:\/\/([a-z0-9]{20})\.supabase\.co/.exec(cloudAddress.url)?.[1];
  return project ? `https://supabase.com/dashboard/project/${project}/auth/providers` : null;
}

/** Instead of the form while the server takes no accounts: the way in without one, and how the owner opens them. */
export function AccountsClosed({ onPass }: { onPass?: () => void }) {
  const link = ownerLink();
  return (
    <div className="ac-closed">
      <h2 className="ui-h3">Trang chưa mở tài khoản</h2>
      <p>Người phụ trách trang cần bật một lần trên máy chủ. Trong lúc chờ, trang vẫn dùng được khi chưa có tài khoản.</p>
      {onPass && (
        <button type="button" className="ui-btn" data-kind="gold" data-size="lg" onClick={onPass}>
          Vào trang
          <ArrowRight size={19} className="ui-go" aria-hidden="true" />
        </button>
      )}
      <Fold title="Dành cho người phụ trách trang" note="Bật đăng nhập bằng email, một lần là xong">
        <ol className="ac-steps">
          <li>
            Trong Supabase, mở <strong>Authentication</strong>, rồi <strong>Sign In / Providers</strong>.
          </li>
          <li>
            Chọn <strong>Email</strong>, bật <strong>Enable Email provider</strong>, tắt <strong>Confirm email</strong>, bấm{" "}
            <strong>Save</strong>.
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
