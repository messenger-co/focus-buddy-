import { useId, type ReactNode } from "react";
import { Check } from "lucide-react";

/**
 * One line to tick (checkbox) or one answer out of a few (radio). Its name for
 * screen readers is the title; the note under it is the description. With a
 * picture it stands as a card, and the picture is pressed with it.
 */
export function Pick({
  type = "checkbox",
  name,
  title,
  note,
  picture,
  on,
  onChange,
  children,
}: {
  type?: "checkbox" | "radio";
  /** Groups the answers of one question. */
  name?: string;
  title: ReactNode;
  note?: ReactNode;
  /** Shown above the line, edge to edge. */
  picture?: ReactNode;
  on: boolean;
  onChange: (on: boolean) => void;
  /** Anything that belongs to this line but is not pressed with it. */
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="ui-pick" data-on={on || undefined} data-picture={picture ? "" : undefined}>
      <label>
        {picture}
        <input
          type={type}
          name={name}
          checked={on}
          aria-labelledby={`${id}-title`}
          aria-describedby={note ? `${id}-note` : undefined}
          onChange={(e) => onChange(e.target.checked)}
        />
        <i aria-hidden="true">
          <Check size={18} strokeWidth={3.2} />
        </i>
        <span>
          <strong id={`${id}-title`}>{title}</strong>
          {note && <small id={`${id}-note`}>{note}</small>}
        </span>
      </label>
      {children}
    </div>
  );
}
