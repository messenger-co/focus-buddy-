import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "motion/react";
import { motionAllowed } from "../../foundation/motion";
import { textOf, type FocusTask } from "../taskBank";
import { TASK_IDENTITIES, TaskCategoryIllustration } from "../TaskVisual";

/** How far a sheet is pulled sideways before the next one takes its place. */
const PULL = 90;

function Front({ task }: { task: FocusTask }) {
  return (
    <div className="ts-front">
      <TaskCategoryIllustration type={task.type} />
      <span className="ts-kind">{TASK_IDENTITIES[task.type].tagVi}</span>
    </div>
  );
}

/**
 * The suggested task, as the top sheet of a pile. Another task slides this one
 * off the pile, whether it was asked for with the button, picked from the list,
 * or the sheet itself was pulled aside.
 */
export default function TaskSheet({
  task,
  from,
  children,
  onPull,
}: {
  task: FocusTask;
  /** Who picked it: the app, the AI, or the student. */
  from: ReactNode;
  children: ReactNode;
  /** The sheet was pulled off the pile. */
  onPull: () => void;
}) {
  const before = useRef(task);
  const pulled = useRef(0);
  const [gone, setGone] = useState<{ task: FocusTask; from: number } | null>(null);

  useEffect(() => {
    if (before.current.id === task.id) return;
    if (motionAllowed()) setGone({ task: before.current, from: pulled.current });
    before.current = task;
    pulled.current = 0;
  }, [task]);
  useEffect(() => {
    if (!gone) return;
    const timer = window.setTimeout(() => setGone(null), 620);
    return () => window.clearTimeout(timer);
  }, [gone]);

  return (
    <div className="ts">
      <motion.article
        key={task.id}
        className="ts-sheet"
        data-ground="paper"
        aria-labelledby="gf-pick-title"
        drag="x"
        dragSnapToOrigin
        dragElastic={0.7}
        dragConstraints={{ left: 0, right: 0 }}
        whileDrag={{ rotate: 2.5 }}
        onDragEnd={(_, info) => {
          if (Math.abs(info.offset.x) < PULL) return;
          pulled.current = info.offset.x;
          onPull();
        }}
      >
        <Front task={task} />
        <div className="ts-text">
          <p className="ts-from">{from}</p>
          <h3 id="gf-pick-title" className="ui-h3" tabIndex={-1}>
            {textOf(task.title)}
          </h3>
          <p className="ts-need">
            <strong>Cần có:</strong> {textOf(task.materials)}.
          </p>
          <p className="ts-level">
            <span aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <i key={n} data-on={n <= task.difficulty || undefined} />
              ))}
            </span>
            Độ khó {task.difficulty} trên 3
          </p>
        </div>
        {children}
      </motion.article>
      {gone && (
        <div
          key={gone.task.id}
          className="ts-sheet ts-gone"
          data-ground="paper"
          aria-hidden="true"
          style={{ "--from": `${gone.from}px`, "--way": gone.from < 0 ? -1 : 1 } as CSSProperties}
        >
          <Front task={gone.task} />
          <div className="ts-text">
            <span className="ui-h3">{textOf(gone.task.title)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
