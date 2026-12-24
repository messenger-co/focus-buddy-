import { GraduationCap, LogIn } from "lucide-react";
import { CLASS_ID } from "./paths";
import "./streak.css";

/** Where a student types the code of a class, a guest reads that this takes an account. */
export default function ClassDoor({ onSignIn }: { onSignIn: () => void }) {
  return (
    <section className="stk-ask" id={CLASS_ID} tabIndex={-1} aria-labelledby="stk-door" data-guest="" data-buddy-avoid="">
      <span aria-hidden="true">
        <GraduationCap size={28} />
      </span>
      <div>
        <h2 id="stk-door" className="ui-h3">
          Có mã lớp của thầy cô?
        </h2>
        <p>Em đang là khách nên chưa vào lớp được. Đăng nhập rồi nhập mã ở đây.</p>
      </div>
      <button type="button" className="ui-btn" onClick={onSignIn}>
        <LogIn size={19} aria-hidden="true" />
        Đăng nhập
      </button>
    </section>
  );
}
