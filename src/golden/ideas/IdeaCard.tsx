import { type ReactNode } from "react";
import { Pointer } from "lucide-react";

/**
 * One idea of the guided session: a scene to press, how it works in a sentence,
 * and where this student stands with it. Trying the scene saves nothing.
 */
export default function IdeaCard({
  title,
  scene,
  say,
  tried,
  onTry,
  what,
  mine,
  children,
}: {
  title: string;
  scene: ReactNode;
  /** The words on the scene: what pressing does, or what it just showed. */
  say: string;
  tried: boolean;
  onTry: () => void;
  what: string;
  mine: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article className="idea-card" aria-label={title}>
      <button type="button" className="idea-try" onClick={onTry}>
        {scene}
        <span className="idea-say" data-tried={tried || undefined} key={say} aria-live="polite">
          {!tried && <Pointer size={17} aria-hidden="true" />}
          {say}
        </span>
      </button>
      <h3 className="ui-h4">{title}</h3>
      <p>{what}</p>
      <div className="idea-mine">
        <span>{mine}</span>
        {children && <div className="idea-links">{children}</div>}
      </div>
    </article>
  );
}
