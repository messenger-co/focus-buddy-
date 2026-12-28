import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Lock, Play, Printer, RotateCcw } from "lucide-react";
import { useSay } from "../foundation/reader";
import { Bell } from "../golden/art/case";
import TaskArt from "../golden/TaskArt";
import NightScene from "../ui/scene/NightScene";
import CaseEnd from "./CaseEnd";
import CasePrint from "./CasePrint";
import CaseSheet from "./CaseSheet";
import { CASE_TITLE, EPISODES } from "./episodes";
import { useCase } from "./useCase";
import "./case.css";

/** The belfry of the school at Bến Đá. A press makes the bell swing four times. */
function Belfry() {
  const [rung, setRung] = useState(0);
  return (
    <button type="button" className="vk-belfry" aria-label="Quả chuông trên gác" onClick={() => setRung((n) => n + 1)}>
      <svg viewBox="0 0 200 210" aria-hidden="true">
        <path d="M30 210V120h140v90Z" fill="#33507f" />
        <path d="M20 122 40 92h120l20 30Z" fill="#8a3f2a" />
        <path d="M62 92V46h76v46h-12V58H74v34Z" fill="#5b3a26" />
        <path d="M74 58h52v34H74Z" fill="#ffcf70" fillOpacity="0.28" />
        <path d="M50 50 100 14l50 36Z" fill="#a94a30" />
        <path d="M50 50h100" stroke="#6f2c1c" strokeWidth="5" strokeLinecap="round" />
        {[48, 92, 136].map((x) => (
          <path key={x} d={`M${x} 146h16v26h-16Z`} fill={x === 92 ? "#ffd884" : "#1c345c"} />
        ))}
        <g transform="translate(100 58)">
          <g key={rung} className="vk-bell" data-rung={rung ? "" : undefined}>
            <Bell s={0.5} />
          </g>
        </g>
      </svg>
    </button>
  );
}

/** One story in seven parts: the files on top, the open one below. */
export default function CasePage() {
  const say = useSay();
  const navigate = useNavigate();
  const it = useCase();
  const [picked, setPicked] = useState<number | null>(null);
  const [shut, setShut] = useState<number | null>(null);
  const episode = EPISODES[(picked ?? it.next?.no ?? EPISODES.length) - 1];
  const done = it.done(episode);
  const start = () => navigate("/tap-trung-vang", { state: { mission: episode.id } });
  return (
    <div className="ui-page vk">
      <header className="vk-top" data-ground="night" data-panel="">
        <NightScene alive />
        <div className="vk-say">
          <h1 className="ui-h1">{CASE_TITLE}</h1>
          <p className="ui-lead">
            {it.teaching
              ? "Một câu chuyện bảy tập cho học sinh. Mỗi tập là một câu đố giải trên giấy, đúng một phiên 20 phút. Thầy cô xem được mọi tập và lời giải."
              : it.next
                ? "Một câu chuyện bảy tập. Mỗi tập là một câu đố giải trên giấy trong 20 phút. Đủ 20 phút thì tập sau mở."
                : say("Em đã đi hết bảy tập.")}
          </p>
        </div>
        <Belfry />
      </header>

      <ol className="vk-files" aria-label="Bảy tập">
        {EPISODES.map((one) => {
          const open = it.open(one);
          const state = it.done(one) ? "done" : open ? "open" : "shut";
          return (
            <li key={one.id}>
              <button
                type="button"
                data-state={state}
                aria-pressed={one === episode}
                onClick={() => {
                  setShut(open ? null : one.no);
                  if (open) setPicked(one.no);
                }}
              >
                <span className="vk-face">{open ? <TaskArt id={one.id} /> : <Lock size={22} aria-hidden="true" />}</span>
                <small>
                  Tập {one.no}
                  {state === "done" && <Check size={15} aria-label={it.solved(one) ? "đã tự giải đúng" : "đã xong"} />}
                </small>
                <strong>{open ? one.title : "Chưa mở"}</strong>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="vk-hint" role="status">
        {shut && say(`Tập ${shut} mở khi em làm xong tập ${shut - 1}.`)}
      </p>

      <article key={episode.id} className="vk-open" aria-labelledby="vk-title">
        <div className="vk-story">
          <p className="vk-no">Tập {episode.no}</p>
          <h2 id="vk-title" className="ui-h2">
            {episode.title}
          </h2>
          {episode.story.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p className="vk-ask">{episode.question}</p>
          <div className="ui-actions" data-buddy-avoid="">
            <button type="button" className="ui-btn" data-kind={done ? "line" : "gold"} data-size="lg" onClick={start}>
              {done ? <RotateCcw size={19} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
              {done ? "Làm lại 20 phút" : it.teaching ? "Chạy thử 20 phút" : `Giải tập ${episode.no} trong 20 phút`}
            </button>
            <button type="button" className="ui-btn" data-kind="line" data-size="lg" onClick={() => window.print()}>
              <Printer size={19} aria-hidden="true" />
              In phiếu
            </button>
          </div>
          <p className="ui-small">Chuẩn bị: {episode.materials.charAt(0).toLocaleLowerCase("vi") + episode.materials.slice(1)}.</p>
        </div>
        <CaseSheet episode={episode} />
        {(done || it.teaching) && (
          <div className="vk-end">
            <CaseEnd key={episode.id} episode={episode} here />
          </div>
        )}
      </article>
      <CasePrint episode={episode} />
    </div>
  );
}
