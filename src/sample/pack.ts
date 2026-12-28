/*
 * Everything a look round needs, kept beforehand by the site's worker (tooling/offline.ts), so that
 * it can be shown where there is no network. The build writes the list of files.
 */
type File = [path: string, bytes: number];
const LIST = "assets/pack.json";
/** The worker keeps what it has fetched under a name that begins like this. */
const SHELF = "focus-buddy-shell:";

let asked: Promise<File[]> | null = null;
const readList = (): Promise<File[]> =>
  (asked ??= fetch(import.meta.env.BASE_URL + LIST)
    .then((answer) => (answer.ok ? (answer.json() as Promise<File[]>) : []))
    .catch(() => {
      asked = null;
      return [];
    }));
const urlOf = (path: string) => new URL(import.meta.env.BASE_URL + path, window.location.origin).href;

/** What is not kept yet. Null where no worker can keep anything. */
async function missing(): Promise<File[] | null> {
  if (typeof caches === "undefined" || !navigator.serviceWorker?.controller) return null;
  const names = (await caches.keys()).filter((name) => name.startsWith(SHELF));
  const kept = new Set<string>();
  for (const name of names) for (const request of await (await caches.open(name)).keys()) kept.add(request.url);
  return (await readList()).filter(([path]) => !kept.has(urlOf(path)));
}

export async function packReady(): Promise<boolean> {
  return (await missing().catch(() => null))?.length === 0;
}
/** How many bytes are still to come; 0 when there is nothing to fetch, or nothing to keep it with. */
export async function packSize(): Promise<number> {
  const all = await missing().catch(() => null);
  if (!all) return 0;
  return all.length ? all.reduce((sum, [, bytes]) => sum + bytes, 0) : (await readList()).reduce((sum, [, bytes]) => sum + bytes, 0);
}

/** Fetches the rest, six files at a time. True when all of it is here. */
export async function savePack(tell: (share: number) => void): Promise<boolean> {
  const left = await missing().catch(() => null);
  if (!left) return false;
  const total = left.reduce((sum, [, bytes]) => sum + bytes, 0) || 1;
  let done = 0;
  let failed = false;
  const queue = [...left];
  const work = async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const [path, bytes] = file;
      try {
        const answer = await fetch(urlOf(path));
        if (!answer.ok) throw new Error(String(answer.status));
        await answer.arrayBuffer();
      } catch {
        failed = true;
      }
      done += bytes;
      tell(Math.min(1, done / total));
    }
  };
  await Promise.all(Array.from({ length: 6 }, work));
  return !failed && packReady();
}
