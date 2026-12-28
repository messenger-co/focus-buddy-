import { textOf } from "../golden/taskBank";
import CaseSheet from "./CaseSheet";
import { CASE_TITLE, type Episode } from "./episodes";
import "./case.css";

/** One part on a sheet of A4, for a class that works without any screen. It is only there for the printer, and gives nothing away. */
export default function CasePrint({ episode }: { episode: Episode }) {
  return (
    // Nothing on it waits to be scrolled to.
    <div className="vk-paper" aria-hidden="true" data-no-reveal="">
      <p className="vk-names">
        <span>Họ và tên</span>
        <i />
        <span>Lớp</span>
        <i />
        <span>Ngày</span>
        <i />
      </p>
      <p>{CASE_TITLE}. Tập {episode.no}</p>
      <h1>{episode.title}</h1>
      {episode.story.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <CaseSheet episode={episode} />
      <h2>{episode.question}</h2>
      <ol>
        {episode.steps.map((step) => (
          <li key={step}>{textOf(step)}</li>
        ))}
      </ol>
      <div className="vk-room" />
      <p className="vk-foot">20 phút trên giấy, điện thoại cất đi. messenger-co.github.io/focus-buddy-</p>
    </div>
  );
}
