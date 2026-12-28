import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useSay } from "../foundation/reader";
import TaskArt from "../golden/TaskArt";
import { CASE_PATH, CASE_TITLE, EPISODES } from "./episodes";
import { useCase } from "./useCase";
import "./case.css";

/** The story, from another page: which part waits, and how far it has gone. */
export default function CaseCard() {
  const say = useSay();
  const { next, count, teaching } = useCase();
  const one = next ?? EPISODES[EPISODES.length - 1];
  return (
    <Link to={CASE_PATH} className="vk-card" data-ground="night" data-panel="">
      <span className="vk-face">
        <TaskArt id={one.id} />
      </span>
      <span>
        <strong>{CASE_TITLE}</strong>
        <span>
          {teaching
            ? "Câu chuyện bảy tập cho học sinh, mỗi tập một phiên 20 phút trên giấy."
            : !next
              ? say("Em đã đi hết bảy tập. Mở lại xem lời giải.")
              : count
                ? `Tập ${one.no} đã mở: ${one.title}`
                : "Câu chuyện bảy tập, mỗi tập là một câu đố giải trên giấy trong 20 phút."}
        </span>
        <i className="vk-line" aria-hidden="true">
          {EPISODES.map((part, i) => (
            <b key={part.id} data-on={i < count || undefined} />
          ))}
        </i>
      </span>
      <ArrowRight size={20} className="ui-go" aria-hidden="true" />
    </Link>
  );
}
