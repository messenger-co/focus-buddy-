import type { SampleRole } from "./role";

const PREFIX = "focus-buddy-sample/";

/** The store of a look round: it lies in the tab, one part for the student and one for the teacher. */
export function sampleStore(role: SampleRole, tab: Storage = sessionStorage): Storage {
  const own = `${PREFIX}${role}/`;
  const names = () => {
    const list: string[] = [];
    for (let i = 0; i < tab.length; i++) {
      const key = tab.key(i);
      if (key?.startsWith(own)) list.push(key.slice(own.length));
    }
    return list;
  };
  return {
    get length() {
      return names().length;
    },
    key: (at: number) => names()[at] ?? null,
    getItem: (name: string) => tab.getItem(own + name),
    setItem: (name: string, value: string) => tab.setItem(own + name, String(value)),
    removeItem: (name: string) => tab.removeItem(own + name),
    clear: () => names().forEach((name) => tab.removeItem(own + name)),
  };
}

export function emptySample(tab: Storage = sessionStorage): void {
  for (const role of ["student", "teacher"] as const) sampleStore(role, tab).clear();
}

/**
 * Puts that store where the pages look for `localStorage`. What a real person has saved in this
 * browser is then neither read nor written, whatever a page does.
 */
export function standIn(role: SampleRole): void {
  Object.defineProperty(window, "localStorage", { configurable: true, value: sampleStore(role) });
}
