import { Check } from "lucide-react";

export type Side = {
  /** What the screen says: four digits (a missing one is an empty tile) or a short word. */
  screen: { digits: string } | { word: string; ok?: boolean };
  /** Lying face down, put away. */
  down: boolean;
  /** This side's half of the ring is lit. */
  lit: boolean;
};

function Phone({ name, side: { screen, down }, front }: { name: string; side: Side; front?: boolean }) {
  return (
    <div className="tp-phone" data-down={down || undefined} data-front={front}>
      <div className="tp-face">
        <strong>{name}</strong>
        {"digits" in screen ? (
          <span className="tp-tiles">
            {[0, 1, 2, 3].map((i) => (
              <b key={i} data-on={screen.digits[i]?.trim() ? "" : undefined} style={{ transitionDelay: `${i * 90}ms` }}>
                {screen.digits[i]}
              </b>
            ))}
          </span>
        ) : (
          <span className="tp-word" key={screen.word}>
            {screen.ok && <Check size={30} strokeWidth={3} />}
            {screen.word}
          </span>
        )}
      </div>
      <div className="tp-back">
        <i />
      </div>
    </div>
  );
}

/**
 * The child's phone and the parent's, inside one ring. Each side lights its own
 * half of the ring, so a whole ring means that both did their part. A picture
 * only: the page says the same in words beside it.
 */
export default function TwoPhones(props: { child: Side; parent: Side; front?: "child" | "parent"; working?: boolean }) {
  const { child, parent, front, working } = props;
  return (
    <div
      className="tp"
      data-working={working || undefined}
      data-whole={(child.lit && parent.lit) || undefined}
      aria-hidden="true"
    >
      <svg viewBox="0 0 300 300">
        <circle cx="150" cy="150" r="132" />
        <path data-lit={child.lit || undefined} pathLength={1} d="M150 282a132 132 0 0 1 0-264" />
        <path data-lit={parent.lit || undefined} pathLength={1} d="M150 282a132 132 0 0 0 0-264" />
      </svg>
      <Phone name="Con" side={child} front={front && front === "child"} />
      <Phone name="Bố mẹ" side={parent} front={front && front === "parent"} />
    </div>
  );
}
