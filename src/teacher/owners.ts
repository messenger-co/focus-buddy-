import { moveClass, UNFILED } from "../research/classSummary";
import { CLASS_ID, type Teacher } from "./teacher";

/*
 * Several teachers may use one school computer. For every class whose results were opened here,
 * this notes the account it belongs to. That way results never get stuck in a class that is gone.
 */
const KEY = "focus-buddy-class-owners-v1";

function read(): Record<string, string> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (!raw || typeof raw !== "object") return {};
    return Object.fromEntries(Object.entries(raw).filter(([id, who]) => CLASS_ID.test(id) && typeof who === "string"));
  } catch {
    return {};
  }
}
function write(owners: Record<string, string>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(owners));
  } catch {
    /* Without storage there are no results to look after either. */
  }
}

export function claimClass(id: string, teacher: string): void {
  const owners = read();
  if (owners[id] !== teacher) write({ ...owners, [id]: teacher });
}

/**
 * Results of a class this teacher has dropped, here or on another computer, go to the pile without
 * a class, where they can still be read and deleted. True when there was such a class.
 */
export function gatherDropped(teacher: Teacher): boolean {
  const owners = read();
  const gone = Object.keys(owners).filter(
    (id) => owners[id] === teacher.id && !teacher.classes.some((one) => one.id === id) && moveClass(id, UNFILED),
  );
  if (!gone.length) return false;
  for (const id of gone) delete owners[id];
  write(owners);
  return true;
}
