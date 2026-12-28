import { useEffect, useState } from "react";
import { readLights, type ClassLights } from "../streak/server";
import ClassPicture from "./ClassPicture";
import { justLit, LIGHTS_CHANGED } from "./useSitting";
import "./together.css";

/** At the end of a whole session: what it has done to the picture of the class. Nothing for a student without a class. */
export default function LightEarned() {
  const [all, setAll] = useState<ClassLights[]>([]);
  useEffect(() => {
    const load = () => void readLights().then(setAll, () => {});
    // The server may have answered before this came up, or answer a moment later.
    if (justLit()) load();
    window.addEventListener(LIGHTS_CHANGED, load);
    return () => window.removeEventListener(LIGHTS_CHANGED, load);
  }, []);
  return all.map((one) => (
    <section key={one.id} className="cl-earned" data-ground="night" aria-label={`Bức tranh của lớp ${one.name}`}>
      <ClassPicture lit={one.lit} target={one.target} />
      <p role="status">
        <strong>{one.lit >= one.target ? `Lớp ${one.name} đã thắp sáng cả phố` : `Em vừa thắp thêm đèn cho lớp ${one.name}`}</strong>
        {one.lit} trên {one.target} phiên 20 phút
      </p>
    </section>
  ));
}
