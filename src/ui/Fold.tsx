import type { ReactNode } from "react";
import { Plus } from "lucide-react";

/** Detail that waits until it is asked for: one line, opened in place. */
export function Fold({
  title,
  note,
  icon,
  aside,
  open = false,
  id,
  className = "",
  children,
}: {
  title: ReactNode;
  /** One short line under the title: what is inside, or where the student stands. */
  note?: ReactNode;
  icon?: ReactNode;
  /** A short mark at the end of the line, such as a result. */
  aside?: ReactNode;
  open?: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <details className={`ui-fold ${className}`.trim()} open={open || undefined} id={id} tabIndex={id ? -1 : undefined}>
      <summary>
        {icon}
        <span className="ui-fold-text">
          {title}
          {note && <small>{note}</small>}
        </span>
        {aside}
        <span className="ui-fold-mark" aria-hidden="true">
          <Plus size={18} strokeWidth={2.2} />
        </span>
      </summary>
      <div className="ui-fold-body">{children}</div>
    </details>
  );
}
