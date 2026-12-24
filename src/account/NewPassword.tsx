import { useState } from "react";
import { PasswordField } from "./Fields";
import { changePassword, type Role } from "./server";
import { useSend } from "./useSend";

/** Changes the password. `email` is what the server knows the account by, `shown` the name it is signed in with. */
export default function NewPassword({ email, shown, role }: { email: string; shown: string; role: Role }) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const { busy, problem, done, send, at, hold } = useSend();
  return (
    <form
      noValidate
      className="ac-form"
      onSubmit={(e) => {
        e.preventDefault();
        void send(() => changePassword({ email, current, password }, role), "Đã đổi mật khẩu.").then((changed) => {
          if (!changed) return;
          setCurrent("");
          setPassword("");
        });
      }}
    >
      {/* Lets a password manager know whose password this is. */}
      <input type="text" hidden name="username" autoComplete="username" value={shown} readOnly />
      <PasswordField label="Mật khẩu đang dùng" autoComplete="current-password" value={current} problem={at("current")} ref={hold("current")} onText={setCurrent} />
      <PasswordField
        label="Mật khẩu mới"
        autoComplete="new-password"
        hint="Ít nhất 8 ký tự."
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
      <button type="submit" className="ui-btn" disabled={busy}>
        {busy ? "Đang đổi…" : "Đổi mật khẩu"}
      </button>
      <p className="ac-done" role="status">
        {done}
      </p>
    </form>
  );
}
