import { parse } from "@babel/parser";

/**
 * `.ts` files must not get the `jsx` plugin: `<T>value` is a type assertion there, and with JSX enabled
 * Babel reads it as an unterminated element and the whole file fails to parse.
 */
export function parserPlugins(file: string): ("jsx" | "typescript")[] {
  if (/\.[cm]?ts$/i.test(file)) return ["typescript"];
  if (/\.[cm]?js$/i.test(file)) return ["jsx"];
  if (/\.jsx$/i.test(file)) return ["jsx"];
  return ["jsx", "typescript"];
}

export type Node = { type: string; loc?: { start: { line: number } }; [key: string]: any };

export function parseModule(file: string, code: string): Node | undefined {
  try {
    return parse(code, { sourceType: "module", plugins: parserPlugins(file), attachComment: false }).program as unknown as Node;
  } catch {
    // Unknown syntax or a local edit in progress. Keep the dependency and ask for review.
    return undefined;
  }
}

export function walk(node: Node, visit: (node: Node) => void) {
  visit(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const child of value) if (child?.type) walk(child, visit);
    } else if (value?.type) walk(value, visit);
  }
}

/** A missing specifier denotes a computed import. Treat it as an unknown dependency. */
export function moduleReference(node: Node): { source?: string; dynamic: boolean } | undefined {
  if (["ImportDeclaration", "ExportAllDeclaration", "ExportNamedDeclaration"].includes(node.type) && node.source) {
    return { source: node.source.value, dynamic: false };
  }
  if (node.type === "ImportExpression" || node.type === "TSImportType") {
    return { source: (node.source ?? node.argument)?.value, dynamic: true };
  }
  if (node.type === "CallExpression" && node.callee?.name === "require") {
    return { source: node.arguments[0]?.value, dynamic: true };
  }
  return undefined;
}
