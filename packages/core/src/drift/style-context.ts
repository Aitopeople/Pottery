import { classLiterals, inlineSheet } from "./bindings.js";
import postcss from "postcss";
import { parseModule, walk } from "../registry/analysis.js";
import type { Finding } from "./types.js";

/** Resolve the enclosing owner without retaining file offsets or nearby prose in a review decision. */
export function styleContext(file: string, code: string) {
  const spans: { start: number; end: number; label: string }[] = [];
  const lines = [0];
  for (const match of code.matchAll(/\n/g)) lines.push(match.index + 1);
  function addSheet(css: string, offset: number) {
    postcss.parse(css).walk(node => {
      const { start, end } = node.source ?? {};
      if (start && end && (node.type === "rule" || node.type === "atrule")) {
        spans.push({ start: offset + start.offset, end: offset + end.offset, label: node.type === "rule" ? node.selector : node.name + " " + node.params });
      }
    });
  }
  if (file.endsWith(".css")) {
    addSheet(code, 0);
  } else {
    const ast = parseModule(file, code);
    let bindings: ReturnType<typeof classLiterals> | undefined;
    const sheets = new Set<number>();
    if (ast) walk(ast, n => {
      let label: string | undefined;
      if (n.type === "FunctionDeclaration" || n.type === "VariableDeclarator" || n.type === "ClassDeclaration") label = n.id?.name;
      if (n.type === "ConditionalExpression" || n.type === "LogicalExpression") {
        const test = n.test ?? n.left;
        const condition = code.slice(test.start, test.end);
        for (const key of ["consequent", "alternate", "right"]) {
          const branch = n[key];
          if (branch) spans.push({ start: branch.start, end: branch.end, label: JSON.stringify([condition, n.operator, key]) });
        }
      }
      if (n.type === "JSXElement") {
        const { name, attributes } = n.openingElement;
        if (name.name === "style") {
          const sheet = inlineSheet(n, code, bindings ??= classLiterals(ast));
          if (sheet && !sheets.has(sheet.node.start)) {
            sheets.add(sheet.node.start);
            try { addSheet(sheet.css, sheet.node.start + 1); } catch { /* unresolved sheet */ }
          }
        }
        const ids = attributes.filter((a: typeof n) => ["id", "key", "data-slot"].includes(a.name?.name) && a.value?.type === "StringLiteral");
        label = JSON.stringify([code.slice(name.start, name.end), ...ids.map((a: typeof n) => [a.name.name, a.value.value])]);
      }
      if (label) spans.push({ start: n.start, end: n.end, label });
    });
  }
  // Count all owners, including siblings that currently have no finding. A class moved
  // between two otherwise identical elements cannot safely carry a decision with it.
  const stack: typeof spans = [];
  const counts = new Map<string, number>();
  const owners = spans.sort((a, b) => a.start - b.start || b.end - a.end).map(span => {
    while (stack.length && stack.at(-1)!.end <= span.start) stack.pop();
    stack.push(span);
    const key = JSON.stringify(stack.map(s => s.label));
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return { ...span, key };
  });
  return (f: Finding) => {
    const offset = lines[f.line - 1] + f.column - 1;
    const owner = owners.findLast(s => s.start <= offset && offset < s.end);
    return { owner: owner?.key, unique: !!owner && counts.get(owner.key) === 1 };
  };
}
