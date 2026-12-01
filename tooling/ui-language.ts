import type { Plugin } from "vite";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export type LanguageTable = Record<string, string>;

export function readLanguageTable(): LanguageTable {
  const url = new URL("./en.json", import.meta.url);
  // Test runners may serve modules over http; fall back to the repo path.
  const file = url.protocol === "file:" ? url : resolve(process.cwd(), "tooling/en.json");
  return JSON.parse(readFileSync(file, "utf8"));
}

/** Files that pick their language at runtime themselves. */
export function translatesFile(id: string): boolean {
  return (
    id.includes("/src/") &&
    /[.]tsx?$/.test(id) &&
    !/[.]test[.]tsx?$/.test(id) &&
    !id.includes("/ai3/") &&
    !id.includes("/foundation/language.") &&
    !id.includes("/discussion/catalog.")
  );
}

const normalize = (text: string) => text.trim().replace(/\s+/g, " ");

/** Lookup key for a template literal: `Còn ${n} phút` becomes "Còn {0} phút". */
export function templateKey(node: ts.TemplateExpression): string {
  let key = node.head.text;
  node.templateSpans.forEach((span, index) => {
    key += `{${index}}` + span.literal.text;
  });
  return normalize(key);
}

const placeholders = (text: string) =>
  [...text.matchAll(/\{(\d+)\}/g)].map((match) => Number(match[1]));

/** Escape plain text so it can sit inside a JavaScript template literal. */
const templateText = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");

type Change = { start: number; end: number; text: string };

/**
 * Wrap Vietnamese UI text with an English alternative chosen at runtime.
 * Plain strings, JSX text and template literals (dynamic text such as
 * `Còn ${n} giây`) are all looked up in the table. Returns null when the
 * file has nothing to translate.
 */
export function translateSource(
  source: string,
  id: string,
  table: LanguageTable,
): string | null {
  const file = ts.createSourceFile(
    id,
    source,
    ts.ScriptTarget.Latest,
    true,
    id.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const skipped = (node: ts.Node) => {
    const p = node.parent;
    return (
      ts.isLiteralTypeNode(p) ||
      ts.isImportDeclaration(p) ||
      ts.isExportDeclaration(p) ||
      ts.isExternalModuleReference(p) ||
      (ts.isPropertyAssignment(p) && p.name === node) ||
      (ts.isPropertySignature(p) && p.name === node) ||
      (ts.isElementAccessExpression(p) && p.argumentExpression === node) ||
      ts.isCaseClause(p) ||
      ts.isTaggedTemplateExpression(p)
    );
  };
  function rewrite(node: ts.Node): string {
    const local: Change[] = [];
    collect(node, local);
    const base = node.getStart(file);
    let code = source.slice(base, node.end);
    for (const change of local.sort((a, b) => b.start - a.start))
      code =
        code.slice(0, change.start - base) +
        change.text +
        code.slice(change.end - base);
    return code;
  }
  function collect(node: ts.Node, changes: Change[]) {
    const jsx = ts.isJsxText(node);
    if (
      jsx ||
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node)
    ) {
      const original = node.text;
      const translated = table[normalize(original)];
      if (typeof translated === "string" && !skipped(node)) {
        // Keep surrounding spaces, e.g. "Đã khôi phục " + count.
        const value = original.replace(/\S[\s\S]*\S|\S/, translated);
        const kept = ts.isNoSubstitutionTemplateLiteral(node)
          ? node.getText(file)
          : JSON.stringify(original);
        const expression = `(__fbEnglish?${JSON.stringify(value)}:${kept})`;
        changes.push({
          start: jsx ? node.pos : node.getStart(file),
          end: node.end,
          text:
            jsx || ts.isJsxAttribute(node.parent)
              ? "{" + expression + "}"
              : expression,
        });
      }
      return;
    }
    if (ts.isTemplateExpression(node) && !skipped(node)) {
      const translated = table[templateKey(node)];
      const needed = node.templateSpans.length;
      if (
        typeof translated === "string" &&
        placeholders(translated).every((index) => index < needed)
      ) {
        const parts = node.templateSpans.map((span) => rewrite(span.expression));
        // Vietnamese side: the original literal with translated sub-expressions.
        const start = node.getStart(file);
        let vietnamese = "";
        let cursor = start;
        node.templateSpans.forEach((span, index) => {
          vietnamese +=
            source.slice(cursor, span.expression.getStart(file)) + parts[index];
          cursor = span.expression.end;
        });
        vietnamese += source.slice(cursor, node.end);
        const english =
          "`" +
          translated
            .split(/(\{\d+\})/)
            .map((piece) => {
              const slot = /^\{(\d+)\}$/.exec(piece);
              return slot ? "${" + parts[Number(slot[1])] + "}" : templateText(piece);
            })
            .join("") +
          "`";
        changes.push({
          start,
          end: node.end,
          text: `(__fbEnglish?${english}:${vietnamese})`,
        });
        return;
      }
    }
    ts.forEachChild(node, (child) => collect(child, changes));
  }
  const changes: Change[] = [];
  collect(file, changes);
  if (!changes.length) return null;
  let code = source;
  for (const change of changes.sort((a, b) => b.start - a.start))
    code = code.slice(0, change.start) + change.text + code.slice(change.end);
  return code;
}

export function uiLanguage(): Plugin {
  const table = readLanguageTable();
  return {
    name: "focus-buddy-local-language",
    enforce: "pre",
    transform(source, id) {
      if (!translatesFile(id)) return null;
      const code = translateSource(source, id, table);
      if (code === null) return null;
      return {
        code:
          'import {english as __fbEnglish} from "/src/foundation/language";\n' +
          code,
        map: null,
      };
    },
  };
}
