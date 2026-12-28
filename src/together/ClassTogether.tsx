import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { readLights, type ClassLights } from "../streak/server";
import ClassPicture from "./ClassPicture";
import { LIGHTS_CHANGED } from "./useSitting";
import "./together.css";

/** On a student's home page: the picture of each of their classes. Nothing at all where the server has no such part yet. */
export default function ClassTogether() {
  const [all, setAll] = useState<ClassLights[] | null>(null);
  const load = useCallback(() => void readLights().then(setAll, () => {}), []);
  useEffect(() => {
    load();
    const seen = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", seen);
    window.addEventListener(LIGHTS_CHANGED, load);
    return () => {
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener(LIGHTS_CHANGED, load);
    };
  }, [load]);
  return all?.map((one) => {
    const full = one.lit >= one.target;
    return (
      <section key={one.id} className="cl" data-ground="night" data-panel="" aria-labelledby={`cl-${one.id}`}>
        <ClassPicture lit={one.lit} target={one.target} />
        <div className="cl-say">
          <h2 id={`cl-${one.id}`} className="ui-h3">
            {full ? `Lớp ${one.name} đã thắp sáng cả phố` : `Lớp ${one.name} cùng thắp sáng phố`}
          </h2>
          <p>
            Cả lớp đã làm <strong>{one.lit}</strong> trên {one.target} phiên 20 phút.{" "}
            {one.mine ? `Trong đó có ${one.mine} phiên của em.` : "Phiên đầu tiên của em sẽ thắp thêm một ngọn đèn."}
            {one.sitting > 0 && ` Lúc này ${one.sitting} bạn đang ngồi học.`}
          </p>
          {!full && (
            <Link className="ui-btn" data-kind="gold" to="/tap-trung-vang">
              Thắp thêm một ngọn đèn
              <ArrowRight size={19} className="ui-go" aria-hidden="true" />
            </Link>
          )}
        </div>
      </section>
    );
  });
}
