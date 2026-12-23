import { createElement, lazy, type ComponentProps, type ComponentType, type FunctionComponent } from "react";

/** The same bound React.lazy uses. */
type AnyPage = ComponentType<any>;

export type LazyPage<T extends AnyPage = AnyPage> = FunctionComponent<ComponentProps<T>> & {
  /** Brings the code of the page here, once. A try that failed may be repeated. */
  fetch: () => Promise<unknown>;
};

const RELOADED = "focus-buddy-code-reloaded";

/**
 * The files of a version are gone once a newer one is out, so a tab left open
 * since then cannot open its pages any more. One reload per tab brings the
 * asked page in its new form; if that fails too, the page says so.
 */
function reloadOnce(reason: unknown): Promise<never> {
  try {
    if (navigator.onLine === false || sessionStorage.getItem(RELOADED)) return Promise.reject(reason);
    sessionStorage.setItem(RELOADED, "1");
  } catch {
    return Promise.reject(reason);
  }
  window.location.reload();
  return new Promise(() => undefined);
}

/**
 * React.lazy for a page that may already be here: it is then drawn at once.
 * React.lazy alone shows the loading outline first, even for code that was
 * fetched ahead, and React keeps an outline up for a third of a second.
 */
export function lazyPage<T extends AnyPage>(load: () => Promise<{ default: T }>): LazyPage<T> {
  let page: T | undefined;
  let coming: Promise<{ default: T }> | undefined;
  const fetch = () =>
    (coming ??= load().then(
      (code) => {
        page = code.default;
        return code;
      },
      (reason: unknown) => {
        coming = undefined;
        throw reason;
      },
    ));
  const Waiting: AnyPage = lazy(() => fetch().catch(reloadOnce));
  const Page = (props: ComponentProps<T>) => createElement(page ?? Waiting, props);
  return Object.assign(Page, { fetch });
}
