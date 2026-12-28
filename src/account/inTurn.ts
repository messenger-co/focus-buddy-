/** The server's own word for "too many at once from this address". Not the one for too many letters by mail: those take an hour. */
export const TOO_MANY = "over_request_rate_limit";

/** A class of 60 that signs up at the same moment is through in about five minutes. */
const PATIENCE_MS = 6 * 60_000;
/** Not all at the same second again. */
const pause = () => 5_000 + Math.random() * 5_000;

const rest = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = window.setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
    function done() {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    }
  });

/**
 * A school sits behind one address on the internet, and the server takes 30 new accounts at once
 * from one address, then one every ten seconds. A class that signs up together is past that, so
 * whoever is turned away waits and asks again, and nobody has to press a second time.
 * Being turned away changes nothing on the server, so asking again is safe.
 */
export async function inTurn<T>(work: () => Promise<T>, onWait: () => void, signal: AbortSignal): Promise<T> {
  const until = Date.now() + PATIENCE_MS;
  for (;;) {
    try {
      return await work();
    } catch (reason) {
      const next = pause();
      if ((reason as { code?: string } | null)?.code !== TOO_MANY || signal.aborted || Date.now() + next > until) throw reason;
      onWait();
      await rest(next, signal);
      if (signal.aborted) throw reason;
    }
  }
}
