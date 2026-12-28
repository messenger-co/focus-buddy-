import { Link } from "react-router-dom";
import { ArrowRight, HeartPulse } from "lucide-react";
import { useSay } from "../foundation/reader";
import { CARE_PATH, growthOf, LEVELS, wearName } from "./care";
import Meter from "./Meter";
import { useCare } from "./useCare";
import "./care.css";

/** Under Buddy, wherever Buddy sits: how things stand, and a slow glow while a turn waits. */
export function CareBar({ edge }: { edge?: "left" | "right" }) {
  const { all, mood, turns } = useCare();
  return (
    <span className="ca-bar" data-mood={mood} data-edge={edge} data-turn={turns > 0 || undefined} aria-hidden="true">
      <i style={{ transform: `scaleX(${all / 100})` }} />
    </span>
  );
}

const PRICE = "Một phiên 20 phút cho một lượt chăm.";

/** The same in words, inside Buddy's bubble, and the way to the room. */
export function CareRow() {
  const say = useSay();
  const { name, all, turns } = useCare();
  return (
    <Link to={CARE_PATH} className="ca-row">
      <HeartPulse size={20} aria-hidden="true" />
      <span>
        {name} khỏe {all}%
        <Meter value={all} />{" "}
        <small>{turns ? say(`Em có ${turns} lượt chăm.`) : PRICE}</small>
      </span>
      <ArrowRight size={16} className="ui-go" aria-hidden="true" />
    </Link>
  );
}

/** At the end of a whole session: what it has done for Buddy. */
export function CareEarned() {
  const say = useSay();
  const { name, whole, all, before, turns, growth } = useCare();
  const risen = whole > 0 && growth.level > growthOf(whole - 1).level ? LEVELS[growth.level - 1] : null;
  return (
    <section className="ca-earned" data-ground="night" aria-label={`Chăm ${name}`}>
      <HeartPulse size={24} aria-hidden="true" />
      <p>
        <strong>
          {name} khỏe lên {all}%
        </strong>
        <Meter value={all} was={before} />
        <span>
          {risen
            ? `${name} lên cấp ${growth.level}: có thêm ${wearName(risen.wear)}, trong phòng có thêm ${risen.thing}.`
            : turns
              ? say(`Em có ${turns} lượt chăm.`)
              : PRICE}
        </span>
      </p>
      <Link className="ui-link" to={CARE_PATH}>
        Chăm
        <ArrowRight size={16} className="ui-go" aria-hidden="true" />
      </Link>
    </section>
  );
}
