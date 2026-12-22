import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(process.cwd(), "src");
/** Sheets every page loads, and the older parts that share their names on purpose. */
const SHARED = /^(foundation|shell|games|music|buddy2)\/|^ui\/(ui|sheet|stage|skin)\.css$|^[\w-]+\.css$/;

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

describe("page style sheets", () => {
  it("never share a class name, because every sheet stays loaded once its page was opened", () => {
    const owners = new Map<string, string[]>();
    for (const file of readdirSync(SRC, { recursive: true, encoding: "utf8" })) {
      const path = relative(SRC, join(SRC, file)).replaceAll("\\", "/");
      if (!path.endsWith(".css") || SHARED.test(path)) continue;
      for (const name of roots(readFileSync(join(SRC, file), "utf8"))) owners.set(name, [...(owners.get(name) ?? []), path]);
    }
    expect(owners.size).toBeGreaterThan(100);
    expect([...owners].filter(([, files]) => files.length > 1)).toEqual([]);
  });
});
