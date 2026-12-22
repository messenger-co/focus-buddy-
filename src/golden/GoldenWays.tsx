import { SegmentedLinks } from "../ui/Segmented";
import { GOLDEN_TASK_PATH } from "./prefix";

const WAYS = [
  { to: "/tap-trung-vang", label: "Tự bấm giờ" },
  { to: GOLDEN_TASK_PATH, label: "App dẫn 5 bước" },
] as const;

/** The two ways to do the same 20 minutes: the plain clock, or the guided session of the study. */
export default function GoldenWays({ current }: { current: (typeof WAYS)[number]["to"] }) {
  return <SegmentedLinks label="Hai cách làm 20 phút" current={current} options={WAYS} />;
}
