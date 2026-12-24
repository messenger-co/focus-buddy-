import { useId, useState, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { Eye, EyeOff } from "lucide-react";
import "./account.css";

type Common = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "id" | "className"> & {
  label: string;
  /** A quiet word beside the label, such as "không bắt buộc". */
  aside?: string;
  hint?: ReactNode;
  problem?: ReactNode;
  value: string;
  onText: (text: string) => void;
  ref?: Ref<HTMLInputElement>;
};

/** One line to fill in, with its hint and, when something is wrong, what to do about it. */
export function TextField({ label, aside, hint, problem, value, onText, children, ref, ...input }: Common & { children?: ReactNode }) {
  const id = useId();
  const told = problem ? `${id}p` : hint ? `${id}h` : undefined;
  return (
    <div className="ui-field ac-field">
      <label htmlFor={id}>
        {label}
        {aside && <span>{aside}</span>}
      </label>
      <span className="ac-entry">
        <input
          {...input}
          ref={ref}
          id={id}
          className="ui-input"
          value={value}
          aria-invalid={problem ? true : undefined}
          aria-describedby={told}
          onChange={(e) => onText(e.target.value)}
        />
        {children}
      </span>
      {hint && !problem && <small id={`${id}h`}>{hint}</small>}
      {problem && (
        <p className="ac-problem" id={`${id}p`} role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}

export function PasswordField(props: Common) {
  const [shown, setShown] = useState(false);
  return (
    <TextField {...props} type={shown ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false}>
      <button
        type="button"
        className="ac-eye"
        aria-label={shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        title={shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        onClick={() => setShown(!shown)}
      >
        {shown ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
      </button>
    </TextField>
  );
}
