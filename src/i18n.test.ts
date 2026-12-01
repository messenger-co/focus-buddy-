import { describe, expect, it } from "vitest";
import ts from "typescript";
import {
  readLanguageTable,
  translateSource,
  translatesFile,
} from "../tooling/ui-language";

const table = {
  "Còn {0} giây": "{0} sec left",
  "Chặng {0}: {1}": "Level {0}: {1}",
  "Đã vượt {0}/{1} chặng": "Cleared {0}/{1} levels",
  "+{0} điểm": "+{0} XP",
  "Xin chào": "Hello",
  "Đóng": "Close",
  "Thông báo `mới`": "New `notice`",
};

/** Run translated code with the language switch set either way. */
function run(source: string, english: boolean): unknown {
  const code = translateSource(source, "/src/sample.ts", table) ?? source;
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const module = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", "__fbEnglish", js)(module, module.exports, english);
  return module.exports.value;
}

describe("build-time translation of dynamic text", () => {
  it("translates template literals and keeps their values", () => {
    const source = "const n = 7; export const value = `Còn ${n} giây`;";
    expect(run(source, false)).toBe("Còn 7 giây");
    expect(run(source, true)).toBe("7 sec left");
  });

  it("translates nested templates and plain strings inside placeholders", () => {
    const source =
      'const i = 2; const title = "Xin chào"; export const value = `Chặng ${i + 1}: ${i > 1 ? `+${i} điểm` : "Đóng"}`;';
    expect(run(source, false)).toBe("Chặng 3: +2 điểm");
    expect(run(source, true)).toBe("Level 3: +2 XP");
  });

  it("supports reordered placeholders and escapes backticks", () => {
    const reorder = { ...table, "Đã vượt {0}/{1} chặng": "{1} levels, {0} cleared" };
    const code = translateSource(
      "export const value = (d: number, t: number) => `Đã vượt ${d}/${t} chặng`;",
      "/src/x.ts",
      reorder,
    )!;
    expect(code).toContain("`${t} levels, ${d} cleared`");
    expect(run('export const value = "Thông báo `mới`";', true)).toBe("New `notice`");
  });

  it("never rewrites object keys, index keys, case labels or tagged templates", () => {
    const source = [
      'const map = { "Xin chào": 1 };',
      'const read = map["Xin chào"];',
      'function f(x: string) { switch (x) { case "Đóng": return 1; } return 0; }',
      "const tag = (s: TemplateStringsArray) => s.join(\"\");",
      "const n = 1; const tagged = tag`Còn ${n} giây`;",
    ].join("\n");
    expect(translateSource(source, "/src/keys.ts", table)).toBeNull();
  });

  it("keeps the spaces around concatenated strings", () => {
    const source = 'const n = 3; export const value = "Xin chào " + n;';
    expect(run(source, true)).toBe("Hello 3");
  });

  it("wraps JSX text and attributes with the runtime switch", () => {
    const code = translateSource(
      'export const A = () => <button aria-label="Đóng">Xin chào</button>;',
      "/src/A.tsx",
      table,
    )!;
    expect(code).toContain('aria-label={(__fbEnglish?"Close":"Đóng")}');
    expect(code).toContain('{(__fbEnglish?"Hello":"Xin chào")}');
  });

  it("skips files that choose their own language at runtime", () => {
    expect(translatesFile("/repo/src/App.tsx")).toBe(true);
    expect(translatesFile("/repo/src/ai3/Assistant.tsx")).toBe(false);
    expect(translatesFile("/repo/src/foundation/language.ts")).toBe(false);
    expect(translatesFile("/repo/src/App.test.tsx")).toBe(false);
  });
});

describe("English table", () => {
  const english = readLanguageTable();
  it("has matching placeholders for every dynamic entry", () => {
    for (const [key, value] of Object.entries(english)) {
      expect(typeof value, key).toBe("string");
      expect(value.trim().length, key).toBeGreaterThan(0);
      expect(key, "keys are stored trimmed").toBe(key.trim().replace(/\s+/g, " "));
      const slots = (text: string) =>
        [...text.matchAll(/\{(\d+)\}/g)].map((m) => m[1]).sort().join(",");
      expect(slots(value), key).toBe(slots(key));
    }
  });
});
