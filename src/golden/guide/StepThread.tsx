import type { CSSProperties } from "react";
import { Check } from "lucide-react";
import type { Stage } from "../flow";

export const STEPS: readonly { id: Stage; name: string; time: string }[] = [
  { id: "choose", name: "Nhận nhiệm vụ", time: "1–2 phút" },
  { id: "prepare", name: "Cất điện thoại", time: "1 phút" },
  { id: "work", name: "20 phút trên giấy", time: "20 phút" },
  { id: "evaluate", name: "Tự đánh giá", time: "1 phút" },
  { id: "feedback", name: "Nhận phản hồi", time: "1 phút" },
];

/** Where the student is: five stops on one thread, golden up to the step they have reached. */
export default function StepThread({ stage }: { stage: Stage }) {
  const at = STEPS.findIndex((s) => s.id === stage);
  return (
    <ol className="gs-thread" aria-label="Năm bước của phiên" style={{ "--done": at / (STEPS.length - 1) } as CSSProperties}>
      {STEPS.map((s, i) => (
        <li key={s.id} data-state={i < at ? "done" : i === at ? "now" : "next"} aria-current={i === at ? "step" : undefined}>
          <i>{i < at ? <Check size={17} strokeWidth={3} aria-hidden="true" /> : i + 1}</i>
          <span>
            <strong>{s.name}</strong>
            <small>{s.time}</small>
          </span>
          {i < at && <span className="ui-sr">, đã xong</span>}
        </li>
      ))}
    </ol>
  );
}
