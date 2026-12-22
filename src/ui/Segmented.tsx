import { useId, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { SPRING_LAYOUT } from "../foundation/motionTokens";

function Thumb({ group }: { group: string }) {
  return <motion.span layoutId={`seg-${group}`} className="ui-seg-thumb" transition={SPRING_LAYOUT} aria-hidden="true" />;
}

/** One choice out of a few. The thumb slides to the option that was picked. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className = "",
}: {
  /** What is being chosen, for screen readers. */
  label: string;
  value: T;
  options: readonly { id: T; label: ReactNode }[];
  onChange: (id: T) => void;
  className?: string;
}) {
  const group = useId();
  return (
    <div className={`ui-seg ${className}`.trim()} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className="ui-seg-item"
          data-on={value === option.id}
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
        >
          {value === option.id && <Thumb group={group} />}
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** The same control when each option is a page of its own. */
export function SegmentedLinks({
  label,
  current,
  options,
}: {
  label: string;
  current: string;
  options: readonly { to: string; label: ReactNode }[];
}) {
  return (
    <nav className="ui-seg" aria-label={label}>
      {options.map((option) => (
        <Link
          key={option.to}
          to={option.to}
          className="ui-seg-item"
          data-on={current === option.to}
          aria-current={current === option.to ? "page" : undefined}
        >
          {current === option.to && <Thumb group={label} />}
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
