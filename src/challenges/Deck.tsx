import { useEffect, useState, type CSSProperties } from "react";
import {
  Ban,
  Bike,
  Flame,
  Hand,
  HeartHandshake,
  HeartPulse,
  LifeBuoy,
  LockKeyhole,
  PhoneOff,
  Popcorn,
  Recycle,
  type LucideIcon,
} from "lucide-react";
import CardArt from "./CardArt";
import { CHALLENGES } from "./challenges";
import { prefersLessMotion } from "../foundation/useHashTarget";

const ICONS: Record<string, LucideIcon> = {
  "hanh-tinh-xanh": Recycle,
  "bi-mat-suc-khoe": HeartPulse,
  "hanh-trinh-an-toan": Bike,
  "an-toan-mang": LockKeyhole,
  "bat-coc-truc-tuyen": PhoneOff,
  "phong-chay": Flame,
  "ranh-gioi-an-toan": Hand,
  "phong-duoi-nuoc": LifeBuoy,
  "noi-khong-ma-tuy": Ban,
  "khong-bat-nat": HeartHandshake,
  "nao-bong-ngo": Popcorn,
};
const iconOf = (id: string): LucideIcon => ICONS[id] ?? Popcorn;

const MIDDLE = (CHALLENGES.length - 1) / 2;
export type DeckState = "pile" | "split" | "fan";

/**
 * The eleven scenarios as cards. They lie spread in a fan; drawing one gathers
 * them into a pile, cuts it, and brings a single card to the front. The same
 * choice is made with the button beside it and with the list below, so the
 * cards themselves are for the pointer only.
 */
export default function Deck({
  state,
  drawn,
  onPick,
}: {
  state: DeckState;
  drawn: string | null;
  onPick: (id: string) => void;
}) {
  // The cards arrive as a pile and spread out once.
  const [laid, setLaid] = useState(prefersLessMotion);
  useEffect(() => {
    const id = window.setTimeout(() => setLaid(true), 180);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div className="ch-deck" data-state={laid ? state : "pile"} aria-hidden="true">
      {CHALLENGES.map((c, i) => {
        const Icon = iconOf(c.id);
        return (
          <div
            key={c.id}
            className="ch-card"
            data-half={i % 2}
            data-drawn={drawn === c.id || undefined}
            style={{ "--k": i - MIDDLE } as CSSProperties}
            onClick={() => onPick(c.id)}
          >
            <CardArt id={c.id} />
            <span className="ch-card-corner">
              <Icon strokeWidth={2.2} />
            </span>
          </div>
        );
      })}
    </div>
  );
}
