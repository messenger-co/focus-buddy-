import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(process.cwd(), "src");
/** Sheets every page loads, and the older parts that share their names on purpose. */
const SHARED = /^(foundation|shell|games|music|buddy2)\/|^ui\/(ui|sheet|stage|live|skin)\.css$|^[\w-]+\.css$/;

/** The class each rule starts from, such as "gh" in ".app .gh > p". */
function roots(css: string) {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const found = new Set<string>();
  for (const [, selectors] of plain.matchAll(/([^{}@;]+)\{[^{}]*\}/g))
    for (const selector of selectors.split(",")) {
      const name = [...selector.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((match) => match[1]).find((one) => one !== "app" && one !== "motion-on");
      if (name && !name.startsWith("ui-") && name !== "b2-root") found.add(name);
    }
  return found;
}

const sheets = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .map((file) => relative(SRC, join(SRC, file)).replaceAll("\\", "/"))
  .filter((path) => path.endsWith(".css"));

describe("page style sheets", () => {
  it("never put a pseudo-element inside :is() or :where(), where browsers drop it without a word", () => {
    const lost = sheets.flatMap((path) =>
      [...readFileSync(join(SRC, path), "utf8").matchAll(/:(?:is|where)\([^(){}]*::[^(){}]*\)/g)].map(([selector]) => `${path}: ${selector}`),
    );
    expect(lost).toEqual([]);
  });

  it("paint a hovered button by its kind: one rule for all of them would outrank the gold one", () => {
    const loose = sheets.flatMap((path) =>
      [...readFileSync(join(SRC, path), "utf8").matchAll(/([^{}]*\.ui-btn[^{}]*:hover[^{}]*)\{([^{}]*)\}/g)]
        .filter(([, selector, body]) => /background(-color)?:/.test(body) && !/\[data-kind|\.ui-erase/.test(selector))
        .map(([, selector]) => `${path}: ${selector.trim()}`),
    );
    expect(loose).toEqual([]);
  });

  it("never ask the whole page what is in it, and never blur what lies behind: both make a slow computer stutter", () => {
    const dear = sheets.flatMap((path) => {
      const onScreen = readFileSync(join(SRC, path), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media print\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
      return [...onScreen.matchAll(/(?:^|[\s,}])((?:html|body|:root|\.app)(?:\[[^\]]*\]|:not\([^()]*\))*:has\(|(?:-webkit-)?backdrop-filter:(?!\s*none))/g)].map(([, found]) => `${path}: ${found}`);
    });
    expect(dear).toEqual([]);
  });

  it("never share a class name, because every sheet stays loaded once its page was opened", () => {
    const owners = new Map<string, string[]>();
    for (const path of sheets) {
      if (SHARED.test(path)) continue;
      for (const name of roots(readFileSync(join(SRC, path), "utf8"))) owners.set(name, [...(owners.get(name) ?? []), path]);
    }
    expect(owners.size).toBeGreaterThan(100);
    expect([...owners].filter(([, files]) => files.length > 1)).toEqual([]);
  });
});
