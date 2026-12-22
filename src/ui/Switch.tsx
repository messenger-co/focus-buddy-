import { useId, type ReactNode } from "react";

/** On or off, with the word that says which thing it is. The whole row can be pressed. */
export function Switch({
  label,
  note,
  on,
  onChange,
  disabled = false,
}: {
  label: ReactNode;
  note?: ReactNode;
  on: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={`${id}-label`}
      aria-describedby={note ? `${id}-note` : undefined}
      className="ui-switch"
      disabled={disabled}
      onClick={() => onChange(!on)}
    >
      <span className="ui-switch-text">
        <span id={`${id}-label`}>{label}</span>
        {note && <small id={`${id}-note`}>{note}</small>}
      </span>
      <span className="ui-switch-track" aria-hidden="true">
        <i />
      </span>
    </button>
  );
}
