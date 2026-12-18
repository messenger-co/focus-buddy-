/** Marks focus sessions started by "20 phút tập trung vàng" (task_id prefix). */
export const GOLDEN_PREFIX = "golden:";
/** The paper-task flow (choose, prepare, work, self-assess); "/tap-trung-vang" itself is the countdown timer. */
export const GOLDEN_TASK_PATH = "/tap-trung-vang/nhiem-vu";
/** Where a parent joins the student's family room with the 4-digit code. */
export const FAMILY_GOLDEN_PATH = "/ba-nha-dong-hanh/gio-vang-cung-con";
/** Marks countdown-page sessions started with a locked paper mission (task_id prefix). */
export const MISSION_PREFIX = "mission:";
/** A session done on paper: a Golden session, or a countdown session with a paper mission. */
export const isPaperTask = (taskId: string | null | undefined): boolean =>
  !!taskId && (taskId.startsWith(GOLDEN_PREFIX) || taskId.startsWith(MISSION_PREFIX));
