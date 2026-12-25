import HandInLink from "./HandInLink";
import { useHashTarget } from "../foundation/useHashTarget";
import StudyNotes from "../foundation/Journal";
import type { FocusSession } from "../state";
import { nextStep } from "./nextStep";
import ResearchProgress from "./ResearchProgress";
import { useResearch } from "./useResearch";
import Week from "./Week";
import "./progress-page.css";

const NONE: readonly FocusSession[] = [];

/**
 * "Tiến trình": the student's own record read back to them. The last seven days
 * first with one next step, then five questions answered from what was saved,
 * then the notebook. Every number comes from data on this device.
 */
export default function ProgressReflection({ now, clock = NONE }: { now: number; clock?: readonly FocusSession[] }) {
  const [data] = useResearch();
  useHashTarget();
  return (
    <div className="ui-page pg" data-tone="trace" data-no-reveal="">
      <header className="ui-top pg-top">
        <div>
          <h1 className="ui-h1">Tiến trình của em</h1>
          <p className="ui-lead">Em so với chính mình của những tuần trước. Trang này không so em với bạn khác.</p>
        </div>
        <HandInLink />
      </header>
      <Week data={data} now={now} step={nextStep(data, now)} clock={clock} />
      <section className="pg-change" aria-labelledby="pg-change">
        <h2 id="pg-change" className="ui-h2">
          Em đang thay đổi thế nào?
        </h2>
        <ResearchProgress data={data} />
      </section>
      <StudyNotes />
    </div>
  );
}
