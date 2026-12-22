import { useId, useRef, type CSSProperties } from "react";

const STAR =
  "M12 2.500c.6 0 1.100.3 1.400.9l2.200 4.500 5 .7c1.300.2 1.800 1.800.9 2.700l-3.600 3.500.8 4.900c.2 1.300-1.100 2.300-2.300 1.700L12 19.100l-4.400 2.300c-1.200.6-2.500-.4-2.300-1.700l.8-4.900-3.600-3.500c-.9-.9-.4-2.500.9-2.700l5-.7 2.200-4.500c.3-.6.8-.9 1.400-.9z";

/** One star that only shows a score; `kind` names what it stands for and the page colours it. */
export const Star = ({ kind, style }: { kind: string; style?: CSSProperties }) => (
  <svg className="ui-star" viewBox="0 0 24 24" aria-hidden="true" data-kind={kind} style={style}>
    <path d={STAR} />
  </svg>
);

/**
 * One to five stars, the mark the campaign's own poster uses for its scores.
 * Pressing the fourth lights the ones before it on the way. Real radio buttons
 * underneath, so the arrow keys work too.
 */
export function Stars({
  label,
  value,
  onChange,
  say,
}: {
  /** What is being scored, for screen readers. */
  label: string;
  /** 0 while nothing is chosen. */
  value: number;
  onChange: (value: number) => void;
  /** The name of one star, such as "4 sao cho Duy trì chú ý". */
  say: (value: number) => string;
}) {
  const name = useId();
  const shown = useRef(value);
  const from = useRef(0);
  if (shown.current !== value) {
    from.current = shown.current;
    shown.current = value;
  }
  return (
    <fieldset className="ui-stars">
      <legend className="ui-sr">{label}</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label
          key={n}
          data-on={n <= value || undefined}
          style={{ "--i": Math.max(0, n - 1 - from.current) } as CSSProperties}
        >
          <input type="radio" name={name} value={n} checked={value === n} aria-label={say(n)} onChange={() => onChange(n)} />
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={STAR} />
            <path d={STAR} />
          </svg>
        </label>
      ))}
    </fieldset>
  );
}
