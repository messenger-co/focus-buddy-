import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import AnimatedBuddySvg from "../buddy2/AnimatedBuddySvg";
import type { BuddyAccessory, CompanionColor, CompanionKind } from "../data";
import { useSay } from "../foundation/reader";
import { CARE_PATH, NEEDS } from "./care";
import Meter from "./Meter";
import { useCare } from "./useCare";
import "./care.css";

export type Look = { companion: string; color: string; accessory: BuddyAccessory };

/** Buddy on the home page: how things stand, and whether a turn waits. */
export default function CareCard({ look }: { look: Look }) {
  const say = useSay();
  const { name, all, mood, bars, turns } = useCare();
  const sleepy = mood === "sleepy";
  return (
    <section className="ca-card" aria-labelledby="ca-card">
      <AnimatedBuddySvg
        kind={look.companion as CompanionKind}
        color={look.color as CompanionColor}
        accessory={look.accessory}
        state={sleepy ? "sleeping" : "idle"}
        expression={sleepy ? "sleeping" : mood === "bright" ? "happy" : "normal"}
        size={116}
      />
      <div>
        <h2 id="ca-card" className="ui-h4">
          {name} khỏe {all}%
        </h2>
        <p>
          {turns
            ? say(`Em có ${turns} lượt chăm. Em chọn cho ${name} ăn, đọc sách hay đi dạo.`)
            : say(`Mỗi phiên trọn 20 phút làm ${name} khỏe lên và cho em một lượt chăm.`)}
        </p>
      </div>
      <ul>
        {NEEDS.map((need) => (
          <li key={need.id}>
            {need.bar}
            <Meter need={need.id} value={bars[need.id]} label={need.bar} />
          </li>
        ))}
      </ul>
      <Link className="ui-btn" data-kind={turns ? "gold" : "line"} to={CARE_PATH}>
        {turns ? `Chăm ${name}` : `Thăm ${name}`}
        <ArrowRight size={18} className="ui-go" aria-hidden="true" />
      </Link>
    </section>
  );
}
