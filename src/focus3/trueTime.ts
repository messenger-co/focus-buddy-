import type { FocusSession } from "../state";

/**
 * Whether 20 minutes have really gone by. The clock on the page goes by the time of the device, and
 * that can be put forward in its settings. The browser also counts by itself, from the moment the
 * page opened, and nobody can move that count; but it stands still while a phone sleeps. So when the
 * two do not agree, the time of the site's own server settles it.
 */
const SLACK_MS = 45_000;
let start: { id: string; count: number; server: Promise<number | null> } | null = null;

/** The time on the site's server; null when it cannot be asked. */
async function serverTime(): Promise<number | null> {
  try {
    // A new address each time, so that no copy with an old time on it answers.
    const answer = await fetch(`${location.pathname}?t=${Math.random().toString(36).slice(2)}`, {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    const at = Date.parse(answer.headers.get("date") ?? "");
    return Number.isNaN(at) ? null : at;
  } catch {
    return null;
  }
}

export function noteStart(id: string): void {
  if (start?.id !== id) start = { id, count: performance.now(), server: serverTime() };
}

/** How many milliseconds are still missing when the page's clock says that the time is up. Nobody is held up for a server that does not answer. */
export async function missingTime(session: FocusSession): Promise<number> {
  if (start?.id !== session.id) return 0;
  const needed = Date.parse(session.ends_at) - Date.parse(session.started_at);
  if (performance.now() - start.count >= needed - SLACK_MS) return 0;
  const [began, now] = await Promise.all([start.server, serverTime()]);
  if (began === null || now === null) return 0;
  const missing = needed - (now - began);
  return missing > SLACK_MS ? missing : 0;
}
