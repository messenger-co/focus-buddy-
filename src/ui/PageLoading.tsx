import type { CSSProperties } from "react";
import Popcorn from "./Popcorn";
import "./page-loading.css";

const KERNELS = Array.from({ length: 8 }, (_, i) => i);

/**
 * While the code of a page is on its way: the outline of the page to come, and
 * the kernels gathering into their ring. It shows only when the wait can be
 * felt. The page turn (stage.ts) looks for the class route-loading.
 */
export default function PageLoading({ children, small = false }: { children: string; small?: boolean }) {
  return (
    <div className="route-loading" data-small={small || undefined} data-no-reveal="" role="status">
      {!small && <span className="pl-title" />}
      <div className="pl-panel">
        <span className="pl-ring" aria-hidden="true">
          {KERNELS.map((i) => (
            <i key={i} style={{ "--n": i } as CSSProperties}>
              <Popcorn />
            </i>
          ))}
        </span>
        <p>{children}</p>
      </div>
    </div>
  );
}
