import { useState } from "react";
import { TextField } from "../account/Fields";
import { useSend } from "../account/useSend";
import { joinClass, type JoinedClass } from "./server";
import "./streak.css";

/** One line for the code of a class. */
export default function ClassCode({ label, onJoined, onChanged }: { label: string; onJoined?: (one: JoinedClass) => void; onChanged: () => Promise<void> }) {
  const [code, setCode] = useState("");
  const { busy, problem, done, send, clear, at, hold } = useSend();
  return (
    <form
      noValidate
      className="stk-code"
      onSubmit={(e) => {
        e.preventDefault();
        void send(async () => {
          const one = await joinClass(code);
          onJoined?.(one);
          await onChanged();
        }, "Em đã vào lớp.").then((good) => good && setCode(""));
      }}
    >
      <TextField
        label={label}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={10}
        placeholder="Ví dụ: K7M 2QP"
        value={code}
        problem={problem && !problem.field ? problem.message : at("class")}
        ref={hold("class")}
        onText={(text) => {
          setCode(text.toUpperCase());
          if (problem) clear();
        }}
      />
      <button type="submit" className="ui-btn" disabled={busy}>
        {busy ? "Đang vào lớp…" : "Vào lớp"}
      </button>
      <p className="ac-done" role="status">
        {done}
      </p>
    </form>
  );
}
