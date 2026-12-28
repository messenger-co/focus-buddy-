import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Eye } from "lucide-react";
import { LETTER_PATH } from "../feed/paths";
import { useSay } from "../foundation/reader";
import { CASE_PATH, EPISODES, type Episode } from "./episodes";
import { noteSolved, useCase } from "./useCase";
import "./case.css";

/** After the 20 minutes: what the student has found, whether it fits, how it comes out, and what happens then. */
export default function CaseEnd({ episode, here = false }: { episode: Episode; here?: boolean }) {
  const say = useSay();
  const id = useId();
  const { solved, teaching } = useCase();
  const known = solved(episode);
  const [given, setGiven] = useState<string[]>(() => episode.asks.map(() => ""));
  const [state, setState] = useState<"asked" | "wrong" | "missing" | "shown">("asked");
  const right = episode.asks.map((ask, i) => given[i].replace(/\s/g, "") === ask.right.replace(/\s/g, ""));
  const told = known || teaching || state === "shown";
  const next = EPISODES[episode.no];
  if (!told)
    return (
      <form
        className="vk-find"
        noValidate
        aria-labelledby={`${id}-q`}
        onSubmit={(e) => {
          e.preventDefault();
          if (given.some((one) => !one.trim())) return setState("missing");
          if (right.every(Boolean)) noteSolved(episode.id);
          else setState("wrong");
        }}
      >
        <h3 id={`${id}-q`} className="ui-h4">
          {episode.question}
        </h3>
        <div className="vk-asks">
          {episode.asks.map((ask, i) => {
            const field = `${id}-${i}`;
            const set = (value: string) => {
              setGiven((old) => old.map((one, at) => (at === i ? value : one)));
              if (state !== "asked") setState("asked");
            };
            return (
              <div key={ask.label}>
                <label htmlFor={field}>{ask.label}</label>
                {"options" in ask ? (
                  <select id={field} className="ui-select" value={given[i]} onChange={(e) => set(e.target.value)}>
                    <option value="">Chọn</option>
                    {ask.options.map((one) => (
                      <option key={one}>{one}</option>
                    ))}
                  </select>
                ) : (
                  <input id={field} className="ui-input vk-digits" inputMode="numeric" autoComplete="off" maxLength={ask.digits * 2} value={given[i]} onChange={(e) => set(e.target.value.replace(/[^\d ]/g, ""))} />
                )}
              </div>
            );
          })}
        </div>
        {state === "missing" && (
          <p className="ui-alert" role="alert">
            {say("Em điền đủ rồi hãy so nhé.")}
          </p>
        )}
        {state === "wrong" && (
          <p className="ui-alert" role="alert">
            {right.some(Boolean) ? say(`Đúng một phần: “${episode.asks[right.indexOf(true)].label}” đã khớp. Em xem lại phần còn lại trên giấy.`) : say("Chưa khớp với hồ sơ. Em dò lại từng bước trên giấy.")}
          </p>
        )}
        <div className="ui-actions">
          <button type="submit" className="ui-btn" data-kind="gold">
            So với hồ sơ
          </button>
          <button type="button" className="ui-btn" data-kind="line" onClick={() => setState("shown")}>
            <Eye size={18} aria-hidden="true" />
            Xem lời giải
          </button>
        </div>
      </form>
    );
  return (
    <div className="vk-told">
      {known && (
        <p className="vk-right">
          <Check size={20} aria-hidden="true" />
          {say("Em đã tự giải đúng tập này.")}
        </p>
      )}
      <section className="wg-sample" data-ground="paper" aria-label="Lời giải">
        <p>{episode.asks.map((ask) => `${ask.label}: ${"digits" in ask ? [...ask.right].join(" ") : ask.right}`).join(". ")}.</p>
        {episode.solution.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </section>
      <section className="vk-then" data-ground="night" data-panel="" aria-labelledby={`${id}-then`}>
        <h3 id={`${id}-then`} className="ui-h4">
          {next ? "Chuyện xảy ra sau đó" : "Kết thúc"}
        </h3>
        {episode.after.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {next ? (
          !here && (
            <Link className="ui-btn" data-kind="line" to={CASE_PATH}>
              Tập {next.no}: {next.title}
              <ArrowRight size={18} className="ui-go" aria-hidden="true" />
            </Link>
          )
        ) : (
          <Link className="ui-btn" data-kind="gold" to={LETTER_PATH}>
            {say("Viết lá thư của chính em")}
            <ArrowRight size={18} className="ui-go" aria-hidden="true" />
          </Link>
        )}
      </section>
      <p className="ui-small">Câu chuyện và câu đố do AI soạn, trường và nhân vật là hư cấu. Nhóm nghiên cứu chưa duyệt.</p>
    </div>
  );
}
