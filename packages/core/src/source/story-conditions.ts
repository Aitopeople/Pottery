import { parseModule, walk, type Node } from "../registry/analysis.js";

/** Narrow only isolated preview edits. A shared binding, module-level call or
 * sibling referring to the edited export makes the whole module relevant. */
export function isolatedStoryEdits(file: string, before: string, after: string): Set<string> | undefined {
  const inspect = (text: string) => {
    const source = text.replace(/\r\n/g, "\n");
    const program = parseModule(file, source);
    if (!program) return;
    const stories = new Map<string, string>();
    let rest = "", offset = 0;
    for (const node of program.body) {
      if (node.type !== "ExportNamedDeclaration" || node.declaration?.kind !== "const" ||
          node.declaration.declarations.length !== 1) continue;
      const { id, init } = node.declaration.declarations[0];
      if (id.type !== "Identifier" || !/^[A-Z]/.test(id.name) || !init) continue;
      // Only render callbacks and plain story definitions can be isolated.
      if (!["ArrowFunctionExpression", "FunctionExpression", "ObjectExpression"].includes(init.type)) continue;
      const plain = (value?: Node): boolean => {
        if (!value) return false;
        if (value.type === "ArrayExpression") return value.elements.every(plain);
        if (value.type === "ObjectExpression") return value.properties.every((p: Node) =>
          p.type === "ObjectProperty" && !p.computed && plain(p.value));
        return ["ArrowFunctionExpression", "FunctionExpression", "StringLiteral",
          "NumericLiteral", "BooleanLiteral", "NullLiteral"].includes(value.type);
      };
      if (!plain(init)) continue;
      rest += source.slice(offset, init.start);
      offset = init.end;
      stories.set(id.name, source.slice(init.start, init.end));
    }
    return { stories, program, rest: rest + source.slice(offset) };
  };
  const old = inspect(before), next = inspect(after);
  if (!old || !next || old.rest !== next.rest || old.stories.size !== next.stories.size) return;
  const names = new Set([...next.stories.keys()].filter(name => old.stories.get(name) !== next.stories.get(name)));
  if (!names.size) return;
  for (const { program } of [old, next]) {
    const seen = new Set<string>();
    let shared = false;
    walk(program, node => {
      if (["Identifier", "JSXIdentifier"].includes(node.type) && names.has(node.name)) {
        if (seen.has(node.name)) shared = true;
        seen.add(node.name);
      }
    });
    if (shared) return;
  }
  return names;
}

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
