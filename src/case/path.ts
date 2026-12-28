/** The story in seven parts. Kept apart from its text, which only comes with the pages that need it. */
export const CASE_PATH = "/vu-an";
export const CASE_TITLE = "Quả chuông không người kéo";
/** A part as a task for the clock: "vu-an-1" to "vu-an-7". */
export const isPart = (task: string | null): task is string => /^vu-an-[1-7]$/.test(task ?? "");
