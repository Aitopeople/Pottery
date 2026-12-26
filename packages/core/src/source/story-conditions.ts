import { parseModule, type Node } from "../registry/analysis.js";

/** Cost hints only. Runtime tags remain authoritative, including computed tags and empty flows. */
export function storyConditionHints(file: string, code: string): Map<string, string[]> {
  const program = parseModule(file, code);
  const bindings = new Map<string, Node>();
  const hints = new Map<string, string[]>();
  if (!program) return hints;
  let meta: Node | undefined;
  for (const statement of program.body) {
    if (statement.type === "ExportDefaultDeclaration") meta = statement.declaration;
    for (const item of (statement.declaration ?? statement).declarations ?? []) {
      if (item.id?.name && item.init) bindings.set(item.id.name, item.init);
    }
  }
  const seen = new Set<Node>();
  function tags(node?: Node): string[] | undefined {
    if (!node || seen.has(node)) return;
    seen.add(node);
    try {
      if (node.type === "Identifier") return tags(bindings.get(node.name));
      if (node.type === "TSAsExpression" || node.type === "TSSatisfiesExpression") return tags(node.expression);
      if (node.type === "ConditionalExpression") {
        const left = tags(node.consequent), right = tags(node.alternate);
        return left && right ? [...left, ...right] : undefined;
      }
      if (node.type !== "ObjectExpression") return;
      const result: string[] = [];
      for (const field of node.properties) {
        if (field.computed) return;
        if (field.type === "SpreadElement") {
          const inherited = tags(field.argument);
          if (!inherited) return;
          result.push(...inherited);
        }
        const key = field.key?.name ?? field.key?.value;
        if (key === "keyboardFlow") result.push("keyboard-flow");
        if (key === "tags") {
          if (field.value?.type !== "ArrayExpression") return;
          for (const value of field.value.elements) {
            if (typeof value?.value !== "string") return;
            result.push(value.value);
          }
        }
      }
      return result;
    } finally {
      seen.delete(node);
    }
  }
  const shared = meta ? tags(meta) : [];
  if (shared) for (const [name, value] of bindings) {
    const own = tags(value);
    if (own) hints.set(name, [...new Set([...shared, ...own])]);
  }
  return hints;
}
